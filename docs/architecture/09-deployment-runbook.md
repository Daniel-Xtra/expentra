# 09 — Deployment runbook (staging)

Server commands run as the deploy user from the app folder:

```bash
cd /opt/expentra-staging
```

## Deploy

1. Open a pull request into `staging`, wait for CI to pass, then merge it.
2. Watch **Deploy staging** in GitHub Actions. It runs CI, builds and pushes the image, then connects to the server over SSH, updates the checkout, starts that exact image digest and calls the live and ready endpoints.
3. Check health (below). The workflow does not check the worker.

Merging deploys. The API applies pending database migrations when it starts.

## Check health

```bash
docker compose -f compose.staging.yml ps
curl -s http://127.0.0.1:3201/api/health/ready; echo
docker compose -f compose.staging.yml logs worker --tail 50
```

Healthy means:

- All 4 containers (`api`, `worker`, `postgres`, `redis`) show `healthy`.
- The response has `"status":"ok"` and every queue shows `"failed":0`.
- The worker log shows no repeating errors.

## Roll back

**This procedure is untested.** It changes the application image only. **Database migrations are not reverted**, so first confirm that the older code works with the current schema.

Pick the last good image: a `staging-<full commit sha>` tag on Docker Hub, or a digest from an earlier successful deploy. Then run one of:

```bash
IMAGE_NAME=<dockerhub-user>/expentra:staging-<full commit sha> docker compose -f compose.staging.yml up -d
IMAGE_NAME=<dockerhub-user>/expentra@sha256:<digest> docker compose -f compose.staging.yml up -d
```

Check health again. The override lasts for that command only: a later `up -d` uses `IMAGE_NAME` from `.env`, and the next deploy replaces the image. To make the rollback permanent, revert the change on `staging` through a pull request.

For a manual `up -d` without an override, `IMAGE_NAME` in `.env` must include a tag that exists, such as `:staging`. There is no `latest` tag.

Never run `docker compose down -v`: it deletes the database.

## Known failures

| Symptom | Cause and fix |
|---------|---------------|
| `pull access denied` on the server | Run `docker login` as the deploy user (no `sudo`) with a **read-only** token. |
| `insufficient scopes` on image push | The Docker Hub token in GitHub secrets needs **read and write** access. |
| Push succeeds, but the repository is not in your Docker Hub account | The image secrets point at another account. Update the username and token secrets, then **Re-run all jobs**. |
| `ufw: command not found` | Not installed on the server image. Install it, allow OpenSSH, then enable it. |
| `swapon failed: Operation not permitted` | LXC server: swap is controlled by the provider. Skip it and remove the unused swap file. |
| SSH `kex_exchange_identification: Connection closed` just after a restart | Wait a few minutes and retry. If it persists, use the provider console and check the SSH service. |
| `compose.staging.yml: no such file`, or a log count of `0` that proves nothing | The command ran outside the app folder. `cd /opt/expentra-staging` first. |
