/**
 * Graph Quick Input Modal (Edge List, Adjacency Matrix, Import/Export)
 * and Live Property Inspector (Node & Edge real-time editor synced with Canvas).
 */
import { applyLayout, parseEdgeList, parseAdjacencyMatrix, exportGraphText, exportGraphJson } from './graph-layout.js';

const GROUP_OPTIONS = [
  { val: 'default', label: 'Mặc định (Xám)' },
  { val: 'comp0', label: 'Nhóm 1 (Xanh dương)' },
  { val: 'comp1', label: 'Nhóm 2 (Xanh lá)' },
  { val: 'comp2', label: 'Nhóm 3 (Vàng cam)' },
  { val: 'comp3', label: 'Nhóm 4 (Tím)' },
  { val: 'comp4', label: 'Nhóm 5 (Đỏ hồng)' },
];

export function initGraphInput({ canvas, player, stageViewport, onGraphImported, showToast }) {
  let modalOpen = false;
  let activeTab = 'edge-list'; // 'edge-list' | 'matrix' | 'io'
  let inspectorVisible = true;
  let isGraphMode = true;

  // Floating Property Inspector Container
  const propBox = document.createElement('div');
  propBox.id = 'graph-prop-inspector';
  propBox.className = 'hidden absolute top-3 right-3 z-20 w-64 rounded-xl bg-panel/95 border border-sky-400/40 shadow-2xl p-3 backdrop-blur-sm text-xs space-y-2.5';
  stageViewport.appendChild(propBox);

  // Quick Input Modal Overlay
  const modal = document.createElement('div');
  modal.id = 'graph-quick-modal';
  modal.className = 'hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4';
  document.body.appendChild(modal);

  function renderPropertyInspector(sel) {
    if (!isGraphMode || !sel || !inspectorVisible) {
      propBox.classList.add('hidden');
      return;
    }
    const g = canvas.getGraph();
    propBox.classList.remove('hidden');

    if (sel.type === 'node') {
      const n = sel.item, isStart = g.startNodeId === n.id, isEnd = g.endNodeId === n.id;
      const grpOpts = GROUP_OPTIONS.map((o) => `<option value="${o.val}" ${(n.group || 'default') === o.val ? 'selected' : ''}>${o.label}</option>`).join('');
      propBox.innerHTML = `
        <div class="flex items-center justify-between border-b border-hairline pb-1.5">
          <span class="font-semibold text-sky-300">Thuộc tính Đỉnh (${n.label})</span>
          <button type="button" id="pi-close" class="text-slate-400 hover:text-white px-1">✕</button>
        </div>
        <div class="space-y-2">
          <div><label class="text-[11px] text-slate-400 block mb-0.5">Tên / Nhãn (Label)</label><input id="pi-label" value="${n.label}" maxlength="10" class="w-full font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100 focus:border-sky-400 focus:outline-none" /></div>
          <div class="grid grid-cols-2 gap-1.5">
            <div><label class="text-[11px] text-slate-400 block mb-0.5">Tọa độ X</label><input id="pi-x" type="number" value="${Math.round(n.x)}" class="w-full font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" /></div>
            <div><label class="text-[11px] text-slate-400 block mb-0.5">Tọa độ Y</label><input id="pi-y" type="number" value="${Math.round(n.y)}" class="w-full font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" /></div>
          </div>
          <div><label class="text-[11px] text-slate-400 block mb-0.5">Màu / Nhóm (Group)</label><select id="pi-group" class="w-full bg-shell border border-hairline rounded px-2 py-1 text-slate-100">${grpOpts}</select></div>
          <div class="grid grid-cols-2 gap-1.5 pt-0.5">
            <button type="button" id="pi-start" class="py-1 rounded border text-[11px] font-semibold ${isStart ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/20'}">${isStart ? '✓ Nguồn (S)' : 'Đặt Nguồn (S)'}</button>
            <button type="button" id="pi-end" class="py-1 rounded border text-[11px] font-semibold ${isEnd ? 'bg-purple-500 text-slate-950 border-purple-400' : 'bg-purple-500/10 text-purple-300 border-purple-500/35 hover:bg-purple-500/20'}">${isEnd ? '✓ Đích (T)' : 'Đặt Đích (T)'}</button>
          </div>
          <button type="button" id="pi-del" class="w-full py-1 rounded bg-rose-500/15 border border-rose-500/35 text-rose-300 hover:bg-rose-500/25 font-medium">Xóa đỉnh này</button>
        </div>`;

      propBox.querySelector('#pi-close').addEventListener('click', () => { inspectorVisible = false; propBox.classList.add('hidden'); });
      propBox.querySelector('#pi-label').addEventListener('change', (e) => { player.reset(); canvas.updateNode(n.id, { label: e.target.value }); });
      propBox.querySelector('#pi-x').addEventListener('change', (e) => { player.reset(); canvas.updateNode(n.id, { x: e.target.value }); });
      propBox.querySelector('#pi-y').addEventListener('change', (e) => { player.reset(); canvas.updateNode(n.id, { y: e.target.value }); });
      propBox.querySelector('#pi-group').addEventListener('change', (e) => { player.reset(); canvas.updateNode(n.id, { group: e.target.value }); });
      propBox.querySelector('#pi-start').addEventListener('click', () => { player.reset(); canvas.setSpecialRole('start', n.id); });
      propBox.querySelector('#pi-end').addEventListener('click', () => { player.reset(); canvas.setSpecialRole('end', n.id); });
      propBox.querySelector('#pi-del').addEventListener('click', () => { player.reset(); canvas.removeNode(n.id); showToast(`Đã xóa đỉnh ${n.label}`); });
      return;
    }

    const e = sel.item;
    const uLbl = g.nodes.find((x) => x.id === e.from)?.label || e.from;
    const vLbl = g.nodes.find((x) => x.id === e.to)?.label || e.to;
    propBox.innerHTML = `
      <div class="flex items-center justify-between border-b border-hairline pb-1.5">
        <span class="font-semibold text-amber-300">Thuộc tính Cạnh (${uLbl} ${g.directed ? '→' : '—'} ${vLbl})</span>
        <button type="button" id="pi-close" class="text-slate-400 hover:text-white px-1">✕</button>
      </div>
      <div class="space-y-2">
        <div class="grid grid-cols-2 gap-1.5">
          <div><label class="text-[11px] text-slate-400 block mb-0.5">Trọng số / Capacity</label><input id="pi-w" type="number" step="1" value="${e.weight}" class="w-full font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100 focus:border-sky-400 focus:outline-none" /></div>
          <div><label class="text-[11px] text-slate-400 block mb-0.5">Luồng (Flow)</label><input id="pi-flow" type="number" min="0" step="1" value="${e.flow || 0}" class="w-full font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" /></div>
        </div>
        <p class="text-[10px] text-slate-400">Hỗ trợ số âm cho Bellman-Ford; giá trị dương làm Capacity cho Max Flow.</p>
        <div class="grid grid-cols-2 gap-1.5">
          <button type="button" id="pi-rev" class="py-1 rounded bg-sky-500/15 border border-sky-500/35 text-sky-300 hover:bg-sky-500/25 font-medium">⇄ Đảo chiều</button>
          <button type="button" id="pi-del" class="py-1 rounded bg-rose-500/15 border border-rose-500/35 text-rose-300 hover:bg-rose-500/25 font-medium">Xóa cạnh</button>
        </div>
      </div>`;

    propBox.querySelector('#pi-close').addEventListener('click', () => { inspectorVisible = false; propBox.classList.add('hidden'); });
    propBox.querySelector('#pi-w').addEventListener('change', (ev) => { player.reset(); canvas.updateEdge(e.id, { weight: ev.target.value }); });
    propBox.querySelector('#pi-flow').addEventListener('change', (ev) => { player.reset(); canvas.updateEdge(e.id, { flow: ev.target.value }); });
    propBox.querySelector('#pi-rev').addEventListener('click', () => {
      player.reset();
      if (canvas.reverseEdge(e.id)) showToast(`Đã đảo chiều cạnh ${vLbl} → ${uLbl}`);
      else showToast('Cạnh ngược đã tồn tại trên đồ thị có hướng');
    });
    propBox.querySelector('#pi-del').addEventListener('click', () => { player.reset(); canvas.removeEdge(e.id); showToast('Đã xóa cạnh'); });
  }

  function renderModal() {
    if (!modalOpen) { modal.classList.add('hidden'); return; }
    modal.classList.remove('hidden');
    const g = canvas.getGraph();
    const curEdgeText = exportGraphText(g) || 'A B 4\nA C 2\nB D 5\nC D 1\nE';
    const curJsonText = exportGraphJson(g);

    const tabs = [
      { id: 'edge-list', label: '1. Danh sách cạnh' },
      { id: 'matrix', label: '2. Ma trận kề / Trọng số' },
      { id: 'io', label: '3. Import / Export' },
    ];
    const tabBtns = tabs.map((t) => `<button type="button" data-qtab="${t.id}" class="px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${activeTab === t.id ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:bg-elevated'}">${t.label}</button>`).join('');

    let bodyHtml = '';
    if (activeTab === 'edge-list') {
      bodyHtml = `
        <div class="space-y-3 text-xs">
          <p class="text-slate-400">Nhập mỗi dòng 1 cạnh: <code class="text-sky-300">u v</code> hoặc <code class="text-sky-300">u v w</code> (hỗ trợ trọng số âm / capacity), hoặc <code class="text-sky-300">7</code> cho đỉnh cô lập.</p>
          <textarea id="qi-edges" rows="8" class="w-full font-mono text-xs bg-shell border border-hairline rounded-lg p-2.5 text-slate-100 focus:border-sky-400 focus:outline-none">${curEdgeText}</textarea>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-3">
              <label class="inline-flex items-center gap-1.5 text-slate-300"><input id="qi-dir" type="checkbox" ${g.directed ? 'checked' : ''} class="accent-sky-400" /> Có hướng</label>
              <label class="inline-flex items-center gap-1.5 text-slate-300"><input id="qi-w" type="checkbox" ${g.weighted ? 'checked' : ''} class="accent-sky-400" /> Trọng số</label>
              <label class="inline-flex items-center gap-1.5 text-slate-300">Bố cục:
                <select id="qi-layout" class="bg-shell border border-hairline rounded px-2 py-1 text-slate-100">
                  <option value="force">Force-Directed (Lực đẩy)</option>
                  <option value="circular">Circular (Hình tròn)</option>
                  <option value="grid">Grid (Lưới đều)</option>
                </select>
              </label>
            </div>
            <button type="button" id="qi-apply-edges" class="px-4 py-1.5 rounded-md bg-sky-500 text-slate-950 font-semibold hover:bg-sky-400">Sinh đồ thị lên Canvas</button>
          </div>
        </div>`;
    } else if (activeTab === 'matrix') {
      const nDef = Math.min(8, Math.max(4, g.nodes.length || 4));
      const sampleMat = '0 4 2 0\n4 0 1 5\n2 1 0 8\n0 5 8 0';
      bodyHtml = `
        <div class="space-y-3 text-xs">
          <div class="flex flex-wrap items-center gap-2">
            <label class="text-slate-300 flex items-center gap-1.5">Số đỉnh N:
              <input id="qi-n" type="number" min="2" max="15" value="${nDef}" class="w-16 font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" />
            </label>
            <button type="button" id="qi-gen-mat" class="px-2.5 py-1 rounded bg-elevated border border-hairline text-sky-300 hover:border-sky-400">Tạo ma trận N×N</button>
            <input id="qi-labels" placeholder="Nhãn đỉnh (vd: A B C D — để trống là 1..N)" class="flex-1 min-w-[200px] font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" />
          </div>
          <p class="text-slate-400">Dán ma trận vuông (dùng <code class="text-sky-300">0</code>, <code class="text-sky-300">∞</code> hoặc <code class="text-sky-300">-</code> khi không có cạnh; số khác 0 là trọng số):</p>
          <textarea id="qi-matrix" rows="7" class="w-full font-mono text-xs bg-shell border border-hairline rounded-lg p-2.5 text-slate-100 focus:border-sky-400 focus:outline-none">${sampleMat}</textarea>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-3">
              <label class="inline-flex items-center gap-1.5 text-slate-300"><input id="qi-mdir" type="checkbox" ${g.directed ? 'checked' : ''} class="accent-sky-400" /> Có hướng</label>
              <select id="qi-mlayout" class="bg-shell border border-hairline rounded px-2 py-1 text-slate-100">
                <option value="circular">Circular (Hình tròn)</option>
                <option value="force">Force-Directed</option>
                <option value="grid">Grid (Lưới)</option>
              </select>
            </div>
            <button type="button" id="qi-apply-mat" class="px-4 py-1.5 rounded-md bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400">Tạo đồ thị từ Ma trận</button>
          </div>
          <div id="qi-mat-err" class="hidden text-rose-300 bg-rose-500/15 border border-rose-500/35 rounded p-2"></div>
        </div>`;
    } else {
      bodyHtml = `
        <div class="space-y-3 text-xs">
          <div class="flex items-center justify-between gap-2">
            <div class="inline-flex rounded bg-shell p-0.5 border border-hairline">
              <button type="button" id="qi-fmt-json" class="px-2.5 py-1 rounded bg-sky-500 text-slate-950 font-semibold">JSON</button>
              <button type="button" id="qi-fmt-txt" class="px-2.5 py-1 rounded text-slate-300 hover:text-white">Edge List</button>
            </div>
            <button type="button" id="qi-copy" class="px-3 py-1 rounded bg-elevated border border-hairline text-sky-300 hover:border-sky-400">Sao chép (Copy)</button>
          </div>
          <textarea id="qi-io-text" rows="9" class="w-full font-mono text-[11px] bg-shell border border-hairline rounded-lg p-2.5 text-slate-100 focus:border-sky-400 focus:outline-none">${curJsonText}</textarea>
          <div class="flex items-center justify-between gap-2">
            <span class="text-slate-400">Dán JSON hoặc Danh sách cạnh rồi bấm Nhập để khôi phục đồ thị.</span>
            <button type="button" id="qi-import" class="px-4 py-1.5 rounded-md bg-sky-500 text-slate-950 font-semibold hover:bg-sky-400">Nhập dữ liệu (Import)</button>
          </div>
        </div>`;
    }

    modal.innerHTML = `
      <div class="w-full max-w-2xl rounded-xl bg-panel border border-hairline shadow-2xl overflow-hidden">
        <div class="px-4 py-3 bg-shell border-b border-hairline flex items-center justify-between">
          <h3 class="text-sm font-bold text-slate-100">Nhập nhanh &amp; Xuất Đồ thị (Quick Input)</h3>
          <button type="button" id="qi-close" class="text-slate-400 hover:text-white text-sm px-1.5">✕</button>
        </div>
        <div class="px-4 pt-3 flex flex-wrap gap-1.5 border-b border-hairline pb-2.5 bg-shell/40">${tabBtns}</div>
        <div class="p-4">${bodyHtml}</div>
      </div>`;

    modal.querySelector('#qi-close').addEventListener('click', closeModal);
    modal.querySelectorAll('[data-qtab]').forEach((b) => b.addEventListener('click', () => { activeTab = b.dataset.qtab; renderModal(); }));

    if (activeTab === 'edge-list') {
      modal.querySelector('#qi-apply-edges').addEventListener('click', () => {
        const directed = modal.querySelector('#qi-dir').checked;
        const weightedChk = modal.querySelector('#qi-w').checked;
        const layout = modal.querySelector('#qi-layout').value;
        const parsed = parseEdgeList(modal.querySelector('#qi-edges').value, { directed });
        if (!parsed.nodes.length) return showToast('Vui lòng nhập ít nhất 1 đỉnh hoặc cạnh hợp lệ');
        const laid = applyLayout(parsed.nodes, parsed.edges, layout, canvas.width, canvas.height);
        const weighted = weightedChk || parsed.weighted;
        onGraphImported({ nodes: laid, edges: parsed.edges, directed, weighted });
        closeModal();
        showToast(`Đã tạo đồ thị (${laid.length} đỉnh, ${parsed.edges.length} cạnh)`);
      });
    } else if (activeTab === 'matrix') {
      modal.querySelector('#qi-gen-mat').addEventListener('click', () => {
        const n = Math.max(2, Math.min(15, Number(modal.querySelector('#qi-n').value) || 4));
        const mat = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (Math.abs(i - j) === 1 ? ((i + j) % 5) + 1 : 0)).join(' ')).join('\n');
        modal.querySelector('#qi-matrix').value = mat;
      });
      modal.querySelector('#qi-apply-mat').addEventListener('click', () => {
        const directed = modal.querySelector('#qi-mdir').checked;
        const layout = modal.querySelector('#qi-mlayout').value;
        const res = parseAdjacencyMatrix(modal.querySelector('#qi-matrix').value, {
          labelsText: modal.querySelector('#qi-labels').value, directed,
        });
        const errBox = modal.querySelector('#qi-mat-err');
        if (res.error) { errBox.textContent = res.error; errBox.classList.remove('hidden'); return; }
        const laid = applyLayout(res.nodes, res.edges, layout, canvas.width, canvas.height);
        onGraphImported({ nodes: laid, edges: res.edges, directed: res.directed, weighted: res.weighted });
        closeModal();
        showToast(`Đã sinh đồ thị từ ma trận ${laid.length}×${laid.length}`);
      });
    } else {
      const ta = modal.querySelector('#qi-io-text');
      const btnJson = modal.querySelector('#qi-fmt-json');
      const btnTxt = modal.querySelector('#qi-fmt-txt');
      btnJson.addEventListener('click', () => {
        ta.value = exportGraphJson(canvas.getGraph());
        btnJson.className = 'px-2.5 py-1 rounded bg-sky-500 text-slate-950 font-semibold';
        btnTxt.className = 'px-2.5 py-1 rounded text-slate-300 hover:text-white';
      });
      btnTxt.addEventListener('click', () => {
        ta.value = exportGraphText(canvas.getGraph());
        btnTxt.className = 'px-2.5 py-1 rounded bg-sky-500 text-slate-950 font-semibold';
        btnJson.className = 'px-2.5 py-1 rounded text-slate-300 hover:text-white';
      });
      modal.querySelector('#qi-copy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(ta.value); showToast('Đã sao chép vào Clipboard'); }
        catch { ta.select(); document.execCommand('copy'); showToast('Đã sao chép nội dung'); }
      });
      modal.querySelector('#qi-import').addEventListener('click', () => {
        const raw = ta.value.trim();
        if (!raw) return;
        if (raw.startsWith('{')) {
          try {
            const obj = JSON.parse(raw);
            if (!Array.isArray(obj.nodes)) throw new Error('Thiếu mảng nodes');
            onGraphImported(obj);
            closeModal();
            showToast(`Đã nhập JSON (${obj.nodes.length} đỉnh, ${(obj.edges || []).length} cạnh)`);
          } catch (err) { showToast(`JSON không hợp lệ: ${err.message}`); }
        } else {
          const parsed = parseEdgeList(raw, { directed: canvas.directed });
          if (!parsed.nodes.length) return showToast('Không đọc được đỉnh/cạnh nào');
          const laid = applyLayout(parsed.nodes, parsed.edges, 'force', canvas.width, canvas.height);
          onGraphImported({ nodes: laid, edges: parsed.edges, directed: canvas.directed, weighted: parsed.weighted || canvas.weighted });
          closeModal();
          showToast(`Đã nhập Edge List (${laid.length} đỉnh, ${parsed.edges.length} cạnh)`);
        }
      });
    }
  }

  function openModal(tab = 'edge-list') { activeTab = tab; modalOpen = true; renderModal(); }
  function closeModal() { modalOpen = false; modal.classList.add('hidden'); }

  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  canvas.onSelect((sel) => { if (sel) inspectorVisible = true; renderPropertyInspector(sel); });

  return {
    openModal,
    closeModal,
    setGraphMode(flag) {
      isGraphMode = Boolean(flag);
      if (!isGraphMode) propBox.classList.add('hidden');
      else renderPropertyInspector(canvas.getSelectedItem());
    },
    autoLayout(mode) {
      const g = canvas.getGraph();
      if (!g.nodes.length) return;
      const laid = applyLayout(g.nodes, g.edges, mode, canvas.width, canvas.height);
      onGraphImported({ ...g, nodes: laid });
      showToast(`Đã sắp xếp bố cục ${mode}`);
    },
  };
}
