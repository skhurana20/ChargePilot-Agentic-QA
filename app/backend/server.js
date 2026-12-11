
const express = require("express");
const helmet = require("helmet");
const fs = require("fs");
const { randomUUID } = require("crypto");
const path = require("path");

const app = express();
const PORT = 3000;

// ==========================================
// SECURITY MIDDLEWARE
// ==========================================

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", "data:"],
                connectSrc: ["'self'"],
                objectSrc: ["'none'"],
                frameAncestors: ["'self'"]
            }
        }
    })
);

app.use(express.json());

app.use(express.static(path.join(__dirname, "../frontend")));

// ==========================================
// DASHBOARD REPORT API
// Read-only access to QA reports
// ==========================================

const projectRoot = path.join(__dirname, "../..");
const resultsDirectory = path.join(projectRoot, "results");
const performanceDirectory = path.join(projectRoot, "performance");

const dashboardReportFiles = {
    requirements: path.join(resultsDirectory, "requirement-analysis-report.json"),
    testDesign: path.join(resultsDirectory, "test-design-report.json"),
    execution: path.join(resultsDirectory, "execution-report.json"),
    defects: path.join(resultsDirectory, "defect-analysis-report.json"),
    quality: path.join(resultsDirectory, "quality-intelligence-report.json"),
    release: path.join(resultsDirectory, "release-decision-report.json"),
    master: path.join(resultsDirectory, "master-workflow-report.json"),
    security: path.join(resultsDirectory, "security-baseline-report.json"),
    performance: path.join(performanceDirectory, "api-baseline-report.json")
};

app.get("/api/dashboard", async (req, res) => {
    try {
        const reports = {};

        for (const [reportName, filePath] of Object.entries(dashboardReportFiles)) {
            try {
                const fileContent = await fs.promises.readFile(filePath, "utf8");
                reports[reportName] = JSON.parse(fileContent);
            } catch (error) {
                if (error.code === "ENOENT") {
                    reports[reportName] = null;
                } else {
                    throw error;
                }
            }
        }

        res.json({
            application: "ChargePilot",
            generatedAt: new Date().toISOString(),
            reports
        });

    } catch (error) {
        console.error("Dashboard report loading failed:", error.message);

        res.status(500).json({
            error: "Unable to load dashboard reports"
        });
    }
});

// ==========================================
// APPLICATION DATA
// ==========================================

const initialStations = [
    {
        id: "ST001",
        name: "Delhi Central Charging Hub",
        location: "Connaught Place",
        connectorType: "CCS2",
        availableSlots: 4,
        pricePerKwh: 18
    },
    {
        id: "ST002",
        name: "North Delhi EV Hub",
        location: "Rohini",
        connectorType: "Type2",
        availableSlots: 2,
        pricePerKwh: 16
    },
    {
        id: "ST003",
        name: "South Delhi Charging Hub",
        location: "Saket",
        connectorType: "CCS2",
        availableSlots: 0,
        pricePerKwh: 20
    }
];

function createInitialStations() {
    return initialStations.map(station => ({ ...station }));
}

let stations = createInitialStations();
const reservations = [];
const sessions = [];

// ==========================================
// TEST DATA RESET
// Available only when ENABLE_TEST_UTILS=true
// ==========================================

if (process.env.ENABLE_TEST_UTILS === "true") {
    app.post("/api/test/reset", (req, res) => {
        stations = createInitialStations();
        reservations.length = 0;
        sessions.length = 0;

        res.json({
            message: "Test data reset successfully",
            stationsReset: stations.length,
            reservationsReset: reservations.length,
            sessionsReset: sessions.length
        });
    });
}

// ==========================================
// 1. HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
    res.json({
        status: "UP",
        application: "ChargePilot",
        message: "Backend is running successfully"
    });
});

// ==========================================
// 2. GET ALL CHARGING STATIONS
// ==========================================

app.get("/api/stations", (req, res) => {
    res.json({
        totalStations: stations.length,
        stations
    });
});

// ==========================================
// 3. GET STATION BY ID
// ==========================================

app.get("/api/stations/:id", (req, res) => {
    const station = stations.find(s => s.id === req.params.id);

    if (!station) {
        return res.status(404).json({
            error: "Charging station not found"
        });
    }

    res.json(station);
});

// ==========================================
// 4. CREATE RESERVATION
// ==========================================

