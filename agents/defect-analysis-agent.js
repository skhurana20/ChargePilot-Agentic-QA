
const fs = require("fs");
const path = require("path");

// ============================================
// AGENT 04: DEFECT ANALYSIS AGENT
// Reads execution results and performs
// rule-based failure classification.
// ============================================

function analyzeExecutionResults() {
    console.log("\n====================================");
    console.log(" CHARGEPILOT DEFECT ANALYSIS AGENT");
    console.log("====================================");

    const rootFolder = path.join(__dirname, "..");
    const inputFile = path.join(
        rootFolder,
        "results",
        "execution-report.json"
    );

    const resultsFolder = path.join(rootFolder, "results");
    const outputFile = path.join(
        resultsFolder,
        "defect-analysis-report.json"
    );

    // ----------------------------------------
    // 1. Validate and read execution report
    // ----------------------------------------

    if (!fs.existsSync(inputFile)) {
        throw new Error(
            "Execution report not found. Run Agent 03 first."
        );
    }

    const executionReport = JSON.parse(
        fs.readFileSync(inputFile, "utf8")
    );

    if (!executionReport.consolidatedSummary) {
        throw new Error(
            "Execution report is missing consolidatedSummary."
        );
    }

    const summary = executionReport.consolidatedSummary;
    const api = executionReport.apiExecution;
    const ui = executionReport.uiExecution;

    if (!api || !ui) {
        throw new Error(
            "Execution report is missing API or UI execution details."
        );
    }

    const totalTests = Number(summary.totalTestCases);
    const totalPassed = Number(summary.passed);
    const totalFailed = Number(summary.failed);

    if (
        !Number.isFinite(totalTests) ||
        !Number.isFinite(totalPassed) ||
        !Number.isFinite(totalFailed) ||
        totalTests < 0 ||
        totalPassed < 0 ||
        totalFailed < 0 ||
        totalPassed + totalFailed > totalTests
    ) {
        throw new Error(
            "Execution report contains invalid test totals."
        );
    }

    // ----------------------------------------
    // 2. Initialise analysis
    // ----------------------------------------

    const findings = [];
    const recommendations = [];

    const apiFailures = Number(api.failed) || 0;
    const uiFailures = Number(ui.failed) || 0;

    // ----------------------------------------
    // 3. Analyse API failures
    // ----------------------------------------

    if (apiFailures > 0) {
        findings.push({
            findingId: "DA-001",
            source: "API Automation",
            failedTests: apiFailures,
            severity: "HIGH",
            priority: "P1",
            category: "API_BEHAVIOUR_FAILURE",
            observation:
                `${apiFailures} API test(s) failed during execution.`,
            likelyAreasToInvestigate: [
                "API response status codes",
                "Business rule validation",
                "Request and response data",
                "Backend application logic",
                "Test environment and data"
            ],
            confirmedDefect: false,
            status: "REQUIRES_INVESTIGATION"
        });

        recommendations.push(
            "Review failed API test output and response details before raising defects."
        );
    }

    // ----------------------------------------
    // 4. Analyse UI failures
    // ----------------------------------------

    if (uiFailures > 0) {
        findings.push({
            findingId: "DA-002",
            source: "UI Automation",
            failedTests: uiFailures,
            severity: "MEDIUM",
            priority: "P2",
            category: "UI_BEHAVIOUR_OR_TEST_FAILURE",
            observation:
                `${uiFailures} UI test(s) failed during execution.`,
            likelyAreasToInvestigate: [
                "UI element visibility and availability",
                "User interaction behaviour",
                "Frontend validation",
                "API integration",
                "Browser and test environment"
            ],
            confirmedDefect: false,
            status: "REQUIRES_INVESTIGATION"
        });

        recommendations.push(
            "Review Playwright failure details, screenshots and traces to identify the cause."
        );
    }

    // ----------------------------------------
    // 5. Detect command execution problems
    // ----------------------------------------

    if (!api.commandSuccessful || !ui.commandSuccessful) {
        findings.push({
            findingId: "DA-003",
            source: "Test Execution Infrastructure",
            failedTests: 0,
            severity: "HIGH",
            priority: "P1",
            category: "EXECUTION_INFRASTRUCTURE_FAILURE",
            observation:
                "One or more automation commands did not complete successfully.",
            likelyAreasToInvestigate: [
                "Backend availability",
                "Playwright configuration",
                "Browser installation",
                "Command execution errors",
                "Test environment configuration"
            ],
            confirmedDefect: false,
            status: "REQUIRES_INVESTIGATION"
        });

        recommendations.push(
            "Investigate command errors and environment failures separately from application defects."
        );
    }

    // ----------------------------------------
    // 6. Overall analysis and recommendations
    // ----------------------------------------

    let analysisStatus;
    let releaseTestAssessment;

    if (findings.length === 0 && totalTests > 0 &&
        totalPassed === totalTests && totalFailed === 0) {

        analysisStatus = "NO_FAILURES_DETECTED";
        releaseTestAssessment = "ALL_EXECUTED_TESTS_PASSED";

        recommendations.push(
            "Continue with performance, security and additional risk-based testing before making a final release decision."
        );

    } else if (findings.length > 0) {

        analysisStatus = "FAILURES_REQUIRE_INVESTIGATION";
        releaseTestAssessment = "TEST_FAILURES_DETECTED";

        recommendations.push(
            "Do not treat failed tests as confirmed product defects until evidence and root cause have been reviewed."
        );

    } else {

        analysisStatus = "INCOMPLETE_OR_PARTIAL_EXECUTION";
        releaseTestAssessment = "EXECUTION_REQUIRES_REVIEW";

        recommendations.push(
            "Review test totals and execution output. Confirm that both suites completed and that results are complete."
        );
    }

    const report = {
        agent: "ChargePilot Defect Analysis Agent",
        agentType: "Rule-Based Analysis",
        analysedAt: new Date().toISOString(),

        input: "results/execution-report.json",

        executionOverview: {
            totalTests,
            passed: totalPassed,
            failed: totalFailed,
            passRate: summary.passRate,
            apiFailures,
            uiFailures
        },

        analysis: {
            status: analysisStatus,
            releaseTestAssessment,
            totalFindings: findings.length,
            confirmedDefects: 0,
            findings
        },

        recommendations,

        limitations: [
            "This agent uses predefined rules and is not connected to an LLM.",
            "Execution summary counts do not identify individual failed test names.",
            "Failure classifications are investigation guidance, not confirmed root causes.",
            "A passing test run does not prove that the application is defect-free."
        ]
    };

    // ----------------------------------------
    // 7. Save defect analysis report
    // ----------------------------------------

    if (!fs.existsSync(resultsFolder)) {
        fs.mkdirSync(resultsFolder, { recursive: true });
    }

    fs.writeFileSync(
        outputFile,
        JSON.stringify(report, null, 2)
    );

    // ----------------------------------------
    // 8. Display summary
    // ----------------------------------------

    console.log("\n====================================");
    console.log(" DEFECT ANALYSIS SUMMARY");
    console.log("====================================");

    console.log("Total tests analysed:", totalTests);
    console.log("API failures:", apiFailures);
    console.log("UI failures:", uiFailures);
    console.log("Total findings:", findings.length);
    console.log("Confirmed defects:", 0);
    console.log("Analysis status:", analysisStatus);

    if (findings.length === 0) {
        console.log(
            "\nNo test failures detected in the current execution."
        );
    } else {
        console.log("\nFindings:");

        findings.forEach(finding => {
            console.log(
                `${finding.findingId} | ${finding.source} | ` +
                `${finding.severity} | ${finding.status}`
            );
        });
    }

    console.log("\nRecommendations:");

    recommendations.forEach((recommendation, index) => {
        console.log(`${index + 1}. ${recommendation}`);
    });

    console.log("\nDefect analysis report saved to:");
    console.log(outputFile);

    return report;
}

if (require.main === module) {
    try {
        analyzeExecutionResults();
    } catch (error) {
        console.error(
            "\nDefect Analysis Agent Error:",
            error.message
        );
        process.exitCode = 1;
    }
}

module.exports = { analyzeExecutionResults };
