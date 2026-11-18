import process from 'node:process';
import { dockerCompose } from './db-compose.mjs';

const action = process.argv[2];

const commands = {
    up: ['up', '-d'],
    down: ['down'],
    logs: ['logs', '-f', 'db'],
};

const args = commands[action];

if (!args) {
    console.error('Использование: node scripts/db.mjs up|down|logs');
    process.exit(1);
}

const result = dockerCompose(args, { stdio: 'inherit' });
process.exit(result.status ?? 1);
