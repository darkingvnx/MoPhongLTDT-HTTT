/**
 * Application entry point: loads JSON datasets, registers all 20 Graph Theory & IS modules,
 * manages hash routing, theme switcher, sidebar search, Quick Input, and Player controls.
 */
import { GraphCanvasEngine } from './core/canvas-engine.js';
import { PlayerControls } from './core/player-controls.js';
import { initGraphInput } from './core/graph-input.js';
import { mount as mountRepresentation } from './modules/graph/representation.js';
import { mount as mountPathAnalyzer } from './modules/graph/path-analyzer.js';
import { mount as mountConnectivity } from './modules/graph/connectivity.js';
import { mount as mountTraversal } from './modules/graph/traversal.js';
import { mount as mountShortestPath } from './modules/graph/shortest-path.js';
import { mount as mountMst } from './modules/graph/mst.js';
import { mount as mountEulerHamilton } from './modules/graph/euler-hamilton.js';
import { mount as mountMaxFlow } from './modules/graph/max-flow.js';
import { mount as mountTopoSort } from './modules/graph/topo-sort.js';
import { mount as mountColoring } from './modules/graph/coloring.js';
import { mount as mountArticulationBridges } from './modules/graph/articulation-bridges.js';
import { mount as mountTreeSim } from './modules/graph/tree-sim.js';
import { mount as mountIsPyramid } from './modules/is/is-pyramid.js';
import { mount as mountSdlcSim } from './modules/is/sdlc-sim.js';
import { mount as mountPertCpm } from './modules/is/pert-cpm.js';
import { mount as mountDfdSim } from './modules/is/dfd-sim.js';
import { mount as mountErdNorm } from './modules/is/erd-norm.js';
import { mount as mountUmlSim } from './modules/is/uml-sim.js';
import { mount as mountDecisionSim } from './modules/is/decision-sim.js';
import { mount as mountErpCrmScm } from './modules/is/erp-crm-scm.js';

const MODULES = [
  { id: 'representation', subject: 'graph', title: 'Biểu diễn đồ thị', en: 'Graph Representation', mount: mountRepresentation },
  { id: 'path-analyzer', subject: 'graph', title: 'Phân tích đường đi', en: 'Walk / Trail / Path / Cycle', mount: mountPathAnalyzer },
  { id: 'connectivity', subject: 'graph', title: 'Liên thông & SCC', en: 'Connectivity & Condensation', mount: mountConnectivity },
  { id: 'traversal', subject: 'graph', title: 'Duyệt BFS & DFS', en: 'Graph Traversal & Trace Table', mount: mountTraversal },
  { id: 'topo-sort', subject: 'graph', title: 'Sắp xếp Tô-pô', en: 'Topological Sort — Kahn / DFS', mount: mountTopoSort },
  { id: 'shortest-path', subject: 'graph', title: 'Đường đi ngắn nhất', en: 'Shortest Path', mount: mountShortestPath },
  { id: 'mst', subject: 'graph', title: 'Cây khung nhỏ nhất', en: 'Minimum Spanning Tree', mount: mountMst },
  { id: 'tree-sim', subject: 'graph', title: 'Cây & Mã hóa Prüfer', en: 'Tree Check · Prüfer · Traversals', mount: mountTreeSim },
  { id: 'articulation-bridges', subject: 'graph', title: 'Đỉnh khớp & Cạnh cầu', en: 'Articulation Points & Bridges', mount: mountArticulationBridges },
  { id: 'coloring', subject: 'graph', title: 'Tô màu đồ thị', en: 'Graph Coloring — Welsh-Powell', mount: mountColoring },
  { id: 'euler-hamilton', subject: 'graph', title: 'Euler, Hamilton & 2 phía', en: 'Euler, Hamilton & Bipartite', mount: mountEulerHamilton },
  { id: 'max-flow', subject: 'graph', title: 'Luồng cực đại', en: 'Max Flow — Ford-Fulkerson', mount: mountMaxFlow },
  { id: 'is-pyramid', subject: 'is', title: 'Phân cấp HTTT', en: 'TPS · MIS · DSS · ESS', mount: mountIsPyramid },
  { id: 'erp-crm-scm', subject: 'is', title: 'Hệ thống ERP · CRM · SCM', en: 'Integrated Enterprise Systems', mount: mountErpCrmScm },
  { id: 'sdlc-sim', subject: 'is', title: 'Vòng đời SDLC & Gantt', en: 'SDLC Models & Schedule', mount: mountSdlcSim },
  { id: 'pert-cpm', subject: 'is', title: 'Sơ đồ PERT / CPM', en: 'Critical Path Method', mount: mountPertCpm },
  { id: 'dfd-sim', subject: 'is', title: 'Sơ đồ luồng dữ liệu', en: 'Data Flow Diagram & Validator', mount: mountDfdSim },
  { id: 'erd-norm', subject: 'is', title: 'ERD, FD & Chuẩn hóa', en: 'ERD · Closure · 1NF → 3NF', mount: mountErdNorm },
  { id: 'uml-sim', subject: 'is', title: 'Mô hình hóa UML', en: 'Use Case & Class Diagram', mount: mountUmlSim },
  { id: 'decision-sim', subject: 'is', title: 'Bảng & Cây quyết định', en: 'Decision Table & Tree', mount: mountDecisionSim },
];

