# ChargePilot

## Project Overview
ChargePilot is a simulated EV charging management application developed for a Agentic QA Workflow challenge. It demonstrates an end-to-end quality engineering workflow for an EV charging business.

## Application Workflow
The application supports:
- Viewing available charging stations.
- Checking connector types and charging slot availability.
- Reserving charging slots.
- Starting and stopping charging sessions.
- Calculating energy consumption charges.

## Technology Stack
- Backend: Node.js and Express.
- Frontend: HTML, CSS and JavaScript.
- API testing: Node.js built-in test runner.
- UI automation: Playwright.
- Performance assessment: Node.js-based API baseline.
- Reporting: JSON reports and a QA dashboard.

## Six-Agent QA Architecture
The master orchestrator coordinates six sequential agents:

1. Requirement Analysis – identifies business rules, scenarios and risks.
2. Test Design – generates positive, negative and boundary test cases.
3. Test Execution – coordinates API and UI automation.
4. Defect Analysis – analyses execution failures and findings.
5. Quality Intelligence – consolidates functional, performance and security results.
6. Release Decision – evaluates quality evidence and outstanding release conditions.

## Important Project Commands

Start the backend:
`npm start`

Run API tests:
`npm run test:api`

Run UI tests:
`npm run test:ui`

Run performance assessment:
`npm run test:performance`

Run security assessment:
`npm run test:security`

Run the complete six-agent workflow:
`npm run workflow`

## Validation Considerations
- Verify the backend is running before executing the workflow.
- Enable test utilities when test data reset is required.
- Review generated reports in the results directory.
- Do not treat functional test success as automatic production approval.
- Review security findings and outstanding conditions before making release recommendations.

## Project Limitations
- The six agents use deterministic, rule-based JavaScript logic.
- The implementation does not currently integrate an LLM-based agent.
- Application data is maintained in memory.
- Production authentication, authorization and persistent storage require further implementation.

## Documentation Note
This file is supplementary project context prepared for the submission documentation. It describes the existing application and its architecture; it is not evidence of a previously configured AI instruction environment.