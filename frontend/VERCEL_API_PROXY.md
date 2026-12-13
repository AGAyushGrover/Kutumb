# Vercel API proxy

Production frontend API calls use the same-origin `/api` path. The `api/[...path].js` Vercel function forwards those calls to Render and forwards the session cookie back to the browser. This avoids relying on mobile browsers accepting a third-party Render cookie.

In the Vercel project, set `BACKEND_URL` (recommended) or `VITE_BACKEND_URL` to the Render backend's public base URL (for example, `https://your-service.onrender.com`, with no path or trailing slash). Make sure Vercel's Root Directory is `frontend`, then redeploy. Local development continues to use `VITE_BACKEND_URL` from `frontend/.env`.
