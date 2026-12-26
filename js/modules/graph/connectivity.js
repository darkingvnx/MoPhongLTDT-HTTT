/**
 * Connectivity Module (Chapter 2 — Exercises 2.3 & 2.4):
 * - Undirected: Connected Components coloring, stats table, k-1 minimum bridge edges (dashed overlay)
 * - Directed: Tarjan SCC algorithm, Strong vs Weak connectivity check, Condensation DAG SVG, Reachability to target
 */
const COMP_HEX = ['#38bdf8', '#34d399', '#fbbf24', '#c084fc', '#fb7185', '#2dd4bf'];

export function mount(ctx) {
  const { canvas, player, data } = ctx;
  const info = data.graph.modules.connectivity;
  let showBridges = false, showCondensation = false, reachTargetId = null, reachActive = false, overlayEl = null;

  ctx.setTheoryHtml(ctx.renderTheory(info));
  const clearOverlay = () => { if (overlayEl) { overlayEl.remove(); overlayEl = null; } };

  function findUndirectedComponents(g) {
    const adj = new Map(g.nodes.map((n) => [n.id, []]));
    g.edges.forEach((e) => { adj.get(e.from)?.push(e.to); adj.get(e.to)?.push(e.from); });
    const seen = new Set(), comps = [];
    for (const n of g.nodes) {
      if (seen.has(n.id)) continue;
      const members = [], q = [n.id]; seen.add(n.id);
      while (q.length) {
        const u = q.shift(); members.push(u);
        for (const v of adj.get(u) || []) if (!seen.has(v)) { seen.add(v); q.push(v); }
      }
      comps.push(members);
    }
    return comps;
  }

  function findTarjanSccs(g) {
    const adj = new Map(g.nodes.map((n) => [n.id, []]));
    g.edges.forEach((e) => adj.get(e.from)?.push(e.to));
    let timer = 0;
    const num = new Map(), low = new Map(), onStack = new Set(), stack = [], sccs = [];
    function dfs(u) {
      num.set(u, ++timer); low.set(u, timer); stack.push(u); onStack.add(u);
      for (const v of adj.get(u) || []) {
        if (!num.has(v)) { dfs(v); low.set(u, Math.min(low.get(u), low.get(v))); }
        else if (onStack.has(v)) low.set(u, Math.min(low.get(u), num.get(v)));
      }
      if (low.get(u) === num.get(u)) {
        const comp = [];
        while (true) { const w = stack.pop(); onStack.delete(w); comp.push(w); if (w === u) break; }
        sccs.push(comp);
      }
    }
    for (const n of g.nodes) if (!num.has(n.id)) dfs(n.id);
    return sccs.reverse();
  }

  function computeBridgeEdges(g, comps) {
    const byId = new Map(g.nodes.map((n) => [n.id, n]));
    const bridges = [];
    for (let i = 0; i < comps.length - 1; i++) {
      let best = null, bestDist = Infinity;
      for (const uId of comps[i]) {
        for (const vId of comps[i + 1]) {
          const a = byId.get(uId), b = byId.get(vId), d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < bestDist) { bestDist = d; best = { from: uId, to: vId, label: `+Cạnh ${i + 1}`, color: '#34d399' }; }
        }
      }
      if (best) bridges.push(best);
    }
    return bridges;
  }

  function applyComponentColors(g, comps, prefix, upTo = comps.length, bridges = []) {
    canvas.resetVisualStates();
    const compOf = new Map();
    comps.slice(0, upTo).forEach((members, idx) => {
      members.forEach((id) => { compOf.set(id, idx); canvas.setNodeState(id, `comp${idx % 6}`, `${prefix}${idx + 1}`); });
    });
    g.edges.forEach((e) => {
      const ca = compOf.get(e.from), cb = compOf.get(e.to);
      if (ca !== undefined && ca === cb) canvas.setEdgeState(e.id, `comp${ca % 6}`);
    });
    if (showBridges && bridges.length) canvas.setOverlayEdges(bridges);
  }

  function renderCondensationSvg(g, sccs) {
    clearOverlay();
    if (!showCondensation || !g.directed) return;
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const compOf = new Map(); sccs.forEach((m, i) => m.forEach((id) => compOf.set(id, i)));
    const dagEdges = new Set(), outAdj = sccs.map(() => new Set()), inDeg = sccs.map(() => 0);
    g.edges.forEach((e) => {
      const u = compOf.get(e.from), v = compOf.get(e.to);
      if (u !== undefined && v !== undefined && u !== v && !outAdj[u].has(v)) {
        outAdj[u].add(v); inDeg[v]++; dagEdges.add(`${u}->${v}`);
      }
    });
    const layer = sccs.map(() => 0), q = [];
    inDeg.forEach((d, i) => { if (d === 0) q.push(i); });
    while (q.length) {
      const u = q.shift();
      outAdj[u].forEach((v) => { layer[v] = Math.max(layer[v], layer[u] + 1); if (--inDeg[v] === 0) q.push(v); });
    }
    const maxL = Math.max(0, ...layer), cols = Array.from({ length: maxL + 1 }, () => []);
    layer.forEach((lv, idx) => cols[lv].push(idx));
    const pos = new Map();
    cols.forEach((list, cIdx) => {
      const x = 110 + (maxL === 0 ? 240 : (cIdx * 520) / maxL);
      list.forEach((sccIdx, rIdx) => pos.set(sccIdx, { x, y: ((rIdx + 1) * 320) / (list.length + 1) }));
    });
    const edgesSvg = [...dagEdges].map((k) => {
      const [u, v] = k.split('->').map(Number), a = pos.get(u), b = pos.get(v);
      return `<line x1="${a.x + 56}" y1="${a.y}" x2="${b.x - 58}" y2="${b.y}" stroke="#f59e0b" stroke-width="2.4" marker-end="url(#cd-arr)"/>`;
    }).join('');
    const nodesSvg = sccs.map((members, i) => {
      const { x, y } = pos.get(i), col = COMP_HEX[i % 6];
      return `<rect x="${x - 56}" y="${y - 26}" width="112" height="52" rx="12" fill="#111827" stroke="${col}" stroke-width="2.4"/>
        <text x="${x}" y="${y - 5}" text-anchor="middle" fill="${col}" font-size="11" font-weight="700">SCC${i + 1}</text>
        <text x="${x}" y="${y + 13}" text-anchor="middle" fill="#e2e8f0" font-size="11" font-family="JetBrains Mono">{${members.map((id) => lbl.get(id)).join(', ')}}</text>`;
    }).join('');

    overlayEl = document.createElement('div');
    overlayEl.className = 'absolute inset-3 z-20 rounded-xl bg-panel/95 border border-sky-400/40 p-4 flex flex-col gap-3 backdrop-blur-sm';
    overlayEl.innerHTML = `
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-sm font-bold text-sky-300">Sơ đồ thu gọn (Condensation Graph — DAG)</h3>
          <p class="text-[11px] text-slate-400">Gộp mỗi SCC thành 1 siêu đỉnh (${sccs.length} siêu đỉnh, ${dagEdges.size} cung nối — luôn không có chu trình).</p>
        </div>
        <button id="cd-close" type="button" class="px-2.5 py-1 text-xs font-semibold rounded bg-elevated border border-hairline text-slate-200 hover:border-sky-400">Quay lại đồ thị gốc</button>
      </div>
      <svg viewBox="0 0 740 320" class="w-full flex-1 bg-stage rounded-lg border border-hairline">
        <defs><marker id="cd-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b"/></marker></defs>
        ${edgesSvg}${nodesSvg}
      </svg>`;
    overlayEl.querySelector('#cd-close').addEventListener('click', () => { showCondensation = false; rebuild(); });
    canvas.canvas.parentElement.appendChild(overlayEl);
  }

  function runReachability(g, targetId) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const revAdj = new Map(g.nodes.map((n) => [n.id, []]));
    g.edges.forEach((e) => revAdj.get(e.to)?.push({ from: e.from, edgeId: e.id }));
    const canReach = new Set([targetId]), reachEdges = new Set(), q = [targetId];
    while (q.length) {
      const cur = q.shift();
      for (const { from, edgeId } of revAdj.get(cur) || []) {
        reachEdges.add(edgeId);
        if (!canReach.has(from)) { canReach.add(from); q.push(from); }
      }
    }
    canvas.resetVisualStates();
    g.nodes.forEach((n) => canvas.setNodeState(n.id, n.id === targetId ? 'active' : canReach.has(n.id) ? 'visited' : 'rejected', n.id === targetId ? 'Đích' : canReach.has(n.id) ? 'Đi tới' : 'Không tới'));
    reachEdges.forEach((eid) => canvas.setEdgeState(eid, 'accepted'));
    const yesList = g.nodes.filter((n) => canReach.has(n.id)).map((n) => n.label);
    const noList = g.nodes.filter((n) => !canReach.has(n.id)).map((n) => n.label);
    ctx.setStateHtml(`
      <div class="rounded-lg bg-emerald-500/15 border border-emerald-500/40 p-3 space-y-1.5 text-xs">
        <div class="font-semibold text-emerald-200">Khả năng đi tới đỉnh ${lbl.get(targetId)} (Reachability)</div>
        <div class="text-slate-200">Có thể đi tới (${yesList.length} đỉnh): <span class="font-mono text-emerald-300">{${yesList.join(', ')}}</span></div>
        <div class="text-slate-300">Không đi tới được (${noList.length} đỉnh): <span class="font-mono text-rose-300">{${noList.join(', ') || '∅'}}</span></div>
      </div>`);
    ctx.setNarration(`Các đỉnh có đường đi có hướng đến đỉnh ${lbl.get(targetId)}: {${yesList.join(', ')}} (${yesList.length}/${g.nodes.length} đỉnh).`, 'Reachability');
  }

  function renderToolbar(g) {
    if (!g.nodes.some((n) => n.id === reachTargetId)) reachTargetId = g.nodes.find((n) => n.label === '10')?.id || g.nodes[g.nodes.length - 1]?.id || null;
    if (!g.directed) {
      ctx.toolbarSlot.innerHTML = `<button id="conn-bridge-btn" type="button" class="px-2.5 py-1 text-xs font-semibold rounded border transition-colors ${showBridges ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/25'}">${showBridges ? '✓ Đang hiện cạnh nối gợi ý' : 'Vẽ nét đứt các cạnh gợi ý'}</button>`;
      ctx.toolbarSlot.querySelector('#conn-bridge-btn')?.addEventListener('click', () => { showBridges = !showBridges; rebuild(); });
    } else {
      const opts = g.nodes.map((n) => `<option value="${n.id}" ${n.id === reachTargetId ? 'selected' : ''}>Đỉnh ${n.label}</option>`).join('');
      ctx.toolbarSlot.innerHTML = `
        <button id="conn-cond-btn" type="button" class="px-2.5 py-1 text-xs font-semibold rounded border ${showCondensation ? 'bg-sky-500 text-slate-950 border-sky-400' : 'bg-sky-500/15 text-sky-300 border-sky-500/35 hover:bg-sky-500/25'}">${showCondensation ? 'Đóng sơ đồ thu gọn' : 'Sơ đồ thu gọn (Condensation)'}</button>
        <div class="inline-flex items-center gap-1">
          <select id="conn-target" class="text-xs bg-shell text-slate-200 border border-hairline rounded px-1.5 py-1">${opts}</select>
          <button id="conn-reach-btn" type="button" class="px-2.5 py-1 text-xs font-semibold rounded border ${reachActive ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-amber-500/15 text-amber-300 border-amber-500/35 hover:bg-amber-500/25'}">Đi tới đỉnh này</button>
        </div>`;
      ctx.toolbarSlot.querySelector('#conn-cond-btn')?.addEventListener('click', () => { showCondensation = !showCondensation; reachActive = false; rebuild(); });
      ctx.toolbarSlot.querySelector('#conn-target')?.addEventListener('change', (e) => { reachTargetId = e.target.value; if (reachActive) runReachability(canvas.getGraph(), reachTargetId); });
      ctx.toolbarSlot.querySelector('#conn-reach-btn')?.addEventListener('click', () => {
        reachActive = !reachActive; showCondensation = false; clearOverlay();
        if (reachActive && reachTargetId) { renderToolbar(canvas.getGraph()); runReachability(canvas.getGraph(), reachTargetId); } else rebuild();
      });
    }
  }

  function rebuild() {
    const g = canvas.getGraph();
    clearOverlay(); renderToolbar(g);
    if (!g.nodes.length) { player.setSteps([]); ctx.setStateHtml('<p class="text-xs text-slate-400">Hãy tải Đồ thị mẫu hoặc vẽ đỉnh để phân tích tính liên thông.</p>'); return; }
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));

    if (!g.directed) {
      ctx.setPseudocode(info.pseudocodeUndirected);
      const comps = findUndirectedComponents(g), bridges = computeBridgeEdges(g, comps), k = comps.length;
      const rows = comps.map((m, i) => {
        const set = new Set(m), eCnt = g.edges.filter((e) => set.has(e.from) && set.has(e.to)).length;
        return `<tr><td class="font-mono font-bold" style="color:${COMP_HEX[i % 6]}">C${i + 1}</td><td class="font-mono text-left text-slate-200">{${m.map((id) => lbl.get(id)).join(', ')}}</td><td class="font-mono">${m.length}</td><td class="font-mono">${eCnt}</td></tr>`;
      }).join('');
      const stateHtml = `
        <div class="rounded-lg border p-2.5 text-xs ${k === 1 ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200' : 'bg-amber-500/15 border-amber-500/40 text-amber-200'}">
          <strong>${k === 1 ? 'Đồ thị LIÊN THÔNG (k = 1)' : `Đồ thị KHÔNG LIÊN THÔNG (k = ${k} thành phần)`}</strong>
          <div class="mt-1">Số cạnh ít nhất cần thêm: <strong class="font-mono text-sm">k - 1 = ${Math.max(0, k - 1)} cạnh</strong>${bridges.length ? ` (${bridges.map((b) => `${lbl.get(b.from)}—${lbl.get(b.to)}`).join(', ')})` : ''}.</div>
        </div>
        <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
          <div class="text-xs font-semibold text-sky-300">Bảng thống kê Thành phần liên thông</div>
          <table class="sim-table"><thead><tr><th>TPLT</th><th class="text-left">Tập đỉnh</th><th>|V|</th><th>|E|</th></tr></thead><tbody>${rows}</tbody></table>
        </div>`;
      const steps = comps.map((m, i) => ({
        line: 3, text: `Tìm thấy Thành phần liên thông C${i + 1} gồm ${m.length} đỉnh: {${m.map((id) => lbl.get(id)).join(', ')}}.`,
        apply() { applyComponentColors(g, comps, 'C', i + 1, i === k - 1 ? bridges : []); ctx.setStateHtml(stateHtml); },
      }));
      steps.push({
        line: 5, text: k === 1 ? 'Đồ thị đã liên thông hoàn toàn (cần thêm 0 cạnh).' : `Tổng cộng k = ${k} thành phần liên thông → Cần tối thiểu k - 1 = ${k - 1} cạnh để nối toàn mạng.`,
        apply() { applyComponentColors(g, comps, 'C', k, bridges); ctx.setStateHtml(stateHtml); },
      });
      player.setSteps(steps); applyComponentColors(g, comps, 'C', k, bridges); ctx.setStateHtml(stateHtml);
      ctx.setNarration(k === 1 ? 'Đồ thị vô hướng liên thông (1 thành phần).' : `Phát hiện ${k} thành phần liên thông — bấm "Vẽ nét đứt các cạnh gợi ý" để xem ${k - 1} cạnh nối tối thiểu.`, `k = ${k}`);
    } else {
      ctx.setPseudocode(info.pseudocodeTarjan);
      const sccs = findTarjanSccs(g), weakComps = findUndirectedComponents(g);
      const isStrong = sccs.length === 1, isWeak = !isStrong && weakComps.length === 1;
      const statusTitle = isStrong ? 'LIÊN THÔNG MẠNH (Strongly Connected)' : isWeak ? 'LIÊN THÔNG YẾU (Weakly Connected)' : `KHÔNG LIÊN THÔNG (${weakComps.length} mảnh nền)`;
      const statusCls = isStrong ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200' : isWeak ? 'bg-sky-500/15 border-sky-500/40 text-sky-200' : 'bg-rose-500/15 border-rose-500/40 text-rose-200';
      const rows = sccs.map((m, i) => `<tr><td class="font-mono font-bold" style="color:${COMP_HEX[i % 6]}">SCC${i + 1}</td><td class="font-mono text-left text-slate-200">{${m.map((id) => lbl.get(id)).join(', ')}}</td><td class="font-mono">${m.length}</td></tr>`).join('');
      const stateHtml = `
        <div class="rounded-lg border p-2.5 text-xs ${statusCls}">
          <strong>${statusTitle}</strong>
          <div class="mt-1 opacity-90">Thuật toán Tarjan tìm thấy <strong>${sccs.length} SCC</strong>; đồ thị vô hướng nền có <strong>${weakComps.length}</strong> thành phần liên thông.</div>
        </div>
        <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
          <div class="text-xs font-semibold text-sky-300">Danh sách Thành phần liên thông mạnh (SCC)</div>
          <table class="sim-table"><thead><tr><th>SCC</th><th class="text-left">Các đỉnh</th><th>|V|</th></tr></thead><tbody>${rows}</tbody></table>
        </div>`;
      const steps = sccs.map((m, i) => ({
        line: 4, text: `Tarjan chốt SCC${i + 1}: {${m.map((id) => lbl.get(id)).join(', ')}} (${m.length} đỉnh).`,
        apply() { applyComponentColors(g, sccs, 'S', i + 1); ctx.setStateHtml(stateHtml); },
      }));
      steps.push({
        line: 5, text: `Kết luận: ${statusTitle} (${sccs.length} SCC). Dùng "Sơ đồ thu gọn" hoặc "Đi tới đỉnh" để khảo sát tiếp.`,
        apply() { applyComponentColors(g, sccs, 'S', sccs.length); ctx.setStateHtml(stateHtml); },
      });
      player.setSteps(steps); applyComponentColors(g, sccs, 'S', sccs.length); ctx.setStateHtml(stateHtml);
      ctx.setNarration(`${statusTitle}: ${sccs.length} thành phần liên thông mạnh (SCC).`, `${sccs.length} SCC`);
      if (showCondensation) renderCondensationSvg(g, sccs);
      if (reachActive && reachTargetId) runReachability(g, reachTargetId);
    }
  }

  const offChange = canvas.onChange(() => { reachActive = false; rebuild(); });
  rebuild();
  return { destroy() { offChange(); clearOverlay(); } };
}
