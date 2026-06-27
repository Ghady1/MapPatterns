# Deploy the MapPatterns backend on Render

The frontend can stay on Firebase Hosting. The Python/FastAPI backend should run as a Render Web Service.

## What is already prepared

- `render.yaml` defines a Render Blueprint for the backend.
- The backend binds to Render's `$PORT`.
- `/health` is available for Render health checks.
- Generated map/session files can be stored on a Render disk at `/var/data`.
- CORS origins are configurable with `MAP_PATTERNS_CORS_ORIGINS`.

## Recommended Render setup

Use the `starter` plan with a 1GB persistent disk. The app writes uploaded and generated image files to local storage so users can preview and download results. Render's free web services cannot attach persistent disks, so the free plan can lose generated files after restarts or deploys.

## Deploy with the Blueprint

1. Push this repository to GitHub.
2. Go to [Render](https://dashboard.render.com/).
3. Click **New +**.
4. Choose **Blueprint**.
5. Connect/select your GitHub repository.
6. Render should detect `render.yaml` at the repo root.
7. Confirm the service:
   - Name: `mappatterns-api`
   - Runtime: `Python`
   - Root Directory: `backend`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Health Check Path: `/health`
   - Disk: `mappatterns-sessions`, mounted at `/var/data`, size `1GB`
8. Click **Apply** or **Create Blueprint**.
9. Wait for the deploy to finish.
10. Open the service URL, then visit:
    - `https://YOUR-SERVICE.onrender.com/health`
11. You should see:
    ```json
    {"status":"ok"}
    ```

## Manual Render setup

If you do not use the Blueprint:

1. Render Dashboard -> **New +** -> **Web Service**.
2. Connect your GitHub repository.
3. Set:
   - Root Directory: `backend`
   - Runtime: `Python 3`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Choose at least the `Starter` plan if you want persistent generated files.
5. Under **Advanced**, add a disk:
   - Name: `mappatterns-sessions`
   - Mount Path: `/var/data`
   - Size: `1GB`
6. Add environment variables:
   - `PYTHON_VERSION=3.11.9`
   - `MAP_PATTERNS_STATIC_DIR=/var/data`
   - `MAP_PATTERNS_CORS_ORIGINS=https://YOUR-FIREBASE-SITE.web.app,https://YOUR-FIREBASE-SITE.firebaseapp.com`
7. Deploy.

## Connect Firebase frontend to Render

Because this is a static Next export, `NEXT_PUBLIC_API_URL` is baked into the frontend at build time.

1. Copy your Render backend URL, for example:
   - `https://mappatterns-api.onrender.com`
2. In the frontend project root, create or update `.env.local`:
   ```bash
   NEXT_PUBLIC_API_URL=https://mappatterns-api.onrender.com
   ```
3. Rebuild the static frontend:
   ```bash
   npm run build
   ```
4. Redeploy to Firebase:
   ```bash
   firebase deploy
   ```
5. Test the live Firebase site by uploading a small PNG/JPG map.

## CORS

For development, `MAP_PATTERNS_CORS_ORIGINS=*` is convenient.

For production, set it to your Firebase domains:

```bash
MAP_PATTERNS_CORS_ORIGINS=https://YOUR-FIREBASE-SITE.web.app,https://YOUR-FIREBASE-SITE.firebaseapp.com
```

## Free-plan alternative

You can change `plan: starter` to `plan: free` and remove the `disk:` block from `render.yaml`, but generated files will not be persistent across restarts/deploys. That can break old preview/download links after the service restarts.
