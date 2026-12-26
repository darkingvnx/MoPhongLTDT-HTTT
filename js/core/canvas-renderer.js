/**
 * Theme-aware HTML5 Canvas 2D renderer for GraphCanvasEngine.
 * Adapts smoothly between Carbon Graphite (Dark) and Architectural Vellum (Light).
 */

export const NODE_R = 22;

const DARK_NODES = {
  default: ['#1c1f27', '#64748b', '#f1f5f9', null], active: ['#451a03', '#f59e0b', '#fef3c7', 'rgba(245,158,11,0.34)'],
  visited: ['#042f2e', '#2dd4bf', '#ccfbf1', 'rgba(45,212,191,0.26)'], frontier: ['#172554', '#60a5fa', '#dbeafe', 'rgba(96,165,250,0.28)'],
  rejected: ['#4c0519', '#fb7185', '#ffe4e6', 'rgba(251,113,133,0.30)'], highlight: ['#1e1b4b', '#818cf8', '#e0e7ff', 'rgba(129,140,248,0.28)'],
  groupA: ['#172554', '#60a5fa', '#dbeafe', null], groupB: ['#3b0764', '#c084fc', '#f3e8ff', null],
  comp0: ['#172554', '#60a5fa', '#dbeafe', 'rgba(96,165,250,0.2)'], comp1: ['#042f2e', '#2dd4bf', '#ccfbf1', 'rgba(45,212,191,0.2)'],
  comp2: ['#451a03', '#fbbf24', '#fef3c7', 'rgba(251,191,36,0.2)'], comp3: ['#3b0764', '#c084fc', '#f3e8ff', 'rgba(192,132,252,0.2)'],
  comp4: ['#4c0519', '#fb7185', '#ffe4e6', 'rgba(251,113,133,0.2)'], comp5: ['#052e16', '#4ade80', '#dcfce7', 'rgba(74,222,128,0.2)'],
};

const LIGHT_NODES = {
  default: ['#ffffff', '#475569', '#0f172a', null], active: ['#fef3c7', '#d97706', '#78350f', 'rgba(217,119,6,0.22)'],
  visited: ['#ccfbf1', '#0f766e', '#134e4a', 'rgba(15,118,110,0.18)'], frontier: ['#dbeafe', '#1d4ed8', '#1e3a8a', 'rgba(29,78,216,0.18)'],
  rejected: ['#ffe4e6', '#be123c', '#881337', 'rgba(190,18,60,0.18)'], highlight: ['#e0e7ff', '#4338ca', '#312e81', 'rgba(67,56,202,0.18)'],
  groupA: ['#dbeafe', '#1d4ed8', '#1e3a8a', null], groupB: ['#f3e8ff', '#7e22ce', '#581c87', null],
  comp0: ['#dbeafe', '#1d4ed8', '#1e3a8a', null], comp1: ['#ccfbf1', '#0f766e', '#134e4a', null],
  comp2: ['#fef3c7', '#b45309', '#78350f', null], comp3: ['#f3e8ff', '#7e22ce', '#581c87', null],
  comp4: ['#ffe4e6', '#be123c', '#881337', null], comp5: ['#dcfce7', '#15803d', '#14532d', null],
};

const DARK_EDGES = {
  default: ['#525c70', 2, '#16181e', '#cbd5e1'], active: ['#f59e0b', 3.2, '#451a03', '#fde68a'],
  accepted: ['#2dd4bf', 3.2, '#042f2e', '#99f6e4'], rejected: ['#fb7185', 2.6, '#4c0519', '#fecdd3'],
  highlight: ['#60a5fa', 3, '#172554', '#bfdbfe'], comp0: ['#60a5fa', 2.6, '#172554', '#bfdbfe'],
  comp1: ['#2dd4bf', 2.6, '#042f2e', '#99f6e4'], comp2: ['#fbbf24', 2.6, '#451a03', '#fde68a'],
  comp3: ['#c084fc', 2.6, '#3b0764', '#f3e8ff'], comp4: ['#fb7185', 2.6, '#4c0519', '#fecdd3'],
  comp5: ['#4ade80', 2.6, '#052e16', '#dcfce7'],
};

