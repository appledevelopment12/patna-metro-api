# Patna Metro API

## Run
    npm install
    npm start          # http://localhost:3000
    npm test

## Endpoints
| Endpoint | Purpose |
|---|---|
| GET /api/health | health check |
| GET /api/lines | line list + colors |
| GET /api/stations?q=zero&operational=true | station search (English/Hindi) |
| GET /api/route?from=new_isbt&to=bhoothnath | route, time, fare, line changes |
| GET /api/route?...&includePlanned=true | include under-construction stations |
| GET /api/fares | fare slabs |
| GET /api/places?category=tourist | Explore Patna places (tourist / food / shopping / parking) |
| GET /api/places/golghar | one place |
| GET /places/banner_golghar.png | place photo |

## Update data
Places: edit `src/data/places.json`; replace photos in `public/places/` with your own (same file names).

Edit `src/data/metro.json` only (stations, status, km, minutes, fares).
When a station opens: change its `status` to `operational`.
NOTE: km / minutes / fares are PLACEHOLDERS - verify with PMRCL.

## Deploy (make it public)

### Option A – Vercel (recommended, free, no sleeping)
1. Push this folder to a GitHub repo.
2. vercel.com → Add New → Project → import the repo → Deploy (no settings needed; `vercel.json` is included).
3. You get `https://<project>.vercel.app` → test `https://<project>.vercel.app/api/health`.

### Option B – Render (free, sleeps when idle)
1. Push to GitHub.
2. render.com → New → Blueprint → pick the repo (`render.yaml` is included) → Apply.
3. You get `https://patna-metro-api.onrender.com`.

### Quick test from your Mac (temporary link, no deploy)
    npm start
    npx cloudflared tunnel --url http://localhost:3000   # prints a temporary https URL

### After deploying
In the iOS app, `Service/APIClient.swift` → `AppConfig.baseURL` = your https URL (both simulator and device).
