
const fs = require("fs");
const path = require("path");

const BASE_URL = "http://localhost:3000";
const ITERATIONS = 5;
const READ_REQUESTS = 20;
const CONCURRENCY = 5;

const measurements = [];
const failures = [];

async function request(method, endpoint, body = null) {
    const start = performance.now();

    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, {
            method,
            headers: { "Content-Type": "application/json" },
            body: body ? JSON.stringify(body) : undefined
        });

        const durationMs = Number(
            (performance.now() - start).toFixed(2)
        );

        let data = {};

        try {
            data = await response.json();
        } catch {
            data = {};
        }

        measurements.push({
            endpoint,
            method,
            statusCode: response.status,
            durationMs,
            success: response.ok
        });

        if (!response.ok) {
            failures.push({
                endpoint,
                method,
                statusCode: response.status,
                response: data
            });
        }

        return { response, data, durationMs };

    } catch (error) {
        const durationMs = Number(
            (performance.now() - start).toFixed(2)
        );

        failures.push({
            endpoint,
            method,
            error: error.message
        });

        measurements.push({
            endpoint,
            method,
            durationMs,
            success: false
        });

        throw error;
    }
}

function findId(data, preferredKeys) {
    if (!data || typeof data !== "object") return null;

    for (const key of preferredKeys) {
        if (typeof data[key] === "string" ||
            typeof data[key] === "number") {
            return data[key];
        }
    }

    for (const value of Object.values(data)) {
        if (value && typeof value === "object") {
            const result = findId(value, preferredKeys);
            if (result !== null) return result;
        }
    }

    return null;
}

function percentile(values, percentileValue) {
    if (!values.length) return 0;

    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil(
        percentileValue * sorted.length
    ) - 1;

    return sorted[Math.max(0, index)];
}

function calculateStats(records) {
    const values = records.map(item => item.durationMs);
    const successful = records.filter(item => item.success).length;

    if (!values.length) {
        return {
            requests: 0,
            successful: 0,
            failed: 0
        };
    }

    const average = values.reduce((sum, value) => sum + value, 0)
        / values.length;

    return {
        requests: records.length,
        successful,
        failed: records.length - successful,
        averageMs: Number(average.toFixed(2)),
        minimumMs: Math.min(...values),
        maximumMs: Math.max(...values),
        p95Ms: percentile(values, 0.95)
    };
}

async function runReadBaseline() {
    console.log("\nRunning read-only API baseline...");

    const jobs = Array.from(
        { length: READ_REQUESTS },
        (_, index) => async () => {
            const endpoint = index % 2 === 0
                ? "/api/health"
                : "/api/stations";

            await request("GET", endpoint);
        }
    );

    for (let i = 0; i < jobs.length; i += CONCURRENCY) {
        const batch = jobs.slice(i, i + CONCURRENCY);

        await Promise.allSettled(
            batch.map(job => job())
        );
    }

    console.log(`${READ_REQUESTS} read requests completed.`);
}

async function runChargingJourney(iteration) {
    console.log(`Running reservation/session journey ${iteration}/${ITERATIONS}`);

    // Reset test data to ensure each journey starts clean.
    const reset = await request("POST", "/api/test/reset");

    if (!reset.response.ok) {
        throw new Error("Test data reset failed.");
    }

    // Create reservation.
    const reservation = await request(
        "POST",
        "/api/reservations",
        {
            userId: `PERF_USER_${iteration}`,
            stationId: "ST002"
        }
    );

    if (reservation.response.status !== 201) {
        throw new Error("Reservation creation failed.");
    }

    const reservationId = findId(
        reservation.data,
        ["reservationId", "id"]
    );

    if (!reservationId) {
        throw new Error("Could not find reservation ID in API response.");
    }

    // Start charging session.
    const session = await request(
        "POST",
        "/api/sessions/start",
        { reservationId }
    );

    if (session.response.status !== 201) {
        throw new Error("Charging session start failed.");
    }

    const sessionId = findId(
        session.data,
        ["sessionId", "id"]
    );

    if (!sessionId) {
        throw new Error("Could not find session ID in API response.");
    }

    // Stop charging session and calculate bill.
    const stopped = await request(
        "POST",
        "/api/sessions/stop",
        {
            sessionId,
            energyConsumedKwh: 1
        }
    );

    if (stopped.response.status !== 200) {
        throw new Error("Charging session stop failed.");
    }
}

async function main() {
    console.log("======================================");
    console.log(" CHARGEPILOT API PERFORMANCE BASELINE");
    console.log("======================================");

    console.log("Iterations:", ITERATIONS);
    console.log("Read requests:", READ_REQUESTS);
    console.log("Read concurrency:", CONCURRENCY);

    // Verify backend.
    const health = await request("GET", "/api/health");

    if (!health.response.ok || health.data.status !== "UP") {
        throw new Error("ChargePilot backend is not healthy.");
    }

    await runReadBaseline();

    console.log("\nRunning reservation and session baseline...");

    for (let i = 1; i <= ITERATIONS; i++) {
        await runChargingJourney(i);
    }

    const readRecords = measurements.filter(
        item => item.method === "GET"
    );

    const writeRecords = measurements.filter(
        item => item.method === "POST" &&
        item.endpoint !== "/api/test/reset"
    );

    const report = {
        application: "ChargePilot",
        testType: "Controlled API Performance Baseline",
        executedAt: new Date().toISOString(),
        configuration: {
            readRequests: READ_REQUESTS,
            readConcurrency: CONCURRENCY,
            completeChargingJourneys: ITERATIONS
        },
        summary: {
            totalMeasuredRequests: measurements.length,
            successfulRequests: measurements.filter(
                item => item.success
            ).length,
            failedRequests: failures.length
        },
        readApiStatistics: calculateStats(readRecords),
        reservationAndSessionStatistics: calculateStats(writeRecords),
        failures,
        measurements,
        limitations: [
            "Small controlled baseline, not a production load test.",
            "Test uses an in-memory application and test-only reset endpoint.",
            "Results depend on the local machine and environment.",
            "No production capacity or SLA conclusion can be drawn."
        ]
    };

    const outputFolder = __dirname;

    const outputFile = path.join(
        outputFolder,
        "api-baseline-report.json"
    );

    fs.writeFileSync(
        outputFile,
        JSON.stringify(report, null, 2)
    );

    console.log("\n======================================");
    console.log(" PERFORMANCE BASELINE SUMMARY");
    console.log("======================================");

    console.log("Total measured requests:", report.summary.totalMeasuredRequests);
    console.log("Successful:", report.summary.successfulRequests);
    console.log("Failed:", report.summary.failedRequests);

    console.log("\nRead API statistics:");
    console.log(report.readApiStatistics);

    console.log("\nReservation/session statistics:");
    console.log(report.reservationAndSessionStatistics);

    console.log("\nReport saved to:");
    console.log(outputFile);

    if (failures.length > 0) {
        console.log("\nSome requests failed. Review the report.");
        process.exitCode = 1;
    } else {
        console.log("\nPERFORMANCE BASELINE COMPLETED.");
    }
}

main().catch(error => {
    console.error("\nPERFORMANCE BASELINE FAILED:");
    console.error(error.message);
    process.exitCode = 1;
});
