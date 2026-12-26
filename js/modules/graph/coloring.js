/**
 * Graph Coloring Module: Greedy Coloring & Welsh-Powell (descending degree)
 * with step-by-step forbidden neighbor analysis and exact Chromatic Number (for |V| <= 12).
 */

const PALETTE = [
  { key: 'comp0', name: 'Màu 1 (Xanh dương)', hex: '#38bdf8' },
  { key: 'comp1', name: 'Màu 2 (Xanh lá)', hex: '#34d399' },
  { key: 'comp2', name: 'Màu 3 (Vàng cam)', hex: '#fbbf24' },
  { key: 'comp3', name: 'Màu 4 (Tím)', hex: '#c084fc' },
  { key: 'comp4', name: 'Màu 5 (Đỏ hồng)', hex: '#fb7185' },
  { key: 'comp5', name: 'Màu 6 (Ngọc lam)', hex: '#2dd4bf' },
];

export function mount(ctx) {
  const { canvas, player, data } = ctx;
  const info = data.graph.modules.coloring;
  let algo = 'welsh'; // 'welsh' | 'greedy'

  ctx.setTheoryHtml(ctx.renderTheory(info));

  function buildUndirectedAdj(g) {
    const adj = new Map(g.nodes.map((n) => [n.id, new Set()]));
    g.edges.forEach((e) => { adj.get(e.from)?.add(e.to); adj.get(e.to)?.add(e.from); });
    return adj;
  }

  function computeExactChromatic(g, adj) {
    const n = g.nodes.length;
    if (n === 0) return 0;
    if (g.edges.length === 0) return 1;
    if (n > 12) return null;
    const ids = g.nodes.map((v) => v.id);
    const col = new Map();
    const canColor = (k, idx) => {
      if (idx === n) return true;
      const u = ids[idx];
      for (let c = 0; c < k; c++) {
        let ok = true;
        for (const v of adj.get(u)) if (col.get(v) === c) { ok = false; break; }
        if (!ok) continue;
        col.set(u, c);
        if (canColor(k, idx + 1)) return true;
        col.delete(u);
      }
      return false;
    };
    for (let k = 2; k <= n; k++) if (canColor(k, 0)) return k;
    return n;
  }

  function renderState(g, { order, degMap, colorMap, activeId = null, forbidden = [], exactChi = null }) {
    const usedCount = new Set(colorMap.values()).size;
    const rows = order.map((n) => {
      const c = colorMap.get(n.id);
      const pal = c !== undefined ? PALETTE[c % PALETTE.length] : null;
      return `<tr class="${n.id === activeId ? 'bg-amber-500/15' : ''}">
        <td class="font-mono font-semibold text-slate-100">${n.label}</td>
        <td class="font-mono text-slate-400">${degMap.get(n.id)}</td>
        <td class="font-mono font-semibold" style="color:${pal ? pal.hex : '#64748b'}">${c !== undefined ? `M${c + 1}` : '—'}</td>
      </tr>`;
    }).join('');

    const forbHtml = forbidden.length
      ? forbidden.map((c) => `<span class="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/35 font-mono text-[11px] text-rose-300">M${c + 1}</span>`).join('')
      : '<span class="text-xs text-slate-500">Không có (chọn M1)</span>';

    ctx.setStateHtml(`
      <div class="grid grid-cols-2 gap-2 text-xs">
        <div class="rounded-lg bg-shell border border-hairline p-2.5 text-center">
          <div class="text-[11px] text-slate-400">Số màu đã dùng</div>
          <div class="font-mono text-lg font-bold text-sky-300">${usedCount}</div>
        </div>
        <div class="rounded-lg bg-shell border border-hairline p-2.5 text-center">
          <div class="text-[11px] text-slate-400">Sắc số chính xác χ(G)</div>
          <div class="font-mono text-lg font-bold text-emerald-300">${exactChi ?? '≤ ' + Math.max(1, usedCount)}</div>
        </div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1">
        <div class="text-xs font-semibold text-rose-300">Màu kề bị cấm tại bước này</div>
        <div class="flex flex-wrap gap-1">${forbHtml}</div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5">
        <div class="text-xs font-semibold text-sky-300">Thứ tự xét đỉnh (${algo === 'welsh' ? 'Bậc giảm dần' : 'Thứ tự danh sách'})</div>
        <table class="sim-table"><thead><tr><th>Đỉnh</th><th>Bậc</th><th>Màu</th></tr></thead><tbody>${rows}</tbody></table>
      </div>`);
  }

  function buildSteps(g) {
    const adj = buildUndirectedAdj(g);
    const degMap = new Map(g.nodes.map((n) => [n.id, adj.get(n.id).size]));
    const order = [...g.nodes];
    if (algo === 'welsh') {
      order.sort((a, b) => degMap.get(b.id) - degMap.get(a.id) || a.label.localeCompare(b.label, undefined, { numeric: true }));
    }
    const exactChi = computeExactChromatic(g, adj);
    const colorMap = new Map();
    const steps = [];

    const snap = (line, text, activeId = null, forbidden = [], conflictEdges = new Set()) => {
      const cC = new Map(colorMap), fC = [...forbidden], ce = new Set(conflictEdges);
      steps.push({
        line, text,
        apply() {
          canvas.resetVisualStates();
          g.nodes.forEach((n) => {
            const c = cC.get(n.id);
            if (n.id === activeId && c === undefined) canvas.setNodeState(n.id, 'active', 'Đang xét');
            else if (c !== undefined) canvas.setNodeState(n.id, PALETTE[c % PALETTE.length].key, `M${c + 1}`);
          });
          ce.forEach((eid) => canvas.setEdgeState(eid, 'active'));
          renderState(g, { order, degMap, colorMap: cC, activeId, forbidden: fC, exactChi });
        },
      });
    };

    if (algo === 'welsh') {
      snap(0, `Welsh-Powell: sắp xếp đỉnh theo bậc giảm dần: ${order.map((n) => `${n.label}(${degMap.get(n.id)})`).join(', ')}.`);
      let curColor = 0;
      while (colorMap.size < order.length) {
        const picked = [];
        for (const n of order) {
          if (colorMap.has(n.id)) continue;
          const adjUsed = [...adj.get(n.id)].some((v) => colorMap.get(v) === curColor);
          if (!adjUsed) {
            colorMap.set(n.id, curColor);
            picked.push(n.label);
            const nebEdges = g.edges.filter((e) => e.from === n.id || e.to === n.id).map((e) => e.id);
            snap(3, `Tô màu M${curColor + 1} cho đỉnh ${n.label} (bậc ${degMap.get(n.id)}) — không kề với đỉnh nào đã mang màu M${curColor + 1}.`, n.id, [], nebEdges);
          }
        }
        snap(4, `Hoàn tất lớp màu M${curColor + 1}: {${picked.join(', ')}} tạo thành 1 tập độc lập (Independent Set).`);
        curColor++;
      }
    } else {
      snap(0, `Greedy Coloring: duyệt lần lượt ${order.length} đỉnh, chọn màu nhỏ nhất chưa xuất hiện ở các đỉnh kề.`);
      for (const n of order) {
        const forbSet = new Set();
        const nebEdges = [];
        for (const v of adj.get(n.id)) if (colorMap.has(v)) forbSet.add(colorMap.get(v));
        g.edges.forEach((e) => { if (e.from === n.id || e.to === n.id) nebEdges.push(e.id); });
        let chosen = 0;
        while (forbSet.has(chosen)) chosen++;
        const forbArr = [...forbSet].sort((a, b) => a - b);
        snap(2, `Xét đỉnh ${n.label}: các đỉnh kề đang dùng {${forbArr.map((c) => `M${c + 1}`).join(', ') || '∅'}} → chọn màu nhỏ nhất M${chosen + 1}.`, n.id, forbArr, nebEdges);
        colorMap.set(n.id, chosen);
        snap(3, `Gán Color[${n.label}] = M${chosen + 1}.`, n.id, forbArr);
      }
    }

    const totalColors = new Set(colorMap.values()).size;
    snap(5, `Hoàn tất! Đã tô hợp lệ ${g.nodes.length} đỉnh bằng ${totalColors} màu${exactChi ? ` (Sắc số chính xác χ(G) = ${exactChi})` : ''}.`);
    return steps;
  }

  function renderToolbar() {
    ctx.toolbarSlot.innerHTML = `
      <div class="inline-flex rounded-md bg-shell p-0.5 border border-hairline">
        <button type="button" data-alg="welsh" class="tool-btn ${algo === 'welsh' ? 'active' : ''}">Welsh-Powell (Bậc giảm dần)</button>
        <button type="button" data-alg="greedy" class="tool-btn ${algo === 'greedy' ? 'active' : ''}">Tham lam (Greedy)</button>
      </div>`;
    ctx.toolbarSlot.querySelectorAll('[data-alg]').forEach((b) => b.addEventListener('click', () => { algo = b.dataset.alg; rebuild(); }));
  }

  function rebuild() {
    const g = canvas.getGraph();
    renderToolbar();
    ctx.setPseudocode(algo === 'welsh' ? info.pseudocodeWelsh : info.pseudocodeGreedy);
    if (!g.nodes.length) {
      player.setSteps([]);
      ctx.setStateHtml('<p class="text-xs text-slate-400">Hãy vẽ hoặc tải đồ thị mẫu để chạy thuật toán Tô màu đồ thị.</p>');
      return;
    }
    const steps = buildSteps(g);
    canvas.resetVisualStates();
    player.setSteps(steps);
    steps[0]?.apply();
    ctx.setNarration(`Sẵn sàng chạy ${algo === 'welsh' ? 'Welsh-Powell' : 'Greedy Coloring'} (${steps.length} bước).`, 'Sẵn sàng');
  }

  const offChange = canvas.onChange(() => rebuild());
  rebuild();
  return { destroy() { offChange(); } };
}
