
const fs = require('fs');
const path = require('path');

// ============================================
// AGENT 01: REQUIREMENT ANALYSIS AGENT
// ============================================

function analyzeRequirement(requirementText) {

    if (!requirementText || !requirementText.trim()) {
        throw new Error('Requirement text cannot be empty.');
    }

    console.log('\n====================================');
    console.log(' REQUIREMENT ANALYSIS AGENT');
    console.log('====================================');

    // Step 1: Read and clean the requirement
    const text = requirementText.trim();

    console.log('\nStep 1: Reading requirement...');

    // Step 2: Identify business keywords
    const businessRules = [];

    const rules = [
        {
            keyword: 'reservation',
            rule: 'Customer should be able to reserve a charging slot.'
        },
        {
            keyword: 'slot',
            rule: 'Charging slot availability must be validated.'
        },
        {
            keyword: 'available',
            rule: 'Only available charging stations should accept reservations.'
        },
        {
            keyword: 'start',
            rule: 'A charging session should start only after a valid reservation.'
        },
        {
            keyword: 'stop',
            rule: 'An active charging session should be stoppable.'
        },
        {
            keyword: 'energy',
            rule: 'Energy consumption must be validated before billing.'
        },
        {
            keyword: 'bill',
            rule: 'The final bill should be calculated correctly.'
        },
        {
            keyword: 'price',
            rule: 'The charging price per kWh must be considered.'
        },
        {
            keyword: 'customer',
            rule: 'Customer information must be captured.'
        }
    ];

    rules.forEach(item => {
        if (text.toLowerCase().includes(item.keyword)) {
            businessRules.push(item.rule);
        }
    });

    // Step 3: Extract requirement statements
    const statements = text
        .split(/[.!?\n]+/)
        .map(item => item.trim())
        .filter(item => item.length > 0);

    // Step 4: Identify potential risks
    const risks = [];

    if (text.toLowerCase().includes('reservation') ||
        text.toLowerCase().includes('slot')) {
        risks.push('Booking may fail if slot availability is incorrect.');
        risks.push('Duplicate reservations may occur.');
    }

    if (text.toLowerCase().includes('start') ||
        text.toLowerCase().includes('stop')) {
        risks.push('Invalid charging session transitions may occur.');
    }

    if (text.toLowerCase().includes('bill') ||
        text.toLowerCase().includes('price') ||
        text.toLowerCase().includes('energy')) {
        risks.push('Incorrect energy or price calculations may result in billing errors.');
    }

    // Step 5: Generate initial test scenarios
    const testScenarios = [];

    if (text.toLowerCase().includes('reservation')) {
        testScenarios.push({
            type: 'Positive',
            scenario: 'Verify successful reservation with valid customer and available station.'
        });

        testScenarios.push({
            type: 'Negative',
            scenario: 'Verify reservation rejection when required customer information is missing.'
        });

        testScenarios.push({
            type: 'Negative',
            scenario: 'Verify reservation rejection when no charging slots are available.'
        });
    }

    if (text.toLowerCase().includes('start')) {
        testScenarios.push({
            type: 'Positive',
            scenario: 'Verify charging session starts for a confirmed reservation.'
        });

        testScenarios.push({
            type: 'Negative',
            scenario: 'Verify duplicate session start is rejected.'
        });
    }

    if (text.toLowerCase().includes('stop')) {
        testScenarios.push({
            type: 'Positive',
            scenario: 'Verify an active charging session can be stopped successfully.'
        });
    }

    if (text.toLowerCase().includes('energy') ||
        text.toLowerCase().includes('bill')) {
        testScenarios.push({
            type: 'Boundary',
            scenario: 'Verify zero and negative energy consumption are rejected.'
        });

        testScenarios.push({
            type: 'Positive',
            scenario: 'Verify final bill using energy consumed multiplied by price per kWh.'
        });
    }

    // Step 6: Prepare analysis report
    const report = {
        agent: 'Requirement Analysis Agent',
        status: 'COMPLETED',
        analyzedAt: new Date().toISOString(),
        originalRequirement: text,
        extractedStatements: statements,
        businessRules,
        testScenarios,
        identifiedRisks: risks,
        totalBusinessRules: businessRules.length,
        totalTestScenarios: testScenarios.length,
        totalRisks: risks.length
    };

    console.log('\nStep 2: Extracted business rules:', businessRules.length);
    console.log('Step 3: Generated test scenarios:', testScenarios.length);
    console.log('Step 4: Identified risks:', risks.length);

    return report;
}

// ============================================
// SAMPLE REQUIREMENT FOR CHARGEPILOT
// ============================================

const sampleRequirement = `
Customers should be able to reserve an available EV charging slot.
The customer should start a charging session only after reservation confirmation.
The customer should be able to stop an active charging session.
The system should validate energy consumption and calculate the final bill
based on energy consumed and charging price per kWh.
`;

// ============================================
// RUN AGENT AND SAVE REPORT
// ============================================

if (require.main === module) {

    try {
        const report = analyzeRequirement(sampleRequirement);

        const outputFolder = path.join(__dirname, '../results');

        if (!fs.existsSync(outputFolder)) {
            fs.mkdirSync(outputFolder, { recursive: true });
        }

        const outputFile = path.join(
            outputFolder,
            'requirement-analysis-report.json'
        );

        fs.writeFileSync(
            outputFile,
            JSON.stringify(report, null, 2)
        );

        console.log('\n====================================');
        console.log(' REQUIREMENT ANALYSIS COMPLETED');
        console.log('====================================');

        console.log('\nBusiness Rules:');
        report.businessRules.forEach((rule, index) => {
            console.log(`${index + 1}. ${rule}`);
        });

        console.log('\nGenerated Test Scenarios:');
        report.testScenarios.forEach((scenario, index) => {
            console.log(
                `${index + 1}. [${scenario.type}] ${scenario.scenario}`
            );
        });

        console.log('\nIdentified Risks:');
        report.identifiedRisks.forEach((risk, index) => {
            console.log(`${index + 1}. ${risk}`);
        });

        console.log('\nReport saved to:', outputFile);

    } catch (error) {
        console.error('Requirement Agent Error:', error.message);
        process.exitCode = 1;
    }
}

module.exports = { analyzeRequirement };
