
const fs = require("fs");
const path = require("path");

// ============================================
// AGENT 06: RELEASE DECISION AGENT
// Evaluates automation, performance, security
// and quality evidence.
// Human QA Lead retains final approval.
// ============================================

function readReport(fileName) {
    const filePath = path.join(
        __dirname,
        "..",
        "results",
        fileName
    );

    if (!fs.existsSync(filePath)) {
        throw new Error(`Required report missing: ${fileName}`);
    }

    return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function runReleaseDecisionAgent() {
    console.log("\n====================================");
    console.log(" CHARGEPILOT RELEASE DECISION AGENT");
    console.log("====================================");

    // 1. Read previous agent reports

    const quality = readReport("quality-intelligence-report.json");
    const execution = readReport("execution-report.json");
    const defects = readReport("defect-analysis-report.json");

    const summary = execution.consolidatedSummary;
    const gaps = quality.testingGaps || [];

    // 2. Extract automation metrics

    const failedTests = Number(summary.failed || 0);
    const totalTests = Number(summary.totalTestCases || 0);
    const passedTests = Number(summary.passed || 0);

    const confirmedDefects = Number(
        defects.analysis.confirmedDefects || 0
    );

    const criticalFindings = (
        defects.analysis.findings || []
    ).filter(finding =>
        finding.severity === "CRITICAL"
    );

    // 3. Extract performance evidence

    const performance = quality.performanceMetrics || {};

    const performanceCompleted =
        performance.status === "COMPLETED";

    const performanceRequests =
        Number(performance.totalMeasuredRequests || 0);

    const performancePassed =
        Number(performance.successfulRequests || 0);

    const performanceFailed =
        Number(performance.failedRequests || 0);

    const performancePassRate =
        performanceRequests > 0
            ? Number(
                (performancePassed / performanceRequests * 100).toFixed(2)
            )
            : 0;

    const performanceEvidence = {
        status: performance.status || "NOT_ASSESSED",
        totalMeasuredRequests: performanceRequests,
        successfulRequests: performancePassed,
        failedRequests: performanceFailed,
        passRate: performancePassRate,
        readApiStatistics: performance.readApiStatistics || null,
        reservationAndSessionStatistics:
            performance.reservationAndSessionStatistics || null
    };

    // 4. Extract security evidence from Agent 05

    const security = quality.securityMetrics || {};

    const securityTotal =
        Number(security.totalChecks || 0);

    const securityPassed =
        Number(security.passed || 0);

    const securityFailed =
        Number(security.failed || 0);

    const securityReview =
        Number(security.review || 0);

    const securityResults = security.results || [];

    // Identify failed high-severity security checks.
    const highSeveritySecurityFailures = securityResults.filter(
        result =>
            result.status === "FAIL" &&
            result.severity === "HIGH"
    );

    const securityEvidence = {
        status: security.status || "NOT_ASSESSED",
        overallStatus: security.overallStatus || "NOT_ASSESSED",
        totalChecks: securityTotal,
        passed: securityPassed,
        failed: securityFailed,
        review: securityReview,
        highSeverityFailures: highSeveritySecurityFailures.length,
        highSeverityFindings: highSeveritySecurityFailures.map(result => ({
            test: result.test,
            severity: result.severity,
            details: result.details
        }))
    };

    const blockingConditions = [];
    const conditions = [];

    // 5. Evaluate automation evidence

    if (totalTests === 0) {
        blockingConditions.push(
            "No automation execution evidence is available."
        );
    }

    if (failedTests > 0) {
        blockingConditions.push(
            `${failedTests} automation test(s) failed.`
        );
    }

    if (confirmedDefects > 0) {
        blockingConditions.push(
            `${confirmedDefects} confirmed defect(s) remain in the analysis report.`
        );
    }

    if (criticalFindings.length > 0) {
        blockingConditions.push(
            "Critical findings require investigation."
        );
    }

    // 6. Evaluate performance evidence

    if (
        performanceCompleted &&
        (
            performanceRequests === 0 ||
            performanceFailed > 0 ||
            performancePassed !== performanceRequests
        )
    ) {
        blockingConditions.push(
            "Performance baseline contains failed or inconsistent request results."
        );
    }

    if (!performanceCompleted) {
        conditions.push({
            area: "Performance Testing",
            status: performance.status || "NOT_ASSESSED",
            requiredAction:
                "Complete the performance baseline and investigate any failed requests."
        });
    }

    // 7. Evaluate security evidence

    if (security.status === "NOT_ASSESSED" || securityTotal === 0) {
        conditions.push({
            area: "Security Testing",
            status: "NOT_ASSESSED",
            requiredAction:
                "Execute security testing and provide a security baseline report."
        });
    }

    // High-severity security failures are release blockers.
    if (highSeveritySecurityFailures.length > 0) {
        blockingConditions.push(
            `${highSeveritySecurityFailures.length} high-severity security finding(s) require resolution or formal risk disposition before release.`
        );
    }

    // Failed security checks that are not high severity
    // remain outstanding conditions for QA review.
    if (
        securityFailed > highSeveritySecurityFailures.length
    ) {
        conditions.push({
            area: "Security Testing",
            status: "ISSUES_DETECTED",
            requiredAction:
                "Investigate and resolve the remaining failed security checks."
        });
    }

    if (securityReview > 0) {
        conditions.push({
            area: "Security Testing - Review Items",
            status: "REVIEW_REQUIRED",
            requiredAction:
                "Review public endpoint access, data persistence and other security observations. Record the product decision and risk disposition."
        });
    }

    // 8. Evaluate other outstanding testing gaps

    for (const gap of gaps) {
        if (
            gap.area === "Security Testing" ||
            gap.area === "Performance Testing"
        ) {
            continue;
        }

        if (gap.status !== "COMPLETED") {
            conditions.push({
                area: gap.area,
                status: gap.status,
                requiredAction: gap.recommendation
            });
        }
    }

    // 9. Make release recommendation

    let recommendation;
    let rationale;

    if (blockingConditions.length > 0) {
        recommendation = "NO-GO";

        rationale =
            "Blocking quality or high-severity security conditions were identified. Resolve these findings or complete formal risk disposition and rerun the required assessments before release.";
    } else if (conditions.length > 0) {
        recommendation = "CONDITIONAL GO";

        rationale =
            "Executed automation and available performance evidence passed, but some testing conditions remain outstanding. Release requires documented risk acceptance and explicit human QA Lead approval.";
    } else {
        recommendation = "GO";

        rationale =
            "The assessed release criteria have been satisfied. Final approval must still be provided by the authorised human release owner.";
    }

    // 10. Build decision report

    const report = {
        agent: "ChargePilot Release Decision Agent",
        agentType: "Rule-Based Decision Support",
        generatedAt: new Date().toISOString(),

        evidence: {
            totalAutomationTests: totalTests,
            passedTests,
            failedTests,
            automationPassRate: summary.passRate,
            confirmedDefects,
            criticalFindings: criticalFindings.length,
            performance: performanceEvidence,
            security: securityEvidence
        },

        releaseGaps: conditions,
        blockingConditions,

        decision: {
            recommendation,
            rationale,
            humanApprovalRequired: true,
            finalReleaseApproval: "PENDING_HUMAN_QA_LEAD"
        },

        limitations: [
            "This is a rule-based recommendation, not an autonomous release approval.",
            "Performance evidence is based on a small controlled local baseline, not production-scale load testing.",
            "Security evidence is based on a basic local security baseline, not a full penetration test.",
            "Authentication and authorization are not implemented in the current application.",
            "Public station information requires a product-level access policy decision.",
            "The application uses in-memory data; persistence and recovery testing remain outstanding.",
            "LLM/AI validation has not been completed because the agents are rule-based.",
            "A passing automation suite does not guarantee production readiness.",
            "Business, operational and deployment readiness are outside the current assessment."
        ]
    };

    // 11. Save report

    const resultsFolder = path.join(
        __dirname,
        "..",
        "results"
    );

    const outputFile = path.join(
        resultsFolder,
        "release-decision-report.json"
    );

    fs.writeFileSync(
        outputFile,
        JSON.stringify(report, null, 2)
    );

    // 12. Display result

    console.log("\n====================================");
    console.log(" RELEASE DECISION SUMMARY");
    console.log("====================================");

    console.log("Total automation tests:", totalTests);
    console.log("Passed:", passedTests);
    console.log("Failed:", failedTests);
    console.log("Confirmed defects:", confirmedDefects);

    console.log("\nPerformance baseline:");
    console.log("Status:", performanceEvidence.status);
    console.log(
        "Successful requests:",
        performancePassed,
        "/",
        performanceRequests
    );
    console.log("Performance pass rate:", performancePassRate + "%");

    if (performanceEvidence.readApiStatistics) {
        console.log(
            "Read API average:",
            performanceEvidence.readApiStatistics.averageMs,
            "ms"
        );

        console.log(
            "Read API P95:",
            performanceEvidence.readApiStatistics.p95Ms,
            "ms"
        );
    }

    console.log("\nSecurity baseline:");
    console.log("Status:", securityEvidence.status);
    console.log("Checks:", securityTotal);
    console.log("Passed:", securityPassed);
    console.log("Failed:", securityFailed);
    console.log("Needs review:", securityReview);
    console.log(
        "High-severity security failures:",
        highSeveritySecurityFailures.length
    );

    console.log("\nOutstanding conditions:", conditions.length);

    console.log("\nRECOMMENDATION:", recommendation);
    console.log("\nRationale:", rationale);

    if (conditions.length > 0) {
        console.log("\nOutstanding release conditions:");

        conditions.forEach((condition, index) => {
            console.log(
                `${index + 1}. ${condition.area}: ${condition.requiredAction}`
            );
        });
    }

    if (blockingConditions.length > 0) {
        console.log("\nBlocking conditions:");

        blockingConditions.forEach((condition, index) => {
            console.log(`${index + 1}. ${condition}`);
        });
    }

    console.log(
        "\nHuman QA Lead approval:",
        report.decision.finalReleaseApproval
    );

    console.log("\nReport saved to:");
    console.log(outputFile);

    return report;
}

if (require.main === module) {
    try {
        runReleaseDecisionAgent();
    } catch (error) {
        console.error(
            "\nRelease Decision Agent Error:",
            error.message
        );

        process.exitCode = 1;
    }
}

module.exports = { runReleaseDecisionAgent };