const LIGHT_EDGES = {
  default: ['#64748b', 2, '#ffffff', '#1e293b'], active: ['#d97706', 3.2, '#fef3c7', '#78350f'],
  accepted: ['#0f766e', 3.2, '#ccfbf1', '#134e4a'], rejected: ['#be123c', 2.6, '#ffe4e6', '#881337'],
  highlight: ['#1d4ed8', 3, '#dbeafe', '#1e3a8a'], comp0: ['#1d4ed8', 2.6, '#dbeafe', '#1e3a8a'],
  comp1: ['#0f766e', 2.6, '#ccfbf1', '#134e4a'], comp2: ['#b45309', 2.6, '#fef3c7', '#78350f'],
  comp3: ['#7e22ce', 2.6, '#f3e8ff', '#581c87'], comp4: ['#be123c', 2.6, '#ffe4e6', '#881337'],
  comp5: ['#15803d', 2.6, '#dcfce7', '#14532d'],
};

export function renderGraphCanvas(eng) {
  const ctx = eng.ctx;
  const dark = document.documentElement.classList.contains('dark');
  const nodePal = dark ? DARK_NODES : LIGHT_NODES;
  const edgePal = dark ? DARK_EDGES : LIGHT_EDGES;
  const selColor = dark ? '#60a5fa' : '#1d4ed8';

  ctx.clearRect(0, 0, eng.width, eng.height);
  for (const edge of eng.edges) drawEdge(ctx, eng, edge, edgePal, selColor, dark);
  for (const ov of eng.overlayEdges) drawOverlayEdge(ctx, eng, ov, dark);
  if (eng.edgeDraft) {
    ctx.save(); ctx.beginPath(); ctx.setLineDash([6, 5]);
    ctx.moveTo(eng.edgeDraft.fromNode.x, eng.edgeDraft.fromNode.y);
    ctx.lineTo(eng.edgeDraft.x, eng.edgeDraft.y);
    ctx.strokeStyle = selColor; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  }
  for (const node of eng.nodes) drawNode(ctx, eng, node, nodePal, selColor, dark);
}

function drawOverlayEdge(ctx, eng, ov, dark) {
  const a = eng.nodes.find((n) => n.id === ov.from), b = eng.nodes.find((n) => n.id === ov.to);
  if (!a || !b) return;
  const color = ov.color || (dark ? '#2dd4bf' : '#0f766e');
  ctx.save(); ctx.beginPath(); ctx.setLineDash([8, 6]); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = color; ctx.lineWidth = 2.6; ctx.stroke(); ctx.setLineDash([]);
  if (ov.label) {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    ctx.font = '600 10px "JetBrains Mono", monospace';
    const w = Math.max(30, ctx.measureText(ov.label).width + 12);
    ctx.fillStyle = dark ? '#16181e' : '#ffffff'; ctx.strokeStyle = color; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(mx - w / 2, my - 10, w, 20, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ov.label, mx, my + 0.5);
  }
  ctx.restore();
}

