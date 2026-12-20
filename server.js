const express = require('express');
const cors = require('cors');
const path = require('path');
const placesData = require('./src/data/places.json');
const { findRoute, searchStations, data } = require('./src/router');

const app = express();
app.disable('x-powered-by');
app.use(cors());

// Station data changes rarely: let phones/CDN cache GET responses for 5 minutes.
app.use((req, res, next) => {
  if (req.method === 'GET') res.set('Cache-Control', 'public, max-age=300');
  next();
});

app.get('/', (_req, res) => res.json({ name: 'Patna Metro API', docs: '/api/health' }));

app.get('/api/health', (_req, res) => res.json({ ok: true, dataVersion: data.version }));

app.get('/api/lines', (_req, res) =>
  res.json(data.lines.map(({ id, name, color }) => ({ id, name, color }))));

// /api/stations?q=zero&operational=true
app.get('/api/stations', (req, res) => {
  const onlyOp = req.query.operational === 'true';
  res.json(searchStations(req.query.q || '', { includePlanned: !onlyOp }));
});

// /api/route?from=new_isbt&to=bhoothnath&includePlanned=false
app.get('/api/route', (req, res) => {
  const { from, to } = req.query;
  if (!from || !to) return res.status(400).json({ error: 'from and to are required' });
  const result = findRoute(from, to, { includePlanned: req.query.includePlanned === 'true' });
  if (result.error) return res.status(result.error === 'INVALID_STATION' ? 404 : 422).json(result);
  res.json(result);
});

app.get('/api/fares', (_req, res) => res.json(data.fares));

// ---- Explore Patna ----
// /api/places                 -> all places
// /api/places?category=food   -> tourist | food | shopping | parking
// /api/places?q=golghar       -> search (English / Hindi)
app.get('/api/places', (req, res) => {
  const { category, q } = req.query;
  let list = placesData.places;
  if (category) list = list.filter(p => p.category === category);
  if (q) {
    const needle = String(q).toLowerCase();
    list = list.filter(p => [p.name, p.hi, p.kind, p.kindHi].some(t => (t || '').toLowerCase().includes(needle)));
  }
  res.json(list);
});

app.get('/api/places/:id', (req, res) => {
  const place = placesData.places.find(p => p.id === req.params.id);
  if (!place) return res.status(404).json({ error: 'NOT_FOUND' });
  res.json(place);
});

// Photos (on Vercel the public/ folder is served directly; this line is for `npm start`)
app.use('/places', express.static(path.join(__dirname, 'public', 'places')));

// Unknown paths -> JSON 404 (instead of an HTML page)
app.use((_req, res) => res.status(404).json({ error: 'NOT_FOUND' }));

const PORT = process.env.PORT || 3000;
if (require.main === module) app.listen(PORT, () => console.log(`Patna Metro API on :${PORT}`));
module.exports = app;
