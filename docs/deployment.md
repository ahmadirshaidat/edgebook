# Private deployment

## Local development

Use Node 24+, run `npm ci`, `npm run setup`, then `npm start`. The server binds to `127.0.0.1` by default. `.env` contains only the workspace password hash and app configuration; never commit it. Browser API requests must come from the exact `APP_ORIGIN` (including scheme and port).

## Docker behind HTTPS

1. Run setup locally with the exact public HTTPS origin, e.g. `https://journal.example.com`. The domain is an example, not an existing deployment.
2. Run `docker compose up -d --build`. The persistent `edgebook-data` volume stores SQLite. The host port binds to localhost; put a trusted reverse proxy with a valid TLS certificate in front of port 3000.
3. Configure the proxy to route the entire origin, including `/api/*`, to the same backend. Do not enable response caching. Keep external access limited to HTTPS.
4. Test owner sign-in, Accounts, a bridge sync and a fresh phone session. Never set a public site to static-only mode and expect the broker endpoints to work.

For a managed container host set `HOST=0.0.0.0`, its assigned `PORT`, `APP_ORIGIN=https://your-real-origin` and `OWNER_PASSWORD_HASH` from local setup. Mount persistent storage at `/data` and set `DATA_DIR=/data`. Inject these values as hosting secrets, not Docker build arguments or committed files. No paid host or connector is required by the source itself; hosting is your choice.

## Backups

- Settings → Download workspace backup includes local journal data and screenshots. Test restoration in a separate browser before relying on it.
- Stop the container/server before copying SQLite files or use SQLite's consistent online backup tools. Back up the entire data directory to private encrypted storage.
- Browser storage can be cleared by the OS or user. Installing the PWA does not provide automatic cloud backup.
- Sign-out invalidates the server session but does not erase local journal data. Use your own device; use Settings → reset after taking a backup when handing a device to someone else.

## Updating and recovery

Replace the app code and restart the server. The network-only service worker does not cache old private pages. Existing SQLite tables are created if absent; schema migration tooling is not yet implemented. Back up before upgrading. A forgotten workspace password can be replaced locally by generating a new scrypt hash and updating the server secret; stop the server and delete existing sessions as part of the reset. No public password reset endpoint exists.

This is a single-owner application. There is no multi-user authorization system, SSO, hosted uptime guarantee or encrypted database-at-rest layer. Use host disk encryption and restrict filesystem access.