function drawEdge(ctx, eng, edge, pal, selColor, dark) {
  const g = eng._edgeGeom(edge); if (!g) return;
  const [stroke, width, labelBg, labelText] = pal[edge.state] || pal.default;
  const sel = eng.selected?.type === 'edge' && eng.selected.id === edge.id;
  const hov = eng.hovered?.type === 'edge' && eng.hovered.id === edge.id;
  ctx.save();
  ctx.beginPath(); ctx.moveTo(g.a.x, g.a.y); ctx.quadraticCurveTo(g.cx, g.cy, g.b.x, g.b.y);
  ctx.strokeStyle = sel ? selColor : hov ? (dark ? '#94a3b8' : '#334155') : stroke;
  ctx.lineWidth = sel ? Math.max(width, 3) : width; ctx.stroke();
  if (eng.directed) {
    const ang = Math.atan2(g.b.y - g.cy, g.b.x - g.cx);
    const tx = g.b.x - Math.cos(ang) * (NODE_R + 3), ty = g.b.y - Math.sin(ang) * (NODE_R + 3);
    ctx.beginPath(); ctx.moveTo(tx, ty);
    ctx.lineTo(tx - 10 * Math.cos(ang - 0.42), ty - 10 * Math.sin(ang - 0.42));
    ctx.lineTo(tx - 10 * Math.cos(ang + 0.42), ty - 10 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fillStyle = sel ? selColor : stroke; ctx.fill();
  }
  const lbl = edge.labelOverride ?? (eng.weighted ? String(edge.weight) : null);
  if (lbl !== null) {
    ctx.font = '600 11px "JetBrains Mono", monospace';
    const w = Math.max(22, ctx.measureText(lbl).width + 12);
    ctx.fillStyle = labelBg; ctx.strokeStyle = sel ? selColor : stroke; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(g.mx - w / 2, g.my - 10, w, 20, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = labelText; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lbl, g.mx, g.my + 0.5);
  }
  ctx.restore();
}

function drawNode(ctx, eng, node, pal, selColor, dark) {
  const styleKey = node.state !== 'default' ? node.state : (node.group && pal[node.group] ? node.group : 'default');
  const [fill, stroke, text, glow] = pal[styleKey] || pal.default;
  const sel = eng.selected?.type === 'node' && eng.selected.id === node.id;
  const pend = eng.pendingEdgeFrom?.id === node.id;
  const hov = eng.hovered?.type === 'node' && eng.hovered.id === node.id;
  ctx.save();
  if (glow || sel || pend) {
    ctx.beginPath(); ctx.arc(node.x, node.y, NODE_R + 6, 0, Math.PI * 2);
    ctx.fillStyle = pend ? 'rgba(59,130,246,0.26)' : glow || 'rgba(59,130,246,0.20)'; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(node.x, node.y, NODE_R, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = sel || pend ? 3 : hov ? 2.6 : 2; ctx.strokeStyle = sel || pend ? selColor : stroke; ctx.stroke();
  ctx.font = '600 13px "Be Vietnam Pro", sans-serif';
  ctx.fillStyle = text; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(node.label, node.x, node.y + 0.5);
  if (node.badge !== null && node.badge !== undefined) {
    const txt = String(node.badge); ctx.font = '600 10px "JetBrains Mono", monospace';
    const bw = Math.max(24, ctx.measureText(txt).width + 10);
    ctx.fillStyle = dark ? '#16181e' : '#ffffff'; ctx.strokeStyle = selColor; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.roundRect(node.x - bw / 2, node.y - NODE_R - 21, bw, 16, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = dark ? '#bfdbfe' : '#1e3a8a'; ctx.fillText(txt, node.x, node.y - NODE_R - 12.5);
  }
  const roleTag = eng.startNodeId === node.id
    ? (dark ? ['START', '#2dd4bf', '#042f2e'] : ['START', '#0f766e', '#ccfbf1'])
    : eng.endNodeId === node.id
      ? (dark ? ['END', '#fbbf24', '#451a03'] : ['END', '#b45309', '#fef3c7'])
      : null;
  if (roleTag) {
    ctx.font = '700 9px "JetBrains Mono", monospace'; const rw = 36;
    ctx.fillStyle = roleTag[2]; ctx.strokeStyle = roleTag[1]; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(node.x - rw / 2, node.y + NODE_R + 4, rw, 14, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = roleTag[1]; ctx.fillText(roleTag[0], node.x, node.y + NODE_R + 11.5);
  }
  ctx.restore();
}