app.post("/api/reservations", (req, res) => {
    const { userId, stationId } = req.body;

    if (!userId || !stationId) {
        return res.status(400).json({
            error: "userId and stationId are required"
        });
    }

    const station = stations.find(s => s.id === stationId);

    if (!station) {
        return res.status(404).json({
            error: "Charging station not found"
        });
    }

    if (station.availableSlots <= 0) {
        return res.status(409).json({
            error: "No charging slots available"
        });
    }

    const reservation = {
        reservationId: randomUUID(),
        userId,
        stationId,
        stationName: station.name,
        status: "CONFIRMED",
        pricePerKwh: station.pricePerKwh,
        createdAt: new Date().toISOString()
    };

    station.availableSlots--;
    reservations.push(reservation);

    res.status(201).json({
        message: "Reservation created successfully",
        reservation
    });
});

// ==========================================
// 5. GET ALL RESERVATIONS
// ==========================================

app.get("/api/reservations", (req, res) => {
    res.json({
        totalReservations: reservations.length,
        reservations
    });
});

// ==========================================
// 6. START CHARGING SESSION
// ==========================================

app.post("/api/sessions/start", (req, res) => {
    const { reservationId } = req.body;

    if (!reservationId) {
        return res.status(400).json({
            error: "reservationId is required"
        });
    }

    const reservation = reservations.find(
        r => r.reservationId === reservationId
    );

    if (!reservation) {
        return res.status(404).json({
            error: "Reservation not found"
        });
    }

    if (reservation.status !== "CONFIRMED") {
        return res.status(409).json({
            error: "Reservation is not available for starting a session"
        });
    }

    const session = {
        sessionId: randomUUID(),
        reservationId: reservation.reservationId,
        userId: reservation.userId,
        stationId: reservation.stationId,
        stationName: reservation.stationName,
        startTime: new Date().toISOString(),
        endTime: null,
        energyConsumedKwh: null,
        pricePerKwh: reservation.pricePerKwh,
        totalCost: null,
        status: "ACTIVE"
    };

    reservation.status = "IN_PROGRESS";
    sessions.push(session);

    res.status(201).json({
        message: "Charging session started successfully",
        session
    });
});

// ==========================================
// 7. STOP CHARGING SESSION
// ==========================================

app.post("/api/sessions/stop", (req, res) => {
    const { sessionId, energyConsumedKwh } = req.body;

    if (!sessionId || energyConsumedKwh === undefined) {
        return res.status(400).json({
            error: "sessionId and energyConsumedKwh are required"
        });
    }

    if (
        typeof energyConsumedKwh !== "number" ||
        !Number.isFinite(energyConsumedKwh) ||
        energyConsumedKwh <= 0
    ) {
        return res.status(400).json({
            error: "energyConsumedKwh must be a positive number"
        });
    }

    const session = sessions.find(s => s.sessionId === sessionId);

    if (!session) {
        return res.status(404).json({
            error: "Charging session not found"
        });
    }

    if (session.status !== "ACTIVE") {
        return res.status(409).json({
            error: "Charging session is not active"
        });
    }

    const reservation = reservations.find(
        r => r.reservationId === session.reservationId
    );

    const station = stations.find(s => s.id === session.stationId);

    if (!reservation || !station) {
        return res.status(500).json({
            error: "Associated reservation or station not found"
        });
    }

    const totalCost = Number(
        (energyConsumedKwh * session.pricePerKwh).toFixed(2)
    );

    session.endTime = new Date().toISOString();
    session.energyConsumedKwh = energyConsumedKwh;
    session.totalCost = totalCost;
    session.status = "COMPLETED";

    reservation.status = "COMPLETED";
    station.availableSlots++;

    res.json({
        message: "Charging session completed successfully",
        session
    });
});

// ==========================================
// 8. GET ALL CHARGING SESSIONS
// ==========================================

app.get("/api/sessions", (req, res) => {
    res.json({
        totalSessions: sessions.length,
        sessions
    });
});

// ==========================================
// 9. GET SESSION BY ID
// ==========================================

app.get("/api/sessions/:id", (req, res) => {
    const session = sessions.find(s => s.sessionId === req.params.id);

    if (!session) {
        return res.status(404).json({
            error: "Charging session not found"
        });
    }

    res.json(session);
});

// ==========================================
// START BACKEND SERVER
// ==========================================

app.listen(PORT, () => {
    console.log(
        `ChargePilot backend running at http://localhost:${PORT}`
    );

    console.log(
        "Test reset endpoint:",
        process.env.ENABLE_TEST_UTILS === "true" ? "ENABLED" : "DISABLED"
    );
});
