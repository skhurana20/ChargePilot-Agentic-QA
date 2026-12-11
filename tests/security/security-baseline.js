
const fs = require("fs");
const path = require("path");

const BASE_URL = "http://localhost:3000";
const results = [];

function record(name, status, severity, details) {
    results.push({ test: name, status, severity, details });
    console.log(`[${status}] ${name}: ${details}`);
}

async function runSecurityChecks() {
    console.log("\n==================================");
    console.log("CHARGEPILOT SECURITY BASELINE");
    console.log("==================================\n");

    // SEC-001: Backend availability
    try {
        const response = await fetch(`${BASE_URL}/api/health`);

        record(
            "SEC-001 Backend availability",
            response.status === 200 ? "PASS" : "FAIL",
            "INFO",
            `Health endpoint returned HTTP ${response.status}.`
        );

        if (response.status !== 200) {
            throw new Error("Backend health check failed.");
        }
    } catch (error) {
        console.error("Backend unavailable:", error.message);
        process.exitCode = 1;
        return;
    }

    // SEC-002: Unauthenticated station access
    try {
        const response = await fetch(`${BASE_URL}/api/stations`);

        if (response.status === 200) {
            record(
                "SEC-002 Unauthenticated station access",
                "REVIEW",
                "MEDIUM",
                "Station information is publicly accessible. Confirm whether this is intended; public station information may not require authentication."
            );
        } else {
            record(
                "SEC-002 Unauthenticated station access",
                "REVIEW",
                "MEDIUM",
                `Station endpoint returned HTTP ${response.status}.`
            );
        }
    } catch (error) {
        record("SEC-002 Unauthenticated station access", "FAIL", "MEDIUM", error.message);
    }

    // SEC-003: CORS configuration
    try {
        const response = await fetch(`${BASE_URL}/api/stations`, {
            headers: {
                Origin: "https://example.invalid"
            }
        });

        const corsHeader = response.headers.get("access-control-allow-origin");

        if (corsHeader === "*") {
            record(
                "SEC-003 CORS configuration",
                "FAIL",
                "HIGH",
                "Wildcard CORS access is enabled."
            );
        } else {
            record(
                "SEC-003 CORS configuration",
                "PASS",
                "INFO",
                `No wildcard CORS permission returned. Header: ${corsHeader || "Not present"}.`
            );
        }
    } catch (error) {
        record("SEC-003 CORS configuration", "FAIL", "MEDIUM", error.message);
    }

    // SEC-004: Security response headers
    try {
        const response = await fetch(`${BASE_URL}/api/health`);

        const requiredHeaders = [
            "x-content-type-options",
            "x-frame-options",
            "content-security-policy"
        ];

        const missingHeaders = requiredHeaders.filter(
            header => !response.headers.get(header)
        );

        if (missingHeaders.length === 0) {
            record(
                "SEC-004 Security headers",
                "PASS",
                "INFO",
                "All three checked security headers are present."
            );
        } else {
            record(
                "SEC-004 Security headers",
                "FAIL",
                "MEDIUM",
                `Missing headers: ${missingHeaders.join(", ")}.`
            );
        }
    } catch (error) {
        record("SEC-004 Security headers", "FAIL", "MEDIUM", error.message);
    }

    // SEC-005: Invalid resource handling
    try {
        const response = await fetch(
            `${BASE_URL}/api/stations/INVALID-STATION`
        );

        const body = await response.text();

        if (
            response.status === 404 &&
            !body.includes("TypeError") &&
            !body.includes("ReferenceError") &&
            !body.includes("Error:")
        ) {
            record(
                "SEC-005 Invalid resource handling",
                "PASS",
                "INFO",
                "Invalid station ID returns HTTP 404 without an obvious internal error."
            );
        } else {
            record(
                "SEC-005 Invalid resource handling",
                "REVIEW",
                "MEDIUM",
                `HTTP ${response.status}. Review the response body.`
            );
        }
    } catch (error) {
        record("SEC-005 Invalid resource handling", "FAIL", "MEDIUM", error.message);
    }

    // SEC-006: Invalid input type handling
    try {
        const response = await fetch(`${BASE_URL}/api/reservations`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                userId: { unexpected: "object" },
                stationId: { unexpected: "object" }
            })
        });

        const body = await response.text();

        if (
            response.status === 404 &&
            !body.includes("TypeError") &&
            !body.includes("ReferenceError")
        ) {
            record(
                "SEC-006 Invalid input type handling",
                "PASS",
                "INFO",
                "Unexpected object values were rejected without an obvious server error."
            );
        } else {
            record(
                "SEC-006 Invalid input type handling",
                "REVIEW",
                "MEDIUM",
                `HTTP ${response.status}. Review input validation.`
            );
        }
    } catch (error) {
        record("SEC-006 Invalid input type handling", "FAIL", "MEDIUM", error.message);
    }

    // SEC-007: Unsupported HTTP method
    try {
        const response = await fetch(`${BASE_URL}/api/stations`, {
            method: "PUT"
        });

        if (response.status === 404 || response.status === 405) {
            record(
                "SEC-007 Unsupported HTTP method",
                "PASS",
                "INFO",
                `Unsupported PUT request returned HTTP ${response.status}.`
            );
        } else {
            record(
                "SEC-007 Unsupported HTTP method",
                "REVIEW",
                "MEDIUM",
                `PUT request returned HTTP ${response.status}.`
            );
        }
    } catch (error) {
        record("SEC-007 Unsupported HTTP method", "FAIL", "MEDIUM", error.message);
    }

    // SEC-008: Authentication and authorization
    record(
        "SEC-008 Authentication and authorization",
        "FAIL",
        "HIGH",
        "Code review confirms that authentication and authorization middleware are not implemented."
    );

    // SEC-009: Test reset endpoint protection
    try {
        const response = await fetch(`${BASE_URL}/api/test/reset`, {
            method: "POST"
        });

        if (response.status === 404) {
            record(
                "SEC-009 Test reset endpoint protection",
                "PASS",
                "INFO",
                "Reset endpoint is unavailable when ENABLE_TEST_UTILS is disabled."
            );
        } else {
            record(
                "SEC-009 Test reset endpoint protection",
                "FAIL",
                "HIGH",
                `Expected HTTP 404 but received HTTP ${response.status}.`
            );
        }
    } catch (error) {
        record(
            "SEC-009 Test reset endpoint protection",
            "FAIL",
            "HIGH",
            error.message
        );
    }

    // SEC-010: Data persistence
    record(
        "SEC-010 Data persistence",
        "REVIEW",
        "MEDIUM",
        "Reservations and sessions are stored in memory and are lost when the backend restarts."
    );

    // Generate report
    const passed = results.filter(r => r.status === "PASS").length;
    const failed = results.filter(r => r.status === "FAIL").length;
    const review = results.filter(r => r.status === "REVIEW").length;

    const report = {
        application: "ChargePilot",
        testType: "Local Security Baseline",
        executedAt: new Date().toISOString(),
        baseUrl: BASE_URL,
        totalChecks: results.length,
        passed,
        failed,
        review,
        overallStatus:
            failed > 0 || review > 0
                ? "SECURITY_GAPS_IDENTIFIED"
                : "BASELINE_PASSED",
        results,
        limitations: [
            "This is a basic local security baseline, not a penetration test.",
            "Authentication and authorization are not implemented.",
            "Public station information is not necessarily a security vulnerability.",
            "The reset endpoint was verified while test utilities were disabled.",
            "No production environment or external systems were tested."
        ]
    };

    const outputPath = path.join(
        __dirname,
        "../../results/security-baseline-report.json"
    );

    fs.writeFileSync(outputPath, JSON.stringify(report, null, 2));

    console.log("\n==================================");
    console.log("SECURITY BASELINE SUMMARY");
    console.log("==================================");
    console.log(`Total checks: ${results.length}`);
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Needs review: ${review}`);
    console.log(`Overall: ${report.overallStatus}`);
    console.log(`Report saved: ${outputPath}`);
}

runSecurityChecks().catch(error => {
    console.error("Security test execution failed:", error);
    process.exitCode = 1;
});
