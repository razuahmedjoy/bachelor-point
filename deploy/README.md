# Deploying Bachelor Dhaka

| Part | Where | How it updates |
| --- | --- | --- |
| API | Server `160.250.95.26`, pm2 app `bachelor-api` on `127.0.0.1:4200` | GitHub Actions, after CI passes on `main` |
| HTTPS for the API | nginx site `bachelor-api` + Let's Encrypt (certbot renews it) | – |
| Database | The server's PostgreSQL 16 (+ PostGIS), database `bachelor_dhaka`, user `bachelor` | Migrations run on each release |
| Queue | Redis on `127.0.0.1:6379` (128 MB cap) | – |
| Website (`web/`) | Vercel | `main` → production, pull requests → preview links |

Public API: <https://bachelor-api.160-250-95-26.sslip.io> (`/health`, `/ready`, `/v1/...`).

## How a change reaches production

1. Push a branch and open a pull request. **CI** (`.github/workflows/ci.yml`) lints, typechecks, tests and builds both apps. Vercel comments a preview link.
2. Merge to `main`. Vercel deploys the site. CI runs again; when it passes, **Deploy API** (`.github/workflows/deploy-api.yml`):
   - compiles the API on GitHub's Ubuntu 24.04 runner (same OS as the server) and bundles it with production dependencies, so the server never builds anything;
   - uploads it and runs `release.sh` on the server: unpack into `releases/<id>/`, run migrations, make sure the admin account exists, point `current` at the new build, restart it under pm2, wait for `/ready`;
   - if the new build doesn't become ready, `current` goes back to the previous build and the job fails.
3. To redeploy without a code change, run **Deploy API** from the Actions tab.

Deploys are switched off if the `API_URL` repository variable is removed.

Recommended: in GitHub → Settings → Branches, protect `main` so it needs a pull request and green CI checks.

## On the server

```
~/apps/bachelor-point/
  shared/.env              secrets (chmod 600): database, JWT, Cloudinary, admin password
  releases/<id>/           the last 5 builds
  current -> releases/<id>
  release.sh  backup.sh  ecosystem.config.cjs   (copied from deploy/ on each release)
```

```bash
pm2 ls                                   # status
pm2 logs bachelor-api                    # logs
nano ~/apps/bachelor-point/shared/.env   # change settings, then:
pm2 restart bachelor-api --update-env

# Roll back to an earlier build
ls ~/apps/bachelor-point/releases
~/apps/bachelor-point/release.sh <id>

# Admin password for the site
grep ADMIN_ ~/apps/bachelor-point/shared/.env
```

Nightly database backups (kept 14 days in `~/apps/bachelor-point/backups`):

```bash
(crontab -l 2>/dev/null; echo "30 3 * * * $HOME/apps/bachelor-point/backup.sh >> $HOME/apps/bachelor-point/backups/backup.log 2>&1") | crontab -
```

## GitHub settings

**Settings → Environments → `production`**: secrets `SSH_HOST`, `SSH_USER`, `SSH_PRIVATE_KEY` (a key used only by GitHub Actions, listed as `github-actions@bachelor-point` in the server's `~/.ssh/authorized_keys`), `SSH_KNOWN_HOSTS`; variable `API_URL`. The repository-level `API_URL` variable turns deploys on.

## Vercel

Project root directory `web` (framework: Next.js). Environment variables for Production and Preview:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://bachelor-api.160-250-95-26.sslip.io/v1` |
| `NEXT_PUBLIC_SITE_URL` | the site's URL |
| `NEXT_PUBLIC_MAP_STYLE` | `dark`, `detailed` or `light` |

The site's URL must be in `CORS_ORIGINS` in the server's `shared/.env`.

## Using your own domain later

1. DNS: an A record for e.g. `api.yourdomain.com` → `160.250.95.26`.
2. On the server: copy `deploy/nginx/bachelor-api.conf` with `__DOMAIN__` replaced, get a certificate with `sudo certbot certonly --webroot -w /var/www/letsencrypt -d api.yourdomain.com`, then `sudo nginx -t && sudo systemctl reload nginx`.
3. Update `API_URL` in GitHub and `NEXT_PUBLIC_API_URL` in Vercel.
