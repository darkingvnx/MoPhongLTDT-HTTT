/**
 * Path / Walk Analyzer Module (Chapter 2 — Exercises 2.1 & 2.2).
 * Validates a user-entered vertex sequence step-by-step on Canvas, computes length l(P),
 * total weight w(P), repeated vertices/edges, and auto-classifies Walk/Trail/Path/Circuit/Simple Cycle.
 */

const SAMPLE_SEQUENCES = [
  { label: 'Mẫu 1: 1,2,6,9,5,2,1 (Closed Walk)', seq: '1,2,6,9,5,2,1' },
  { label: 'Mẫu 2: 1,3,6,9,10 (Path đơn)', seq: '1,3,6,9,10' },
  { label: 'Mẫu 3: 1,2,6,9,5,8,9,10 (Trail)', seq: '1,2,6,9,5,8,9,10' },
  { label: 'Mẫu 4: 2,6,9,5,2 (Simple Cycle)', seq: '2,6,9,5,2' },
  { label: 'Mẫu 5: 1,2,10 (Không hợp lệ)', seq: '1,2,10' },
];

export function mount(ctx) {
  const { canvas, player, data } = ctx;
  const info = data.graph.modules['path-analyzer'];
  let seqText = '1,2,6,9,5,2,1';

  ctx.setTheoryHtml(ctx.renderTheory(info));
  ctx.setPseudocode(info.pseudocode);

  function parseTokens(raw) {
    return raw.split(/[\s,;→\->]+/).map((s) => s.trim()).filter(Boolean);
  }

  function findEdge(g, uId, vId) {
    return g.edges.find((e) =>
      g.directed ? (e.from === uId && e.to === vId) : ((e.from === uId && e.to === vId) || (e.from === vId && e.to === uId))
    ) || null;
  }

  function classify(g, nodeIds, edgeIds, valid) {
    if (!valid || nodeIds.length < 2) {
      return { primary: 'Không hợp lệ (Invalid)', color: 'rose', flags: [], reason: 'Tồn tại cặp đỉnh liên tiếp không có cạnh nối hoặc dãy quá ngắn.' };
    }
    const len = edgeIds.length;
    const isClosed = nodeIds[0] === nodeIds[nodeIds.length - 1];
    const hasRepeatedEdge = new Set(edgeIds).size < edgeIds.length;
    const interior = isClosed ? nodeIds.slice(0, -1) : nodeIds;
    const hasRepeatedVertex = new Set(interior).size < interior.length;
    const minCycleLen = g.directed ? 2 : 3;

    const isWalk = true;
    const isTrail = !hasRepeatedEdge;
    const isPath = !isClosed && !hasRepeatedVertex && !hasRepeatedEdge;
    const isCircuit = isClosed && !hasRepeatedEdge;
    const isSimpleCycle = isClosed && !hasRepeatedEdge && !hasRepeatedVertex && len >= minCycleLen;

    let primary = 'Đường đi (Walk)';
    let color = 'sky';
    if (isSimpleCycle) { primary = 'Chu trình đơn (Simple Cycle)'; color = 'emerald'; }
    else if (isCircuit) { primary = 'Chu trình cạnh đơn (Circuit / Closed Trail)'; color = 'emerald'; }
    else if (isClosed) { primary = 'Chu trình đóng có lặp cạnh (Closed Walk)'; color = 'amber'; }
    else if (isPath) { primary = 'Đường đi đơn (Simple Path)'; color = 'emerald'; }
    else if (isTrail) { primary = 'Đường đi cạnh đơn (Trail)'; color = 'sky'; }

    const flags = [
      ['Đường đi (Walk)', isWalk],
      ['Đường đi cạnh đơn (Trail)', isTrail],
      ['Đường đi đơn (Path)', isPath],
      ['Chu trình đóng (Closed Walk)', isClosed],
      ['Chu trình cạnh đơn (Circuit)', isCircuit],
      ['Chu trình đơn (Simple Cycle)', isSimpleCycle],
    ];
    return { primary, color, flags };
  }

  function renderPanel(g, st) {
    const lbl = new Map(g.nodes.map((n) => [n.id, n.label]));
    const badgeCls = {
      emerald: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200',
      sky: 'bg-sky-500/15 border-sky-500/40 text-sky-200',
      amber: 'bg-amber-500/15 border-amber-500/40 text-amber-200',
      rose: 'bg-rose-500/20 border-rose-500/50 text-rose-200',
    }[st.result?.color || 'sky'];

    const repV = st.repNodes.length ? st.repNodes.map((id) => lbl.get(id)).join(', ') : 'Không có';
    const repE = st.repEdges.length ? st.repEdges.join(', ') : 'Không có';
    const flagsHtml = st.result?.flags?.length
      ? st.result.flags.map(([name, ok]) => `
          <div class="flex items-center justify-between text-[11px] py-0.5">
            <span class="text-slate-300">${name}</span>
            <span class="font-mono font-semibold ${ok ? 'text-emerald-300' : 'text-slate-600'}">${ok ? '✓ Đạt' : '✗ Không'}</span>
          </div>`).join('')
      : '';

    const edgeRows = st.traversed.map((item, i) => `
      <tr class="${item.bad ? 'bg-rose-500/15' : item.dup ? 'bg-amber-500/15' : ''}">
        <td class="font-mono text-slate-400">${i + 1}</td>
        <td class="font-mono ${item.bad ? 'text-rose-300 font-semibold' : 'text-sky-300'}">${item.uLbl} ${g.directed ? '→' : '—'} ${item.vLbl}</td>
        <td class="font-mono text-slate-200">${item.bad ? '✗' : item.w}</td>
        <td class="text-[11px] ${item.bad ? 'text-rose-300' : item.dup ? 'text-amber-300' : 'text-emerald-300'}">${item.note}</td>
      </tr>`).join('');

    ctx.setStateHtml(`
      ${st.result ? `<div class="rounded-lg border p-2.5 text-xs ${badgeCls}"><div class="font-semibold">${st.result.primary}</div>${st.result.reason ? `<p class="mt-0.5 opacity-90">${st.result.reason}</p>` : ''}</div>` : ''}
      <div class="grid grid-cols-2 gap-2">
        <div class="rounded-lg bg-shell border border-hairline p-2.5">
          <div class="text-[11px] text-slate-400">Độ dài ℓ(P)</div>
          <div class="font-mono text-base font-bold text-sky-300">${st.length} cạnh</div>
        </div>
        <div class="rounded-lg bg-shell border border-hairline p-2.5">
          <div class="text-[11px] text-slate-400">Tổng trọng số w(P)</div>
          <div class="font-mono text-base font-bold text-emerald-300">${st.weight}</div>
        </div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1 text-xs">
        <div><span class="text-slate-400">Đỉnh lặp:</span> <span class="font-mono ${st.repNodes.length ? 'text-amber-300 font-semibold' : 'text-emerald-300'}">${repV}</span></div>
        <div><span class="text-slate-400">Cạnh lặp:</span> <span class="font-mono ${st.repEdges.length ? 'text-rose-300 font-semibold' : 'text-emerald-300'}">${repE}</span></div>
      </div>
      ${flagsHtml ? `<div class="rounded-lg bg-shell border border-hairline p-2.5 divide-y divide-hairline/50">${flagsHtml}</div>` : ''}
      ${edgeRows ? `<div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5"><div class="text-xs font-semibold text-slate-200">Chi tiết từng bước cạnh</div><table class="sim-table"><thead><tr><th>#</th><th>Cặp đỉnh</th><th>w</th><th>Trạng thái</th></tr></thead><tbody>${edgeRows}</tbody></table></div>` : ''}`);
  }

  function buildAnalysis(g, autoPlay = false) {
    const tokens = parseTokens(seqText);
    const byLabel = new Map(g.nodes.map((n) => [n.label.toLowerCase(), n]));
    const unknown = tokens.filter((t) => !byLabel.has(t.toLowerCase()));

    if (tokens.length < 2 || unknown.length) {
      player.setSteps([]);
      canvas.resetVisualStates();
      const reason = unknown.length ? `Không tìm thấy đỉnh: ${unknown.join(', ')} trên đồ thị hiện tại.` : 'Cần nhập ít nhất 2 đỉnh cách nhau bằng dấu phẩy (ví dụ: 1,2,6,9,5,2,1).';
      renderPanel(g, { length: 0, weight: 0, repNodes: [], repEdges: [], traversed: [], result: { primary: 'Dãy đỉnh không hợp lệ', color: 'rose', reason } });
      ctx.setNarration(reason, 'Lỗi nhập');
      return;
    }

    const nodeSeq = tokens.map((t) => byLabel.get(t.toLowerCase()));
    const steps = [];
    const seenNodes = new Map([[nodeSeq[0].id, 1]]);
    const seenEdges = new Map();
    const repNodesSet = new Set();
    const repEdgesList = [];
    const usedEdgeIds = [];
    const traversed = [];
    let totalW = 0;
    let valid = true;

    const pushStep = (line, text, opts = {}) => {
      const snap = {
        length: usedEdgeIds.length,
        weight: totalW,
        repNodes: [...repNodesSet],
        repEdges: [...repEdgesList],
        traversed: traversed.map((x) => ({ ...x })),
        result: opts.result || null,
      };
      const doneNodes = [...(opts.doneNodes || [])];
      const doneEdges = [...(opts.doneEdges || [])];
      steps.push({
        line, text,
        apply() {
          canvas.resetVisualStates();
          doneNodes.forEach((id) => canvas.setNodeState(id, 'visited'));
          doneEdges.forEach((eid) => canvas.setEdgeState(eid, 'accepted'));
          if (opts.activeNode) canvas.setNodeState(opts.activeNode, 'active', opts.badge);
          if (opts.activeEdge) canvas.setEdgeState(opts.activeEdge, opts.edgeState || 'active');
          if (opts.badPair) {
            canvas.setNodeState(opts.badPair[0], 'rejected', 'Lỗi');
            canvas.setNodeState(opts.badPair[1], 'rejected', 'Không nối');
            canvas.setOverlayEdges([{ from: opts.badPair[0], to: opts.badPair[1], color: '#fb7185', label: '✗ Không có cạnh' }]);
          }
          renderPanel(g, snap);
        },
      });
    };

    pushStep(0, `Bắt đầu phân tích dãy P = (${nodeSeq.map((n) => n.label).join(', ')}). Đứng tại đỉnh xuất phát ${nodeSeq[0].label}.`, { activeNode: nodeSeq[0].id, badge: 'Start', doneNodes: [nodeSeq[0].id] });

    for (let i = 0; i < nodeSeq.length - 1; i++) {
      const u = nodeSeq[i], v = nodeSeq[i + 1];
      const e = findEdge(g, u.id, v.id);
      if (!e) {
        valid = false;
        traversed.push({ uLbl: u.label, vLbl: v.label, w: 0, bad: true, dup: false, note: 'Thiếu cạnh!' });
        const result = { primary: 'KHÔNG HỢP LỆ (Invalid Walk)', color: 'rose', reason: `Không tồn tại ${g.directed ? 'cung' : 'cạnh'} nối trực tiếp từ ${u.label} đến ${v.label}!`, flags: [] };
        pushStep(3, `LỖI HỢP LỆ tại bước ${i + 1}: Không có ${g.directed ? 'cung' : 'cạnh'} (${u.label} ${g.directed ? '→' : '—'} ${v.label}) trên đồ thị!`, {
          doneNodes: nodeSeq.slice(0, i + 1).map((n) => n.id), doneEdges: usedEdgeIds, badPair: [u.id, v.id], result,
        });
        break;
      }

      const w = g.weighted ? Number(e.weight) : 1;
      totalW += w;
      const eCount = (seenEdges.get(e.id) || 0) + 1;
      seenEdges.set(e.id, eCount);
      const isDupEdge = eCount > 1;
      const eLabel = `${u.label}${g.directed ? '→' : '—'}${v.label}`;
      if (isDupEdge && !repEdgesList.includes(eLabel)) repEdgesList.push(eLabel);

      const vCount = (seenNodes.get(v.id) || 0) + 1;
      seenNodes.set(v.id, vCount);
      const isClosingStart = i === nodeSeq.length - 2 && v.id === nodeSeq[0].id;
      if (vCount > 1 && !isClosingStart) repNodesSet.add(v.id);

      usedEdgeIds.push(e.id);
      traversed.push({
        uLbl: u.label, vLbl: v.label, w, bad: false, dup: isDupEdge,
        note: isDupEdge ? 'Lặp cạnh!' : (vCount > 1 && !isClosingStart) ? 'Lặp đỉnh' : 'Hợp lệ',
      });

      pushStep(4, `Bước ${i + 1}: Đi qua (${eLabel}, w=${w}) → ℓ(P)=${usedEdgeIds.length}, w(P)=${totalW}.${isDupEdge ? ' ⚠ Cạnh bị lặp lại!' : vCount > 1 && !isClosingStart ? ` ⚠ Đỉnh ${v.label} bị lặp!` : ''}`, {
        doneNodes: nodeSeq.slice(0, i + 1).map((n) => n.id),
        doneEdges: usedEdgeIds.slice(0, -1),
        activeNode: v.id, badge: `#${i + 1}`,
        activeEdge: e.id, edgeState: isDupEdge ? 'rejected' : 'active',
      });
    }

    if (valid) {
      const result = classify(g, nodeSeq.map((n) => n.id), usedEdgeIds, true);
      pushStep(5, `Hoàn tất phân tích! Phân loại: ${result.primary} · ℓ(P) = ${usedEdgeIds.length} · w(P) = ${totalW}.`, {
        doneNodes: nodeSeq.map((n) => n.id), doneEdges: usedEdgeIds, result,
      });
    }

    player.setSteps(steps);
    steps[steps.length - 1]?.apply();
    if (autoPlay) player.play();
  }

  function renderToolbar(g) {
    const has10 = ['1', '2', '6', '9', '5'].every((lbl) => g.nodes.some((n) => n.label === lbl));
    if (!has10 && seqText === '1,2,6,9,5,2,1' && g.nodes.length >= 2) {
      seqText = g.nodes.slice(0, Math.min(4, g.nodes.length)).map((n) => n.label).join(',');
    }
    const samples = has10
      ? `<select id="pa-sample" class="text-xs bg-shell text-slate-200 border border-hairline rounded px-2 py-1">
          <option value="">Chọn nhanh dãy mẫu...</option>
          ${SAMPLE_SEQUENCES.map((s) => `<option value="${s.seq}">${s.label}</option>`).join('')}
        </select>`
      : '';
    ctx.toolbarSlot.innerHTML = `
      <form id="pa-form" class="flex flex-wrap items-center gap-1.5">
        <input id="pa-seq" value="${seqText}" placeholder="VD: 1,2,6,9,5,2,1" class="w-40 sm:w-48 text-xs font-mono bg-shell text-slate-100 border border-hairline rounded px-2 py-1 focus:outline-none focus:border-sky-400" />
        <button type="submit" class="px-2.5 py-1 text-xs font-semibold rounded bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors">Phân tích &amp; Chạy</button>
        ${samples}
      </form>`;

    ctx.toolbarSlot.querySelector('#pa-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      seqText = ctx.toolbarSlot.querySelector('#pa-seq').value.trim();
      buildAnalysis(canvas.getGraph(), true);
    });
    ctx.toolbarSlot.querySelector('#pa-sample')?.addEventListener('change', (e) => {
      if (!e.target.value) return;
      seqText = e.target.value;
      ctx.toolbarSlot.querySelector('#pa-seq').value = seqText;
      buildAnalysis(canvas.getGraph(), true);
    });
  }

  function rebuild() {
    const g = canvas.getGraph();
    renderToolbar(g);
    buildAnalysis(g, false);
  }

  const offChange = canvas.onChange(() => rebuild());
  rebuild();
  return { destroy() { offChange(); } };
}
