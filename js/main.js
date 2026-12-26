/**
 * Application entry point, module registry, router, and shared workspace wiring.
 */
import { GraphCanvasEngine } from './core/canvas-engine.js';
import { PlayerControls } from './core/player-controls.js';

const MODULES = [
  { id: 'representation', subject: 'graph', title: 'Biểu diễn đồ thị', en: 'Graph Representation', desc: 'Ma trận kề (Adjacency Matrix) và Danh sách kề (Adjacency List) cập nhật theo thời gian thực.' },
  { id: 'traversal', subject: 'graph', title: 'Duyệt BFS & DFS', en: 'Graph Traversal', desc: 'Quan sát hàng đợi (Queue), ngăn xếp (Stack) và thứ tự duyệt các đỉnh.' },
  { id: 'shortest-path', subject: 'graph', title: 'Đường đi ngắn nhất', en: 'Shortest Path', desc: 'Mô phỏng Dijkstra, Bellman-Ford và Floyd-Warshall với thao tác giãn cạnh (Relaxation).' },
  { id: 'mst', subject: 'graph', title: 'Cây khung nhỏ nhất', en: 'Minimum Spanning Tree', desc: 'Thuật toán Prim và Kruskal kèm kiểm tra chu trình bằng Disjoint Set (DSU).' },
  { id: 'euler-hamilton', subject: 'graph', title: 'Euler, Hamilton & 2 phía', en: 'Euler, Hamilton & Bipartite', desc: 'Kiểm tra chu trình Euler, đường đi Hamilton và tô màu đồ thị 2 phía (Bipartite).' },
  { id: 'max-flow', subject: 'graph', title: 'Luồng cực đại', en: 'Max Flow — Ford-Fulkerson', desc: 'Tìm đường tăng luồng (Augmenting Path) trên mạng thặng dư (Residual Network).' },
  { id: 'is-pyramid', subject: 'is', title: 'Phân cấp HTTT', en: 'TPS · MIS · DSS · ESS', desc: 'Mô phỏng kim tự tháp HTTT: dữ liệu giao dịch TPS được tổng hợp lên MIS, DSS và ESS.' },
  { id: 'sdlc-sim', subject: 'is', title: 'Vòng đời phát triển', en: 'SDLC Models', desc: 'So sánh trực quan Waterfall, Agile và Spiral theo từng giai đoạn dự án.' },
  { id: 'dfd-sim', subject: 'is', title: 'Sơ đồ luồng dữ liệu', en: 'Data Flow Diagram', desc: 'Mô phỏng gói dữ liệu di chuyển, quy tắc cân bằng DFD và lỗi Lỗ đen / Phép màu.' },
  { id: 'erd-norm', subject: 'is', title: 'ERD & Chuẩn hóa', en: 'ERD & 1NF → 3NF', desc: 'Chuyển đổi quan hệ 1-1, 1-N, N-N và tách bảng chuẩn hóa từ 1NF lên 3NF.' },
  { id: 'decision-sim', subject: 'is', title: 'Bảng & Cây quyết định', en: 'Decision Table & Tree', desc: 'Tương tác xây dựng và kiểm thử điều kiện trên Bảng quyết định và Cây quyết định.' },
];

// Dynamic module loaders registered progressively in Phase 2 & Phase 3.
const MODULE_LOADERS = {};

const PRESETS = {
  basic: {
    directed: false, weighted: true,
    nodes: [{ id: 'A', rx: 0.2, ry: 0.3 }, { id: 'B', rx: 0.48, ry: 0.18 }, { id: 'C', rx: 0.78, ry: 0.3 }, { id: 'D', rx: 0.22, ry: 0.72 }, { id: 'E', rx: 0.5, ry: 0.62 }, { id: 'F', rx: 0.78, ry: 0.74 }].map((n) => ({ ...n, label: n.id })),
    edges: [['A','B',4],['A','D',2],['B','C',6],['B','E',3],['D','E',5],['E','C',1],['E','F',7],['C','F',4]].map(([from, to, weight], i) => ({ id: `e${i+1}`, from, to, weight })),
  },
  'weighted-dag': {
    directed: true, weighted: true,
    nodes: [{ id: 'S', rx: 0.16, ry: 0.5 }, { id: 'A', rx: 0.4, ry: 0.24 }, { id: 'B', rx: 0.4, ry: 0.76 }, { id: 'C', rx: 0.65, ry: 0.26 }, { id: 'D', rx: 0.65, ry: 0.74 }, { id: 'T', rx: 0.86, ry: 0.5 }].map((n) => ({ ...n, label: n.id })),
    edges: [['S','A',10],['S','B',5],['A','B',2],['B','A',3],['A','C',1],['B','D',9],['C','T',4],['D','T',6],['C','D',2]].map(([from, to, weight], i) => ({ id: `d${i+1}`, from, to, weight })),
  },
  bipartite: {
    directed: false, weighted: false,
    nodes: [{ id: 'U1', rx: 0.28, ry: 0.22 }, { id: 'U2', rx: 0.28, ry: 0.5 }, { id: 'U3', rx: 0.28, ry: 0.78 }, { id: 'V1', rx: 0.72, ry: 0.22 }, { id: 'V2', rx: 0.72, ry: 0.5 }, { id: 'V3', rx: 0.72, ry: 0.78 }].map((n) => ({ ...n, label: n.id })),
    edges: [['U1','V1'],['U1','V2'],['U2','V2'],['U2','V3'],['U3','V1'],['U3','V3']].map(([from, to], i) => ({ id: `b${i+1}`, from, to, weight: 1 })),
  },
};

