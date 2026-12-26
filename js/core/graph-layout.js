/**
 * Graph Auto-Layout algorithms (Circular, Grid, Force-Directed)
 * and Graph Parsers / Serializers (Edge List, Adjacency Matrix, JSON).
 */

export function applyLayout(nodes, edges, mode = 'circular', width = 800, height = 500) {
  const n = nodes.length;
  if (!n) return nodes;
  const padX = Math.min(80, width * 0.12);
  const padY = Math.min(68, height * 0.14);
  const w = Math.max(200, width - padX * 2);
  const h = Math.max(160, height - padY * 2);
  const cx = width / 2, cy = height / 2;

  if (mode === 'grid') {
    const cols = Math.ceil(Math.sqrt(n * (w / h)));
    const rows = Math.ceil(n / cols);
    return nodes.map((node, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      const x = cols === 1 ? cx : padX + (c / (cols - 1)) * w;
      const y = rows === 1 ? cy : padY + (r / (rows - 1)) * h;
      return { ...node, x: Math.round(x), y: Math.round(y) };
    });
  }

  // Circular base (also initial seed for force-directed)
  const radX = w * 0.44, radY = h * 0.44;
  const pts = nodes.map((node, i) => {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return { ...node, x: cx + radX * Math.cos(ang), y: cy + radY * Math.sin(ang) };
  });
  if (mode !== 'force' || n <= 2) {
    return pts.map((p) => ({ ...p, x: Math.round(p.x), y: Math.round(p.y) }));
  }

  // Fruchterman-Reingold Force-Directed layout (120 iterations)
  const area = w * h;
  const k = Math.sqrt(area / n) * 0.85;
  const idxMap = new Map(pts.map((p, i) => [p.id, i]));
  let temp = Math.min(w, h) * 0.18;

  for (let iter = 0; iter < 120; iter++) {
    const disp = pts.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
        let dist = Math.hypot(dx, dy) || 0.01;
        const rep = (k * k) / dist;
        const fx = (dx / dist) * rep, fy = (dy / dist) * rep;
        disp[i].x += fx; disp[i].y += fy;
        disp[j].x -= fx; disp[j].y -= fy;
      }
    }
    for (const e of edges) {
      const i = idxMap.get(e.from), j = idxMap.get(e.to);
      if (i === undefined || j === undefined || i === j) continue;
      const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
      const dist = Math.hypot(dx, dy) || 0.01;
      const att = (dist * dist) / k;
      const fx = (dx / dist) * att, fy = (dy / dist) * att;
      disp[i].x -= fx; disp[i].y -= fy;
      disp[j].x += fx; disp[j].y += fy;
    }
    for (let i = 0; i < n; i++) {
      // Gentle center gravity so disconnected components stay in frame
      disp[i].x += (cx - pts[i].x) * 0.04;
      disp[i].y += (cy - pts[i].y) * 0.04;
      const d = Math.hypot(disp[i].x, disp[i].y) || 1;
      pts[i].x = Math.max(padX, Math.min(width - padX, pts[i].x + (disp[i].x / d) * Math.min(d, temp)));
      pts[i].y = Math.max(padY, Math.min(height - padY, pts[i].y + (disp[i].y / d) * Math.min(d, temp)));
    }
    temp *= 0.96;
  }
  return pts.map((p) => ({ ...p, x: Math.round(p.x), y: Math.round(p.y) }));
}

