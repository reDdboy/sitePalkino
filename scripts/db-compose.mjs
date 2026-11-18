import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const envFile = path.join(root, '.env.docker');
const composeFile = path.join(root, 'docker-compose.db.yml');

export function dockerCompose(args, options = {}) {
    const base = ['compose'];

    if (existsSync(envFile)) {
        base.push('--env-file', envFile);
    }

    base.push('-f', composeFile);

    return spawnSync('docker', [...base, ...args], {
        cwd: root,
        ...options,
    });
}

export { root };
