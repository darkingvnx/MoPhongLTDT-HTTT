/**
 * Minimum Spanning Tree (MST) Module: Step-by-step Prim and Kruskal
 * with live MST edge tracking, cycle rejection warning, and Disjoint Set (Union-Find) view.
 */

export function mount(ctx) {
  const { canvas, player, data } = ctx;
  const info = data.graph.modules.mst;

  let algo = 'kruskal';
  let startId = null;

  ctx.setTheoryHtml(ctx.renderTheory(info));

  function makeDsu(nodes) {
    const parent = new Map(nodes.map((n) => [n.id, n.id]));
    const find = (x) => {
      let r = x;
      while (parent.get(r) !== r) r = parent.get(r);
      return r;
    };
    const union = (a, b) => {
      const ra = find(a), rb = find(b);
      if (ra === rb) return false;
      parent.set(rb, ra);
      return true;
    };
    return { parent, find, union };
  }

  function renderPrimState(g, { inTree, mstEdges, totalWeight, notice = '' }) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const rows = mstEdges.map((e, i) => `
      <tr>
        <td class="font-mono text-slate-400">${i + 1}</td>
        <td class="font-mono text-emerald-300">${lbl.get(e.from)} — ${lbl.get(e.to)}</td>
        <td class="font-mono text-slate-100">${e.w}</td>
      </tr>`).join('');

    ctx.setStateHtml(`
      ${notice}
      <div class="rounded-lg bg-shell border border-hairline p-2.5 flex items-center justify-between text-xs">
        <span class="text-slate-300">Tổng trọng số MST:</span>
        <span class="font-mono text-sm font-bold text-emerald-300">${totalWeight}</span>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-sky-300">Tập đỉnh trong cây T (${inTree.size}/${g.nodes.length})</div>
        <div class="flex flex-wrap gap-1">${[...inTree].map((id) => `<span class="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 font-mono text-xs text-emerald-200">${lbl.get(id)}</span>`).join('')}</div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-emerald-300">Các cạnh đã chọn vào MST (${mstEdges.length})</div>
        ${rows ? `<table class="sim-table"><thead><tr><th>#</th><th>Cạnh</th><th>w</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="text-xs text-slate-500">Chưa chọn cạnh nào</p>'}
      </div>`);
  }

  function renderKruskalState(g, { sorted, statusMap, dsuParent, totalWeight, activeEdgeId = null, notice = '' }) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const rootOf = (id) => { let r = id; while (dsuParent.get(r) !== r) r = dsuParent.get(r); return r; };

    const groups = new Map();
    g.nodes.forEach((n) => {
      const r = rootOf(n.id);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(n.label);
    });

    const dsuChips = [...groups.entries()].map(([root, members]) => `
      <span class="px-2 py-0.5 rounded bg-elevated border border-hairline font-mono text-[11px] text-sky-200">
        {${members.join(', ')}} <span class="text-slate-500">(${lbl.get(root)})</span>
      </span>`).join('');

    const edgeRows = sorted.map((e) => {
      const st = statusMap.get(e.id) || 'wait';
      const isCur = e.id === activeEdgeId;
      const badge = st === 'accepted'
        ? '<span class="text-emerald-300 font-semibold">Chọn</span>'
        : st === 'rejected'
          ? '<span class="text-rose-300 font-semibold">Chu trình!</span>'
          : '<span class="text-slate-500">Chờ</span>';
      return `<tr class="${isCur ? 'bg-amber-500/15' : ''}">
        <td class="font-mono text-slate-200">${lbl.get(e.from)} — ${lbl.get(e.to)}</td>
        <td class="font-mono text-sky-300">${e.w}</td>
        <td>${badge}</td>
      </tr>`;
    }).join('');

    ctx.setStateHtml(`
      ${notice}
      <div class="rounded-lg bg-shell border border-hairline p-2.5 flex items-center justify-between text-xs">
        <span class="text-slate-300">Tổng trọng số MST:</span>
        <span class="font-mono text-sm font-bold text-emerald-300">${totalWeight}</span>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-sky-300">Disjoint Set (Union-Find — ${groups.size} tập rời nhau)</div>
        <div class="flex flex-wrap gap-1">${dsuChips}</div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-slate-200">Danh sách cạnh sắp xếp tăng dần</div>
        <table class="sim-table"><thead><tr><th>Cạnh</th><th>w</th><th>Trạng thái</th></tr></thead><tbody>${edgeRows}</tbody></table>
      </div>`);
  }

  function buildPrim(g) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const notice = g.directed ? '<div class="rounded-md bg-amber-500/15 border border-amber-500/35 p-2 text-[11px] text-amber-200">Lưu ý: MST áp dụng cho đồ thị vô hướng — thuật toán tự coi cạnh là vô hướng.</div>' : '';
    const inTree = new Set([startId]);
    const mstEdges = [];
    let total = 0;
    const steps = [];

    const pushStep = (line, text, activeEdge = null, activeNode = null) => {
      const tC = new Set(inTree), eC = [...mstEdges], tot = total;
      steps.push({
        line, text,
        apply() {
          canvas.resetVisualStates();
          tC.forEach((id) => canvas.setNodeState(id, 'visited'));
          if (activeNode) canvas.setNodeState(activeNode, 'active');
          eC.forEach((e) => canvas.setEdgeState(e.id, 'accepted'));
          if (activeEdge) canvas.setEdgeState(activeEdge, 'active');
          renderPrimState(g, { inTree: tC, mstEdges: eC, totalWeight: tot, notice });
        },
      });
    };

    pushStep(0, `Khởi tạo Prim tại đỉnh gốc ${lbl.get(startId)}: T = {${lbl.get(startId)}}, MST = [].`, null, startId);

    while (inTree.size < g.nodes.length) {
      let best = null;
      for (const e of g.edges) {
        const w = g.weighted ? Number(e.weight) : 1;
        const aIn = inTree.has(e.from), bIn = inTree.has(e.to);
        if (aIn !== bIn && (!best || w < best.w)) {
          best = { id: e.id, from: aIn ? e.from : e.to, to: aIn ? e.to : e.from, w };
        }
      }
      if (!best) {
        pushStep(3, `Không còn cạnh cắt nối ra ngoài tập T — Đồ thị không liên thông! Dừng với ${mstEdges.length} cạnh (tổng = ${total}).`);
        break;
      }
      pushStep(2, `Xét các cạnh nối từ T ra ngoài: cạnh nhẹ nhất là (${lbl.get(best.from)} — ${lbl.get(best.to)}, w=${best.w}).`, best.id, best.to);
      inTree.add(best.to);
      mstEdges.push(best);
      total += best.w;
      pushStep(4, `Thêm đỉnh ${lbl.get(best.to)} vào T và chốt cạnh (${lbl.get(best.from)} — ${lbl.get(best.to)}) vào MST. Tổng trọng số = ${total}.`, null, best.to);
    }

    if (inTree.size === g.nodes.length) {
      pushStep(1, `Hoàn tất Prim! Cây khung nhỏ nhất gồm ${mstEdges.length} cạnh với tổng trọng số = ${total}.`);
    }
    return steps;
  }

  function buildKruskal(g) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const notice = g.directed ? '<div class="rounded-md bg-amber-500/15 border border-amber-500/35 p-2 text-[11px] text-amber-200">Lưu ý: MST áp dụng cho đồ thị vô hướng — thuật toán tự coi cạnh là vô hướng.</div>' : '';
    const sorted = g.edges.map((e) => ({ id: e.id, from: e.from, to: e.to, w: g.weighted ? Number(e.weight) : 1 })).sort((a, b) => a.w - b.w);
    const dsu = makeDsu(g.nodes);
    const statusMap = new Map();
    const mstEdges = [];
    let total = 0;
    const steps = [];

    const pushStep = (line, text, activeEdgeId = null, rejectedEdgeId = null) => {
      const sMap = new Map(statusMap), dMap = new Map(dsu.parent), eC = [...mstEdges], tot = total;
      steps.push({
        line, text,
        apply() {
          canvas.resetVisualStates();
          const touched = new Set();
          eC.forEach((e) => { touched.add(e.from); touched.add(e.to); canvas.setEdgeState(e.id, 'accepted'); });
          touched.forEach((id) => canvas.setNodeState(id, 'visited'));
          if (activeEdgeId) {
            const ae = sorted.find((x) => x.id === activeEdgeId);
            if (ae) { canvas.setNodeState(ae.from, 'active'); canvas.setNodeState(ae.to, 'active'); }
            canvas.setEdgeState(activeEdgeId, 'active');
          }
          if (rejectedEdgeId) {
            const re = sorted.find((x) => x.id === rejectedEdgeId);
            if (re) { canvas.setNodeState(re.from, 'rejected'); canvas.setNodeState(re.to, 'rejected'); }
            canvas.setEdgeState(rejectedEdgeId, 'rejected');
          }
          renderKruskalState(g, { sorted, statusMap: sMap, dsuParent: dMap, totalWeight: tot, activeEdgeId: activeEdgeId || rejectedEdgeId, notice });
        },
      });
    };

    pushStep(0, `Sắp xếp ${sorted.length} cạnh theo trọng số tăng dần và khởi tạo ${g.nodes.length} tập rời nhau (Disjoint Set).`);

    for (const e of sorted) {
      if (mstEdges.length >= g.nodes.length - 1) break;
      const ru = dsu.find(e.from), rv = dsu.find(e.to);
      pushStep(2, `Xét cạnh (${lbl.get(e.from)} — ${lbl.get(e.to)}, w=${e.w}): Find(${lbl.get(e.from)})=${lbl.get(ru)}, Find(${lbl.get(e.to)})=${lbl.get(rv)}.`, e.id);
      if (ru !== rv) {
        dsu.union(e.from, e.to);
        statusMap.set(e.id, 'accepted');
        mstEdges.push(e);
        total += e.w;
        pushStep(4, `Hai gốc khác nhau → Hợp nhất (Union) và CHỌN cạnh (${lbl.get(e.from)} — ${lbl.get(e.to)}) vào MST. Tổng = ${total}.`);
      } else {
        statusMap.set(e.id, 'rejected');
        pushStep(5, `CẢNH BÁO CHU TRÌNH: ${lbl.get(e.from)} và ${lbl.get(e.to)} đã chung tập gốc ${lbl.get(ru)} → LOẠI BỎ cạnh (${lbl.get(e.from)} — ${lbl.get(e.to)})!`, null, e.id);
      }
    }

    pushStep(4, `Hoàn tất Kruskal! Đã chọn ${mstEdges.length}/${Math.max(0, g.nodes.length - 1)} cạnh với tổng trọng số MST = ${total}.`);
    return steps;
  }

  function renderToolbar(g) {
    if (g.startNodeId && g.nodes.some((n) => n.id === g.startNodeId)) startId = g.startNodeId;
    if (!g.nodes.some((n) => n.id === startId)) startId = g.nodes[0]?.id || null;
    const opts = g.nodes.map((n) => `<option value="${n.id}" ${n.id === startId ? 'selected' : ''}>Gốc ${n.label}</option>`).join('');
    ctx.toolbarSlot.innerHTML = `
      <div class="inline-flex rounded-md bg-shell p-0.5 border border-hairline">
        <button type="button" data-alg="kruskal" class="tool-btn ${algo === 'kruskal' ? 'active' : ''}">Kruskal (DSU)</button>
        <button type="button" data-alg="prim" class="tool-btn ${algo === 'prim' ? 'active' : ''}">Prim</button>
      </div>
      ${algo === 'prim' ? `<select id="mst-start" class="text-xs bg-shell text-slate-200 border border-hairline rounded px-2 py-1">${opts}</select>` : ''}`;

    ctx.toolbarSlot.querySelectorAll('[data-alg]').forEach((b) => b.addEventListener('click', () => { algo = b.dataset.alg; rebuild(); }));
    ctx.toolbarSlot.querySelector('#mst-start')?.addEventListener('change', (e) => { startId = e.target.value; rebuild(); });
  }

  function rebuild() {
    const g = canvas.getGraph();
    renderToolbar(g);
    ctx.setPseudocode(algo === 'prim' ? info.pseudocodePrim : info.pseudocodeKruskal);
    if (g.nodes.length < 2) {
      player.setSteps([]);
      ctx.setStateHtml('<p class="text-xs text-slate-400">Cần ít nhất 2 đỉnh có cạnh nối để tìm Cây khung nhỏ nhất (MST).</p>');
      return;
    }
    const steps = algo === 'prim' ? buildPrim(g) : buildKruskal(g);
    canvas.resetVisualStates();
    player.setSteps(steps);
    steps[0]?.apply();
    ctx.setNarration(`Sẵn sàng chạy ${algo === 'prim' ? 'Prim' : 'Kruskal'} tìm Cây khung nhỏ nhất (${steps.length} bước).`, 'Sẵn sàng');
  }

  const offChange = canvas.onChange(() => rebuild());
  rebuild();
  return { destroy() { offChange(); } };
}
