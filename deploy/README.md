# Deploying Bachelor Dhaka

| Part | Where | How it updates |
| --- | --- | --- |
| API, Postgres + PostGIS, Redis | Your server, in Docker | GitHub Actions, after CI passes on `main` |
| HTTPS for the API | Caddy on the same server | Certificates issue and renew themselves |
| Website (`web/`) | Vercel | Vercel's GitHub integration: `main` → production, pull requests → preview links |

## How a change reaches production

1. Push a branch and open a pull request. **CI** (`.github/workflows/ci.yml`) lints, typechecks, tests and builds both apps and checks the Docker image builds. Vercel comments a preview link.
2. Merge to `main`. Vercel deploys the site. CI runs again on `main`. When it passes, **Deploy API** (`.github/workflows/deploy-api.yml`):
   - builds the API image and pushes it to `ghcr.io/razuahmedjoy/bachelor-point-api` (tagged with the commit and `latest`);
   - copies this folder to `~/bachelor-point` on the server and runs `release.sh`: it pulls the image, runs migrations, makes sure the admin account exists, swaps the API container, and waits for `/ready`;
   - if the new API doesn't become ready, `release.sh` puts the previous image back and the job fails.
3. To redeploy without a code change, run **Deploy API** from the Actions tab.

Deploys stay off until the `API_URL` variable below is set.

Recommended: in GitHub → Settings → Branches, protect `main` so it needs a pull request and green CI checks.

## One-time server setup

On the server (Ubuntu or Debian), as the deploy user:

```bash
# Docker with the compose plugin
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker "$USER"   # log out and back in afterwards

# App folder and its secrets
mkdir -p ~/bachelor-point && cd ~/bachelor-point
# copy deploy/.env.example here as .env, fill it in, then:
chmod 600 .env

# Firewall: SSH and web only
sudo ufw allow OpenSSH && sudo ufw allow 80,443/tcp && sudo ufw allow 443/udp && sudo ufw enable
```

Point the API's domain (e.g. `api.yourdomain.com`) at the server with a DNS **A record** before the first deploy, so Caddy can get a certificate. Without a domain, `api.<ip-with-dashes>.sslip.io` (e.g. `api.203-0-113-7.sslip.io`) works the same way.

Nightly database backups (kept 14 days in `~/bachelor-point/backups`):

```bash
(crontab -l 2>/dev/null; echo "30 3 * * * $HOME/bachelor-point/backup.sh >> $HOME/bachelor-point/backups/backup.log 2>&1") | crontab -
```

## GitHub settings

**Settings → Environments → `production`**:

| Kind | Name | Value |
| --- | --- | --- |
| Secret | `SSH_HOST` | server IP or hostname |
| Secret | `SSH_USER` | deploy user, e.g. `razuahmedjoy` |
| Secret | `SSH_PRIVATE_KEY` | private key of a key pair made only for deploys |
| Secret | `SSH_KNOWN_HOSTS` | output of `ssh-keyscan -p <port> <host>` |
| Secret | `SSH_PORT` | only if SSH isn't on 22 |
| Variable | `API_URL` | `https://api.yourdomain.com` |

The deploy key: `ssh-keygen -t ed25519 -f bachelor_deploy -N ""`, append `bachelor_deploy.pub` to the server user's `~/.ssh/authorized_keys`, and paste `bachelor_deploy` into `SSH_PRIVATE_KEY`.

## Vercel

Import the repository in Vercel with **Root Directory** `web` (framework: Next.js). Environment variables (Production and Preview):

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://api.yourdomain.com/v1` |
| `NEXT_PUBLIC_SITE_URL` | the site's URL, e.g. `https://bachelor-point.vercel.app` |
| `NEXT_PUBLIC_MAP_STYLE` | `dark`, `detailed` or `light` |

Add the site's URL to `CORS_ORIGINS` in the server's `.env`.

## Day to day

```bash
cd ~/bachelor-point
docker compose -f docker-compose.prod.yml --env-file .env ps          # status
docker compose -f docker-compose.prod.yml --env-file .env logs -f api # API logs
./release.sh ghcr.io/razuahmedjoy/bachelor-point-api:sha-<commit>     # roll back or forward to any build
```