const $ = (id) => document.getElementById(id);
const ui = {
  navGraph: $('nav-graph'), navIs: $('nav-is'), secGraph: $('sec-graph'), secIs: $('sec-is'),
  sidebarSearch: $('sidebar-search'), headerBadge: $('header-subject-badge'),
  headerTitle: $('header-module-title'), telemetry: $('header-telemetry'),
  statNodes: $('stat-nodes'), statEdges: $('stat-edges'), graphToolbar: $('graph-toolbar'),
  moduleSlot: $('module-toolbar-slot'), stageViewport: $('stage-viewport'),
  canvas: $('sim-canvas'), canvasHint: $('canvas-hint'), domStage: $('sim-dom-stage'),
  chkDirected: $('chk-directed'), chkWeighted: $('chk-weighted'), presetSelect: $('select-preset'),
  btnPreset: $('btn-load-preset'), btnQuickInput: $('btn-quick-input'),
  selectLayout: $('select-layout'), btnClear: $('btn-clear-graph'),
  btnTheme: $('btn-theme-toggle'), iconSun: $('icon-sun'), iconMoon: $('icon-moon'), labelTheme: $('label-theme'),
  narration: $('inspector-narration'), stepBadge: $('step-badge'), panelState: $('panel-state'),
  panelPseudo: $('panel-pseudocode'), pseudoBox: $('pseudocode-container'), panelTheory: $('panel-theory'),
  weightPop: $('weight-popover'), weightLabel: $('weight-popover-label'),
  weightForm: $('weight-form'), weightInput: $('weight-input'),
  sidebar: $('sidebar'), backdrop: $('sidebar-backdrop'), inspector: $('inspector'), toast: $('toast'),
};

const canvasEngine = new GraphCanvasEngine(ui.canvas);
const player = new PlayerControls({
  btnReset: $('btn-reset'), btnPrev: $('btn-prev'), btnPlay: $('btn-play'), btnNext: $('btn-next'),
  iconPlay: $('icon-play'), iconPause: $('icon-pause'), labelPlay: $('label-play'),
  slider: $('player-slider'), counter: $('player-counter'),
  speedButtons: [...document.querySelectorAll('.speed-btn[data-speed]')],
});

let appData = { graph: null, is: null };
let currentMod = null;
let currentPresetKey = null;
let userEditedGraph = false;
let editingEdgeId = null;
let toastTimer = null;