const $ = (id) => document.getElementById(id);
const ui = {
  navGraph: $('nav-graph'), navIs: $('nav-is'), headerBadge: $('header-subject-badge'),
  headerTitle: $('header-module-title'), telemetry: $('header-telemetry'),
  statNodes: $('stat-nodes'), statEdges: $('stat-edges'), graphToolbar: $('graph-toolbar'),
  moduleSlot: $('module-toolbar-slot'), canvas: $('sim-canvas'), canvasHint: $('canvas-hint'),
  domStage: $('sim-dom-stage'), chkDirected: $('chk-directed'), chkWeighted: $('chk-weighted'),
  presetSelect: $('select-preset'), btnPreset: $('btn-load-preset'), btnClear: $('btn-clear-graph'),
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
  slider: $('player-slider'), counter: $('player-counter'), speedSelect: $('player-speed'),
});

let currentMeta = null, currentMod = null, editingEdgeId = null, toastTimer = null;

const appContext = {
  canvas: canvasEngine, player, domStage: ui.domStage, toolbarSlot: ui.moduleSlot,
  setNarration(text, badge = '') { ui.narration.textContent = text; if (badge) ui.stepBadge.textContent = badge; },
  setStateHtml(html) { ui.panelState.innerHTML = html; },
  setTheoryHtml(html) { ui.panelTheory.innerHTML = html; },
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

function renderSidebar() {
  const mk = (m) => `<button type="button" class="nav-item" data-module-id="${m.id}"><span class="truncate">${m.title}</span><span class="text-[10px] font-mono text-slate-500 shrink-0">${m.subject === 'graph' ? 'GT' : 'IS'}</span></button>`;
  ui.navGraph.innerHTML = MODULES.filter((m) => m.subject === 'graph').map(mk).join('');
  ui.navIs.innerHTML = MODULES.filter((m) => m.subject === 'is').map(mk).join('');
  document.querySelectorAll('.nav-item').forEach((btn) => btn.addEventListener('click', () => { navigateTo(btn.dataset.moduleId); closeDrawers(); }));
}

function updateSandboxPreview() {
  const g = canvasEngine.getGraph();
  ui.statNodes.textContent = g.nodes.length;
  ui.statEdges.textContent = g.edges.length;
  if (!currentMeta || currentMeta.subject !== 'graph' || currentMod) return;

  const map = new Map(g.nodes.map((n) => [n.id, n.label]));
  const rows = g.edges.map((e) => `<tr><td class="font-mono text-sky-300">${map.get(e.from) || e.from} ${g.directed ? '→' : '—'} ${map.get(e.to) || e.to}</td><td class="font-mono text-slate-200">${g.weighted ? e.weight : '1'}</td></tr>`).join('');
  appContext.setStateHtml(`
    <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-2">
      <div class="flex items-center justify-between text-xs"><span class="font-semibold text-slate-200">Tập đỉnh V (${g.nodes.length})</span><span class="font-mono text-[11px] text-sky-300">${g.directed ? 'Có hướng' : 'Vô hướng'}</span></div>
      <div class="flex flex-wrap gap-1.5">${g.nodes.map((n) => `<span class="px-2 py-0.5 rounded bg-elevated border border-hairline font-mono text-xs text-slate-200">${n.label}</span>`).join('') || '<span class="text-xs text-slate-500">Chưa có đỉnh nào</span>'}</div>
    </div>
    <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-2">
      <div class="text-xs font-semibold text-slate-200">Danh sách cạnh E (${g.edges.length})</div>
      ${g.edges.length ? `<table class="sim-table"><thead><tr><th>Cạnh</th><th>Trọng số</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="text-xs text-slate-500">Chọn "+ Cạnh" rồi kéo giữa hai đỉnh để tạo cạnh.</p>'}
    </div>`);

  player.setSteps(g.nodes.map((n, idx) => ({
    line: idx === 0 ? 1 : 2,
    text: `Kiểm thử Canvas: Đang quét đỉnh ${n.label} (${idx + 1}/${g.nodes.length}) và các cạnh liên thuộc.`,
    apply() {
      canvasEngine.resetVisualStates();
      g.nodes.slice(0, idx).forEach((p) => canvasEngine.setNodeState(p.id, 'visited'));
      canvasEngine.setNodeState(n.id, 'active', `#${idx + 1}`);
      g.edges.filter((e) => e.from === n.id || (!g.directed && e.to === n.id)).forEach((e) => canvasEngine.setEdgeState(e.id, 'highlight'));
    },
  })));
}

