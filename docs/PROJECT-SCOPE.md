# ChargePilot Project Scope

## Purpose

Demonstrate how a QA workflow can move from requirement analysis through test design, execution, defect review, quality assessment and a human-reviewed release recommendation.

## Application under test

ChargePilot is a simulated EV charging management application. It supports station discovery, slot reservation, charging session lifecycle operations and session charge calculation.

## Included quality activities

- API functional testing using the Node.js test runner.
- Browser workflow testing using Playwright.
- A focused security baseline covering selected headers, endpoint behaviour, input handling, reset endpoint exposure and authentication/persistence gaps.
- A controlled local API performance baseline.
- JSON-based reporting and sequential orchestration of six rule-based QA agents.

## Out of scope

Physical charger communication, payment processing, production identity management, production database operations, large-scale load testing, penetration testing and LLM-based agent execution/evaluation.

## Known constraints

Application state is held in memory. Restarting the backend clears reservations and sessions. The reset endpoint must only be enabled in the local test environment. The current agents use deterministic JavaScript rules and do not call an LLM.

## Release assessment

The sample evidence reports all functional API and UI automation checks passing. The security baseline also records an authentication/authorization gap, while persistence and other observations require review. The sample release recommendation is therefore NO-GO pending resolution or formal risk disposition and human QA lead approval.
