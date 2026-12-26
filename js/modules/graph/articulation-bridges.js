/**
 * Articulation Points (Cut Vertices) & Bridges Module — Tarjan's DFS Algorithm.
 * Step-by-step disc[] / low[] tracking with highlighted bridges and critical vertices.
 */

export function mount(ctx) {
  const { canvas, player, data } = ctx;
  const info = data.graph.modules['articulation-bridges'];

  ctx.setTheoryHtml(ctx.renderTheory(info));
  ctx.setPseudocode(info.pseudocode);

  function renderState(g, { disc, low, parent, aps, bridges, activeId = null, notice = '' }) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const rows = g.nodes.map((n) => {
      const isAp = aps.has(n.id);
      const cls = isAp ? 'text-rose-300 font-bold bg-rose-500/15' : n.id === activeId ? 'cell-active' : disc.has(n.id) ? 'text-sky-200' : 'text-slate-500';
      return `<tr>
        <td class="font-mono font-semibold ${isAp ? 'text-rose-300' : 'text-slate-100'}">${n.label}</td>
        <td class="font-mono ${cls}">${disc.get(n.id) ?? '—'}</td>
        <td class="font-mono ${cls}">${low.get(n.id) ?? '—'}</td>
        <td class="font-mono text-slate-400">${parent.get(n.id) ? lbl.get(parent.get(n.id)) : '—'}</td>
      </tr>`;
    }).join('');

    const apList = [...aps].map((id) => `<span class="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 font-mono text-xs font-bold text-rose-200">${lbl.get(id)}</span>`).join('');
    const brList = [...bridges].map((eid) => {
      const e = g.edges.find((x) => x.id === eid);
      return e ? `<span class="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 font-mono text-xs font-bold text-amber-200">${lbl.get(e.from)}—${lbl.get(e.to)}</span>` : '';
    }).join('');

    ctx.setStateHtml(`
      ${notice}
      <div class="rounded-lg bg-shell border border-rose-500/35 p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-rose-300">Đỉnh khớp — Articulation Points (${aps.size})</div>
        <div class="flex flex-wrap gap-1">${apList || '<span class="text-xs text-slate-500">Chưa phát hiện</span>'}</div>
      </div>
      <div class="rounded-lg bg-shell border border-amber-500/35 p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-amber-300">Cạnh cầu — Bridges (${bridges.size})</div>
        <div class="flex flex-wrap gap-1">${brList || '<span class="text-xs text-slate-500">Chưa phát hiện</span>'}</div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-sky-300">Bảng Tarjan: disc[] &amp; low[]</div>
        <table class="sim-table"><thead><tr><th>Đỉnh</th><th>disc</th><th>low</th><th>parent</th></tr></thead><tbody>${rows}</tbody></table>
      </div>`);
  }

  function buildTarjanSteps(g, notice) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const adj = new Map(g.nodes.map((n) => [n.id, []]));
    g.edges.forEach((e) => {
      adj.get(e.from)?.push({ to: e.to, edgeId: e.id });
      adj.get(e.to)?.push({ to: e.from, edgeId: e.id });
    });
    adj.forEach((l) => l.sort((a, b) => (lbl.get(a.to) || '').localeCompare(lbl.get(b.to) || '', undefined, { numeric: true })));

    let timer = 0;
    const disc = new Map(), low = new Map(), parent = new Map();
    const aps = new Set(), bridges = new Set(), treeEdges = new Set(), backEdges = new Set();
    const steps = [];

    const snap = (line, text, activeId = null, activeEdge = null) => {
      const dC = new Map(disc), lC = new Map(low), pC = new Map(parent);
      const apC = new Set(aps), brC = new Set(bridges), teC = new Set(treeEdges), beC = new Set(backEdges);
      steps.push({
        line, text,
        apply() {
          canvas.resetVisualStates();
          g.nodes.forEach((n) => {
            const bdg = dC.has(n.id) ? `${dC.get(n.id)}/${lC.get(n.id)}` : null;
            if (apC.has(n.id)) canvas.setNodeState(n.id, 'rejected', `Khớp ${bdg}`);
            else if (n.id === activeId) canvas.setNodeState(n.id, 'active', bdg);
            else if (dC.has(n.id)) canvas.setNodeState(n.id, 'visited', bdg);
          });
          teC.forEach((eid) => canvas.setEdgeState(eid, 'accepted'));
          beC.forEach((eid) => canvas.setEdgeState(eid, 'highlight'));
          brC.forEach((eid) => canvas.setEdgeState(eid, 'rejected', 'Cầu!'));
          if (activeEdge && !brC.has(activeEdge)) canvas.setEdgeState(activeEdge, 'active');
          renderState(g, { disc: dC, low: lC, parent: pC, aps: apC, bridges: brC, activeId, notice });
        },
      });
    };

    snap(0, 'Khởi tạo Tarjan DFS: disc[*] = low[*] = 0, timer = 0. Xét đồ thị vô hướng nền để tìm Đỉnh khớp & Cầu.');

    function dfs(u) {
      disc.set(u, ++timer);
      low.set(u, timer);
      let children = 0;
      snap(1, `Thăm đỉnh ${lbl.get(u)}: gán disc[${lbl.get(u)}] = low[${lbl.get(u)}] = ${timer}.`, u);

      for (const { to: v, edgeId } of adj.get(u) || []) {
        if (!disc.has(v)) {
          children++;
          parent.set(v, u);
          treeEdges.add(edgeId);
          snap(2, `Cạnh cây (${lbl.get(u)} — ${lbl.get(v)}): đi sâu vào đỉnh chưa thăm ${lbl.get(v)}.`, u, edgeId);
          dfs(v);
          low.set(u, Math.min(low.get(u), low.get(v)));
          const isRootAp = !parent.has(u) && children > 1;
          const isNonRootAp = parent.has(u) && low.get(v) >= disc.get(u);
          const isBridge = low.get(v) > disc.get(u);
          if (isRootAp || isNonRootAp) aps.add(u);
          if (isBridge) bridges.add(edgeId);

          const flags = [];
          if (isBridge) flags.push(`low[${lbl.get(v)}]=${low.get(v)} > disc[${lbl.get(u)}]=${disc.get(u)} ⇒ CẦU!`);
          if (isRootAp) flags.push(`Gốc DFS có ${children} nhánh con ⇒ ĐỈNH KHỚP!`);
          else if (isNonRootAp) flags.push(`low[${lbl.get(v)}]=${low.get(v)} ≥ disc[${lbl.get(u)}]=${disc.get(u)} ⇒ ĐỈNH KHỚP!`);

          snap(flags.length ? 4 : 3, `Quay lui từ ${lbl.get(v)} về ${lbl.get(u)}: cập nhật low[${lbl.get(u)}] = ${low.get(u)}. ${flags.join(' ')}`, u, edgeId);
        } else if (v !== parent.get(u)) {
          backEdges.add(edgeId);
          const oldLow = low.get(u);
          low.set(u, Math.min(low.get(u), disc.get(v)));
          if (low.get(u) < oldLow) {
            snap(5, `Cạnh ngược (${lbl.get(u)} — ${lbl.get(v)}): cập nhật low[${lbl.get(u)}] = min(${oldLow}, disc[${lbl.get(v)}]=${disc.get(v)}) = ${low.get(u)}.`, u, edgeId);
          }
        }
      }
    }

    for (const n of g.nodes) if (!disc.has(n.id)) dfs(n.id);

    snap(6, `Hoàn tất Tarjan! Phát hiện ${aps.size} Đỉnh khớp (${[...aps].map((id) => lbl.get(id)).join(', ') || 'Không có'}) và ${bridges.size} Cạnh cầu.`);
    return steps;
  }

  function rebuild() {
    const g = canvas.getGraph();
    ctx.toolbarSlot.innerHTML = `<span class="text-xs font-mono text-sky-300 bg-sky-500/10 border border-sky-500/25 px-2.5 py-1 rounded-md">Tarjan DFS (disc / low) — O(|V| + |E|)</span>`;
    if (!g.nodes.length) {
      player.setSteps([]);
      ctx.setStateHtml('<p class="text-xs text-slate-400">Hãy vẽ hoặc tải đồ thị mẫu để tìm Đỉnh khớp &amp; Cầu.</p>');
      return;
    }
    const notice = g.directed ? '<div class="rounded-md bg-amber-500/15 border border-amber-500/35 p-2 text-[11px] text-amber-200">Lưu ý: Thuật toán Đỉnh khớp &amp; Cầu tự động xét trên đồ thị vô hướng nền.</div>' : '';
    const steps = buildTarjanSteps(g, notice);
    canvas.resetVisualStates();
    player.setSteps(steps);
    steps[steps.length - 1]?.apply();
    ctx.setNarration(`Hoàn tất phân tích Tarjan (${steps.length} bước). Bấm "Chạy" hoặc kéo thanh tiến độ để xem quá trình tính disc[] / low[].`, 'Sẵn sàng');
  }

  const offChange = canvas.onChange(() => rebuild());
  rebuild();
  return { destroy() { offChange(); } };
}