const appContext = {
  canvas: canvasEngine, player, domStage: ui.domStage, toolbarSlot: ui.moduleSlot,
  get data() { return appData; },
  setNarration(text, badge = '') { ui.narration.textContent = text; if (badge) ui.stepBadge.textContent = badge; },
  setStateHtml(html) { ui.panelState.innerHTML = html; },
  setTheoryHtml(html) { ui.panelTheory.innerHTML = html; },
  renderTheory(info) {
    const pts = (info.keyPoints || []).map((p) => `<li>${p}</li>`).join('');
    return `<h3 class="font-display text-sm font-bold text-sky-300">${info.title}</h3><p>${info.summary}</p>${pts ? `<ul class="list-disc pl-4 space-y-1 text-slate-300 mt-1.5">${pts}</ul>` : ''}`;
  },
  setPseudocode(lines = []) {
    ui.pseudoBox.innerHTML = lines.map((l, i) => `<div class="pseudo-line" data-line="${i}"><span class="line-no">${i + 1}</span><span>${l}</span></div>`).join('');
  },
  highlightPseudocodeLine(idx) {
    ui.pseudoBox.querySelectorAll('.pseudo-line').forEach((el) => el.classList.toggle('active-line', Number(el.dataset.line) === idx));
  },
  showToast(msg) {
    ui.toast.textContent = msg; ui.toast.classList.remove('opacity-0');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => ui.toast.classList.add('opacity-0'), 2200);
  },
};

const graphInput = initGraphInput({
  canvas: canvasEngine, player, stageViewport: ui.stageViewport,
  showToast: (m) => appContext.showToast(m),
  onGraphImported(gObj) {
    userEditedGraph = true; ui.chkDirected.checked = Boolean(gObj.directed); ui.chkWeighted.checked = Boolean(gObj.weighted);
    player.reset(); canvasEngine.setGraph(gObj, 'import');
  },
});

function applyTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  ui.iconSun?.classList.toggle('hidden', !dark);
  ui.iconMoon?.classList.toggle('hidden', dark);
  if (ui.labelTheme) ui.labelTheme.textContent = dark ? 'Sáng' : 'Tối';
  try { localStorage.setItem('lab-theme', dark ? 'dark' : 'light'); } catch {}
  canvasEngine.render();
}

function renderSidebar() {
  const mk = (m) => `<button type="button" class="nav-item" data-module-id="${m.id}" data-search="${(m.title + ' ' + m.en).toLowerCase()}"><span class="truncate">${m.title}</span></button>`;
  ui.navGraph.innerHTML = MODULES.filter((m) => m.subject === 'graph').map(mk).join('');
  ui.navIs.innerHTML = MODULES.filter((m) => m.subject === 'is').map(mk).join('');
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => { navigateTo(btn.dataset.moduleId); closeDrawers(); });
  });
}

function filterSidebar(q) {
  const term = String(q || '').trim().toLowerCase();
  const applyTo = (nav, sec, cntId) => {
    let visible = 0;
    nav.querySelectorAll('.nav-item').forEach((btn) => {
      const show = !term || btn.dataset.search.includes(term);
      btn.classList.toggle('hidden', !show);
      if (show) visible++;
    });
    sec?.classList.toggle('hidden', visible === 0);
    const cntEl = $(cntId); if (cntEl) cntEl.textContent = String(visible);
  };
  applyTo(ui.navGraph, ui.secGraph, 'count-graph');
  applyTo(ui.navIs, ui.secIs, 'count-is');
}

function populatePresets() {
  const entries = Object.entries(appData.graph.presets || {});
  ui.presetSelect.innerHTML = entries.map(([k, p]) => `<option value="${k}">${p.name}</option>`).join('');
}

