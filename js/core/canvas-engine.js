/**
 * Shared HTML5 Canvas Engine for interactive graph editing and step-by-step visualization.
 * Supports vertex drag-and-drop, edge drawing, curved directed edges, component palettes,
 * dashed overlay edges (suggested bridges / invalid jumps), weights, and state badges.
 */
const R = 22;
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

export class GraphCanvasEngine {
  constructor(canvas) {
    Object.assign(this, {
      canvas, ctx: canvas.getContext('2d'), nodes: [], edges: [], overlayEdges: [],
      directed: false, weighted: true, mode: 'select', editable: true,
      selected: null, hovered: null, draggingNode: null, dragOffset: { x: 0, y: 0 },
      edgeDraft: null, pendingEdgeFrom: null, width: 800, height: 500,
      _nodeSeq: 0, _edgeSeq: 1, _changeListeners: new Set(), _hoverListeners: new Set(), _weightEditListener: null,
    });
    canvas.addEventListener('pointerdown', (e) => this._onDown(e));
    canvas.addEventListener('pointermove', (e) => this._onMove(e));
    window.addEventListener('pointerup', (e) => this._onUp(e));
    canvas.addEventListener('dblclick', (e) => this._onDblClick(e));
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(canvas.parentElement);
    this.resize();
  }
  onChange(fn) { this._changeListeners.add(fn); return () => this._changeListeners.delete(fn); }
  onHover(fn) { this._hoverListeners.add(fn); return () => this._hoverListeners.delete(fn); }
  onRequestWeightEdit(fn) { this._weightEditListener = fn; }
  _emit(reason = 'update') { const snap = this.getGraph(); this._changeListeners.forEach((fn) => fn(snap, reason)); }
  setMode(mode) { this.mode = mode; this.edgeDraft = this.pendingEdgeFrom = null; this._updateCursor(); this.render(); }
  setWeighted(flag) { this.weighted = Boolean(flag); this.render(); this._emit('weighted'); }
  setOverlayEdges(list = []) { this.overlayEdges = Array.isArray(list) ? list : []; this.render(); }
  setDirected(flag) {
    this.directed = Boolean(flag);
    if (!this.directed) {
      const seen = new Set();
      this.edges = this.edges.filter((e) => { const k = [e.from, e.to].sort().join('::'); return seen.has(k) ? false : (seen.add(k), true); });
    }
    this.render(); this._emit('directed');
  }
  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = window.devicePixelRatio || 1;
    this.width = rect.width; this.height = rect.height;
    this.canvas.width = Math.round(rect.width * dpr); this.canvas.height = Math.round(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.render();
  }
  getGraph() { return { directed: this.directed, weighted: this.weighted, nodes: this.nodes.map((n) => ({ ...n })), edges: this.edges.map((e) => ({ ...e })) }; }
  setGraph({ nodes = [], edges = [], directed = this.directed, weighted = this.weighted }) {
    this.directed = Boolean(directed); this.weighted = Boolean(weighted);
    this.nodes = nodes.map((n, i) => ({
      id: n.id ?? `n${i}`, label: n.label ?? (i < 26 ? String.fromCharCode(65 + i) : `V${i - 25}`),
      x: n.rx !== undefined ? n.rx * this.width : n.x, y: n.ry !== undefined ? n.ry * this.height : n.y,
      state: n.state || 'default', badge: n.badge ?? null,
    }));
    this.edges = edges.map((e, i) => ({
      id: e.id ?? `e${i + 1}`, from: e.from, to: e.to, weight: e.weight ?? 1, state: e.state || 'default', labelOverride: e.labelOverride ?? null,
    }));
    this._nodeSeq = this.nodes.length; this._edgeSeq = this.edges.length + 1;
    this.selected = this.pendingEdgeFrom = this.edgeDraft = null; this.overlayEdges = [];
    this.render(); this._emit('load');
  }
  clear() {
    this.nodes = []; this.edges = []; this.overlayEdges = []; this.selected = this.pendingEdgeFrom = null;
    this._nodeSeq = 0; this._edgeSeq = 1; this.render(); this._emit('clear');
  }
  resetVisualStates() {
    this.nodes.forEach((n) => { n.state = 'default'; n.badge = null; });
    this.edges.forEach((e) => { e.state = 'default'; e.labelOverride = null; });
    this.overlayEdges = [];
    this.render();
  }
  setNodeState(id, state, badge = undefined) {
    const n = this.nodes.find((item) => item.id === id);
    if (n) { n.state = state; if (badge !== undefined) n.badge = badge; this.render(); }
  }
  setEdgeState(id, state, labelOverride = undefined) {
    const e = this.edges.find((item) => item.id === id);
    if (e) { e.state = state; if (labelOverride !== undefined) e.labelOverride = labelOverride; this.render(); }
  }
  addNode(x, y) {
    const used = new Set(this.nodes.map((n) => n.label));
    let label = [...Array(26)].map((_, i) => String.fromCharCode(65 + i)).find((c) => !used.has(c));
    for (let k = 1; !label; k++) if (!used.has(`V${k}`)) label = `V${k}`;
    const node = {
      id: `n_${Date.now().toString(36)}_${this._nodeSeq++}`, label, state: 'default', badge: null,
      x: this._clamp(x, R + 10, this.width - R - 10), y: this._clamp(y, R + 10, this.height - R - 10),
    };
    this.nodes.push(node); this.selected = { type: 'node', id: node.id };
    this.render(); this._emit('add-node');
    return node;
  }
  addEdge(fromId, toId, weight = 1) {
    if (fromId === toId) return null;
    const exists = this.edges.find((e) => this.directed
      ? e.from === fromId && e.to === toId
      : (e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId));
    if (exists) return exists;
    const edge = { id: `e_${this._edgeSeq++}`, from: fromId, to: toId, weight, state: 'default', labelOverride: null };
    this.edges.push(edge); this.selected = { type: 'edge', id: edge.id };
    this.render(); this._emit('add-edge');
    return edge;
  }
  updateEdgeWeight(id, weight) {
    const e = this.edges.find((item) => item.id === id);
    if (e) { e.weight = Number(weight); this.render(); this._emit('edit-weight'); }
  }
  deleteSelected() {
    if (!this.selected || !this.editable) return false;
    const { type, id } = this.selected; this.selected = null;
    type === 'node' ? this.removeNode(id) : this.removeEdge(id);
    return true;
  }
  removeNode(id) {
    this.nodes = this.nodes.filter((n) => n.id !== id);
    this.edges = this.edges.filter((e) => e.from !== id && e.to !== id);
    this.render(); this._emit('delete-node');
  }
  removeEdge(id) { this.edges = this.edges.filter((e) => e.id !== id); this.render(); this._emit('delete-edge'); }
  _clamp(v, min, max) { return Math.max(min, Math.min(Math.max(min, max), v)); }
  _pos(e) { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  _hitNode(x, y) { return [...this.nodes].reverse().find((n) => Math.hypot(x - n.x, y - n.y) <= R + 4) || null; }
  _edgeGeom(edge) {
    const a = this.nodes.find((n) => n.id === edge.from), b = this.nodes.find((n) => n.id === edge.to);
    if (!a || !b) return null;
    const curved = this.directed && this.edges.some((o) => o.from === edge.to && o.to === edge.from);
    const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1, off = curved ? 28 : 0;
    const cx = (a.x + b.x) / 2 + (-dy / dist) * off, cy = (a.y + b.y) / 2 + (dx / dist) * off;
    return { a, b, cx, cy, mx: 0.25 * a.x + 0.5 * cx + 0.25 * b.x, my: 0.25 * a.y + 0.5 * cy + 0.25 * b.y };
  }
  _hitEdge(x, y) {
    for (let i = this.edges.length - 1; i >= 0; i--) {
      const e = this.edges[i], g = this._edgeGeom(e);
      if (!g) continue;
      if (Math.hypot(x - g.mx, y - g.my) <= 16) return { edge: e, geom: g };
      for (let t = 0.1; t <= 0.9; t += 0.1) {
        const px = (1 - t) ** 2 * g.a.x + 2 * (1 - t) * t * g.cx + t * t * g.b.x;
        const py = (1 - t) ** 2 * g.a.y + 2 * (1 - t) * t * g.cy + t * t * g.b.y;
        if (Math.hypot(x - px, y - py) <= 9) return { edge: e, geom: g };
      }
    }
    return null;
  }
  _onDown(e) {
    if (!this.editable || e.button !== 0) return;
    const p = this._pos(e), node = this._hitNode(p.x, p.y);
    if (this.mode === 'add-node') { if (!node) this.addNode(p.x, p.y); return; }
    if (this.mode === 'delete') {
      if (node) return this.removeNode(node.id);
      const he = this._hitEdge(p.x, p.y); if (he) this.removeEdge(he.edge.id);
      return;
    }
    if (this.mode === 'add-edge' || (this.mode === 'select' && e.shiftKey)) {
      if (node) {
        if (this.pendingEdgeFrom && this.pendingEdgeFrom.id !== node.id) {
          this.addEdge(this.pendingEdgeFrom.id, node.id, 1); this.pendingEdgeFrom = this.edgeDraft = null; return;
        }
        this.edgeDraft = { fromNode: node, x: p.x, y: p.y }; this.selected = { type: 'node', id: node.id };
      } else this.pendingEdgeFrom = null;
      return this.render();
    }
    if (node) {
      this.draggingNode = node; this.dragOffset = { x: p.x - node.x, y: p.y - node.y };
      this.selected = { type: 'node', id: node.id }; this._updateCursor(); return this.render();
    }
    const he = this._hitEdge(p.x, p.y);
    this.selected = he ? { type: 'edge', id: he.edge.id } : null;
    this.render();
  }
  _onMove(e) {
    const p = this._pos(e);
    if (this.draggingNode) {
      this.draggingNode.x = this._clamp(p.x - this.dragOffset.x, R + 8, this.width - R - 8);
      this.draggingNode.y = this._clamp(p.y - this.dragOffset.y, R + 8, this.height - R - 8);
      return this.render();
    }
    if (this.edgeDraft) { this.edgeDraft.x = p.x; this.edgeDraft.y = p.y; return this.render(); }
    const node = this._hitNode(p.x, p.y), prev = this.hovered ? `${this.hovered.type}:${this.hovered.id}` : '';
    const he = node ? null : this._hitEdge(p.x, p.y);
    this.hovered = node ? { type: 'node', id: node.id } : he ? { type: 'edge', id: he.edge.id } : null;
    if (prev !== (this.hovered ? `${this.hovered.type}:${this.hovered.id}` : '')) { this._updateCursor(); this.render(); this._hoverListeners.forEach((fn) => fn(this.hovered)); }
  }
  _onUp(e) {
    if (this.draggingNode) { this.draggingNode = null; this._updateCursor(); this._emit('move-node'); return; }
    if (!this.edgeDraft) return;
    const p = this._pos(e), target = this._hitNode(p.x, p.y);
    if (target && target.id !== this.edgeDraft.fromNode.id) {
      const edge = this.addEdge(this.edgeDraft.fromNode.id, target.id, 1); this.pendingEdgeFrom = null;
      if (edge && this.weighted && this._weightEditListener) { const g = this._edgeGeom(edge); if (g) this._weightEditListener(edge, g.mx, g.my); }
    } else this.pendingEdgeFrom = target?.id === this.edgeDraft.fromNode.id ? target : null;
    this.edgeDraft = null; this.render();
  }
  _onDblClick(e) {
    if (!this.editable) return;
    const p = this._pos(e);
    if (this._hitNode(p.x, p.y)) return;
    const he = this._hitEdge(p.x, p.y);
    if (he && this.weighted && this._weightEditListener) return this._weightEditListener(he.edge, he.geom.mx, he.geom.my);
    if (this.mode === 'select') this.addNode(p.x, p.y);
  }
  _updateCursor() {
    this.canvas.style.cursor = this.draggingNode ? 'grabbing'
      : (this.mode === 'add-node' || this.mode === 'add-edge') ? 'crosshair'
      : this.mode === 'delete' ? (this.hovered ? 'pointer' : 'not-allowed')
      : this.hovered?.type === 'node' ? 'grab' : this.hovered?.type === 'edge' ? 'pointer' : 'default';
  }
  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    for (const edge of this.edges) this._drawEdge(ctx, edge);
    for (const ov of this.overlayEdges) this._drawOverlayEdge(ctx, ov);
    if (this.edgeDraft) {
      ctx.save(); ctx.beginPath(); ctx.setLineDash([6, 5]);
      ctx.moveTo(this.edgeDraft.fromNode.x, this.edgeDraft.fromNode.y); ctx.lineTo(this.edgeDraft.x, this.edgeDraft.y);
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    }
    for (const node of this.nodes) this._drawNode(ctx, node);
  }
  _drawOverlayEdge(ctx, ov) {
    const a = this.nodes.find((n) => n.id === ov.from), b = this.nodes.find((n) => n.id === ov.to);
    if (!a || !b) return;
    const color = ov.color || '#34d399';
    ctx.save(); ctx.beginPath(); ctx.setLineDash([8, 6]); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = color; ctx.lineWidth = 2.8; ctx.stroke(); ctx.setLineDash([]);
    if (ov.label) {
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      ctx.font = '600 10px "JetBrains Mono", monospace'; const w = Math.max(30, ctx.measureText(ov.label).width + 12);
      ctx.fillStyle = '#0f172a'; ctx.strokeStyle = color; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(mx - w / 2, my - 10, w, 20, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ov.label, mx, my + 0.5);
    }
    ctx.restore();
  }
  _drawEdge(ctx, edge) {
    const g = this._edgeGeom(edge); if (!g) return;
    const [stroke, width, labelBg, labelText] = EDGE_STYLES[edge.state] || EDGE_STYLES.default;
    const sel = this.selected?.type === 'edge' && this.selected.id === edge.id;
    const hov = this.hovered?.type === 'edge' && this.hovered.id === edge.id;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(g.a.x, g.a.y); ctx.quadraticCurveTo(g.cx, g.cy, g.b.x, g.b.y);
    ctx.strokeStyle = sel ? '#38bdf8' : hov ? '#94a3b8' : stroke; ctx.lineWidth = sel ? Math.max(width, 3) : width; ctx.stroke();
    if (this.directed) {
      const ang = Math.atan2(g.b.y - g.cy, g.b.x - g.cx), tx = g.b.x - Math.cos(ang) * (R + 3), ty = g.b.y - Math.sin(ang) * (R + 3);
      ctx.beginPath(); ctx.moveTo(tx, ty);
      ctx.lineTo(tx - 10 * Math.cos(ang - 0.42), ty - 10 * Math.sin(ang - 0.42));
      ctx.lineTo(tx - 10 * Math.cos(ang + 0.42), ty - 10 * Math.sin(ang + 0.42));
      ctx.closePath(); ctx.fillStyle = sel ? '#38bdf8' : stroke; ctx.fill();
    }
    const lbl = edge.labelOverride ?? (this.weighted ? String(edge.weight) : null);
    if (lbl !== null) {
      ctx.font = '600 11px "JetBrains Mono", monospace'; const w = Math.max(22, ctx.measureText(lbl).width + 12);
      ctx.fillStyle = labelBg; ctx.strokeStyle = sel ? '#38bdf8' : stroke; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(g.mx - w / 2, g.my - 10, w, 20, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = labelText; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lbl, g.mx, g.my + 0.5);
    }
    ctx.restore();
  }
  _drawNode(ctx, node) {
    const [fill, stroke, text, glow] = NODE_STYLES[node.state] || NODE_STYLES.default;
    const sel = this.selected?.type === 'node' && this.selected.id === node.id;
    const pend = this.pendingEdgeFrom?.id === node.id, hov = this.hovered?.type === 'node' && this.hovered.id === node.id;
    ctx.save();
    if (glow || sel || pend) {
      ctx.beginPath(); ctx.arc(node.x, node.y, R + 6, 0, Math.PI * 2);
      ctx.fillStyle = pend ? 'rgba(56,189,248,0.28)' : glow || 'rgba(56,189,248,0.22)'; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(node.x, node.y, R, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = sel || pend ? 3 : hov ? 2.6 : 2; ctx.strokeStyle = sel || pend ? '#38bdf8' : stroke; ctx.stroke();
    ctx.font = '600 13px "Be Vietnam Pro", sans-serif';
    ctx.fillStyle = text; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(node.label, node.x, node.y + 0.5);
    if (node.badge !== null && node.badge !== undefined) {
      const txt = String(node.badge); ctx.font = '600 10px "JetBrains Mono", monospace';
      const bw = Math.max(24, ctx.measureText(txt).width + 10);
      ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(node.x - bw / 2, node.y - R - 21, bw, 16, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#bae6fd'; ctx.fillText(txt, node.x, node.y - R - 12.5);
    }
    ctx.restore();
  }
  destroy() { this._ro.disconnect(); }
}
