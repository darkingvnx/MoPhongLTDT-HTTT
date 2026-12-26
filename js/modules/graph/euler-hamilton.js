/**
 * Euler, Hamilton & Bipartite Graph Module:
 * - Euler: Degree parity check + Hierholzer's algorithm step-by-step
 * - Hamilton: Backtracking search for Hamiltonian Cycle / Path
 * - Bipartite: BFS 2-coloring (Group A / Group B) + odd-cycle conflict detection
 */

export function mount(ctx) {
  const { canvas, player, data } = ctx;
  const info = data.graph.modules['euler-hamilton'];

  let mode = 'euler';
  ctx.setTheoryHtml(ctx.renderTheory(info));

  function buildUndirectedAdj(g) {
    const adj = new Map(g.nodes.map((n) => [n.id, []]));
    for (const e of g.edges) {
      adj.get(e.from)?.push({ to: e.to, edgeId: e.id });
      adj.get(e.to)?.push({ to: e.from, edgeId: e.id });
    }
    return adj;
  }

  function isConnectedNonIsolated(g, adj) {
    const active = g.nodes.filter((n) => (adj.get(n.id) || []).length > 0);
    if (!active.length) return false;
    const seen = new Set([active[0].id]);
    const q = [active[0].id];
    while (q.length) {
      const u = q.shift();
      for (const { to } of adj.get(u) || []) if (!seen.has(to)) { seen.add(to); q.push(to); }
    }
    return active.every((n) => seen.has(n.id));
  }

  function buildEuler(g) {
    const adj = buildUndirectedAdj(g);
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const oddNodes = g.nodes.filter((n) => (adj.get(n.id)?.length || 0) % 2 === 1);
    const connected = isConnectedNonIsolated(g, adj);
    const steps = [];

    const renderEulerPanel = (stack = [], circuit = [], statusHtml = '') => {
      const degRows = g.nodes.map((n) => {
        const d = adj.get(n.id)?.length || 0;
        return `<tr><td class="font-mono font-semibold text-slate-200">${n.label}</td><td class="font-mono ${d % 2 ? 'text-rose-300 font-semibold' : 'text-emerald-300'}">${d} (${d % 2 ? 'Lẻ' : 'Chẵn'})</td></tr>`;
      }).join('');
      ctx.setStateHtml(`
        ${statusHtml}
        <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
          <div class="text-xs font-semibold text-sky-300">Bảng bậc các đỉnh (Số đỉnh bậc lẻ: ${oddNodes.length})</div>
          <table class="sim-table"><thead><tr><th>Đỉnh</th><th>Bậc (Degree)</th></tr></thead><tbody>${degRows}</tbody></table>
        </div>
        <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1 text-xs">
          <div><span class="text-slate-400">Stack:</span> <span class="font-mono text-amber-300">${stack.map((id) => lbl.get(id)).join(' → ') || '[]'}</span></div>
          <div><span class="text-slate-400">Hành trình Euler:</span> <span class="font-mono text-emerald-300">${circuit.map((id) => lbl.get(id)).join(' → ') || '[]'}</span></div>
        </div>`);
    };

    if (!g.edges.length || !connected || (oddNodes.length !== 0 && oddNodes.length !== 2)) {
      const reason = !g.edges.length
        ? 'Đồ thị chưa có cạnh nào.'
        : !connected
          ? 'Các cạnh không liên thông với nhau.'
          : `Có ${oddNodes.length} đỉnh bậc lẻ (${oddNodes.map((n) => n.label).join(', ')}). Điều kiện Euler yêu cầu đúng 0 hoặc 2 đỉnh bậc lẻ.`;
      steps.push({
        line: 0,
        text: `Không tồn tại Chu trình / Đường đi Euler: ${reason}`,
        apply() {
          canvas.resetVisualStates();
          oddNodes.forEach((n) => canvas.setNodeState(n.id, 'rejected', 'Lẻ'));
          renderEulerPanel([], [], `<div class="rounded-md bg-rose-500/15 border border-rose-500/40 p-2 text-xs text-rose-200">Không thỏa điều kiện Euler: ${reason}</div>`);
        },
      });
      return steps;
    }

    const typeLabel = oddNodes.length === 0 ? 'Chu trình Euler (0 đỉnh bậc lẻ)' : `Đường đi Euler (2 đỉnh bậc lẻ: ${oddNodes.map((n) => n.label).join(', ')})`;
    const start = oddNodes.length === 2 ? oddNodes[0].id : g.nodes.find((n) => (adj.get(n.id)?.length || 0) > 0).id;
    const usedEdges = new Set();
    const stack = [start];
    const circuit = [];
    const statusOk = `<div class="rounded-md bg-emerald-500/15 border border-emerald-500/40 p-2 text-xs text-emerald-200">Thỏa mãn: <strong>${typeLabel}</strong></div>`;

    const snap = (line, text, activeNode = null, activeEdge = null) => {
      const sC = [...stack], cC = [...circuit], uC = new Set(usedEdges);
      steps.push({
        line, text,
        apply() {
          canvas.resetVisualStates();
          uC.forEach((eid) => canvas.setEdgeState(eid, 'accepted'));
          if (activeEdge) canvas.setEdgeState(activeEdge, 'active');
          cC.forEach((id) => canvas.setNodeState(id, 'visited'));
          if (activeNode) canvas.setNodeState(activeNode, 'active');
          renderEulerPanel(sC, [...cC].reverse(), statusOk);
        },
      });
    };

    snap(1, `Thỏa điều kiện ${typeLabel}. Bắt đầu thuật toán Hierholzer từ đỉnh ${lbl.get(start)}.`, start);
    while (stack.length) {
      const u = stack[stack.length - 1];
      const nextEdge = (adj.get(u) || []).find((it) => !usedEdges.has(it.edgeId));
      if (nextEdge) {
        usedEdges.add(nextEdge.edgeId);
        stack.push(nextEdge.to);
        snap(4, `Từ ${lbl.get(u)} đi qua cạnh (${lbl.get(u)} — ${lbl.get(nextEdge.to)}), đánh dấu cạnh đã đi và đẩy ${lbl.get(nextEdge.to)} vào Stack.`, nextEdge.to, nextEdge.edgeId);
      } else {
        circuit.push(stack.pop());
        snap(5, `Đỉnh ${lbl.get(u)} không còn cạnh chưa đi → Pop ${lbl.get(u)} đưa vào kết quả hành trình.`, u);
      }
    }
    const finalPath = [...circuit].reverse().map((id) => lbl.get(id)).join(' → ');
    snap(5, `Hoàn tất! ${typeLabel}: ${finalPath}.`);
    return steps;
  }

  function buildHamilton(g) {
    const adj = buildUndirectedAdj(g);
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const n = g.nodes.length;
    const steps = [];
    let foundCycle = null, foundPath = null;
    const MAX_STEPS = 120;

    const renderHamPanel = (path, badgeHtml = '') => {
      ctx.setStateHtml(`
        ${badgeHtml}
        <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
          <div class="text-xs font-semibold text-sky-300">Đường đi đang thử (${path.length}/${n} đỉnh)</div>
          <div class="font-mono text-xs text-emerald-200">${path.map((id) => lbl.get(id)).join(' → ') || '[]'}</div>
        </div>`);
    };

    const snap = (line, text, path, pathEdges, activeNode = null, rejectedNode = null, badgeHtml = '') => {
      if (steps.length >= MAX_STEPS) return;
      const pC = [...path], eC = [...pathEdges];
      steps.push({
        line, text,
        apply() {
          canvas.resetVisualStates();
          pC.forEach((id, i) => canvas.setNodeState(id, 'visited', `#${i + 1}`));
          eC.forEach((eid) => canvas.setEdgeState(eid, 'accepted'));
          if (activeNode) canvas.setNodeState(activeNode, 'active');
          if (rejectedNode) canvas.setNodeState(rejectedNode, 'rejected');
          renderHamPanel(pC, badgeHtml);
        },
      });
    };

    const start = g.nodes[0].id;
    const path = [start], pathEdges = [], visited = new Set([start]);
    snap(0, `Bắt đầu tìm Hamilton bằng quay lui (Backtracking) từ đỉnh ${lbl.get(start)}.`, path, pathEdges, start);

    function dfs(u) {
      if (foundCycle || steps.length >= MAX_STEPS - 2) return;
      if (path.length === n) {
        if (!foundPath) foundPath = { path: [...path], edges: [...pathEdges] };
        const closing = (adj.get(u) || []).find((x) => x.to === start);
        if (closing) {
          foundCycle = { path: [...path, start], edges: [...pathEdges, closing.edgeId] };
          snap(2, `Tìm thấy CHU TRÌNH HAMILTON: ${foundCycle.path.map((id) => lbl.get(id)).join(' → ')}!`, foundCycle.path, foundCycle.edges, null, null, '<div class="rounded-md bg-emerald-500/15 border border-emerald-500/40 p-2 text-xs text-emerald-200 font-semibold">Tìm thấy Chu trình Hamilton!</div>');
          return;
        }
      }
      for (const { to: v, edgeId } of adj.get(u) || []) {
        if (visited.has(v)) continue;
        visited.add(v); path.push(v); pathEdges.push(edgeId);
        snap(4, `Thử mở rộng tới đỉnh ${lbl.get(v)} (${path.length}/${n} đỉnh).`, path, pathEdges, v);
        dfs(v);
        if (foundCycle) return;
        visited.delete(v); path.pop(); pathEdges.pop();
        snap(5, `Nhánh qua ${lbl.get(v)} không khép được chu trình → Quay lui (Backtrack) về ${lbl.get(u)}.`, path, pathEdges, u, v);
      }
    }

    dfs(start);
    if (!foundCycle) {
      if (foundPath) {
        snap(2, `Không có Chu trình Hamilton nhưng TỒN TẠI Đường đi Hamilton: ${foundPath.path.map((id) => lbl.get(id)).join(' → ')}.`, foundPath.path, foundPath.edges, null, null, '<div class="rounded-md bg-sky-500/15 border border-sky-500/40 p-2 text-xs text-sky-200 font-semibold">Tồn tại Đường đi Hamilton (không khép vòng)</div>');
      } else {
        snap(5, `Không tìm thấy Đường đi hay Chu trình Hamilton xuất phát từ ${lbl.get(start)}.`, [], [], null, null, '<div class="rounded-md bg-rose-500/15 border border-rose-500/40 p-2 text-xs text-rose-200">Không tồn tại đường đi Hamilton.</div>');
      }
    }
    return steps;
  }

  function buildBipartite(g) {
    const adj = buildUndirectedAdj(g);
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const color = new Map();
    const steps = [];
    let isBipartite = true;

    const renderBipPanel = (cMap, conflictMsg = '') => {
      const groupA = g.nodes.filter((n) => cMap.get(n.id) === 0).map((n) => n.label);
      const groupB = g.nodes.filter((n) => cMap.get(n.id) === 1).map((n) => n.label);
      ctx.setStateHtml(`
        ${conflictMsg}
        <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-2 text-xs">
          <div><span class="font-semibold text-sky-300">Tập U (Màu A — ${groupA.length}):</span> <span class="font-mono text-slate-200">{${groupA.join(', ')}}</span></div>
          <div><span class="font-semibold text-purple-300">Tập V (Màu B — ${groupB.length}):</span> <span class="font-mono text-slate-200">{${groupB.join(', ')}}</span></div>
        </div>`);
    };

    const snap = (line, text, activeEdge = null, conflictEdge = null, conflictMsg = '') => {
      const cC = new Map(color);
      steps.push({
        line, text,
        apply() {
          canvas.resetVisualStates();
          g.nodes.forEach((n) => {
            const c = cC.get(n.id);
            if (c === 0) canvas.setNodeState(n.id, 'groupA', 'A');
            else if (c === 1) canvas.setNodeState(n.id, 'groupB', 'B');
          });
          if (activeEdge) canvas.setEdgeState(activeEdge, 'highlight');
          if (conflictEdge) canvas.setEdgeState(conflictEdge, 'rejected');
          renderBipPanel(cC, conflictMsg);
        },
      });
    };

    snap(0, 'Khởi tạo kiểm tra Đồ thị 2 phía (Bipartite) bằng tô 2 màu BFS (Nhóm A / Nhóm B).');
    for (const startNode of g.nodes) {
      if (color.has(startNode.id)) continue;
      color.set(startNode.id, 0);
      const q = [startNode.id];
      snap(2, `Tô màu Nhóm A cho đỉnh ${startNode.label} và đưa vào Queue.`);
      while (q.length && isBipartite) {
        const u = q.shift();
        const cu = color.get(u);
        for (const { to: v, edgeId } of adj.get(u) || []) {
          if (!color.has(v)) {
            color.set(v, 1 - cu);
            q.push(v);
            snap(5, `Cạnh (${lbl.get(u)} — ${lbl.get(v)}): đỉnh ${lbl.get(v)} chưa tô → tô màu ngược lại (${1 - cu === 0 ? 'Nhóm A' : 'Nhóm B'}).`, edgeId);
          } else if (color.get(v) === cu) {
            isBipartite = false;
            const msg = `<div class="rounded-md bg-rose-500/20 border border-rose-500/50 p-2 text-xs text-rose-200 font-semibold">Xung đột màu tại cạnh (${lbl.get(u)} — ${lbl.get(v)}) — Đồ thị KHÔNG phải 2 phía!</div>`;
            snap(6, `XUNG ĐỘT: Cả ${lbl.get(u)} và ${lbl.get(v)} đều thuộc ${cu === 0 ? 'Nhóm A' : 'Nhóm B'} (tồn tại chu trình lẻ) → Không phải đồ thị 2 phía!`, null, edgeId, msg);
            break;
          }
        }
      }
      if (!isBipartite) break;
    }
    if (isBipartite) {
      snap(0, 'Hoàn tất! Không có hai đỉnh kề nhau nào trùng màu → Đây LÀ Đồ thị 2 phía (Bipartite Graph).', null, null, '<div class="rounded-md bg-emerald-500/15 border border-emerald-500/40 p-2 text-xs text-emerald-200 font-semibold">Xác nhận: Đây LÀ Đồ thị 2 phía!</div>');
    }
    return steps;
  }

  function renderToolbar() {
    ctx.toolbarSlot.innerHTML = `
      <div class="inline-flex rounded-md bg-shell p-0.5 border border-hairline">
        <button type="button" data-m="euler" class="tool-btn ${mode === 'euler' ? 'active' : ''}">Euler</button>
        <button type="button" data-m="hamilton" class="tool-btn ${mode === 'hamilton' ? 'active' : ''}">Hamilton</button>
        <button type="button" data-m="bipartite" class="tool-btn ${mode === 'bipartite' ? 'active' : ''}">Đồ thị 2 phía</button>
      </div>`;
    ctx.toolbarSlot.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.m; rebuild(); }));
  }

  function rebuild() {
    const g = canvas.getGraph();
    renderToolbar();
    ctx.setPseudocode(mode === 'euler' ? info.pseudocodeEuler : mode === 'hamilton' ? info.pseudocodeHamilton : info.pseudocodeBipartite);
    if (!g.nodes.length) {
      player.setSteps([]);
      ctx.setStateHtml('<p class="text-xs text-slate-400">Hãy tải Đồ thị mẫu hoặc vẽ đỉnh/cạnh để kiểm tra.</p>');
      return;
    }
    const steps = mode === 'euler' ? buildEuler(g) : mode === 'hamilton' ? buildHamilton(g) : buildBipartite(g);
    canvas.resetVisualStates();
    player.setSteps(steps);
    steps[0]?.apply();
    ctx.setNarration(`Sẵn sàng mô phỏng kiểm tra ${mode === 'euler' ? 'Euler' : mode === 'hamilton' ? 'Hamilton' : 'Đồ thị 2 phía'} (${steps.length} bước).`, 'Sẵn sàng');
  }

  const offChange = canvas.onChange(() => rebuild());
  rebuild();
  return { destroy() { offChange(); } };
}
