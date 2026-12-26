/**
 * Shortest Path Module: Step-by-step Dijkstra, Bellman-Ford, and Floyd-Warshall
 * with dist[]/parent[] table, relaxation edge highlighting, and final path reconstruction.
 */

const fmt = (d) => (d === Infinity ? '∞' : String(d));

export function mount(ctx) {
  const { canvas, player, data } = ctx;
  const info = data.graph.modules['shortest-path'];

  let algo = 'dijkstra';
  let srcId = null;
  let dstId = null;

  ctx.setTheoryHtml(ctx.renderTheory(info));

  function getDirectedEdges(g) {
    const list = [];
    for (const e of g.edges) {
      const w = g.weighted ? Number(e.weight) : 1;
      list.push({ id: e.id, from: e.from, to: e.to, w });
      if (!g.directed) list.push({ id: e.id, from: e.to, to: e.from, w });
    }
    return list;
  }

  function renderDistTable(g, dist, parent, { activeId = null, updatedId = null, settled = new Set(), extra = '' } = {}) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const rows = g.nodes.map((n) => {
      const cls = n.id === updatedId ? 'cell-accepted' : n.id === activeId ? 'cell-active' : settled.has(n.id) ? 'text-emerald-300' : 'text-slate-300';
      return `<tr><td class="font-mono font-semibold text-slate-100">${n.label}</td><td class="font-mono ${cls}">${fmt(dist.get(n.id))}</td><td class="font-mono text-slate-400">${parent.get(n.id) ? lbl.get(parent.get(n.id)) : '—'}</td></tr>`;
    }).join('');
    ctx.setStateHtml(`
      ${extra}
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-2">
        <div class="text-xs font-semibold text-sky-300">Bảng khoảng cách dist[] &amp; parent[]</div>
        <table class="sim-table">
          <thead><tr><th>Đỉnh</th><th>dist[]</th><th>parent[]</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`);
  }

  function tracePath(parent, parentEdge, sId, tId) {
    const pathNodes = [], pathEdges = [];
    let cur = tId, guard = 0;
    while (cur && guard++ < 64) {
      pathNodes.unshift(cur);
      if (cur === sId) return { pathNodes, pathEdges };
      const pe = parentEdge.get(cur);
      if (pe) pathEdges.unshift(pe);
      cur = parent.get(cur);
    }
    return { pathNodes: [], pathEdges: [] };
  }

  function applyDistVisuals(g, dist, { settled = new Set(), activeNode = null, activeEdge = null, pathNodes = [], pathEdges = [], rejectedEdge = null }) {
    canvas.resetVisualStates();
    const pNodeSet = new Set(pathNodes), pEdgeSet = new Set(pathEdges);
    g.nodes.forEach((n) => {
      const st = pNodeSet.has(n.id) ? 'visited' : n.id === activeNode ? 'active' : settled.has(n.id) ? 'frontier' : 'default';
      canvas.setNodeState(n.id, st, `d=${fmt(dist.get(n.id))}`);
    });
    pEdgeSet.forEach((eid) => canvas.setEdgeState(eid, 'accepted'));
    if (activeEdge) canvas.setEdgeState(activeEdge, 'active');
    if (rejectedEdge) canvas.setEdgeState(rejectedEdge, 'rejected');
  }

  function buildDijkstra(g) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const edges = getDirectedEdges(g);
    const hasNeg = edges.some((e) => e.w < 0);
    const dist = new Map(g.nodes.map((n) => [n.id, Infinity]));
    const parent = new Map(g.nodes.map((n) => [n.id, null]));
    const parentEdge = new Map();
    const settled = new Set();
    dist.set(srcId, 0);
    const steps = [];

    const warn = hasNeg ? '<div class="rounded-md bg-rose-500/15 border border-rose-500/40 p-2 text-[11px] text-rose-200">Cảnh báo: Đồ thị có trọng số âm — Dijkstra có thể sai kết quả, hãy thử Bellman-Ford!</div>' : '';
    const snap = (line, text, opts = {}) => {
      const dC = new Map(dist), pC = new Map(parent), sC = new Set(settled);
      steps.push({ line, text, apply() { applyDistVisuals(g, dC, { settled: sC, ...opts }); renderDistTable(g, dC, pC, { settled: sC, activeId: opts.activeNode, updatedId: opts.updatedId, extra: warn }); } });
    };

    snap(0, `Khởi tạo Dijkstra từ đỉnh nguồn ${lbl.get(srcId)}: dist[${lbl.get(srcId)}] = 0, các đỉnh khác = ∞.`, { activeNode: srcId });

    while (settled.size < g.nodes.length) {
      let u = null, best = Infinity;
      for (const n of g.nodes) if (!settled.has(n.id) && dist.get(n.id) < best) { best = dist.get(n.id); u = n.id; }
      if (!u) break;
      settled.add(u);
      snap(2, `Chọn đỉnh chưa chốt có dist nhỏ nhất: u = ${lbl.get(u)} (dist = ${best}) và chốt u.`, { activeNode: u });

      for (const e of edges.filter((x) => x.from === u)) {
        const cand = dist.get(u) + e.w;
        if (cand < dist.get(e.to)) {
          const old = fmt(dist.get(e.to));
          dist.set(e.to, cand); parent.set(e.to, u); parentEdge.set(e.to, e.id);
          snap(5, `Giãn cạnh (${lbl.get(u)} → ${lbl.get(e.to)}, w=${e.w}): ${best} + ${e.w} = ${cand} < ${old} → Cập nhật dist[${lbl.get(e.to)}] = ${cand}!`, { activeNode: u, activeEdge: e.id, updatedId: e.to });
        } else {
          snap(4, `Xét cạnh (${lbl.get(u)} → ${lbl.get(e.to)}, w=${e.w}): ${best} + ${e.w} ≥ ${fmt(dist.get(e.to))} → Không cải thiện.`, { activeNode: u, activeEdge: e.id });
        }
      }
    }

    const { pathNodes, pathEdges } = tracePath(parent, parentEdge, srcId, dstId);
    const msg = pathNodes.length
      ? `Hoàn tất Dijkstra! Đường đi ngắn nhất ${lbl.get(srcId)} → ${lbl.get(dstId)}: ${pathNodes.map((id) => lbl.get(id)).join(' → ')} (tổng = ${fmt(dist.get(dstId))}).`
      : `Hoàn tất Dijkstra! Không có đường đi từ ${lbl.get(srcId)} tới ${lbl.get(dstId)}.`;
    snap(1, msg, { pathNodes, pathEdges });
    return steps;
  }

  function buildBellmanFord(g) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const edges = getDirectedEdges(g);
    const dist = new Map(g.nodes.map((n) => [n.id, Infinity]));
    const parent = new Map(g.nodes.map((n) => [n.id, null]));
    const parentEdge = new Map();
    dist.set(srcId, 0);
    const steps = [];

    const snap = (line, text, opts = {}) => {
      const dC = new Map(dist), pC = new Map(parent);
      steps.push({ line, text, apply() { applyDistVisuals(g, dC, opts); renderDistTable(g, dC, pC, { activeId: opts.activeNode, updatedId: opts.updatedId, extra: opts.extra || '' }); } });
    };

    snap(0, `Khởi tạo Bellman-Ford từ ${lbl.get(srcId)}: lặp tối đa |V| - 1 = ${Math.max(0, g.nodes.length - 1)} lượt giãn cạnh.`, { activeNode: srcId });

    for (let iter = 1; iter < g.nodes.length; iter++) {
      let changed = false;
      for (const e of edges) {
        if (dist.get(e.from) === Infinity) continue;
        const cand = dist.get(e.from) + e.w;
        if (cand < dist.get(e.to)) {
          const old = fmt(dist.get(e.to));
          dist.set(e.to, cand); parent.set(e.to, e.from); parentEdge.set(e.to, e.id); changed = true;
          snap(4, `Lượt ${iter}: Giãn cạnh (${lbl.get(e.from)} → ${lbl.get(e.to)}, w=${e.w}): ${fmt(cand - e.w)} + ${e.w} = ${cand} < ${old} → Cập nhật!`, { activeNode: e.from, activeEdge: e.id, updatedId: e.to });
        }
      }
      if (!changed) { snap(1, `Lượt ${iter}: Không có cạnh nào được giãn thêm → Dừng sớm.`); break; }
    }

    const negEdge = edges.find((e) => dist.get(e.from) !== Infinity && dist.get(e.from) + e.w < dist.get(e.to));
    if (negEdge) {
      snap(5, `Phát hiện CHU TRÌNH ÂM (Negative Cycle) qua cạnh (${lbl.get(negEdge.from)} → ${lbl.get(negEdge.to)})! Không tồn tại đường đi ngắn nhất hữu hạn.`, {
        rejectedEdge: negEdge.id,
        extra: '<div class="rounded-md bg-rose-500/20 border border-rose-500/50 p-2 text-xs text-rose-200 font-medium">Phát hiện chu trình âm!</div>',
      });
      return steps;
    }

    const { pathNodes, pathEdges } = tracePath(parent, parentEdge, srcId, dstId);
    const msg = pathNodes.length
      ? `Hoàn tất Bellman-Ford (không có chu trình âm)! Đường ngắn nhất ${lbl.get(srcId)} → ${lbl.get(dstId)}: ${pathNodes.map((id) => lbl.get(id)).join(' → ')} (tổng = ${fmt(dist.get(dstId))}).`
      : `Hoàn tất Bellman-Ford! Không tồn tại đường đi từ ${lbl.get(srcId)} đến ${lbl.get(dstId)}.`;
    snap(5, msg, { pathNodes, pathEdges });
    return steps;
  }

  function buildFloydWarshall(g) {
    const nodes = g.nodes, n = nodes.length;
    const idx = new Map(nodes.map((v, i) => [v.id, i]));
    const D = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
    const next = Array.from({ length: n }, () => Array(n).fill(null));
    const edgeOf = Array.from({ length: n }, () => Array(n).fill(null));
    for (const e of getDirectedEdges(g)) {
      const i = idx.get(e.from), j = idx.get(e.to);
      if (e.w < D[i][j]) { D[i][j] = e.w; next[i][j] = j; edgeOf[i][j] = e.id; }
    }
    const steps = [];
    const renderMatrix = (mat, hiI = -1, hiJ = -1, k = -1) => {
      const head = nodes.map((v, i) => `<th class="${i === k ? 'text-amber-300' : ''}">${v.label}</th>`).join('');
      const rows = nodes.map((v, i) => `<tr><th class="${i === k ? 'text-amber-300' : ''}">${v.label}</th>${mat[i].map((val, j) => `<td class="font-mono ${i === hiI && j === hiJ ? 'cell-accepted' : i === k || j === k ? 'text-amber-200/80' : 'text-slate-300'}">${fmt(val)}</td>`).join('')}</tr>`).join('');
      ctx.setStateHtml(`<div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-2"><div class="text-xs font-semibold text-sky-300">Ma trận khoảng cách mọi cặp D[i][j]</div><div class="overflow-x-auto custom-scroll"><table class="sim-table"><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table></div></div>`);
    };

    const snap = (line, text, k = -1, hiI = -1, hiJ = -1, pathNodes = [], pathEdges = []) => {
      const matC = D.map((r) => [...r]);
      steps.push({
        line, text,
        apply() {
          canvas.resetVisualStates();
          if (k >= 0) canvas.setNodeState(nodes[k].id, 'active', 'k');
          if (hiI >= 0) canvas.setNodeState(nodes[hiI].id, 'frontier', 'i');
          if (hiJ >= 0) canvas.setNodeState(nodes[hiJ].id, 'visited', 'j');
          pathNodes.forEach((id) => canvas.setNodeState(id, 'visited'));
          pathEdges.forEach((eid) => canvas.setEdgeState(eid, 'accepted'));
          renderMatrix(matC, hiI, hiJ, k);
        },
      });
    };

    snap(0, 'Khởi tạo ma trận D[i][j] từ trọng số các cạnh trực tiếp (D[i][i] = 0).');
    for (let k = 0; k < n; k++) {
      let improved = false;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (D[i][k] + D[k][j] < D[i][j]) {
            D[i][j] = D[i][k] + D[k][j];
            next[i][j] = next[i][k];
            improved = true;
            snap(5, `Đỉnh trung gian k=${nodes[k].label}: D[${nodes[i].label}][${nodes[j].label}] = D[${nodes[i].label}][${nodes[k].label}] + D[${nodes[k].label}][${nodes[j].label}] = ${D[i][j]}.`, k, i, j);
          }
        }
      }
      if (!improved) snap(1, `Xét đỉnh trung gian k=${nodes[k].label}: Không có cặp đỉnh nào cải thiện thêm.`, k);
    }

    const si = idx.get(srcId), ti = idx.get(dstId);
    const pNodes = [], pEdges = [];
    if (si !== undefined && ti !== undefined && next[si][ti] !== null) {
      let cur = si, guard = 0;
      pNodes.push(nodes[cur].id);
      while (cur !== ti && guard++ < n + 1) {
        const nxt = next[cur][ti];
        if (edgeOf[cur][nxt]) pEdges.push(edgeOf[cur][nxt]);
        cur = nxt; pNodes.push(nodes[cur].id);
      }
    }
    snap(1, `Hoàn tất Floyd-Warshall! Khoảng cách ${nodes[si]?.label} → ${nodes[ti]?.label} = ${si !== undefined && ti !== undefined ? fmt(D[si][ti]) : '∞'}.`, -1, si, ti, pNodes, pEdges);
    return steps;
  }

  function renderToolbar(g) {
    if (g.startNodeId && g.nodes.some((n) => n.id === g.startNodeId)) srcId = g.startNodeId;
    if (g.endNodeId && g.nodes.some((n) => n.id === g.endNodeId)) dstId = g.endNodeId;
    if (!g.nodes.some((n) => n.id === srcId)) srcId = g.nodes[0]?.id || null;
    if (!g.nodes.some((n) => n.id === dstId)) dstId = g.nodes[g.nodes.length - 1]?.id || null;
    const mkOpts = (sel) => g.nodes.map((n) => `<option value="${n.id}" ${n.id === sel ? 'selected' : ''}>${n.label}</option>`).join('');
    ctx.toolbarSlot.innerHTML = `
      <div class="inline-flex rounded-md bg-shell p-0.5 border border-hairline">
        <button type="button" data-alg="dijkstra" class="tool-btn ${algo === 'dijkstra' ? 'active' : ''}">Dijkstra</button>
        <button type="button" data-alg="bellman" class="tool-btn ${algo === 'bellman' ? 'active' : ''}">Bellman-Ford</button>
        <button type="button" data-alg="floyd" class="tool-btn ${algo === 'floyd' ? 'active' : ''}">Floyd-Warshall</button>
      </div>
      <label class="text-xs text-slate-400 flex items-center gap-1">Nguồn
        <select id="sp-src" class="text-xs bg-shell text-slate-200 border border-hairline rounded px-1.5 py-1">${mkOpts(srcId)}</select>
      </label>
      <label class="text-xs text-slate-400 flex items-center gap-1">Đích
        <select id="sp-dst" class="text-xs bg-shell text-slate-200 border border-hairline rounded px-1.5 py-1">${mkOpts(dstId)}</select>
      </label>`;

    ctx.toolbarSlot.querySelectorAll('[data-alg]').forEach((b) => b.addEventListener('click', () => { algo = b.dataset.alg; rebuild(); }));
    ctx.toolbarSlot.querySelector('#sp-src')?.addEventListener('change', (e) => { srcId = e.target.value; rebuild(); });
    ctx.toolbarSlot.querySelector('#sp-dst')?.addEventListener('change', (e) => { dstId = e.target.value; rebuild(); });
  }

  function rebuild() {
    const g = canvas.getGraph();
    renderToolbar(g);
    ctx.setPseudocode(algo === 'dijkstra' ? info.pseudocodeDijkstra : algo === 'bellman' ? info.pseudocodeBellman : info.pseudocodeFloyd);
    if (!g.nodes.length || !srcId) {
      player.setSteps([]);
      ctx.setStateHtml('<p class="text-xs text-slate-400">Hãy thêm đỉnh và cạnh để chạy tìm đường đi ngắn nhất.</p>');
      return;
    }
    const steps = algo === 'dijkstra' ? buildDijkstra(g) : algo === 'bellman' ? buildBellmanFord(g) : buildFloydWarshall(g);
    canvas.resetVisualStates();
    player.setSteps(steps);
    steps[0]?.apply();
    ctx.setNarration(`Sẵn sàng chạy ${algo === 'dijkstra' ? 'Dijkstra' : algo === 'bellman' ? 'Bellman-Ford' : 'Floyd-Warshall'} (${steps.length} bước).`, 'Sẵn sàng');
  }

  const offChange = canvas.onChange(() => rebuild());
  rebuild();
  return { destroy() { offChange(); } };
}
