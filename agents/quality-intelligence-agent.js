
const fs = require("fs");
const path = require("path");

// ============================================
// AGENT 05: QUALITY INTELLIGENCE AGENT
// Combines outputs from Agents 01 to 04,
// performance testing and security testing.
// ============================================

function readReport(fileName) {
    const filePath = path.join(
        __dirname,
        "..",
        "results",
        fileName
    );

    if (!fs.existsSync(filePath)) {
        throw new Error(`Required report not found: ${fileName}`);
    }

    return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function readOptionalReport(folder, fileName) {
    const filePath = path.join(
        __dirname,
        "..",
        folder,
        fileName
    );

    if (!fs.existsSync(filePath)) {
        return null;
    }

    return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function runQualityIntelligenceAgent() {
    console.log("\n====================================");
    console.log(" CHARGEPILOT QUALITY INTELLIGENCE AGENT");
    console.log("====================================");

    // 1. Read previous agent reports

    const requirementReport = readReport(
        "requirement-analysis-report.json"
    );

    const testDesignReport = readReport(
        "test-design-report.json"
    );

    const executionReport = readReport(
        "execution-report.json"
    );

    const defectReport = readReport(
        "defect-analysis-report.json"
    );

    const performanceReport = readOptionalReport(
        "performance",
        "api-baseline-report.json"
    );

    const securityReport = readOptionalReport(
        "results",
        "security-baseline-report.json"
    );

    // 2. Extract requirement and execution metrics

    const totalBusinessRules =
        requirementReport.totalBusinessRules || 0;

    const totalScenarios =
        requirementReport.totalTestScenarios || 0;

    const totalRisks =
        requirementReport.totalRisks || 0;

    const totalDesignedTestCases =
        testDesignReport.summary.totalTestCases || 0;

    const apiTotal =
        executionReport.apiExecution.total || 0;

    const apiPassed =
        executionReport.apiExecution.passed || 0;

    const apiFailed =
        executionReport.apiExecution.failed || 0;

    const uiTotal =
        executionReport.uiExecution.total || 0;

    const uiPassed =
        executionReport.uiExecution.passed || 0;

    const uiFailed =
        executionReport.uiExecution.failed || 0;

    const executedTotal =
        executionReport.consolidatedSummary.totalTestCases || 0;

    const executedPassed =
        executionReport.consolidatedSummary.passed || 0;

    const executedFailed =
        executionReport.consolidatedSummary.failed || 0;

    const confirmedDefects =
        defectReport.analysis.confirmedDefects || 0;

    const defectFindings =
        defectReport.analysis.totalFindings || 0;

    // 3. Calculate automation quality metrics

    const passRate = executedTotal > 0
        ? Number(
            (executedPassed / executedTotal * 100).toFixed(2)
        )
        : 0;

    const apiPassRate = apiTotal > 0
        ? Number((apiPassed / apiTotal * 100).toFixed(2))
        : 0;

    const uiPassRate = uiTotal > 0
        ? Number((uiPassed / uiTotal * 100).toFixed(2))
        : 0;

    const scenarioDesignCoverage = totalScenarios > 0
        ? Number(
            (totalDesignedTestCases / totalScenarios * 100).toFixed(2)
        )
        : 0;

    const executionVolumeRatio = totalDesignedTestCases > 0
        ? Number(
            (executedTotal / totalDesignedTestCases * 100).toFixed(2)
        )
        : 0;

    // 4. Analyse performance evidence

    let performanceMetrics = {
        status: "NOT_ASSESSED",
        totalMeasuredRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        readApiStatistics: null,
        reservationAndSessionStatistics: null
    };

    let performancePassed = false;

    if (performanceReport) {
        const summary = performanceReport.summary || {};

        performancePassed =
            summary.totalMeasuredRequests > 0 &&
            summary.failedRequests === 0 &&
            summary.successfulRequests === summary.totalMeasuredRequests;

        performanceMetrics = {
            status: performancePassed ? "COMPLETED" : "ISSUES_DETECTED",
            testType: performanceReport.testType,
            executedAt: performanceReport.executedAt,
            totalMeasuredRequests:
                summary.totalMeasuredRequests || 0,
            successfulRequests:
                summary.successfulRequests || 0,
            failedRequests:
                summary.failedRequests || 0,
            readApiStatistics:
                performanceReport.readApiStatistics || null,
            reservationAndSessionStatistics:
                performanceReport.reservationAndSessionStatistics || null,
            limitations:
                performanceReport.limitations || []
        };
    }

    // 5. Analyse security evidence

    let securityMetrics = {
        status: "NOT_ASSESSED",
        totalChecks: 0,
        passed: 0,
        failed: 0,
        review: 0,
        overallStatus: "NOT_ASSESSED",
        results: []
    };

    let securityHasFailures = false;
    let securityNeedsReview = false;

    if (securityReport) {
        const totalChecks = securityReport.totalChecks || 0;
        const passed = securityReport.passed || 0;
        const failed = securityReport.failed || 0;
        const review = securityReport.review || 0;

        securityHasFailures = failed > 0;
        securityNeedsReview = review > 0;

        let securityStatus;

        if (failed > 0) {
            securityStatus = "ISSUES_DETECTED";
        } else if (review > 0) {
            securityStatus = "REVIEW_REQUIRED";
        } else if (totalChecks > 0 && passed === totalChecks) {
            securityStatus = "COMPLETED";
        } else {
            securityStatus = "NOT_ASSESSED";
        }

        securityMetrics = {
            status: securityStatus,
            executedAt: securityReport.executedAt,
            totalChecks,
            passed,
            failed,
            review,
            overallStatus:
                securityReport.overallStatus || "NOT_ASSESSED",
            results: securityReport.results || [],
            limitations:
                securityReport.limitations || []
        };
    }

    // 6. Identify outstanding testing gaps

    const testingGaps = [];

    if (!performancePassed) {
        testingGaps.push({
            area: "Performance Testing",
            status: performanceReport
                ? "ISSUES_DETECTED"
                : "NOT_ASSESSED",
            observation: performanceReport
                ? "Performance evidence exists, but one or more measured requests failed."
                : "No performance test execution evidence was found.",
            recommendation:
                "Review failures and perform additional controlled performance and load testing."
        });
    }

    if (!securityReport) {
        testingGaps.push({
            area: "Security Testing",
            status: "NOT_ASSESSED",
            observation:
                "No security baseline report was found.",
            recommendation:
                "Execute the ChargePilot security baseline and generate the security report."
        });
    } else if (securityHasFailures || securityNeedsReview) {
        testingGaps.push({
            area: "Security Testing",
            status: securityHasFailures
                ? "ISSUES_DETECTED"
                : "REVIEW_REQUIRED",
            observation:
                `${securityMetrics.passed} security checks passed, ` +
                `${securityMetrics.failed} failed and ` +
                `${securityMetrics.review} require review.`,
            recommendation:
                "Address authentication and authorization gaps, review public endpoint access, and assess the application's data persistence controls."
        });
    }

    testingGaps.push({
        area: "LLM / AI Validation",
        status: "NOT_ASSESSED",
        observation:
            "The current ChargePilot agents use deterministic rules. No LLM evaluation is evidenced.",
        recommendation:
            "Document this limitation and evaluate model-based agents only if an approved model is integrated."
    });

    testingGaps.push({
        area: "Data Persistence",
        status: "NOT_ASSESSED",
        observation:
            "The application currently uses in-memory data. Persistence and recovery are not covered.",
        recommendation:
            "Assess persistence, restart recovery and data integrity if these are required product capabilities."
    });

    // 7. Determine overall quality assessment

    let qualityStatus;

    if (executedTotal === 0) {
        qualityStatus = "NO_EXECUTION_EVIDENCE";
    } else if (
        executedFailed > 0 ||
        defectFindings > 0 ||
        (performanceReport && !performancePassed) ||
        securityHasFailures
    ) {
        qualityStatus = "QUALITY_ISSUES_REQUIRE_REVIEW";
    } else if (executedPassed === executedTotal) {
        qualityStatus = testingGaps.length > 0
            ? "AUTOMATION_AND_PERFORMANCE_PASSED_WITH_GAPS"
            : "ALL_ASSESSED_CHECKS_PASSED";
    } else {
        qualityStatus = "PARTIAL_EXECUTION";
    }

    // 8. Build consolidated quality report

    const report = {
        agent: "ChargePilot Quality Intelligence Agent",
        agentType: "Rule-Based Quality Analysis",
        generatedAt: new Date().toISOString(),

        sourceReports: [
            "requirement-analysis-report.json",
            "test-design-report.json",
            "execution-report.json",
            "defect-analysis-report.json",
            "performance/api-baseline-report.json",
            "results/security-baseline-report.json"
        ],

        requirementMetrics: {
            businessRules: totalBusinessRules,
            identifiedScenarios: totalScenarios,
            identifiedRisks: totalRisks
        },

        testDesignMetrics: {
            designedTestCases: totalDesignedTestCases,
            highPriority:
                testDesignReport.summary.highPriority || 0,
            mediumPriority:
                testDesignReport.summary.mediumPriority || 0,
            positive:
                testDesignReport.summary.positive || 0,
            negative:
                testDesignReport.summary.negative || 0,
            boundary:
                testDesignReport.summary.boundary || 0,
            scenarioDesignCoverage,
            coverageNote:
                "Count-based comparison only. Actual requirement-to-test traceability has not yet been verified."
        },

        executionMetrics: {
            api: {
                total: apiTotal,
                passed: apiPassed,
                failed: apiFailed,
                passRate: apiPassRate
            },

            ui: {
                total: uiTotal,
                passed: uiPassed,
                failed: uiFailed,
                passRate: uiPassRate
            },

            consolidated: {
                total: executedTotal,
                passed: executedPassed,
                failed: executedFailed,
                passRate
            },

            executionVolumeRatio,
            executionVolumeNote:
                "This compares total automation executions with designed test cases. It does not establish that the designed test cases were individually executed."
        },

        defectMetrics: {
            findings: defectFindings,
            confirmedDefects
        },

        performanceMetrics,

        securityMetrics,

        testingGaps,

        overallAssessment: {
            status: qualityStatus,

            automationExecutionPassed:
                executedTotal > 0 &&
                executedFailed === 0 &&
                executedPassed === executedTotal,

            performanceBaselinePassed: performancePassed,

            securityBaselineCompleted:
                securityReport !== null,

            securityBaselinePassed:
                securityReport !== null &&
                securityMetrics.failed === 0 &&
                securityMetrics.review === 0,

            finalReleaseApproval: "NOT_GRANTED",

            reason:
                "Automation and the controlled performance baseline have passed, but security findings, AI validation and data persistence evidence remain incomplete.",

            recommendation:
                "Address security findings, continue risk-based testing and obtain QA Lead review before making a release decision."
        },

        limitations: [
            "Quality metrics are calculated from the available agent reports.",
            "Count-based scenario coverage is not verified requirement traceability.",
            "API and UI automation totals are not the same as the eight designed test cases.",
            "Performance results represent a small local baseline, not production-scale load testing.",
            "Security checks represent a basic local baseline, not a full penetration test.",
            "Authentication and authorization are not implemented.",
            "Public station information may be intentionally accessible and requires product-level access policy confirmation.",
            "The agents are rule-based and are not currently powered by an integrated LLM.",
            "The application uses in-memory data and persistence testing is outstanding.",
            "The quality assessment is advisory and does not replace human QA approval."
        ]
    };

    // 9. Save report

    const resultsFolder = path.join(
        __dirname,
        "..",
        "results"
    );

    const outputFile = path.join(
        resultsFolder,
        "quality-intelligence-report.json"
    );

    fs.writeFileSync(
        outputFile,
        JSON.stringify(report, null, 2)
    );

    // 10. Display summary

    console.log("\n====================================");
    console.log(" QUALITY INTELLIGENCE SUMMARY");
    console.log("====================================");

    console.log("Business rules:", totalBusinessRules);
    console.log("Identified scenarios:", totalScenarios);
    console.log("Designed test cases:", totalDesignedTestCases);
    console.log("Scenario design coverage:", scenarioDesignCoverage + "%");

    console.log("API automation:", apiPassed + "/" + apiTotal);
    console.log("UI automation:", uiPassed + "/" + uiTotal);
    console.log("Overall automation pass rate:", passRate + "%");

    console.log("Confirmed defects:", confirmedDefects);

    console.log("\nPerformance testing:");
    console.log("Status:", performanceMetrics.status);
    console.log(
        "Requests:",
        performanceMetrics.successfulRequests,
        "/",
        performanceMetrics.totalMeasuredRequests
    );

    if (performanceMetrics.readApiStatistics) {
        console.log(
            "Read API average:",
            performanceMetrics.readApiStatistics.averageMs,
            "ms"
        );

        console.log(
            "Read API P95:",
            performanceMetrics.readApiStatistics.p95Ms,
            "ms"
        );
    }

    console.log("\nSecurity testing:");
    console.log("Status:", securityMetrics.status);
    console.log("Checks:", securityMetrics.totalChecks);
    console.log("Passed:", securityMetrics.passed);
    console.log("Failed:", securityMetrics.failed);
    console.log("Needs review:", securityMetrics.review);

    console.log("\nOutstanding testing gaps:", testingGaps.length);
    console.log("Quality assessment:", qualityStatus);
    console.log("Final release approval: NOT_GRANTED");

    console.log("\nQuality report saved to:");
    console.log(outputFile);

    return report;
}

if (require.main === module) {
    try {
        runQualityIntelligenceAgent();
    } catch (error) {
        console.error(
            "\nQuality Intelligence Agent Error:",
            error.message
        );

        process.exitCode = 1;
    }
}

module.exports = { runQualityIntelligenceAgent };
