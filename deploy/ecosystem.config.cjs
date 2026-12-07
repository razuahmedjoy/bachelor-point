// pm2 definition for the API. release.sh starts or restarts it; `pm2 save`
// keeps it across reboots (the server's pm2-<user> service restores the list).
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const home = os.homedir();
const app = path.join(home, 'apps/bachelor-point');
// The API runs on Node 22 (installed with nvm), whatever the server's default Node is.
const versions = path.join(home, '.nvm/versions/node');
const node22 = fs
  .readdirSync(versions)
  .filter((v) => v.startsWith('v22.'))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  .pop();
if (!node22) throw new Error('Node 22 is not installed: nvm install 22');

module.exports = {
  apps: [
    {
      name: 'bachelor-api',
      cwd: path.join(app, 'current'),
      script: 'dist/main.js',
      interpreter: path.join(versions, node22, 'bin/node'),
      // .env is a link to shared/.env inside each release
      node_args: '--env-file=.env --max-old-space-size=320',
      max_memory_restart: '400M',
      kill_timeout: 10000,
      time: true,
    },
  ],
};
