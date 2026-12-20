const data = require('./data/metro.json');

const stationById = new Map(data.stations.map(s => [s.id, s]));
const lineById = new Map(data.lines.map(l => [l.id, l]));

function fareFor(km) {
  const slab = data.fares.find(f => km <= f.maxKm) || data.fares[data.fares.length - 1];
  return slab.price;
}

// node = "stationId@lineId"
function buildGraph(includePlanned) {
  const ok = id => includePlanned || stationById.get(id).status === 'operational';
  const g = new Map();
  const add = (a, b, edge) => {
    if (!g.has(a)) g.set(a, []);
    g.get(a).push({ to: b, ...edge });
  };
  for (const seg of data.segments) {
    if (!ok(seg.from) || !ok(seg.to)) continue;
    const a = `${seg.from}@${seg.line}`, b = `${seg.to}@${seg.line}`;
    const minutes = seg.minutes + data.dwellMinutesPerStop;
    add(a, b, { km: seg.km, minutes, change: false });
    add(b, a, { km: seg.km, minutes, change: false });
  }
  for (const st of data.stations) {
    if (!ok(st.id) || st.lines.length < 2) continue;
    for (const l1 of st.lines) for (const l2 of st.lines) {
      if (l1 !== l2) add(`${st.id}@${l1}`, `${st.id}@${l2}`,
        { km: 0, minutes: data.interchangeMinutes, change: true });
    }
  }
  return g;
}

function findRoute(fromId, toId, { includePlanned = false } = {}) {
  const from = stationById.get(fromId), to = stationById.get(toId);
  if (!from || !to) return { error: 'INVALID_STATION' };
  if (fromId === toId) return { error: 'SAME_STATION' };
  if (!includePlanned && (from.status !== 'operational' || to.status !== 'operational'))
    return { error: 'STATION_NOT_OPERATIONAL' };

  const g = buildGraph(includePlanned);
  const starts = from.lines.map(l => `${fromId}@${l}`);
  const dist = new Map(), prev = new Map(), done = new Set();
  starts.forEach(s => dist.set(s, 0));

  while (true) {
    let cur = null, best = Infinity;
    for (const [n, d] of dist) if (!done.has(n) && d < best) { best = d; cur = n; }
    if (cur === null) break;
    done.add(cur);
    for (const e of g.get(cur) || []) {
      const nd = best + e.minutes;
      if (nd < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, nd); prev.set(e.to, { node: cur, edge: e }); }
    }
  }

  let end = null, endD = Infinity;
  for (const l of to.lines) {
    const n = `${toId}@${l}`;
    if ((dist.get(n) ?? Infinity) < endD) { endD = dist.get(n); end = n; }
  }
  if (end === null) return { error: 'NO_ROUTE' };

  const nodes = [end], edges = [];
  while (prev.has(nodes[0])) { const p = prev.get(nodes[0]); nodes.unshift(p.node); edges.unshift(p.edge); }

  let km = 0, lineChanges = 0;
  edges.forEach(e => { km += e.km; if (e.change) lineChanges++; });

  // build step list (collapse interchange pseudo-steps)
  const steps = [];
  nodes.forEach((n, i) => {
    const [sid, lid] = n.split('@');
    const st = stationById.get(sid);
    const isChange = i > 0 && edges[i - 1].change;
    if (isChange) {
      steps[steps.length - 1].interchangeTo = lineById.get(lid).name;
      return;
    }
    steps.push({ stationId: sid, name: st.name, hi: st.hi, line: lid, lineName: lineById.get(lid).name, color: lineById.get(lid).color });
  });

  km = Math.round(km * 10) / 10;
  return {
    from: { id: from.id, name: from.name },
    to: { id: to.id, name: to.name },
    totalStations: steps.length - 1,
    distanceKm: km,
    estimatedMinutes: Math.round(endD),
    fare: fareFor(km),
    lineChanges,
    steps
  };
}

function searchStations(q = '', { includePlanned = true } = {}) {
  const s = q.trim().toLowerCase();
  return data.stations
    .filter(st => includePlanned || st.status === 'operational')
    .filter(st => !s || st.name.toLowerCase().includes(s) || st.hi.includes(q.trim()))
    .map(st => ({ ...st, lineNames: st.lines.map(l => lineById.get(l).name) }));
}

module.exports = { findRoute, searchStations, data };
