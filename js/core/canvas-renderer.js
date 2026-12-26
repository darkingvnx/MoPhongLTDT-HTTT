/**
 * HTML5 Canvas 2D renderer for GraphCanvasEngine: draws nodes, curved directed/undirected edges,
 * dashed overlay edges, weights, badges, custom node groups, and Start/End role pills.
 */

export const NODE_R = 22;

const NODE_STYLES = {
  default: ['#162030', '#64748b', '#e2e8f0', null], active: ['#451a03', '#f59e0b', '#fef3c7', 'rgba(245,158,11,0.38)'],
  visited: ['#064e3b', '#34d399', '#d1fae5', 'rgba(52,211,153,0.28)'], frontier: ['#0c4a6e', '#38bdf8', '#e0f2fe', 'rgba(56,189,248,0.32)'],
  rejected: ['#4c0519', '#fb7185', '#ffe4e6', 'rgba(251,113,133,0.32)'], highlight: ['#312e81', '#818cf8', '#e0e7ff', 'rgba(129,140,248,0.32)'],
  groupA: ['#0c4a6e', '#38bdf8', '#e0f2fe', null], groupB: ['#4c1d95', '#c084fc', '#f3e8ff', null],
  comp0: ['#0c4a6e', '#38bdf8', '#e0f2fe', 'rgba(56,189,248,0.22)'], comp1: ['#064e3b', '#34d399', '#d1fae5', 'rgba(52,211,153,0.22)'],
  comp2: ['#451a03', '#fbbf24', '#fef3c7', 'rgba(251,191,36,0.22)'], comp3: ['#4c1d95', '#c084fc', '#f3e8ff', 'rgba(192,132,252,0.22)'],
  comp4: ['#4c0519', '#fb7185', '#ffe4e6', 'rgba(251,113,133,0.22)'], comp5: ['#134e4a', '#2dd4bf', '#ccfbf1', 'rgba(45,212,191,0.22)'],
};

const EDGE_STYLES = {
  default: ['#475569', 2, '#111827', '#cbd5e1'], active: ['#f59e0b', 3.2, '#451a03', '#fde68a'],
  accepted: ['#34d399', 3.2, '#064e3b', '#a7f3d0'], rejected: ['#fb7185', 2.6, '#4c0519', '#fecdd3'],
  highlight: ['#38bdf8', 3, '#0c4a6e', '#bae6fd'], comp0: ['#38bdf8', 2.6, '#0c4a6e', '#bae6fd'],
  comp1: ['#34d399', 2.6, '#064e3b', '#a7f3d0'], comp2: ['#fbbf24', 2.6, '#451a03', '#fde68a'],
  comp3: ['#c084fc', 2.6, '#4c1d95', '#f3e8ff'], comp4: ['#fb7185', 2.6, '#4c0519', '#fecdd3'],
  comp5: ['#2dd4bf', 2.6, '#134e4a', '#ccfbf1'],
};

export function renderGraphCanvas(eng) {
  const ctx = eng.ctx;
  ctx.clearRect(0, 0, eng.width, eng.height);
  for (const edge of eng.edges) drawEdge(ctx, eng, edge);
  for (const ov of eng.overlayEdges) drawOverlayEdge(ctx, eng, ov);
  if (eng.edgeDraft) {
    ctx.save(); ctx.beginPath(); ctx.setLineDash([6, 5]);
    ctx.moveTo(eng.edgeDraft.fromNode.x, eng.edgeDraft.fromNode.y);
    ctx.lineTo(eng.edgeDraft.x, eng.edgeDraft.y);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  }
  for (const node of eng.nodes) drawNode(ctx, eng, node);
}

function drawOverlayEdge(ctx, eng, ov) {
  const a = eng.nodes.find((n) => n.id === ov.from), b = eng.nodes.find((n) => n.id === ov.to);
  if (!a || !b) return;
  const color = ov.color || '#34d399';
  ctx.save(); ctx.beginPath(); ctx.setLineDash([8, 6]); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = color; ctx.lineWidth = 2.8; ctx.stroke(); ctx.setLineDash([]);
  if (ov.label) {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    ctx.font = '600 10px "JetBrains Mono", monospace';
    const w = Math.max(30, ctx.measureText(ov.label).width + 12);
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = color; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(mx - w / 2, my - 10, w, 20, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ov.label, mx, my + 0.5);
  }
  ctx.restore();
}

