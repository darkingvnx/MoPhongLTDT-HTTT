/**
 * Max Flow Module: Step-by-step Ford-Fulkerson (Edmonds-Karp BFS)
 * Displays live flow / capacity on every edge, highlights augmenting paths and min-cut.
 */

export function mount(ctx) {
  const { canvas, player, data } = ctx;
  const info = data.graph.modules['max-flow'];

  let srcId = null;
  let sinkId = null;

  ctx.setTheoryHtml(ctx.renderTheory(info));
  ctx.setPseudocode(info.pseudocode);

  function renderFlowPanel(g, flowMap, maxFlow, paths, activeEdgeIds = new Set(), notice = '') {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const rows = g.edges.map((e) => {
      const cap = Math.max(0, Number(e.weight) || 0);
      const fl = flowMap.get(e.id) || 0;
      const pct = cap > 0 ? Math.round((fl / cap) * 100) : 0;
      const isHl = activeEdgeIds.has(e.id);
      const cls = isHl ? 'cell-active' : fl === cap && cap > 0 ? 'cell-accepted' : fl > 0 ? 'text-sky-300' : 'text-slate-400';
      return `<tr>
        <td class="font-mono text-slate-200">${lbl.get(e.from)} → ${lbl.get(e.to)}</td>
        <td class="font-mono ${cls}">${fl} / ${cap}</td>
        <td class="font-mono text-slate-400">${pct}%</td>
      </tr>`;
    }).join('');

    const pathList = paths.length
      ? paths.map((p, i) => `<div class="text-[11px] font-mono text-emerald-200 bg-emerald-500/10 border border-emerald-500/25 rounded px-2 py-1">#${i + 1}: ${p.nodes.map((id) => lbl.get(id)).join(' → ')} <span class="text-amber-300">(+${p.delta})</span></div>`).join('')
      : '<p class="text-xs text-slate-500">Chưa có đường tăng luồng nào được đẩy.</p>';

    ctx.setStateHtml(`
      ${notice}
      <div class="rounded-lg bg-shell border border-hairline p-2.5 flex items-center justify-between text-xs">
        <span class="text-slate-300">Tổng luồng cực đại (Max Flow):</span>
        <span class="font-mono text-base font-bold text-emerald-300">${maxFlow}</span>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-sky-300">Lịch sử đường tăng luồng (${paths.length})</div>
        <div class="space-y-1">${pathList}</div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-slate-200">Luồng / Khả năng thông qua (flow / cap)</div>
        <table class="sim-table"><thead><tr><th>Cung</th><th>flow / cap</th><th>Tải</th></tr></thead><tbody>${rows}</tbody></table>
      </div>`);
  }

  function buildEdmondsKarp(g) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const notice = !g.directed ? '<div class="rounded-md bg-amber-500/15 border border-amber-500/35 p-2 text-[11px] text-amber-200">Lưu ý: Nên bật "Có hướng" để quan sát rõ chiều luồng trên mạng.</div>' : '';

    // Residual adjacency with explicit forward & backward edges
    const resAdj = new Map(g.nodes.map((n) => [n.id, []]));
    const flowMap = new Map(g.edges.map((e) => [e.id, 0]));
    const capMap = new Map(g.edges.map((e) => [e.id, Math.max(0, Number(e.weight) || 0)]));

    for (const e of g.edges) {
      const cap = capMap.get(e.id);
      const fwd = { to: e.to, cap, flow: 0, edgeId: e.id, dir: 1, rev: null };
      const bwd = { to: e.from, cap: g.directed ? 0 : cap, flow: 0, edgeId: e.id, dir: -1, rev: fwd };
      fwd.rev = bwd;
      resAdj.get(e.from)?.push(fwd);
      resAdj.get(e.to)?.push(bwd);
    }

    let maxFlow = 0;
    const paths = [];
    const steps = [];

    const applyFlowVisuals = (fSnap, activeNodes = new Set(), activeEdges = new Set(), sCut = null) => {
      canvas.resetVisualStates();
      g.nodes.forEach((n) => {
        if (n.id === srcId) canvas.setNodeState(n.id, 'frontier', 'Nguồn S');
        else if (n.id === sinkId) canvas.setNodeState(n.id, 'highlight', 'Đích T');
        else if (sCut && sCut.has(n.id)) canvas.setNodeState(n.id, 'visited', 'S-Cut');
        else if (activeNodes.has(n.id)) canvas.setNodeState(n.id, 'active');
      });
      g.edges.forEach((e) => {
        const fl = fSnap.get(e.id) || 0;
        const cap = capMap.get(e.id);
        const st = activeEdges.has(e.id) ? 'active' : fl === cap && cap > 0 ? 'accepted' : fl > 0 ? 'highlight' : 'default';
        canvas.setEdgeState(e.id, st, `${fl}/${cap}`);
      });
    };

    const snap = (line, text, activeNodes = new Set(), activeEdges = new Set(), sCut = null) => {
      const fC = new Map(flowMap), mF = maxFlow, pC = paths.map((p) => ({ ...p }));
      steps.push({
        line, text,
        apply() {
          applyFlowVisuals(fC, activeNodes, activeEdges, sCut);
          renderFlowPanel(g, fC, mF, pC, activeEdges, notice);
        },
      });
    };

    snap(0, `Khởi tạo luồng = 0 trên toàn bộ ${g.edges.length} cạnh. Tìm luồng cực đại từ ${lbl.get(srcId)} đến ${lbl.get(sinkId)}.`);

    let guard = 0;
    while (guard++ < 40) {
      const parent = new Map([[srcId, null]]);
      const q = [srcId];
      while (q.length && !parent.has(sinkId)) {
        const u = q.shift();
        for (const arc of resAdj.get(u) || []) {
          const residual = arc.cap - arc.flow;
          if (!parent.has(arc.to) && residual > 0) {
            parent.set(arc.to, { from: u, arc });
            q.push(arc.to);
          }
        }
      }

      if (!parent.has(sinkId)) {
        const sCut = new Set(parent.keys());
        snap(6, `Không còn đường tăng luồng từ ${lbl.get(srcId)} đến ${lbl.get(sinkId)}! Luồng cực đại MaxFlow = ${maxFlow} (tập phía nguồn Min-Cut: {${[...sCut].map((id) => lbl.get(id)).join(', ')}}).`, new Set(), new Set(), sCut);
        break;
      }

      const pathNodes = [sinkId];
      const pathArcs = [];
      let delta = Infinity;
      let cur = sinkId;
      while (cur !== srcId) {
        const stepInfo = parent.get(cur);
        delta = Math.min(delta, stepInfo.arc.cap - stepInfo.arc.flow);
        pathArcs.unshift(stepInfo.arc);
        pathNodes.unshift(stepInfo.from);
        cur = stepInfo.from;
      }

      const pNodeSet = new Set(pathNodes);
      const pEdgeSet = new Set(pathArcs.map((a) => a.edgeId));
      snap(2, `BFS tìm thấy đường tăng luồng: ${pathNodes.map((id) => lbl.get(id)).join(' → ')} với nút cổ chai (Bottleneck) Δ = ${delta}.`, pNodeSet, pEdgeSet);

      for (const arc of pathArcs) {
        arc.flow += delta;
        arc.rev.flow -= delta;
        const curEdgeFlow = flowMap.get(arc.edgeId) || 0;
        flowMap.set(arc.edgeId, Math.max(0, curEdgeFlow + arc.dir * delta));
      }
      maxFlow += delta;
      paths.push({ nodes: pathNodes, delta });
      snap(5, `Đẩy thêm luồng Δ = ${delta} dọc đường ${pathNodes.map((id) => lbl.get(id)).join(' → ')}. Tổng luồng hiện tại = ${maxFlow}.`, pNodeSet, pEdgeSet);
    }

    return steps;
  }

  function renderToolbar(g) {
    if (g.startNodeId && g.nodes.some((n) => n.id === g.startNodeId)) srcId = g.startNodeId;
    if (g.endNodeId && g.nodes.some((n) => n.id === g.endNodeId)) sinkId = g.endNodeId;
    if (!g.nodes.some((n) => n.id === srcId)) srcId = g.nodes[0]?.id || null;
    if (!g.nodes.some((n) => n.id === sinkId)) sinkId = g.nodes[g.nodes.length - 1]?.id || null;
    const mkOpts = (sel) => g.nodes.map((n) => `<option value="${n.id}" ${n.id === sel ? 'selected' : ''}>${n.label}</option>`).join('');
    ctx.toolbarSlot.innerHTML = `
      <label class="text-xs text-slate-400 flex items-center gap-1">Nguồn (S)
        <select id="mf-src" class="text-xs bg-shell text-slate-200 border border-hairline rounded px-1.5 py-1">${mkOpts(srcId)}</select>
      </label>
      <label class="text-xs text-slate-400 flex items-center gap-1">Đích (T)
        <select id="mf-sink" class="text-xs bg-shell text-slate-200 border border-hairline rounded px-1.5 py-1">${mkOpts(sinkId)}</select>
      </label>`;
    ctx.toolbarSlot.querySelector('#mf-src')?.addEventListener('change', (e) => { srcId = e.target.value; rebuild(); });
    ctx.toolbarSlot.querySelector('#mf-sink')?.addEventListener('change', (e) => { sinkId = e.target.value; rebuild(); });
  }

  function rebuild() {
    const g = canvas.getGraph();
    renderToolbar(g);
    if (g.nodes.length < 2 || !srcId || !sinkId || srcId === sinkId) {
      player.setSteps([]);
      ctx.setStateHtml('<p class="text-xs text-slate-400">Chọn đỉnh Nguồn (S) và Đích (T) khác nhau trên mạng có cạnh để tính Luồng cực đại.</p>');
      return;
    }
    const steps = buildEdmondsKarp(g);
    player.setSteps(steps);
    steps[0]?.apply();
    ctx.setNarration(`Sẵn sàng chạy Ford-Fulkerson (Edmonds-Karp) từ ${g.nodes.find((n) => n.id === srcId)?.label} → ${g.nodes.find((n) => n.id === sinkId)?.label} (${steps.length} bước).`, 'Sẵn sàng');
  }

  const offChange = canvas.onChange(() => rebuild());
  rebuild();
  return { destroy() { offChange(); } };
}
