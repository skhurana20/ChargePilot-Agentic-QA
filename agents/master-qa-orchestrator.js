
const path = require("path");
const fs = require("fs");
const { spawnSync } = require("child_process");

// ============================================
// CHARGEPILOT MASTER QA ORCHESTRATOR
// Coordinates all six QA agents in sequence.
// ============================================

const ROOT = path.join(__dirname, "..");

const agents = [
    {
        name: "Agent 01 - Requirement Analysis",
        file: "requirement-agent.js"
    },
    {
        name: "Agent 02 - Test Design",
        file: "test-design-agent.js"
    },
    {
        name: "Agent 03 - Test Execution",
        file: "execution-agent.js"
    },
    {
        name: "Agent 04 - Defect Analysis",
        file: "defect-analysis-agent.js"
    },
    {
        name: "Agent 05 - Quality Intelligence",
        file: "quality-intelligence-agent.js"
    },
    {
        name: "Agent 06 - Release Decision",
        file: "release-decision-agent.js"
    }
];

function checkBackend() {
    console.log("\nChecking ChargePilot backend...");

    return fetch("http://localhost:3000/api/health")
        .then(async response => {
            if (!response.ok) {
                throw new Error("Backend health check failed.");
            }

            const data = await response.json();

            if (data.status !== "UP") {
                throw new Error("ChargePilot backend is not UP.");
            }

            console.log("Backend status:", data.status);
            console.log("Application:", data.application);
        });
}

function runAgent(agent, index) {
    const agentPath = path.join(__dirname, agent.file);

    if (!fs.existsSync(agentPath)) {
        throw new Error(
            `Agent file not found: ${agent.file}`
        );
    }

    console.log("\n");
    console.log("============================================");
    console.log(`STARTING ${agent.name}`);
    console.log("============================================");

    const result = spawnSync(
        process.execPath,
        [agentPath],
        {
            cwd: ROOT,
            encoding: "utf8",
            timeout: 240000,
            maxBuffer: 10 * 1024 * 1024
        }
    );

    if (result.stdout) {
        process.stdout.write(result.stdout);
    }

    if (result.stderr) {
        process.stderr.write(result.stderr);
    }

    if (result.error) {
        throw new Error(
            `${agent.name} could not execute: ${result.error.message}`
        );
    }

    if (result.status !== 0) {
        throw new Error(
            `${agent.name} failed with exit code ${result.status}.`
        );
    }

    console.log(`\n${agent.name} completed successfully.`);

    return {
        agent: agent.name,
        status: "COMPLETED",
        sequence: index + 1
    };
}

async function runMasterWorkflow() {
    console.log("\n============================================");
    console.log(" CHARGEPILOT MASTER QA WORKFLOW");
    console.log("============================================");

    console.log("Total agents:", agents.length);
    console.log("Execution mode: Sequential orchestration");

    // Confirm backend is running before starting.
    await checkBackend();

    const executionHistory = [];

    // Run each agent in order.
    for (let i = 0; i < agents.length; i++) {
        const result = runAgent(agents[i], i);
        executionHistory.push(result);
    }

    // ----------------------------------------
    // Validate final release report
    // ----------------------------------------

    const releaseReportPath = path.join(
        ROOT,
        "results",
        "release-decision-report.json"
    );

    if (!fs.existsSync(releaseReportPath)) {
        throw new Error(
            "Release decision report was not generated."
        );
    }

    const releaseReport = JSON.parse(
        fs.readFileSync(releaseReportPath, "utf8")
    );

    // ----------------------------------------
    // Save master workflow report
    // ----------------------------------------

    const masterReport = {
        workflow: "ChargePilot Master QA Workflow",
        executedAt: new Date().toISOString(),
        executionMode: "Sequential",
        totalAgents: agents.length,
        completedAgents: executionHistory.length,
        workflowStatus: "COMPLETED",
        agentExecutionHistory: executionHistory,
        finalReleaseRecommendation:
            releaseReport.decision.recommendation,
        humanApprovalRequired:
            releaseReport.decision.humanApprovalRequired,
        finalReleaseApproval:
            releaseReport.decision.finalReleaseApproval
    };

    const resultsFolder = path.join(ROOT, "results");

    if (!fs.existsSync(resultsFolder)) {
        fs.mkdirSync(resultsFolder, { recursive: true });
    }

    const outputFile = path.join(
        resultsFolder,
        "master-workflow-report.json"
    );

    fs.writeFileSync(
        outputFile,
        JSON.stringify(masterReport, null, 2)
    );

    // ----------------------------------------
    // Final summary
    // ----------------------------------------

    console.log("\n============================================");
    console.log(" MASTER QA WORKFLOW SUMMARY");
    console.log("============================================");

    console.log(
        "Agents completed:",
        executionHistory.length,
        "/",
        agents.length
    );

    console.log(
        "Workflow status:",
        masterReport.workflowStatus
    );

    console.log(
        "Release recommendation:",
        masterReport.finalReleaseRecommendation
    );

    console.log(
        "Human approval:",
        masterReport.finalReleaseApproval
    );

    console.log("\nMaster report saved to:");
    console.log(outputFile);

    console.log("\nCHARGEPILOT MASTER QA WORKFLOW COMPLETED.");
}

runMasterWorkflow().catch(error => {
    console.error("\nMASTER WORKFLOW FAILED");
    console.error(error.message);
    process.exitCode = 1;
});
