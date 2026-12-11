
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

// ============================================
// AGENT 03: EXECUTION AGENT
// Resets test data before each suite
// Runs API and UI automation
// Consolidates execution results
// ============================================

const BASE_URL = "http://localhost:3000";

async function resetTestData(label) {
    console.log(`\nResetting test data before ${label}...`);

    const response = await fetch(`${BASE_URL}/api/test/reset`, {
        method: "POST"
    });

    if (!response.ok) {
        throw new Error(
            `Test data reset failed. HTTP status: ${response.status}. ` +
            "Check that the backend was started with ENABLE_TEST_UTILS=true."
        );
    }

    const data = await response.json();

    console.log(data.message);
    console.log("Stations reset:", data.stationsReset);

    return data;
}

function runCommand(command, args, label, rootFolder) {
    console.log("\n====================================");
    console.log(`RUNNING: ${label}`);
    console.log("====================================\n");

    let result;

    if (process.platform === "win32" && command === "npx") {
        result = spawnSync(
            "cmd.exe",
            ["/d", "/s", "/c", "npx playwright test"],
            {
                encoding: "utf8",
                cwd: rootFolder,
                timeout: 180000,
                maxBuffer: 10 * 1024 * 1024
            }
        );
    } else {
        result = spawnSync(command, args, {
            encoding: "utf8",
            cwd: rootFolder,
            timeout: 180000,
            maxBuffer: 10 * 1024 * 1024
        });
    }

    const output = (result.stdout || "") + (result.stderr || "");

    console.log(output || "No command output received.");

    return {
        label,
        exitCode: result.status,
        error: result.error ? result.error.message : null,
        output,
        passed: result.status === 0
    };
}

function extractApiResults(output) {
    const tests = output.match(/ℹ tests\s+(\d+)/);
    const passed = output.match(/ℹ pass\s+(\d+)/);
    const failed = output.match(/ℹ fail\s+(\d+)/);

    const reportedTests = tests ? Number(tests[1]) : 0;
    const reportedPassed = passed ? Number(passed[1]) : 0;
    const reportedFailed = failed ? Number(failed[1]) : 0;

    // Node counts the parent test suite as one test.
    return {
        total: Math.max(0, reportedTests - 1),
        passed: Math.max(0, reportedPassed - 1),
        failed: reportedFailed,
        reportedTests,
        reportedPassed,
        reportedFailed
    };
}

function extractUiResults(output) {
    const passedMatch = output.match(/(\d+)\s+passed/);
    const failedMatch = output.match(/(\d+)\s+failed/);
    const skippedMatch = output.match(/(\d+)\s+skipped/);

    const passed = passedMatch ? Number(passedMatch[1]) : 0;
    const failed = failedMatch ? Number(failedMatch[1]) : 0;
    const skipped = skippedMatch ? Number(skippedMatch[1]) : 0;

    return {
        total: passed + failed + skipped,
        passed,
        failed,
        skipped
    };
}

async function runExecutionAgent() {
    console.log("\n====================================");
    console.log(" CHARGEPILOT EXECUTION AGENT");
    console.log("====================================");

    const rootFolder = path.join(__dirname, "..");

    const apiFile = path.join(rootFolder, "tests/api/api-tests.js");
    const uiFile = path.join(rootFolder, "tests/ui/charging-tests.spec.js");
    const configFile = path.join(rootFolder, "playwright.config.js");

    const requiredFiles = [apiFile, uiFile, configFile];

    for (const file of requiredFiles) {
        if (!fs.existsSync(file)) {
            throw new Error(`Required file not found: ${file}`);
        }
    }

    // Start the API suite with clean data.
    await resetTestData("API AUTOMATION SUITE");

    const apiResult = runCommand(
        "node",
        ["--test", "tests/api/api-tests.js"],
        "API AUTOMATION SUITE",
        rootFolder
    );

    // Reset again so API test activity cannot affect UI tests.
    await resetTestData("UI AUTOMATION SUITE");

    const uiResult = runCommand(
        "npx",
        ["playwright", "test"],
        "UI AUTOMATION SUITE",
        rootFolder
    );

    const apiSummary = extractApiResults(apiResult.output);
    const uiSummary = extractUiResults(uiResult.output);

    const allPassed =
        apiResult.passed &&
        uiResult.passed &&
        apiSummary.total > 0 &&
        uiSummary.total > 0 &&
        apiSummary.failed === 0 &&
        uiSummary.failed === 0;

    const totalTests = apiSummary.total + uiSummary.total;
    const totalPassed = apiSummary.passed + uiSummary.passed;
    const totalFailed = apiSummary.failed + uiSummary.failed;

    const report = {
        agent: "ChargePilot Execution Agent",
        status: allPassed ? "COMPLETED" : "COMPLETED_WITH_FAILURES",
        executedAt: new Date().toISOString(),

        testIsolation: {
            enabled: true,
            resetBeforeApi: true,
            resetBeforeUi: true
        },

        apiExecution: {
            command: "node --test tests/api/api-tests.js",
            ...apiSummary,
            commandSuccessful: apiResult.passed
        },

        uiExecution: {
            command: "npx playwright test",
            ...uiSummary,
            commandSuccessful: uiResult.passed
        },

        consolidatedSummary: {
            totalTestCases: totalTests,
            passed: totalPassed,
            failed: totalFailed,
            passRate: totalTests > 0
                ? Number((totalPassed / totalTests * 100).toFixed(2))
                : 0,
            releaseExecutionStatus: allPassed
                ? "ALL_TESTS_PASSED"
                : "FAILURES_DETECTED"
        }
    };

    const resultsFolder = path.join(rootFolder, "results");

    if (!fs.existsSync(resultsFolder)) {
        fs.mkdirSync(resultsFolder, { recursive: true });
    }

    const reportFile = path.join(
        resultsFolder,
        "execution-report.json"
    );

    fs.writeFileSync(
        reportFile,
        JSON.stringify(report, null, 2)
    );

    console.log("\n====================================");
    console.log(" EXECUTION AGENT SUMMARY");
    console.log("====================================");

    console.log("API tests passed:", apiSummary.passed, "/", apiSummary.total);
    console.log("UI tests passed:", uiSummary.passed, "/", uiSummary.total);
    console.log("Total individual tests:", totalTests);
    console.log("Total passed:", totalPassed);
    console.log("Total failed:", totalFailed);

    console.log(
        "Overall pass rate:",
        report.consolidatedSummary.passRate + "%"
    );

    console.log(
        "Execution status:",
        report.consolidatedSummary.releaseExecutionStatus
    );

    console.log("\nExecution report saved to:", reportFile);

    if (!allPassed) {
        process.exitCode = 1;
    }

    return report;
}

if (require.main === module) {
    runExecutionAgent().catch(error => {
        console.error("\nExecution Agent Error:", error.message);
        process.exitCode = 1;
    });
}

module.exports = { runExecutionAgent };