function mountFallback(meta) {
  appContext.setTheoryHtml(`<h3 class="text-sm font-semibold text-slate-100">${meta.title} (${meta.en})</h3><p>${meta.desc}</p><p class="text-slate-400">Khung giao diện &amp; bộ điều khiển Giai đoạn 1 đã sẵn sàng. Logic mô phỏng chuyên sâu sẽ được tích hợp ở ${meta.subject === 'graph' ? 'Giai đoạn 2' : 'Giai đoạn 3'}.</p>`);
  if (meta.subject === 'graph') {
    appContext.setPseudocode(['Graph G = (V, E)  // Tương tác trực tiếp trên Canvas', 'for each vertex u in V:', '    inspect(u) and highlight incident edges(u)', 'return ready_for_phase_2_modules']);
    appContext.setNarration('Canvas tương tác đã sẵn sàng: kéo thả đỉnh, thêm đỉnh/cạnh, sửa trọng số hoặc bấm "Chạy" để kiểm thử từng bước.', 'Canvas Ready');
    updateSandboxPreview();
  } else {
    ui.domStage.innerHTML = `<div class="max-w-2xl mx-auto mt-6 rounded-xl bg-panel border border-hairline p-6 space-y-4"><div class="flex items-center gap-2"><span class="px-2 py-0.5 text-xs font-mono rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">Hệ thống thông tin</span><span class="text-xs text-slate-400">Sẵn sàng cho Giai đoạn 3</span></div><h2 class="text-xl font-bold text-slate-100">${meta.title} <span class="text-slate-400 font-normal text-base">(${meta.en})</span></h2><p class="text-sm text-slate-300 leading-relaxed">${meta.desc}</p><div id="is-preview" class="rounded-lg bg-shell border border-hairline p-4 text-xs text-slate-300">Bấm nút <strong>Chạy</strong> hoặc <strong>Bước tiếp theo</strong> bên dưới để kiểm thử cơ chế điều khiển tiến độ.</div></div>`;
    appContext.setPseudocode(['Bước 1: Tiếp nhận dữ liệu đầu vào (Input)', 'Bước 2: Xử lý theo mô hình nghiệp vụ (Process)', 'Bước 3: Tổng hợp & xuất kết quả (Output)']);
    appContext.setStateHtml(`<div class="rounded-lg bg-shell border border-hairline p-3 text-xs text-slate-300">Module <strong>${meta.title}</strong> sử dụng sân khấu DOM/SVG chuyên biệt thay cho Canvas đồ thị.</div>`);
    appContext.setNarration(`Đang xem trước không gian làm việc của module ${meta.title}.`, 'Sẵn sàng');
    player.setSteps([
      { line: 0, text: `Bước 1/3 (${meta.title}): Tiếp nhận dữ liệu đầu vào mẫu.`, apply: () => { const el = $('is-preview'); if (el) el.innerHTML = '<span class="text-emerald-300 font-medium">Bước 1:</span> Đang tiếp nhận dữ liệu đầu vào cho mô hình.'; } },
      { line: 1, text: `Bước 2/3 (${meta.title}): Đang xử lý luồng thông tin và kiểm tra quy tắc.`, apply: () => { const el = $('is-preview'); if (el) el.innerHTML = '<span class="text-amber-300 font-medium">Bước 2:</span> Đang xử lý và biến đổi trạng thái hệ thống.'; } },
      { line: 2, text: `Bước 3/3 (${meta.title}): Hoàn tất mô phỏng và hiển thị kết quả đầu ra.`, apply: () => { const el = $('is-preview'); if (el) el.innerHTML = '<span class="text-sky-300 font-medium">Bước 3:</span> Hoàn tất quy trình mô phỏng thử nghiệm.'; } },
    ]);
  }
}