function loadPreset(key, silent = false) {
  const presets = appData.graph.presets;
  const p = presets[key] || presets.basic;
  currentPresetKey = key;
  userEditedGraph = false;
  ui.presetSelect.value = key in presets ? key : 'basic';
  ui.chkDirected.checked = p.directed;
  ui.chkWeighted.checked = p.weighted;
  canvasEngine.setGraph(p);
  if (!silent) appContext.showToast(`Đã tải "${p.name}" (${p.nodes.length} đỉnh, ${p.edges.length} cạnh)`);
}

function navigateTo(moduleId) {
  const meta = MODULES.find((m) => m.id === moduleId) || MODULES[0];
  if (currentMod?.destroy) currentMod.destroy();
  currentMod = null; ui.moduleSlot.innerHTML = ''; ui.domStage.innerHTML = '';
  player.setSteps([]); canvasEngine.resetVisualStates(); hideWeightPopover();

  const isGraph = meta.subject === 'graph';
  graphInput.setGraphMode(isGraph);
  ui.headerBadge.textContent = isGraph ? 'Lý thuyết đồ thị' : 'Hệ thống thông tin';
  ui.headerBadge.className = isGraph
    ? 'text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-blue-500/15 text-sky-300 border border-blue-500/25 shrink-0'
    : 'text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-teal-500/15 text-emerald-300 border border-teal-500/25 shrink-0';
  ui.headerTitle.textContent = meta.title;
  ui.telemetry.style.display = isGraph ? '' : 'none';
  ui.graphToolbar.classList.toggle('hidden', !isGraph);
  ui.canvas.classList.toggle('hidden', !isGraph);
  ui.canvasHint.classList.toggle('hidden', !isGraph);
  ui.domStage.classList.toggle('hidden', isGraph);

  document.querySelectorAll('.nav-item').forEach((b) => {
    b.classList.remove('active-graph', 'active-is');
    if (b.dataset.moduleId === meta.id) b.classList.add(isGraph ? 'active-graph' : 'active-is');
  });
  if (location.hash !== `#${meta.id}`) history.replaceState(null, '', `#${meta.id}`);

  if (isGraph) {
    canvasEngine.resize();
    const defPreset = appData.graph.modules[meta.id]?.defaultPreset || 'basic';
    if (!userEditedGraph && currentPresetKey !== defPreset) loadPreset(defPreset, true);
  }
  currentMod = meta.mount(appContext);
}

function showWeightPopover(edge, x, y) {
  editingEdgeId = edge.id;
  const g = canvasEngine.getGraph();
  const a = g.nodes.find((n) => n.id === edge.from)?.label || edge.from;
  const b = g.nodes.find((n) => n.id === edge.to)?.label || edge.to;
  ui.weightLabel.textContent = `Trọng số cạnh ${a} ${g.directed ? '→' : '—'} ${b}`;
  ui.weightInput.value = String(edge.weight);
  ui.weightPop.style.left = `${Math.max(12, Math.min(canvasEngine.width - 220, x - 90))}px`;
  ui.weightPop.style.top = `${Math.max(12, Math.min(canvasEngine.height - 96, y - 72))}px`;
  ui.weightPop.classList.remove('hidden'); ui.weightInput.focus(); ui.weightInput.select();
}

function hideWeightPopover() { editingEdgeId = null; ui.weightPop.classList.add('hidden'); }
function closeDrawers() { ui.sidebar.classList.add('-translate-x-full'); ui.backdrop.classList.add('hidden'); ui.inspector.classList.add('translate-x-full'); }