function drawEdge(ctx, eng, edge) {
  const g = eng._edgeGeom(edge); if (!g) return;
  const [stroke, width, labelBg, labelText] = EDGE_STYLES[edge.state] || EDGE_STYLES.default;
  const sel = eng.selected?.type === 'edge' && eng.selected.id === edge.id;
  const hov = eng.hovered?.type === 'edge' && eng.hovered.id === edge.id;
  ctx.save();
  ctx.beginPath(); ctx.moveTo(g.a.x, g.a.y); ctx.quadraticCurveTo(g.cx, g.cy, g.b.x, g.b.y);
  ctx.strokeStyle = sel ? '#38bdf8' : hov ? '#94a3b8' : stroke;
  ctx.lineWidth = sel ? Math.max(width, 3) : width; ctx.stroke();
  if (eng.directed) {
    const ang = Math.atan2(g.b.y - g.cy, g.b.x - g.cx);
    const tx = g.b.x - Math.cos(ang) * (NODE_R + 3), ty = g.b.y - Math.sin(ang) * (NODE_R + 3);
    ctx.beginPath(); ctx.moveTo(tx, ty);
    ctx.lineTo(tx - 10 * Math.cos(ang - 0.42), ty - 10 * Math.sin(ang - 0.42));
    ctx.lineTo(tx - 10 * Math.cos(ang + 0.42), ty - 10 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fillStyle = sel ? '#38bdf8' : stroke; ctx.fill();
  }
  const lbl = edge.labelOverride ?? (eng.weighted ? String(edge.weight) : null);
  if (lbl !== null) {
    ctx.font = '600 11px "JetBrains Mono", monospace';
    const w = Math.max(22, ctx.measureText(lbl).width + 12);
    ctx.fillStyle = labelBg; ctx.strokeStyle = sel ? '#38bdf8' : stroke; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(g.mx - w / 2, g.my - 10, w, 20, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = labelText; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lbl, g.mx, g.my + 0.5);
  }
  ctx.restore();
}

function drawNode(ctx, eng, node) {
  const styleKey = node.state !== 'default' ? node.state : (node.group && NODE_STYLES[node.group] ? node.group : 'default');
  const [fill, stroke, text, glow] = NODE_STYLES[styleKey] || NODE_STYLES.default;
  const sel = eng.selected?.type === 'node' && eng.selected.id === node.id;
  const pend = eng.pendingEdgeFrom?.id === node.id;
  const hov = eng.hovered?.type === 'node' && eng.hovered.id === node.id;
  ctx.save();
  if (glow || sel || pend) {
    ctx.beginPath(); ctx.arc(node.x, node.y, NODE_R + 6, 0, Math.PI * 2);
    ctx.fillStyle = pend ? 'rgba(56,189,248,0.28)' : glow || 'rgba(56,189,248,0.22)'; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(node.x, node.y, NODE_R, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = sel || pend ? 3 : hov ? 2.6 : 2; ctx.strokeStyle = sel || pend ? '#38bdf8' : stroke; ctx.stroke();
  ctx.font = '600 13px "Be Vietnam Pro", sans-serif';
  ctx.fillStyle = text; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(node.label, node.x, node.y + 0.5);
  if (node.badge !== null && node.badge !== undefined) {
    const txt = String(node.badge); ctx.font = '600 10px "JetBrains Mono", monospace';
    const bw = Math.max(24, ctx.measureText(txt).width + 10);
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(node.x - bw / 2, node.y - NODE_R - 21, bw, 16, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#bae6fd'; ctx.fillText(txt, node.x, node.y - NODE_R - 12.5);
  }
  const roleTag = eng.startNodeId === node.id ? ['START', '#34d399', '#064e3b'] : eng.endNodeId === node.id ? ['END', '#c084fc', '#4c1d95'] : null;
  if (roleTag) {
    ctx.font = '700 9px "JetBrains Mono", monospace'; const rw = 36;
    ctx.fillStyle = roleTag[2]; ctx.strokeStyle = roleTag[1]; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(node.x - rw / 2, node.y + NODE_R + 4, rw, 14, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = roleTag[1]; ctx.fillText(roleTag[0], node.x, node.y + NODE_R + 11.5);
  }
  ctx.restore();
}
