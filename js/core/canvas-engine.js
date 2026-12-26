/**
 * Shared HTML5 Canvas Engine for interactive graph editing and step-by-step visualization.
 * Handles state, pointer interaction, hit-testing, node/edge property updates, and S/T roles.
 */
import { NODE_R as R, renderGraphCanvas } from './canvas-renderer.js';

export class GraphCanvasEngine {
  constructor(canvas) {
    Object.assign(this, {
      canvas, ctx: canvas.getContext('2d'), nodes: [], edges: [], overlayEdges: [],
      directed: false, weighted: true, mode: 'select', editable: true,
      selected: null, hovered: null, draggingNode: null, dragOffset: { x: 0, y: 0 },
      edgeDraft: null, pendingEdgeFrom: null, width: 800, height: 500,
      startNodeId: null, endNodeId: null,
      _nodeSeq: 0, _edgeSeq: 1, _changeListeners: new Set(), _hoverListeners: new Set(),
      _selectListeners: new Set(), _weightEditListener: null,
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
  onSelect(fn) { this._selectListeners.add(fn); return () => this._selectListeners.delete(fn); }
  onRequestWeightEdit(fn) { this._weightEditListener = fn; }
  _emit(reason = 'update') { const snap = this.getGraph(); this._changeListeners.forEach((fn) => fn(snap, reason)); }
  _setSelected(sel) { this.selected = sel; this._selectListeners.forEach((fn) => fn(this.getSelectedItem())); }
  getSelectedItem() {
    if (!this.selected) return null;
    const list = this.selected.type === 'node' ? this.nodes : this.edges;
    const found = list.find((x) => x.id === this.selected.id);
    return found ? { type: this.selected.type, item: { ...found } } : null;
  }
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
  getGraph() {
    return {
      directed: this.directed, weighted: this.weighted,
      startNodeId: this.startNodeId, endNodeId: this.endNodeId,
      nodes: this.nodes.map((n) => ({ ...n })), edges: this.edges.map((e) => ({ ...e })),
    };
  }
  setGraph({ nodes = [], edges = [], directed = this.directed, weighted = this.weighted, startNodeId = null, endNodeId = null }, reason = 'load') {
    this.directed = Boolean(directed); this.weighted = Boolean(weighted);
    this.nodes = nodes.map((n, i) => ({
      id: String(n.id ?? `n${i}`), label: String(n.label ?? (i < 26 ? String.fromCharCode(65 + i) : `V${i - 25}`)),
      x: this._clamp(n.rx !== undefined ? n.rx * this.width : (Number(n.x) || 120 + i * 50), R + 12, this.width - R - 12),
      y: this._clamp(n.ry !== undefined ? n.ry * this.height : (Number(n.y) || 120), R + 12, this.height - R - 12),
      group: n.group || 'default', state: n.state || 'default', badge: n.badge ?? null,
    }));
    this.edges = edges.map((e, i) => ({
      id: String(e.id ?? `e${i + 1}`), from: String(e.from), to: String(e.to),
      weight: Number.isFinite(Number(e.weight)) ? Number(e.weight) : 1,
      flow: Number.isFinite(Number(e.flow)) ? Number(e.flow) : 0,
      state: e.state || 'default', labelOverride: e.labelOverride ?? null,
    }));
    this.startNodeId = startNodeId && this.nodes.some((n) => n.id === startNodeId) ? startNodeId : null;
    this.endNodeId = endNodeId && this.nodes.some((n) => n.id === endNodeId) ? endNodeId : null;
    this._nodeSeq = this.nodes.length; this._edgeSeq = this.edges.length + 1;
    this.pendingEdgeFrom = this.edgeDraft = null; this.overlayEdges = [];
    this._setSelected(null); this.render(); this._emit(reason);
  }
  clear() {
    this.nodes = []; this.edges = []; this.overlayEdges = []; this.pendingEdgeFrom = null;
    this.startNodeId = this.endNodeId = null; this._nodeSeq = 0; this._edgeSeq = 1;
    this._setSelected(null); this.render(); this._emit('clear');
  }
  resetVisualStates() {
    this.nodes.forEach((n) => { n.state = 'default'; n.badge = null; });
    this.edges.forEach((e) => { e.state = 'default'; e.labelOverride = null; });
    this.overlayEdges = []; this.render();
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
      id: `n_${Date.now().toString(36)}_${this._nodeSeq++}`, label, group: 'default', state: 'default', badge: null,
      x: this._clamp(x, R + 10, this.width - R - 10), y: this._clamp(y, R + 10, this.height - R - 10),
    };
    this.nodes.push(node); this._setSelected({ type: 'node', id: node.id });
    this.render(); this._emit('add-node'); return node;
  }
  addEdge(fromId, toId, weight = 1) {
    if (fromId === toId) return null;
    const exists = this.edges.find((e) => this.directed
      ? e.from === fromId && e.to === toId
      : (e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId));
    if (exists) return exists;
    const edge = { id: `e_${this._edgeSeq++}`, from: fromId, to: toId, weight, flow: 0, state: 'default', labelOverride: null };
    this.edges.push(edge); this._setSelected({ type: 'edge', id: edge.id });
    this.render(); this._emit('add-edge'); return edge;
  }
  updateNode(id, patch = {}) {
    const n = this.nodes.find((item) => item.id === id); if (!n) return false;
    if (patch.label !== undefined && String(patch.label).trim()) n.label = String(patch.label).trim().slice(0, 10);
    if (patch.x !== undefined && Number.isFinite(Number(patch.x))) n.x = this._clamp(Number(patch.x), R + 8, this.width - R - 8);
    if (patch.y !== undefined && Number.isFinite(Number(patch.y))) n.y = this._clamp(Number(patch.y), R + 8, this.height - R - 8);
    if (patch.group !== undefined) n.group = patch.group || 'default';
    this.render(); this._emit('edit-node'); this._setSelected(this.selected); return true;
  }
  updateEdge(id, patch = {}) {
    const e = this.edges.find((item) => item.id === id); if (!e) return false;
    if (patch.weight !== undefined && Number.isFinite(Number(patch.weight))) e.weight = Number(patch.weight);
    if (patch.flow !== undefined && Number.isFinite(Number(patch.flow))) e.flow = Math.max(0, Number(patch.flow));
    this.render(); this._emit('edit-weight'); this._setSelected(this.selected); return true;
  }
  updateEdgeWeight(id, weight) { this.updateEdge(id, { weight }); }
  reverseEdge(id) {
    const e = this.edges.find((item) => item.id === id); if (!e) return false;
    if (this.directed && this.edges.some((o) => o.id !== id && o.from === e.to && o.to === e.from)) return false;
    [e.from, e.to] = [e.to, e.from];
    this.render(); this._emit('edit-edge'); this._setSelected(this.selected); return true;
  }
  setSpecialRole(role, nodeId) {
    if (role === 'start') {
      this.startNodeId = this.startNodeId === nodeId ? null : nodeId;
      if (this.startNodeId && this.endNodeId === this.startNodeId) this.endNodeId = null;
    } else if (role === 'end') {
      this.endNodeId = this.endNodeId === nodeId ? null : nodeId;
      if (this.endNodeId && this.startNodeId === this.endNodeId) this.startNodeId = null;
    }
    this.render(); this._emit('roles'); this._setSelected(this.selected);
  }
  deleteSelected() {
    if (!this.selected || !this.editable) return false;
    const { type, id } = this.selected; this._setSelected(null);
    type === 'node' ? this.removeNode(id) : this.removeEdge(id);
    return true;
  }
  removeNode(id) {
    this.nodes = this.nodes.filter((n) => n.id !== id);
    this.edges = this.edges.filter((e) => e.from !== id && e.to !== id);
    if (this.startNodeId === id) this.startNodeId = null;
    if (this.endNodeId === id) this.endNodeId = null;
    if (this.selected?.id === id) this._setSelected(null);
    this.render(); this._emit('delete-node');
  }
  removeEdge(id) {
    this.edges = this.edges.filter((e) => e.id !== id);
    if (this.selected?.id === id) this._setSelected(null);
    this.render(); this._emit('delete-edge');
  }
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
        this.edgeDraft = { fromNode: node, x: p.x, y: p.y }; this._setSelected({ type: 'node', id: node.id });
      } else this.pendingEdgeFrom = null;
      return this.render();
    }
    if (node) {
      this.draggingNode = node; this.dragOffset = { x: p.x - node.x, y: p.y - node.y };
      this._setSelected({ type: 'node', id: node.id }); this._updateCursor(); return this.render();
    }
    const he = this._hitEdge(p.x, p.y);
    this._setSelected(he ? { type: 'edge', id: he.edge.id } : null);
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
    if (prev !== (this.hovered ? `${this.hovered.type}:${this.hovered.id}` : '')) {
      this._updateCursor(); this.render(); this._hoverListeners.forEach((fn) => fn(this.hovered));
    }
  }
  _onUp(e) {
    if (this.draggingNode) { this.draggingNode = null; this._updateCursor(); this._emit('move-node'); this._setSelected(this.selected); return; }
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
  render() { renderGraphCanvas(this); }
  destroy() { this._ro.disconnect(); }
}