function bindEvents() {
  document.querySelectorAll('[data-tool]').forEach((btn) => btn.addEventListener('click', () => {
    document.querySelectorAll('[data-tool]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    canvasEngine.setMode(btn.dataset.tool);
  }));
  ui.chkDirected.addEventListener('change', (e) => { userEditedGraph = true; canvasEngine.setDirected(e.target.checked); });
  ui.chkWeighted.addEventListener('change', (e) => { userEditedGraph = true; canvasEngine.setWeighted(e.target.checked); });
  ui.btnPreset.addEventListener('click', () => loadPreset(ui.presetSelect.value));
  ui.btnQuickInput?.addEventListener('click', () => graphInput.openModal('edge-list'));
  ui.selectLayout?.addEventListener('change', (e) => { if (e.target.value) { graphInput.autoLayout(e.target.value); e.target.value = ''; } });
  ui.btnClear.addEventListener('click', () => { userEditedGraph = true; canvasEngine.clear(); appContext.showToast('Đã xóa sạch đồ thị'); });
  ui.btnTheme?.addEventListener('click', () => applyTheme(!document.documentElement.classList.contains('dark')));
  ui.sidebarSearch?.addEventListener('input', (e) => filterSidebar(e.target.value));

  canvasEngine.onChange((g, reason) => {
    ui.statNodes.textContent = g.nodes.length;
    ui.statEdges.textContent = g.edges.length;
    if (['add-node', 'add-edge', 'edit-node', 'edit-edge', 'edit-weight', 'delete-node', 'delete-edge', 'import'].includes(reason)) userEditedGraph = true;
  });
  canvasEngine.onRequestWeightEdit((edge, x, y) => showWeightPopover(edge, x, y));

  ui.weightForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (editingEdgeId) canvasEngine.updateEdgeWeight(editingEdgeId, ui.weightInput.value);
    hideWeightPopover();
  });

  player.onStepChange((step, idx, total) => {
    if (!step) {
      canvasEngine.resetVisualStates();
      appContext.highlightPseudocodeLine(-1);
      ui.stepBadge.textContent = 'Sẵn sàng';
      return;
    }
    step.apply?.();
    if (step.text) appContext.setNarration(step.text, `Bước ${idx + 1}/${total}`);
    if (step.line !== undefined) appContext.highlightPseudocodeLine(step.line);
  });

  document.querySelectorAll('[data-inspector-tab]').forEach((tab) => tab.addEventListener('click', () => {
    const t = tab.dataset.inspectorTab;
    document.querySelectorAll('[data-inspector-tab]').forEach((b) => b.classList.toggle('active', b === tab));
    ui.panelState.classList.toggle('hidden', t !== 'state');
    ui.panelPseudo.classList.toggle('hidden', t !== 'pseudocode');
    ui.panelTheory.classList.toggle('hidden', t !== 'theory');
  }));

  $('btn-sidebar-toggle').addEventListener('click', () => { ui.sidebar.classList.toggle('-translate-x-full'); ui.backdrop.classList.toggle('hidden'); });
  $('btn-inspector-toggle').addEventListener('click', () => ui.inspector.classList.toggle('translate-x-full'));
  ui.backdrop.addEventListener('click', closeDrawers);

  window.addEventListener('hashchange', () => {
    const id = location.hash.replace('#', '');
    if (id && MODULES.some((m) => m.id === id)) navigateTo(id);
  });

  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (e.key === 'Escape') { hideWeightPopover(); graphInput.closeModal(); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
      if (canvasEngine.deleteSelected()) appContext.showToast('Đã xóa đối tượng đang chọn');
    }
  });
}

async function init() {
  const saved = (() => { try { return localStorage.getItem('lab-theme'); } catch { return null; } })();
  applyTheme(saved !== 'light');
  renderSidebar();
  bindEvents();
  const [graphRes, isRes] = await Promise.all([fetch('./data/graph-theory.json'), fetch('./data/info-systems.json')]);
  appData = { graph: await graphRes.json(), is: await isRes.json() };
  populatePresets();
  navigateTo(location.hash.replace('#', '') || 'representation');
}

init().catch((err) => {
  console.error('Khởi tạo ứng dụng thất bại:', err);
  appContext.setNarration('Lỗi tải dữ liệu mô phỏng JSON. Vui lòng chạy ứng dụng qua Local Server hoặc GitHub Pages.', 'Lỗi');
});
