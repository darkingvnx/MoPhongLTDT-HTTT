/**
 * Topological Sort Module (DAG):
 * Step-by-step Kahn's Algorithm (In-degree Queue) and DFS Post-order
 * with automatic Cycle Detection and live In-degree / Stack state tables.
 */

export function mount(ctx) {
  const { canvas, player, data } = ctx;
  const info = data.graph.modules['topo-sort'];
  let algo = 'kahn'; // 'kahn' | 'dfs'

  ctx.setTheoryHtml(ctx.renderTheory(info));

  function buildDirectedAdj(g) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const adj = new Map(g.nodes.map((n) => [n.id, []]));
    g.edges.forEach((e) => adj.get(e.from)?.push({ to: e.to, edgeId: e.id }));
    adj.forEach((list) => list.sort((a, b) => (lbl.get(a.to) || '').localeCompare(lbl.get(b.to) || '', undefined, { numeric: true })));
    return { adj, lbl };
  }

  function renderKahnState(g, { inDeg, queue, order, activeId = null, cycleIds = new Set(), notice = '' }) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const rows = g.nodes.map((n) => {
      const deg = inDeg.get(n.id);
      const isCyc = cycleIds.has(n.id);
      const cls = isCyc ? 'text-rose-300 bg-rose-500/15 font-bold' : n.id === activeId ? 'cell-active' : order.includes(n.id) ? 'cell-accepted' : deg === 0 ? 'text-sky-300 font-semibold' : 'text-slate-300';
      return `<tr><td class="font-mono font-semibold text-slate-100">${n.label}</td><td class="font-mono ${cls}">${deg}</td><td class="text-[11px] ${isCyc ? 'text-rose-300' : order.includes(n.id) ? 'text-emerald-300' : 'text-slate-400'}">${isCyc ? 'Thuộc chu trình' : order.includes(n.id) ? 'Đã xếp' : deg === 0 ? 'Trong Queue' : 'Chờ'}</td></tr>`;
    }).join('');
    const qHtml = queue.length ? queue.map((id) => `<span class="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/40 font-mono text-xs text-sky-200">${lbl.get(id)}</span>`).join('') : '<span class="text-xs text-slate-500 font-mono">Rỗng []</span>';
    const ordHtml = order.length ? order.map((id, i) => `<span class="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 font-mono text-[11px] text-emerald-200">${i + 1}.${lbl.get(id)}</span>`).join('<span class="text-slate-600 text-[10px]">→</span>') : '<span class="text-xs text-slate-500">Chưa có</span>';
    ctx.setStateHtml(`
      ${notice}
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-sky-300">Hàng đợi bậc vào = 0 (Queue)</div>
        <div class="flex flex-wrap gap-1 min-h-[24px]">${qHtml}</div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-emerald-300">Thứ tự Tô-pô (${order.length}/${g.nodes.length})</div>
        <div class="flex flex-wrap items-center gap-1">${ordHtml}</div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-slate-200">Bảng bậc vào (In-degree[])</div>
        <table class="sim-table"><thead><tr><th>Đỉnh</th><th>deg⁻</th><th>Trạng thái</th></tr></thead><tbody>${rows}</tbody></table>
      </div>`);
  }

  function renderDfsState(g, { color, stack, cycleIds = new Set(), notice = '' }) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const colorText = { 0: ['Trắng (Chưa thăm)', 'text-slate-400'], 1: ['Xám (Đang duyệt)', 'text-amber-300 font-semibold'], 2: ['Đen (Hoàn tất)', 'text-emerald-300 font-semibold'] };
    const rows = g.nodes.map((n) => {
      const c = color.get(n.id) || 0;
      const isCyc = cycleIds.has(n.id);
      return `<tr><td class="font-mono font-semibold text-slate-100">${n.label}</td><td class="text-[11px] ${isCyc ? 'text-rose-300 font-bold' : colorText[c][1]}">${isCyc ? 'Chu trình!' : colorText[c][0]}</td></tr>`;
    }).join('');
    const revOrder = [...stack].reverse();
    const ordHtml = revOrder.length ? revOrder.map((id, i) => `<span class="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 font-mono text-[11px] text-emerald-200">${i + 1}.${lbl.get(id)}</span>`).join('<span class="text-slate-600 text-[10px]">→</span>') : '<span class="text-xs text-slate-500">Chưa chốt đỉnh nào</span>';
    ctx.setStateHtml(`
      ${notice}
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-emerald-300">Thứ tự Tô-pô (Đảo Stack hoàn tất)</div>
        <div class="flex flex-wrap items-center gap-1">${ordHtml}</div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-slate-200">Trạng thái màu DFS (3-Color Cycle Check)</div>
        <table class="sim-table"><thead><tr><th>Đỉnh</th><th>Trạng thái</th></tr></thead><tbody>${rows}</tbody></table>
      </div>`);
  }

  function buildKahn(g, notice) {
    const { adj, lbl } = buildDirectedAdj(g);
    const inDeg = new Map(g.nodes.map((n) => [n.id, 0]));
    g.edges.forEach((e) => inDeg.set(e.to, (inDeg.get(e.to) || 0) + 1));
    const queue = g.nodes.filter((n) => inDeg.get(n.id) === 0).map((n) => n.id);
    const order = [], removedEdges = new Set(), steps = [];

    const snap = (line, text, activeId = null, activeEdge = null, cycleIds = new Set()) => {
      const degC = new Map(inDeg), qC = [...queue], oC = [...order], rE = new Set(removedEdges), cC = new Set(cycleIds);
      steps.push({
        line, text,
        apply() {
          canvas.resetVisualStates();
          g.nodes.forEach((n) => {
            const idx = oC.indexOf(n.id);
            if (cC.has(n.id)) canvas.setNodeState(n.id, 'rejected', 'Chu trình');
            else if (n.id === activeId) canvas.setNodeState(n.id, 'active', `d⁻=${degC.get(n.id)}`);
            else if (idx >= 0) canvas.setNodeState(n.id, 'visited', `#${idx + 1}`);
            else if (qC.includes(n.id)) canvas.setNodeState(n.id, 'frontier', 'd⁻=0');
            else canvas.setNodeState(n.id, 'default', `d⁻=${degC.get(n.id)}`);
          });
          rE.forEach((eid) => canvas.setEdgeState(eid, 'accepted'));
          if (activeEdge) canvas.setEdgeState(activeEdge, 'active');
          renderKahnState(g, { inDeg: degC, queue: qC, order: oC, activeId, cycleIds: cC, notice });
        },
      });
    };

    snap(0, `Tính bậc vào deg⁻ cho mọi đỉnh. Các đỉnh có deg⁻ = 0 đưa vào Queue: [${queue.map((id) => lbl.get(id)).join(', ') || 'Rỗng'}].`);

    while (queue.length) {
      const u = queue.shift();
      order.push(u);
      snap(2, `Lấy đỉnh u = ${lbl.get(u)} khỏi Queue → xếp vào vị trí #${order.length} trong thứ tự Tô-pô.`, u);
      for (const { to: v, edgeId } of adj.get(u) || []) {
        inDeg.set(v, inDeg.get(v) - 1);
        removedEdges.add(edgeId);
        if (inDeg.get(v) === 0) {
          queue.push(v);
          snap(4, `Xóa cung (${lbl.get(u)} → ${lbl.get(v)}): deg⁻[${lbl.get(v)}] giảm còn 0 → đẩy ${lbl.get(v)} vào Queue!`, u, edgeId);
        } else {
          snap(3, `Xóa cung (${lbl.get(u)} → ${lbl.get(v)}): deg⁻[${lbl.get(v)}] giảm xuống ${inDeg.get(v)}.`, u, edgeId);
        }
      }
    }

    if (order.length < g.nodes.length) {
      const rem = new Set(g.nodes.filter((n) => !order.includes(n.id)).map((n) => n.id));
      snap(5, `PHÁT HIỆN CHU TRÌNH! Chỉ xếp được ${order.length}/${g.nodes.length} đỉnh. Các đỉnh còn lại {${[...rem].map((id) => lbl.get(id)).join(', ')}} có bậc vào > 0 nên không tồn tại thứ tự Tô-pô!`, null, null, rem);
    } else {
      snap(5, `Hoàn tất Kahn! Thứ tự Tô-pô hợp lệ: ${order.map((id) => lbl.get(id)).join(' → ')}.`);
    }
    return steps;
  }

  function buildDfsTopo(g, notice) {
    const { adj, lbl } = buildDirectedAdj(g);
    const color = new Map(g.nodes.map((n) => [n.id, 0])); // 0=white, 1=gray, 2=black
    const stack = [], treeEdges = new Set(), steps = [];
    let hasCycle = false, cycleIds = new Set(), cycleEdge = null;

    const snap = (line, text, activeId = null, activeEdge = null) => {
      const cC = new Map(color), sC = [...stack], tE = new Set(treeEdges), cycC = new Set(cycleIds), cEdge = cycleEdge;
      steps.push({
        line, text,
        apply() {
          canvas.resetVisualStates();
          const rev = [...sC].reverse();
          g.nodes.forEach((n) => {
            if (cycC.has(n.id)) canvas.setNodeState(n.id, 'rejected', 'Chu trình');
            else if (n.id === activeId) canvas.setNodeState(n.id, 'active');
            else if (cC.get(n.id) === 2) canvas.setNodeState(n.id, 'visited', `#${rev.indexOf(n.id) + 1}`);
            else if (cC.get(n.id) === 1) canvas.setNodeState(n.id, 'frontier', 'Xám');
          });
          tE.forEach((eid) => canvas.setEdgeState(eid, 'accepted'));
          if (activeEdge) canvas.setEdgeState(activeEdge, 'active');
          if (cEdge) canvas.setEdgeState(cEdge, 'rejected');
          renderDfsState(g, { color: cC, stack: sC, cycleIds: cycC, notice });
        },
      });
    };

    snap(0, 'Khởi tạo DFS Tô-pô: tô màu Trắng (0) cho tất cả đỉnh và Stack = [].');

    function dfs(u, pathStack) {
      color.set(u, 1);
      pathStack.push(u);
      snap(1, `Thăm đỉnh ${lbl.get(u)}: đánh dấu Xám (đang trên nhánh đệ quy).`, u);
      for (const { to: v, edgeId } of adj.get(u) || []) {
        if (hasCycle) return;
        if (color.get(v) === 1) {
          hasCycle = true;
          cycleEdge = edgeId;
          const cut = pathStack.indexOf(v);
          cycleIds = new Set(pathStack.slice(Math.max(0, cut)));
          snap(2, `PHÁT HIỆN CUNG NGƯỢC (${lbl.get(u)} → ${lbl.get(v)}) tới đỉnh Xám! Chu trình: ${[...cycleIds].map((id) => lbl.get(id)).join(' → ')} → ${lbl.get(v)}. Không phải DAG!`, u, edgeId);
          return;
        }
        if (color.get(v) === 0) {
          treeEdges.add(edgeId);
          snap(3, `Đi theo cung (${lbl.get(u)} → ${lbl.get(v)}) xuống đỉnh Trắng ${lbl.get(v)}.`, u, edgeId);
          dfs(v, pathStack);
          if (hasCycle) return;
        }
      }
      pathStack.pop();
      color.set(u, 2);
      stack.push(u);
      snap(4, `Xong toàn bộ nhánh của ${lbl.get(u)}: đánh dấu Đen và đẩy ${lbl.get(u)} vào Stack.`, u);
    }

    for (const n of g.nodes) {
      if (hasCycle) break;
      if (color.get(n.id) === 0) dfs(n.id, []);
    }
    if (!hasCycle) {
      const ord = [...stack].reverse();
      snap(5, `Hoàn tất DFS! Đảo ngược Stack thu được thứ tự Tô-pô: ${ord.map((id) => lbl.get(id)).join(' → ')}.`);
    }
    return steps;
  }

  function renderToolbar() {
    ctx.toolbarSlot.innerHTML = `
      <div class="inline-flex rounded-md bg-shell p-0.5 border border-hairline">
        <button type="button" data-alg="kahn" class="tool-btn ${algo === 'kahn' ? 'active' : ''}">Kahn (Bậc vào + Queue)</button>
        <button type="button" data-alg="dfs" class="tool-btn ${algo === 'dfs' ? 'active' : ''}">DFS (Post-order + 3 màu)</button>
      </div>`;
    ctx.toolbarSlot.querySelectorAll('[data-alg]').forEach((b) => b.addEventListener('click', () => { algo = b.dataset.alg; rebuild(); }));
  }

  function rebuild() {
    const g = canvas.getGraph();
    renderToolbar();
    ctx.setPseudocode(algo === 'kahn' ? info.pseudocodeKahn : info.pseudocodeDfs);
    if (!g.nodes.length) {
      player.setSteps([]);
      ctx.setStateHtml('<p class="text-xs text-slate-400">Hãy vẽ hoặc tải mẫu đồ thị có hướng (DAG) để sắp xếp Tô-pô.</p>');
      return;
    }
    const notice = !g.directed ? '<div class="rounded-md bg-amber-500/15 border border-amber-500/35 p-2 text-[11px] text-amber-200">Lưu ý: Sắp xếp Tô-pô áp dụng cho đồ thị CÓ HƯỚNG không chu trình (DAG). Hãy bật "Có hướng" để xem mũi tên cung.</div>' : '';
    const steps = algo === 'kahn' ? buildKahn(g, notice) : buildDfsTopo(g, notice);
    canvas.resetVisualStates();
    player.setSteps(steps);
    steps[0]?.apply();
    ctx.setNarration(`Sẵn sàng chạy Sắp xếp Tô-pô (${algo === 'kahn' ? 'Kahn' : 'DFS'}, ${steps.length} bước).`, 'Sẵn sàng');
  }

  const offChange = canvas.onChange(() => rebuild());
  rebuild();
  return { destroy() { offChange(); } };
}
