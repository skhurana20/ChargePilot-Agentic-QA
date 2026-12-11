
const fs = require('fs');
const path = require('path');

// ============================================
// AGENT 02: TEST DESIGN AGENT
// Reads Agent 01 output and creates test cases
// ============================================

function designTests(requirementReport) {

    if (!requirementReport || !Array.isArray(requirementReport.testScenarios)) {
        throw new Error('Valid requirement analysis report is required.');
    }

    console.log('\n====================================');
    console.log(' TEST DESIGN AGENT');
    console.log('====================================');

    const testCases = [];

    requirementReport.testScenarios.forEach((scenario, index) => {

        const scenarioText = scenario.scenario.toLowerCase();

        let steps = [];
        let expectedResult = '';
        let priority = 'Medium';
        let testLayer = 'API and UI';

        if (scenarioText.includes('successful reservation')) {
            steps = [
                'Open the ChargePilot customer portal.',
                'Enter a valid customer ID.',
                'Select a charging station with available slots.',
                'Click Reserve charging slot.',
                'Verify the reservation response.'
            ];
            expectedResult = 'Reservation is created with CONFIRMED status and a reservation ID.';
            priority = 'High';
        }

        else if (
    scenarioText.includes('missing customer') ||
    scenarioText.includes('required customer information')
) {
            steps = [
                'Open the reservation form.',
                'Leave the customer ID empty.',
                'Select an available charging station.',
                'Submit the reservation.'
            ];
            expectedResult = 'Reservation is rejected with HTTP 400 and the message: userId and stationId are required.';
            priority = 'High';
            testLayer = 'API and UI';
        }

        else if (scenarioText.includes('no charging slots')) {
            steps = [
                'Select a charging station with zero available slots.',
                'Submit a reservation request.',
                'Inspect the application response.'
            ];
            expectedResult = 'Reservation is rejected with HTTP 409 and no reservation is created.';
            priority = 'High';
        }

        else if (scenarioText.includes('session starts')) {
            steps = [
                'Create a valid charging reservation.',
                'Use the reservation ID to start a session.',
                'Inspect the session response.'
            ];
            expectedResult = 'Charging session is created with ACTIVE status.';
            priority = 'High';
        }

        else if (scenarioText.includes('duplicate session start')) {
            steps = [
                'Create a valid reservation.',
                'Start a charging session.',
                'Attempt to start another session using the same reservation.'
            ];
            expectedResult = 'Second session start is rejected with HTTP 409.';
            priority = 'High';
        }

        else if (scenarioText.includes('session can be stopped')) {
            steps = [
                'Create a valid reservation.',
                'Start a charging session.',
                'Submit a valid positive energy consumption value.',
                'Stop the charging session.'
            ];
            expectedResult = 'Session status changes to COMPLETED and the final bill is calculated.';
            priority = 'High';
        }

        else if (scenarioText.includes('zero and negative')) {
            steps = [
                'Create a valid reservation.',
                'Start a charging session.',
                'Submit zero energy consumption.',
                'Repeat with negative energy consumption.'
            ];
            expectedResult = 'Both invalid energy values are rejected with HTTP 400.';
            priority = 'High';
        }

        else if (scenarioText.includes('final bill')) {
            steps = [
                'Create a reservation at a station with a known price per kWh.',
                'Start a charging session.',
                'Submit 25 kWh as energy consumed.',
                'Stop the session and inspect the bill.'
            ];
            expectedResult = 'Total bill equals energy consumed multiplied by price per kWh. For ST002: 25 × ₹16 = ₹400.';
            priority = 'High';
        }

        else {
            steps = [
                'Review the requirement.',
                'Prepare the relevant test data.',
                'Execute the scenario.',
                'Compare actual and expected results.'
            ];
            expectedResult = 'Application behaviour matches the requirement.';
        }

        testCases.push({
            testCaseId: `CP-TC-${String(index + 1).padStart(3, '0')}`,
            title: scenario.scenario,
            testType: scenario.type,
            priority,
            testLayer,
            preconditions: [
                'ChargePilot backend is running.',
                'Customer portal is accessible.',
                'Required test data is available.'
            ],
            testSteps: steps,
            expectedResult,
            sourceAgent: 'Requirement Analysis Agent'
        });
    });

    const summary = {
        totalTestCases: testCases.length,
        highPriority: testCases.filter(tc => tc.priority === 'High').length,
        mediumPriority: testCases.filter(tc => tc.priority === 'Medium').length,
        positive: testCases.filter(tc => tc.testType === 'Positive').length,
        negative: testCases.filter(tc => tc.testType === 'Negative').length,
        boundary: testCases.filter(tc => tc.testType === 'Boundary').length
    };

    return {
        agent: 'Test Design Agent',
        status: 'COMPLETED',
        generatedAt: new Date().toISOString(),
        sourceReport: 'requirement-analysis-report.json',
        summary,
        testCases
    };
}

// ============================================
// READ INPUT AND SAVE OUTPUT
// ============================================

if (require.main === module) {

    try {
        const resultsFolder = path.join(__dirname, '../results');

        const inputFile = path.join(
            resultsFolder,
            'requirement-analysis-report.json'
        );

        if (!fs.existsSync(inputFile)) {
            throw new Error('Requirement analysis report not found. Run Agent 01 first.');
        }

        console.log('\nReading Agent 01 report...');

        const requirementReport = JSON.parse(
            fs.readFileSync(inputFile, 'utf8')
        );

        console.log('Creating detailed test cases...');

        const report = designTests(requirementReport);

        const outputFile = path.join(
            resultsFolder,
            'test-design-report.json'
        );

        fs.writeFileSync(
            outputFile,
            JSON.stringify(report, null, 2)
        );

        console.log('\n====================================');
        console.log(' TEST DESIGN COMPLETED');
        console.log('====================================');

        console.log('\nTotal test cases:', report.summary.totalTestCases);
        console.log('High priority:', report.summary.highPriority);
        console.log('Medium priority:', report.summary.mediumPriority);
        console.log('Positive:', report.summary.positive);
        console.log('Negative:', report.summary.negative);
        console.log('Boundary:', report.summary.boundary);

        console.log('\nGenerated test cases:');

        report.testCases.forEach(tc => {
            console.log(`\n${tc.testCaseId} - ${tc.title}`);
            console.log(`Type: ${tc.testType} | Priority: ${tc.priority}`);
            console.log(`Expected: ${tc.expectedResult}`);
        });

        console.log('\nReport saved to:', outputFile);

    } catch (error) {
        console.error('\nTest Design Agent Error:', error.message);
        process.exitCode = 1;
    }
}

module.exports = { designTests };