async function navigateTo(moduleId) {
  const meta = MODULES.find((m) => m.id === moduleId) || MODULES[0];
  if (currentMod?.destroy) currentMod.destroy();
  currentMod = null; currentMeta = meta;
  ui.moduleSlot.innerHTML = ''; player.reset(); canvasEngine.resetVisualStates(); hideWeightPopover();

  const isGraph = meta.subject === 'graph';
  ui.headerBadge.textContent = isGraph ? 'Lý thuyết đồ thị' : 'Hệ thống thông tin';
  ui.headerBadge.className = isGraph
    ? 'text-xs font-medium px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/25 shrink-0'
    : 'text-xs font-medium px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 shrink-0';
  ui.headerTitle.textContent = `${meta.title} (${meta.en})`;
  ui.telemetry.classList.toggle('hidden', !isGraph);
  ui.graphToolbar.classList.toggle('hidden', !isGraph);
  ui.canvas.classList.toggle('hidden', !isGraph);
  ui.canvasHint.classList.toggle('hidden', !isGraph);
  ui.domStage.classList.toggle('hidden', isGraph);

  document.querySelectorAll('.nav-item').forEach((b) => {
    b.classList.remove('active-graph', 'active-is');
    if (b.dataset.moduleId === meta.id) b.classList.add(isGraph ? 'active-graph' : 'active-is');
  });

  if (isGraph) requestAnimationFrame(() => canvasEngine.resize());
  if (location.hash !== `#${meta.id}`) history.replaceState(null, '', `#${meta.id}`);

  if (MODULE_LOADERS[meta.id]) { const mod = await MODULE_LOADERS[meta.id](); currentMod = mod.mount(appContext); }
  else mountFallback(meta);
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
  ui.weightPop.classList.remove('hidden');
  ui.weightInput.focus(); ui.weightInput.select();
}

function hideWeightPopover() { editingEdgeId = null; ui.weightPop.classList.add('hidden'); }

function loadPreset(key) {
  const p = PRESETS[key] || PRESETS.basic;
  ui.chkDirected.checked = p.directed; ui.chkWeighted.checked = p.weighted;
  canvasEngine.setGraph(p);
  appContext.showToast(`Đã tải đồ thị mẫu (${p.nodes.length} đỉnh, ${p.edges.length} cạnh)`);
}

function closeDrawers() {
  ui.sidebar.classList.add('-translate-x-full'); ui.backdrop.classList.add('hidden');
  ui.inspector.classList.add('translate-x-full');
}

function bindEvents() {
  document.querySelectorAll('[data-tool]').forEach((btn) => btn.addEventListener('click', () => {
    document.querySelectorAll('[data-tool]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active'); canvasEngine.setMode(btn.dataset.tool);
  }));
  ui.chkDirected.addEventListener('change', (e) => canvasEngine.setDirected(e.target.checked));
  ui.chkWeighted.addEventListener('change', (e) => canvasEngine.setWeighted(e.target.checked));
  ui.btnPreset.addEventListener('click', () => loadPreset(ui.presetSelect.value));
  ui.btnClear.addEventListener('click', () => { canvasEngine.clear(); appContext.showToast('Đã xóa sạch đồ thị'); });

  canvasEngine.onChange(() => updateSandboxPreview());
  canvasEngine.onRequestWeightEdit((edge, x, y) => showWeightPopover(edge, x, y));

  ui.weightForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (editingEdgeId) canvasEngine.updateEdgeWeight(editingEdgeId, ui.weightInput.value);
    hideWeightPopover();
  });

  player.onStepChange((step, idx, total) => {
    if (!step) { canvasEngine.resetVisualStates(); appContext.highlightPseudocodeLine(-1); ui.stepBadge.textContent = 'Sẵn sàng'; return; }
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

  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (e.key === 'Escape') hideWeightPopover();
    if ((e.key === 'Delete' || e.key === 'Backspace') && tag !== 'INPUT' && tag !== 'TEXTAREA') {
      if (canvasEngine.deleteSelected()) appContext.showToast('Đã xóa đối tượng đang chọn');
    }
  });
}

renderSidebar();
bindEvents();
loadPreset('basic');
navigateTo(location.hash.replace('#', '') || 'representation');
