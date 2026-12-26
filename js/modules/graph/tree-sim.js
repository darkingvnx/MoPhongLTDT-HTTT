/**
 * Trees & Tree Traversals Module:
 * - Tree Property Verification (Connected, Acyclic, |E| = |V| - 1)
 * - Prüfer Code Encoding (for valid trees) or BFS/DFS Spanning Tree extraction (for non-trees)
 * - Rooted Tree Traversals: Preorder (NLR), Inorder (LNR), Postorder (LRN)
 */

export function mount(ctx) {
  const { canvas, player, data } = ctx;
  const info = data.graph.modules['tree-sim'];
  let mode = 'check'; // 'check' | 'preorder' | 'inorder' | 'postorder'
  let rootId = null;

  ctx.setTheoryHtml(ctx.renderTheory(info));

  function analyzeGraph(g) {
    const adj = new Map(g.nodes.map((n) => [n.id, []]));
    g.edges.forEach((e) => {
      adj.get(e.from)?.push({ to: e.to, edgeId: e.id });
      adj.get(e.to)?.push({ to: e.from, edgeId: e.id });
    });
    const visited = new Set(), treeEdges = new Set();
    let components = 0;
    for (const n of g.nodes) {
      if (visited.has(n.id)) continue;
      components++;
      const q = [n.id]; visited.add(n.id);
      while (q.length) {
        const u = q.shift();
        for (const { to, edgeId } of adj.get(u) || []) {
          if (!visited.has(to)) { visited.add(to); treeEdges.add(edgeId); q.push(to); }
        }
      }
    }
    const v = g.nodes.length, e = g.edges.length;
    const isConnected = v > 0 && components === 1;
    const hasCycle = e > v - components;
    const edgeMatch = v > 0 && e === v - 1;
    const isTree = isConnected && !hasCycle && edgeMatch;
    return { adj, isConnected, hasCycle, edgeMatch, isTree, components, treeEdges };
  }

  function buildPruferOrSpanningSteps(g, analysis) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const steps = [];
    const propCards = `
      <div class="rounded-lg bg-shell border ${analysis.isTree ? 'border-emerald-500/40' : 'border-amber-500/40'} p-2.5 space-y-1 text-xs">
        <div class="font-semibold ${analysis.isTree ? 'text-emerald-300' : 'text-amber-300'}">${analysis.isTree ? '✓ Đồ thị LÀ MỘT CÂY (Tree)' : '✗ Đồ thị KHÔNG PHẢI CÂY'}</div>
        <div class="flex justify-between"><span>Liên thông (1 TPLT):</span><span class="font-mono ${analysis.isConnected ? 'text-emerald-300' : 'text-rose-300'}">${analysis.isConnected ? 'Đạt' : `Không (${analysis.components} TPLT)`}</span></div>
        <div class="flex justify-between"><span>Không chu trình (Acyclic):</span><span class="font-mono ${!analysis.hasCycle ? 'text-emerald-300' : 'text-rose-300'}">${!analysis.hasCycle ? 'Đạt' : 'Có chu trình'}</span></div>
        <div class="flex justify-between"><span>|E| = |V| - 1:</span><span class="font-mono ${analysis.edgeMatch ? 'text-emerald-300' : 'text-rose-300'}">${g.edges.length} ${analysis.edgeMatch ? '=' : '≠'} ${Math.max(0, g.nodes.length - 1)}</span></div>
      </div>`;

    if (analysis.isTree && g.nodes.length >= 2) {
      // Prüfer Code Encoding
      const deg = new Map(g.nodes.map((n) => [n.id, analysis.adj.get(n.id).length]));
      const alive = new Set(g.nodes.map((n) => n.id));
      const prufer = [], removedEdges = new Set();

      const snap = (line, text, leafId = null, nebId = null) => {
        const aC = new Set(alive), pC = [...prufer], rE = new Set(removedEdges);
        steps.push({
          line, text,
          apply() {
            canvas.resetVisualStates();
            g.nodes.forEach((n) => {
              if (n.id === leafId) canvas.setNodeState(n.id, 'rejected', 'Xóa lá');
              else if (n.id === nebId) canvas.setNodeState(n.id, 'active', 'Ghi mã');
              else if (!aC.has(n.id)) canvas.setNodeState(n.id, 'default', 'Đã bỏ');
              else canvas.setNodeState(n.id, 'visited');
            });
            rE.forEach((eid) => canvas.setEdgeState(eid, 'rejected'));
            ctx.setStateHtml(`${propCards}
              <div class="rounded-lg bg-shell border border-sky-500/35 p-2.5 space-y-1.5 text-xs">
                <div class="font-semibold text-sky-300">Mã hóa Prüfer (Độ dài |V| - 2 = ${Math.max(0, g.nodes.length - 2)})</div>
                <div class="font-mono text-sm text-amber-300">[ ${pC.map((id) => lbl.get(id)).join(', ') || '…'} ]</div>
              </div>`);
          },
        });
      };

      snap(0, `Đồ thị là Cây gồm ${g.nodes.length} đỉnh → Tiến hành Mã hóa Prüfer (lặp ${Math.max(0, g.nodes.length - 2)} bước xóa lá nhỏ nhất).`);
      for (let step = 0; step < g.nodes.length - 2; step++) {
        const leaves = [...alive].filter((id) => deg.get(id) === 1).sort((a, b) => (lbl.get(a) || '').localeCompare(lbl.get(b) || '', undefined, { numeric: true }));
        const leaf = leaves[0];
        const link = (analysis.adj.get(leaf) || []).find((x) => alive.has(x.to));
        if (!link) break;
        prufer.push(link.to);
        removedEdges.add(link.edgeId);
        snap(2, `Bước ${step + 1}: Lá có nhãn nhỏ nhất là ${lbl.get(leaf)}, kề với ${lbl.get(link.to)} → Ghi "${lbl.get(link.to)}" vào mã Prüfer và xóa lá ${lbl.get(leaf)}.`, leaf, link.to);
        alive.delete(leaf);
        deg.set(leaf, 0);
        deg.set(link.to, deg.get(link.to) - 1);
      }
      snap(3, `Hoàn tất Mã hóa Prüfer! Mã thu được: [${prufer.map((id) => lbl.get(id)).join(', ')}].`);
      return steps;
    }

    // Non-tree -> Build BFS Spanning Tree from rootId
    const visited = new Set([rootId]), q = [rootId], treeE = new Set(), nonTreeE = new Set();
    const snapSpan = (line, text, activeId = null, activeEdge = null) => {
      const vC = new Set(visited), tE = new Set(treeE), nE = new Set(nonTreeE);
      steps.push({
        line, text,
        apply() {
          canvas.resetVisualStates();
          g.nodes.forEach((n) => {
            if (n.id === activeId) canvas.setNodeState(n.id, 'active');
            else if (vC.has(n.id)) canvas.setNodeState(n.id, 'visited');
          });
          tE.forEach((eid) => canvas.setEdgeState(eid, 'accepted'));
          nE.forEach((eid) => canvas.setEdgeState(eid, 'rejected'));
          if (activeEdge) canvas.setEdgeState(activeEdge, 'active');
          ctx.setStateHtml(`${propCards}
            <div class="rounded-lg bg-shell border border-sky-500/35 p-2.5 text-xs space-y-1">
              <div class="font-semibold text-sky-300">Trích xuất Cây khung BFS (Spanning Tree)</div>
              <div class="text-slate-300">Cạnh cây khung: <strong class="font-mono text-emerald-300">${tE.size}</strong> · Cạnh thừa tạo chu trình: <strong class="font-mono text-rose-300">${nE.size}</strong></div>
            </div>`);
        },
      });
    };
    snapSpan(0, `Đồ thị chưa phải cây → Trích xuất Cây khung BFS bắt đầu từ gốc ${lbl.get(rootId)}.`, rootId);
    while (q.length) {
      const u = q.shift();
      for (const { to: v, edgeId } of analysis.adj.get(u) || []) {
        if (!visited.has(v)) {
          visited.add(v); treeE.add(edgeId); q.push(v);
          snapSpan(1, `Chọn cạnh (${lbl.get(u)} — ${lbl.get(v)}) vào Cây khung.`, v, edgeId);
        } else if (!treeE.has(edgeId) && !nonTreeE.has(edgeId)) {
          nonTreeE.add(edgeId);
          snapSpan(2, `Bỏ qua cạnh (${lbl.get(u)} — ${lbl.get(v)}) vì đỉnh ${lbl.get(v)} đã thuộc cây (tạo chu trình).`, u, edgeId);
        }
      }
    }
    snapSpan(3, `Hoàn tất trích xuất Cây khung (${treeE.size} cạnh cây khung, ${nonTreeE.size} cạnh dư).`);
    return steps;
  }

  function buildTraversalSteps(g, analysis) {
    const byId = new Map(g.nodes.map((n) => [n.id, n]));
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    // Build rooted tree from rootId via BFS, ordering children left-to-right by x
    const children = new Map(g.nodes.map((n) => [n.id, []]));
    const edgeToChild = new Map();
    const seen = new Set([rootId]), q = [rootId];
    while (q.length) {
      const u = q.shift();
      const kids = [];
      for (const { to: v, edgeId } of analysis.adj.get(u) || []) {
        if (!seen.has(v)) { seen.add(v); q.push(v); kids.push(v); edgeToChild.set(v, edgeId); }
      }
      kids.sort((a, b) => (byId.get(a).x - byId.get(b).x) || (lbl.get(a)).localeCompare(lbl.get(b)));
      children.set(u, kids);
    }

    const order = [], steps = [];
    const modeTitle = mode === 'preorder' ? 'Tiền tự (Preorder: N-L-R)' : mode === 'inorder' ? 'Trung tự (Inorder: L-N-R)' : 'Hậu tự (Postorder: L-R-N)';
    const snap = (line, text, activeId = null) => {
      const oC = [...order];
      steps.push({
        line, text,
        apply() {
          canvas.resetVisualStates();
          g.nodes.forEach((n) => {
            const idx = oC.indexOf(n.id);
            if (n.id === activeId) canvas.setNodeState(n.id, 'active', idx >= 0 ? `#${idx + 1}` : 'Đang xét');
            else if (idx >= 0) canvas.setNodeState(n.id, 'visited', `#${idx + 1}`);
          });
          edgeToChild.forEach((eid) => canvas.setEdgeState(eid, 'highlight'));
          const seq = oC.map((id, i) => `<span class="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 font-mono text-[11px] text-emerald-200">${i + 1}.${lbl.get(id)}</span>`).join('<span class="text-slate-600 text-[10px]">→</span>');
          ctx.setStateHtml(`
            <div class="rounded-lg bg-shell border border-sky-500/35 p-2.5 space-y-1.5 text-xs">
              <div class="font-semibold text-sky-300">${modeTitle} — Gốc: ${lbl.get(rootId)}</div>
              <div class="flex flex-wrap items-center gap-1">${seq || '<span class="text-slate-500">Chưa thăm nút nào</span>'}</div>
            </div>`);
        },
      });
    };

    snap(0, `Bắt đầu duyệt ${modeTitle} từ nút gốc ${lbl.get(rootId)} (con sắp xếp trái → phải theo tọa độ X).`, rootId);
    function visit(u) {
      const kids = children.get(u) || [];
      if (mode === 'preorder') {
        order.push(u);
        snap(1, `Thăm nút ${lbl.get(u)} (#${order.length}) trước khi xuống các nhánh con.`, u);
        kids.forEach((c) => visit(c));
      } else if (mode === 'inorder') {
        if (kids[0]) visit(kids[0]);
        order.push(u);
        snap(2, `Sau nhánh trái → Thăm nút ${lbl.get(u)} (#${order.length}).`, u);
        kids.slice(1).forEach((c) => visit(c));
      } else {
        kids.forEach((c) => visit(c));
        order.push(u);
        snap(3, `Sau khi duyệt hết các nhánh con → Thăm nút ${lbl.get(u)} (#${order.length}).`, u);
      }
    }
    visit(rootId);
    snap(4, `Hoàn tất duyệt ${modeTitle}: ${order.map((id) => lbl.get(id)).join(' → ')}.`);
    return steps;
  }

  function renderToolbar(g) {
    if (g.startNodeId && g.nodes.some((n) => n.id === g.startNodeId)) rootId = g.startNodeId;
    if (!g.nodes.some((n) => n.id === rootId)) rootId = g.nodes[0]?.id || null;
    const opts = g.nodes.map((n) => `<option value="${n.id}" ${n.id === rootId ? 'selected' : ''}>Gốc ${n.label}</option>`).join('');
    ctx.toolbarSlot.innerHTML = `
      <div class="inline-flex rounded-md bg-shell p-0.5 border border-hairline">
        <button type="button" data-tm="check" class="tool-btn ${mode === 'check' ? 'active' : ''}">Kiểm tra &amp; Prüfer</button>
        <button type="button" data-tm="preorder" class="tool-btn ${mode === 'preorder' ? 'active' : ''}">Preorder</button>
        <button type="button" data-tm="inorder" class="tool-btn ${mode === 'inorder' ? 'active' : ''}">Inorder</button>
        <button type="button" data-tm="postorder" class="tool-btn ${mode === 'postorder' ? 'active' : ''}">Postorder</button>
      </div>
      <select id="tree-root" class="text-xs bg-shell text-slate-200 border border-hairline rounded px-2 py-1">${opts}</select>`;
    ctx.toolbarSlot.querySelectorAll('[data-tm]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.tm; rebuild(); }));
    ctx.toolbarSlot.querySelector('#tree-root')?.addEventListener('change', (e) => { rootId = e.target.value; rebuild(); });
  }

  function rebuild() {
    const g = canvas.getGraph();
    renderToolbar(g);
    ctx.setPseudocode(mode === 'check' ? info.pseudocodePrufer : info.pseudocodeTraversal);
    if (!g.nodes.length || !rootId) {
      player.setSteps([]);
      ctx.setStateHtml('<p class="text-xs text-slate-400">Hãy vẽ hoặc tải mẫu Cây để kiểm tra tính chất &amp; duyệt cây.</p>');
      return;
    }
    const analysis = analyzeGraph(g);
    const steps = mode === 'check' ? buildPruferOrSpanningSteps(g, analysis) : buildTraversalSteps(g, analysis);
    canvas.resetVisualStates();
    player.setSteps(steps);
    steps[0]?.apply();
    ctx.setNarration(`Sẵn sàng mô phỏng Cây (${steps.length} bước).`, 'Sẵn sàng');
  }

  const offChange = canvas.onChange(() => rebuild());
  rebuild();
  return { destroy() { offChange(); } };
}
