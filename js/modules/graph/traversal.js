/**
 * Graph Traversal Module (Chapter 2 — Exercise 2.5):
 * Step-by-step BFS (Queue + live BFS Trace Table) and DFS (Stack)
 * with Visited array, Traversal order, numeric-aware neighbor sorting, and Pseudocode sync.
 */

export function mount(ctx) {
  const { canvas, player, data } = ctx;
  const info = data.graph.modules.traversal;

  let algo = 'bfs';
  let startId = null;

  ctx.setTheoryHtml(ctx.renderTheory(info));

  function buildAdjacency(g) {
    const map = new Map(g.nodes.map((n) => [n.id, []]));
    for (const e of g.edges) {
      map.get(e.from)?.push({ to: e.to, edgeId: e.id });
      if (!g.directed) map.get(e.to)?.push({ to: e.from, edgeId: e.id });
    }
    const labelOf = new Map(g.nodes.map((n) => [n.id, n.label]));
    map.forEach((list) =>
      list.sort((a, b) => (labelOf.get(a.to) || '').localeCompare(labelOf.get(b.to) || '', undefined, { numeric: true }))
    );
    return map;
  }

  function renderInspector(g, { container = [], visited = [], order = [], current = null, traceRows = [] }) {
    const labelOf = new Map(g.nodes.map((n) => [n.id, n.label]));
    const isBfs = algo === 'bfs';
    const title = isBfs ? 'Hàng đợi (Queue — FIFO: Đầu → Cuối)' : 'Ngăn xếp (Stack — LIFO: Đỉnh ở bên phải)';
    const chips = container.length
      ? container.map((id, i) => {
          const isHead = isBfs ? i === 0 : i === container.length - 1;
          const cls = isHead ? 'bg-amber-500/25 border-amber-400 text-amber-200' : 'bg-sky-500/15 border-sky-500/40 text-sky-200';
          return `<span class="px-2 py-0.5 rounded border font-mono text-xs font-semibold ${cls}">${labelOf.get(id) || id}</span>`;
        }).join('')
      : '<span class="text-xs text-slate-500 font-mono">Rỗng []</span>';

    const visitedSet = new Set(visited);
    const visCells = g.nodes.map((n) => {
      const done = visitedSet.has(n.id);
      const isCur = n.id === current;
      const cls = isCur ? 'cell-active' : done ? 'cell-accepted' : 'text-slate-500';
      return `<td class="font-mono ${cls}">${done ? 'T' : 'F'}</td>`;
    }).join('');

    const orderHtml = order.length
      ? order.map((id, i) => `<span class="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 font-mono text-[11px] text-emerald-200">${i + 1}.${labelOf.get(id) || id}</span>`).join('<span class="text-slate-600 text-[10px]">→</span>')
      : '<span class="text-xs text-slate-500">Chưa duyệt đỉnh nào</span>';

    const traceSection = isBfs
      ? `<div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
          <div class="text-xs font-semibold text-amber-300">Bảng truy vết BFS (BFS Trace Table)</div>
          <div class="overflow-x-auto custom-scroll">
            <table class="sim-table text-[11px]">
              <thead>
                <tr>
                  <th>Bước</th>
                  <th>Đỉnh đang xét</th>
                  <th>Đỉnh mới thăm</th>
                  <th>Hàng đợi (Queue) sau xử lý</th>
                </tr>
              </thead>
              <tbody>
                ${traceRows.length
                  ? traceRows.map((r, i) => `
                    <tr class="${i === traceRows.length - 1 ? 'bg-amber-500/15' : ''}">
                      <td class="font-mono text-slate-400">${r.stepNo}</td>
                      <td class="font-mono font-semibold text-amber-200">${r.current}</td>
                      <td class="font-mono text-emerald-300">${r.newlyVisited}</td>
                      <td class="font-mono text-sky-300">[${r.queueAfter}]</td>
                    </tr>`).join('')
                  : '<tr><td colspan="4" class="text-slate-500">Bấm "Chạy" hoặc "Bước tiếp" để điền bảng truy vết</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`
      : '';

    ctx.setStateHtml(`
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-sky-300">${title}</div>
        <div class="flex flex-wrap items-center gap-1.5 min-h-[26px]">${chips}</div>
      </div>
      ${traceSection}
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-emerald-300">Thứ tự duyệt (Traversal Order)</div>
        <div class="flex flex-wrap items-center gap-1">${orderHtml}</div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-slate-200">Mảng đánh dấu (Visited[])</div>
        <div class="overflow-x-auto custom-scroll">
          <table class="sim-table">
            <thead><tr>${g.nodes.map((n) => `<th>${n.label}</th>`).join('')}</tr></thead>
            <tbody><tr>${visCells}</tr></tbody>
          </table>
        </div>
      </div>`);
  }

  function applyVisuals(g, { visited, container, current, activeEdge, treeEdges }) {
    canvas.resetVisualStates();
    const visitedSet = new Set(visited);
    const frontierSet = new Set(container);
    g.nodes.forEach((n) => {
      if (n.id === current) canvas.setNodeState(n.id, 'active');
      else if (visitedSet.has(n.id)) canvas.setNodeState(n.id, 'visited');
      else if (frontierSet.has(n.id)) canvas.setNodeState(n.id, 'frontier');
    });
    treeEdges.forEach((eid) => canvas.setEdgeState(eid, 'accepted'));
    if (activeEdge) canvas.setEdgeState(activeEdge, 'active');
  }

  function generateBfsSteps(g, sId) {
    const adj = buildAdjacency(g);
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const queue = [sId];
    const visited = [sId];
    const visitedSet = new Set([sId]);
    const order = [];
    const treeEdges = new Set();
    const traceRows = [{ stepNo: 0, current: 'Khởi tạo', newlyVisited: lbl.get(sId), queueAfter: lbl.get(sId) }];
    const steps = [];

    const pushStep = (line, text, current = null, activeEdge = null) => {
      const snap = {
        container: [...queue], visited: [...visited], order: [...order],
        current, activeEdge, treeEdges: new Set(treeEdges),
        traceRows: traceRows.map((r) => ({ ...r })),
      };
      steps.push({ line, text, apply() { applyVisuals(g, snap); renderInspector(g, snap); } });
    };

    pushStep(0, `Bước 0 (Khởi tạo BFS từ đỉnh ${lbl.get(sId)}): đưa ${lbl.get(sId)} vào Queue và đánh dấu Visited.`, sId);

    let traceNo = 0;
    while (queue.length) {
      const u = queue.shift();
      order.push(u);
      traceNo += 1;
      const newlyAdded = [];
      const rowRef = { stepNo: traceNo, current: lbl.get(u), newlyVisited: '—', queueAfter: queue.map((id) => lbl.get(id)).join(', ') };
      traceRows.push(rowRef);
      pushStep(2, `Bước ${traceNo}: Lấy đỉnh đầu hàng đợi u = ${lbl.get(u)} (Dequeue) để xét các đỉnh kề.`, u);

      for (const { to: v, edgeId } of adj.get(u) || []) {
        if (!visitedSet.has(v)) {
          visitedSet.add(v);
          visited.push(v);
          queue.push(v);
          treeEdges.add(edgeId);
          newlyAdded.push(lbl.get(v));
          rowRef.newlyVisited = newlyAdded.join(', ');
          rowRef.queueAfter = queue.map((id) => lbl.get(id)).join(', ');
          pushStep(5, `Xét (${lbl.get(u)}, ${lbl.get(v)}): đỉnh ${lbl.get(v)} chưa thăm → đánh dấu Visited, đẩy vào Queue [${rowRef.queueAfter}].`, u, edgeId);
        } else {
          pushStep(4, `Xét (${lbl.get(u)}, ${lbl.get(v)}): đỉnh ${lbl.get(v)} đã thăm → bỏ qua.`, u, edgeId);
        }
      }
    }
    pushStep(1, `Hàng đợi Queue rỗng — Hoàn tất BFS! Thứ tự duyệt: ${order.map((id) => lbl.get(id)).join(' → ')}.`, null);
    return steps;
  }

  function generateDfsSteps(g, sId) {
    const adj = buildAdjacency(g);
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const stack = [sId], visited = [], visitedSet = new Set(), order = [], parentEdge = new Map(), treeEdges = new Set(), steps = [];

    const pushStep = (line, text, current = null, activeEdge = null) => {
      const snap = { container: [...stack], visited: [...visited], order: [...order], current, activeEdge, treeEdges: new Set(treeEdges), traceRows: [] };
      steps.push({ line, text, apply() { applyVisuals(g, snap); renderInspector(g, snap); } });
    };

    pushStep(0, `Khởi tạo DFS từ đỉnh ${lbl.get(sId)}: đẩy ${lbl.get(sId)} vào Stack.`, sId);
    while (stack.length) {
      const u = stack.pop();
      if (visitedSet.has(u)) { pushStep(3, `Lấy u = ${lbl.get(u)} từ Stack nhưng đã thăm trước đó → bỏ qua.`, u); continue; }
      visitedSet.add(u); visited.push(u); order.push(u);
      if (parentEdge.has(u)) treeEdges.add(parentEdge.get(u));
      pushStep(4, `Pop u = ${lbl.get(u)} từ đỉnh Stack → đánh dấu Visited và thăm đỉnh ${lbl.get(u)}.`, u, parentEdge.get(u) || null);

      for (const { to: v, edgeId } of [...(adj.get(u) || [])].reverse()) {
        if (!visitedSet.has(v)) {
          stack.push(v); parentEdge.set(v, edgeId);
          pushStep(5, `Kề ${lbl.get(v)} của ${lbl.get(u)} chưa thăm → đẩy ${lbl.get(v)} vào đỉnh Stack.`, u, edgeId);
        }
      }
    }
    pushStep(1, `Ngăn xếp Stack rỗng — Hoàn tất DFS! Thứ tự duyệt: ${order.map((id) => lbl.get(id)).join(' → ')}.`, null);
    return steps;
  }

  function renderToolbar(g) {
    if (g.startNodeId && g.nodes.some((n) => n.id === g.startNodeId)) startId = g.startNodeId;
    if (!g.nodes.some((n) => n.id === startId)) startId = g.nodes[0]?.id || null;
    const opts = g.nodes.map((n) => `<option value="${n.id}" ${n.id === startId ? 'selected' : ''}>Đỉnh ${n.label}</option>`).join('');
    ctx.toolbarSlot.innerHTML = `
      <div class="inline-flex rounded-md bg-shell p-0.5 border border-hairline">
        <button type="button" data-alg="bfs" class="tool-btn ${algo === 'bfs' ? 'active' : ''}">BFS (Queue + Bảng truy vết)</button>
        <button type="button" data-alg="dfs" class="tool-btn ${algo === 'dfs' ? 'active' : ''}">DFS (Stack)</button>
      </div>
      <select id="trav-start" class="text-xs bg-shell text-slate-200 border border-hairline rounded-md px-2 py-1 focus:outline-none focus:border-sky-400">
        ${opts || '<option value="">Trống</option>'}
      </select>`;
    ctx.toolbarSlot.querySelectorAll('[data-alg]').forEach((b) => b.addEventListener('click', () => { algo = b.dataset.alg; rebuild(); }));
    ctx.toolbarSlot.querySelector('#trav-start')?.addEventListener('change', (e) => { startId = e.target.value; rebuild(); });
  }

  function rebuild() {
    const g = canvas.getGraph();
    renderToolbar(g);
    ctx.setPseudocode(algo === 'bfs' ? info.pseudocodeBfs : info.pseudocodeDfs);
    if (!g.nodes.length || !startId) {
      player.setSteps([]);
      renderInspector(g, {});
      ctx.setNarration('Hãy thêm ít nhất 1 đỉnh hoặc tải Đồ thị mẫu 10 đỉnh để chạy duyệt đồ thị.', 'Trống');
      return;
    }
    const steps = algo === 'bfs' ? generateBfsSteps(g, startId) : generateDfsSteps(g, startId);
    canvas.resetVisualStates();
    renderInspector(g, { container: [startId], visited: [], order: [], traceRows: [] });
    player.setSteps(steps);
    ctx.setNarration(`Sẵn sàng chạy ${algo.toUpperCase()} từ đỉnh ${g.nodes.find((n) => n.id === startId)?.label} (${steps.length} bước). Bấm "Chạy" hoặc "Bước tiếp theo".`, 'Sẵn sàng');
  }

  const offChange = canvas.onChange(() => rebuild());
  rebuild();
  return { destroy() { offChange(); } };
}
