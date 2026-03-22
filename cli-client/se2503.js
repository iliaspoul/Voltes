#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const packageJson = require('./package.json');

// --- Command Configuration ---
const COMMANDS = {
    healthcheck: {
        file: './commands/healthcheck',
        description: 'Performs a health check of the API',
        usage: 'healthcheck',
        options: []
    },
    resetpoints: {
        file: './commands/resetpoints',
        description: 'Initialises the database using the default data',
        usage: 'resetpoints',
        options: []
    },
    addpoints: {
        file: './commands/addpoints',
        description: 'Import points from CSV file',
        usage: 'addpoints --source <filepath>',
        options: [
            { flag: '--source', required: true, help: 'Path to CSV file' }
        ]
    },
    points: {
        file: './commands/points',
        description: 'List charging points',
        usage: 'points --status [available, charging, reserved, malfunction, offline] --format [json, csv]',
        options: [
            { flag: '--status', required: false, help: 'Filter by status' },
            { flag: '--format', required: false, help: 'Output format (json/csv)' }
        ],
        defaultFormat: 'csv'
    },
    point: {
        file: './commands/point',
        description: 'Get charging point details',
        usage: 'point --id <charger_id>',
        options: [
            { flag: '--id', required: true, help: 'Point ID' }
        ]
    },
    reserve: {
        file: './commands/reserve',
        description: 'Reserve a charging point',
        usage: 'reserve --id <charger_id> --minutes <minutes>',
        options: [
            { flag: '--id', required: true, help: 'Point ID' },
            { flag: '--minutes', required: false, help: 'Duration in minutes' }
        ]
    },
    updpoint: {
        file: './commands/updpoint',
        description: 'Update charging point',
        usage: 'updpoint --id <charger_id> --status [available, charging, reserved, malfunction, offline] --price <price>',
        options: [
            { flag: '--id', required: true, help: 'Point ID' },
            { flag: '--status', required: false, help: 'New status' },
            { flag: '--price', required: false, help: 'New price' }
        ]
    },
    newsession: {
        file: './commands/newsession',
        description: 'Start a new charging session',
        usage: 'newsession --id <charger_id> --starttime [YYYY-MM-DD hh:mm:ss] --endtime [YYYY-MM-DD hh:mm:ss] --startsoc <battery_percentage> --endsoc <battery_percentage> --totalkwh <total_kwh> --kwhprice <kwh_price> --amount <total_amount>',
        options: [
            { flag: '--id', required: true, help: 'Point ID' },
            { flag: '--starttime', required: true, help: 'Start Time' },
            { flag: '--endtime', required: true, help: 'End Time' },
            { flag: '--startsoc', required: true, help: 'Start SOC' },
            { flag: '--endsoc', required: true, help: 'End SOC' },
            { flag: '--totalkwh', required: true, help: 'Total kWh' },
            { flag: '--kwhprice', required: true, help: 'Price per kWh' },
            { flag: '--amount', required: true, help: 'Total Amount' }
        ]
    },
    sessions: {
        file: './commands/sessions',
        description: 'Get sessions for a point',
        usage: 'sessions --id <session_id> --from [YYYYMMDD] --to [YYYYMMDD] --format [json, csv]',
        options: [
            { flag: '--id', required: true, help: 'Point ID' },
            { flag: '--from', required: true, help: 'From date (YYYYMMDD)' },
            { flag: '--to', required: true, help: 'To date (YYYYMMDD)' },
            { flag: '--format', required: false, help: 'Output format (json/csv)' }
        ],
        defaultFormat: 'csv'
    },
    pointstatus: {
        file: './commands/pointstatus',
        description: 'Get status of a point in a period',
        usage: 'pointstatus --id <charger_id> --from [YYYYMMDD] --to [YYYYMMDD] --format [json, csv]',
        options: [
            { flag: '--id', required: true, help: 'Charger ID' },
            { flag: '--from', required: true, help: 'From date (YYYYMMDD)' },
            { flag: '--to', required: true, help: 'To date (YYYYMMDD)' },
            { flag: '--format', required: false, help: 'Output format (json/csv)' }
        ],
        defaultFormat: 'csv'
    }
};

// --- Helper Functions ---

function showGeneralHelp() {
    console.log(`Usage: se2503 scope --option1 param1 --option2 param2 ...\n`);
    console.log(`Scopes:`);
    for (const [name, config] of Object.entries(COMMANDS)) {
        console.log(`${config.usage + "\n" + config.description + "\n"}`);
    }
}

function showCommandHelp(commandName) {
    const config = COMMANDS[commandName];
    if (!config) return;

    // Build the "Correct syntax" line logic from scratch
    // Gather required flags for usage
    const required = config.options.filter(o => o.required);
    const optional = config.options.filter(o => !o.required);

    let syntax = `Correct syntax: se2503 ${commandName}`;
    if (required.length > 0) {
        syntax += ' ' + required.map(o => o.flag + ' <' + o.flag.replace('--', '') + '>').join(' ');
    }
    // Also append optional flags to syntax if they exist (to match user request "Correct syntax: ... [all options]")
    if (optional.length > 0) {
        syntax += ' ' + optional.map(o => o.flag + ' <' + o.flag.replace('--', '') + '>').join(' ');
    }

    console.log(syntax);

    if (optional.length > 0) {
        console.log(`Optional: ${optional.map(o => o.flag + ' <' + o.flag.replace('--', '') + '>').join(' ')}`);
    }
}

function parseArgs(args) {
    const options = {};
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg.startsWith('--')) {
            const key = arg.replace('--', '');
            // Check if next arg is value or another flag
            const nextArg = args[i + 1];
            if (nextArg && !nextArg.startsWith('--')) {
                options[key] = nextArg;
                i++; // Skip value
            } else {
                options[key] = true; // Boolean flag
            }
        }
    }
    return options;
}

// --- Main Execution ---

const args = process.argv.slice(2);
const commandName = args[0];

if (!commandName || commandName === '--help' || commandName === '-h') {
    showGeneralHelp();
    process.exit(0);
}

const config = COMMANDS[commandName];

if (!config) {
    console.error(`Invalid command: ${commandName}`);
    showGeneralHelp();
    process.exit(1);
}

if (args.includes('--help') || args.includes('-h')) {
    showCommandHelp(commandName);
    process.exit(0);
}

const parsedOptions = parseArgs(args.slice(1));

// Set default format if not provided
if (!parsedOptions.format) {
    parsedOptions.format = config.defaultFormat || 'json';
}

// Validation
const missing = [];
for (const opt of config.options) {
    const key = opt.flag.replace('--', '');
    if (opt.required && !parsedOptions[key]) {
        missing.push(opt.flag);
    }
}

if (missing.length > 0) {
    // console.error(`Missing required options: ${missing.join(', ')}`);
    showCommandHelp(commandName);
    process.exit(1);
}

// Execute Command
try {
    const commandFn = require(config.file);
    commandFn(parsedOptions);
} catch (err) {
    console.error(`Failed to execute command ${commandName}:`, err);
    process.exit(1);
}
