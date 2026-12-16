# ChargePilot — QA Automation & Release Assessment

ChargePilot is a simulated EV charging management application used to demonstrate an end-to-end quality engineering workflow. The project combines a small Express application with API, browser, security and performance checks, followed by a six-stage QA reporting and release assessment process.

## What the application does

- Lists charging stations and their connector, location, slot availability and tariff details.
- Allows a customer to reserve an available slot.
- Starts a charging session against a confirmed reservation.
- Stops a session, records energy consumption and calculates the session charge.
- Presents a QA dashboard that reads the generated reports.

## QA workflow

| Stage | Responsibility | Output |
|---|---|---|
| 01 — Requirement Analysis | Identifies business rules, scenarios and risks | `results/requirement-analysis-report.json` |
| 02 — Test Design | Produces positive, negative and boundary test cases | `results/test-design-report.json` |
| 03 — Test Execution | Runs API and browser automation suites | `results/execution-report.json` |
| 04 — Defect Analysis | Reviews execution outcomes and records findings | `results/defect-analysis-report.json` |
| 05 — Quality Intelligence | Consolidates design, execution, performance and security evidence | `results/quality-intelligence-report.json` |
| 06 — Release Decision | Produces a release recommendation and outstanding conditions | `results/release-decision-report.json` |

The master orchestrator runs these stages sequentially and writes `results/master-workflow-report.json`.

**Implementation note:** the six workflow agents currently use deterministic, rule-based JavaScript. They are not connected to an LLM and should not be described as LLM-powered or autonomous AI agents.

## Technology

- Node.js and Express
- Helmet security headers
- Playwright for browser automation
- Node.js built-in test runner for API tests
- JSON reports for QA evidence and dashboard rendering

## Prerequisites

- Node.js (18 or later recommended)
- npm
- Playwright Chromium browser

## Setup

```bash
npm install
npx playwright install chromium
```

## Run the application

Start the backend in a terminal:

```bash
npm start
```

Open the customer application at `http://localhost:3000/charging.html` and the QA dashboard at `http://localhost:3000/index.html`.

## Run tests

API tests:

```bash
npm run test:api
```

UI tests (the backend must already be running):

```bash
npm run test:ui
```

Combined API and UI tests:

```bash
npm test
```

Security baseline:

```bash
npm run test:security
```

Controlled local performance baseline:

```bash
npm run test:performance
```

## Run the six-stage workflow

The workflow uses a protected test-data reset endpoint. Start the backend with the test utility enabled in the same terminal:

**PowerShell**

```powershell
$env:ENABLE_TEST_UTILS = "true"
npm start
```

Then, in a second terminal:

```bash
npm run workflow
```

Do not enable `ENABLE_TEST_UTILS` in a public or production deployment. The reset endpoint is intended only for this local test demonstration.


## Project Outcome

The ChargePilot QA demonstration was completed successfully. All 33 functional API and UI test cases passed, all six workflow agents completed their activities, and the performance baseline recorded 41 successful requests.

The workflow generated consolidated execution, quality, security and release assessment reports, providing end-to-end visibility into the application's quality.

Security and production-readiness considerations were also evaluated and documented. Authentication, authorization and persistent storage are identified as areas requiring further implementation before production deployment.

The project demonstrates an integrated, risk-based QA workflow with evidence-driven reporting and human oversight.

## Current Demonstration Boundaries

- Reservations and charging sessions are stored in memory and are lost when the backend restarts.
- Production authentication and authorization are not implemented.
- No real charging equipment, payment provider or production database is connected.
- The performance baseline is a controlled local exercise, not a production load test or service-level assessment.
- The six workflow agents use deterministic JavaScript rules; LLM-based evaluation is not integrated or assessed.
- The release recommendation is advisory. A human QA lead must review the findings and make the final release decision.


## Repository layout

```text
agents/                 Six workflow agents and master orchestrator
app/backend/            Express API and dashboard report endpoint
app/frontend/           Customer portal and QA dashboard
docs/                   Project notes and supporting documentation
performance/            API baseline script and sample report
results/                Generated QA evidence and sample reports
tests/api/               API test suite
tests/ui/                Playwright browser tests
tests/security/          Security baseline checks
playwright.config.js     Playwright configuration
```

## Evidence freshness

The JSON files in `results/` and `performance/` are sample run evidence committed for review. Run the relevant commands to regenerate them. The dashboard displays the timestamp of the latest master workflow report.