export function parseEdgeList(text, { directed = false } = {}) {
  const nodeMap = new Map();
  const edges = [];
  const edgeSeen = new Set();
  let hasExplicitWeight = false;

  const ensureNode = (lbl) => {
    const key = String(lbl).trim();
    if (!key) return null;
    if (!nodeMap.has(key)) nodeMap.set(key, { id: key, label: key, group: 'default' });
    return key;
  };

  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.replace(/(#|\/\/).*$/, '').trim();
    if (!line) continue;
    const parts = line.split(/[\s,;]+/).filter(Boolean);
    if (parts.length === 1) {
      ensureNode(parts[0]);
    } else if (parts.length >= 2) {
      const u = ensureNode(parts[0]);
      const v = ensureNode(parts[1]);
      if (!u || !v || u === v) continue;
      let w = 1;
      if (parts.length >= 3 && Number.isFinite(Number(parts[2]))) {
        w = Number(parts[2]);
        hasExplicitWeight = true;
      }
      const ek = directed ? `${u}->${v}` : [u, v].sort().join('--');
      if (!edgeSeen.has(ek)) {
        edgeSeen.add(ek);
        edges.push({ id: `e${edges.length + 1}`, from: u, to: v, weight: w, flow: 0 });
      }
    }
  }
  return { nodes: [...nodeMap.values()], edges, weighted: hasExplicitWeight };
}

export function parseAdjacencyMatrix(text, { labelsText = '', directed = false } = {}) {
  const rows = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split(/[\s,;]+/).filter(Boolean));
  const n = rows.length;
  if (!n) return { nodes: [], edges: [], directed, weighted: false, error: 'Ma trận trống.' };
  if (rows.some((r) => r.length !== n)) {
    return { nodes: [], edges: [], directed, weighted: false, error: `Ma trận phải vuông (${n}×${n}), phát hiện hàng có số cột không khớp.` };
  }

  const customLabels = String(labelsText || '').split(/[\s,;]+/).filter(Boolean);
  const nodes = Array.from({ length: n }, (_, i) => {
    const lbl = customLabels[i] || String(i + 1);
    return { id: lbl, label: lbl, group: 'default' };
  });

  const isNoEdge = (tok) => {
    const t = tok.toLowerCase();
    return t === '0' || t === '∞' || t === 'inf' || t === 'infinity' || t === '-' || t === 'null' || t === 'x';
  };

  let isSymmetric = true;
  let hasWeighted = false;
  const parsed = rows.map((r) => r.map((tok) => (isNoEdge(tok) ? null : Number(tok))));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (parsed[i][j] !== null && !Number.isFinite(parsed[i][j])) {
        return { nodes: [], edges: [], directed, weighted: false, error: `Giá trị không hợp lệ tại (${i + 1}, ${j + 1}): "${rows[i][j]}"` };
      }
      if (i !== j && parsed[i][j] !== parsed[j][i]) isSymmetric = false;
      if (i !== j && parsed[i][j] !== null && parsed[i][j] !== 1) hasWeighted = true;
    }
  }

  const useDirected = directed || !isSymmetric;
  const edges = [];
  for (let i = 0; i < n; i++) {
    const startJ = useDirected ? 0 : i + 1;
    for (let j = startJ; j < n; j++) {
      if (i === j || parsed[i][j] === null) continue;
      edges.push({ id: `e${edges.length + 1}`, from: nodes[i].id, to: nodes[j].id, weight: parsed[i][j], flow: 0 });
    }
  }
  return { nodes, edges, directed: useDirected, weighted: hasWeighted, error: null };
}

export function exportGraphText(g) {
  const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
  const touched = new Set();
  const lines = g.edges.map((e) => {
    touched.add(e.from); touched.add(e.to);
    return g.weighted ? `${lbl.get(e.from)} ${lbl.get(e.to)} ${e.weight}` : `${lbl.get(e.from)} ${lbl.get(e.to)}`;
  });
  g.nodes.forEach((n) => { if (!touched.has(n.id)) lines.push(n.label); });
  return lines.join('\n');
}

export function exportGraphJson(g) {
  return JSON.stringify({
    directed: g.directed,
    weighted: g.weighted,
    startNodeId: g.startNodeId || null,
    endNodeId: g.endNodeId || null,
    nodes: g.nodes.map(({ id, label, x, y, group }) => ({ id, label, x: Math.round(x), y: Math.round(y), group: group || 'default' })),
    edges: g.edges.map(({ id, from, to, weight, flow }) => ({ id, from, to, weight, flow: flow || 0 })),
  }, null, 2);
}
