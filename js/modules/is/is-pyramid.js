/**
 * Information Systems Pyramid Module (TPS -> MIS -> DSS -> ESS).
 * Supports custom transaction entry (product, qty, unit price, branch, timestamp),
 * custom KPI warning thresholds, and dynamic recalculation across MIS / DSS / ESS.
 */

const vnd = (n) => `${Number(n).toLocaleString('vi-VN')}đ`;

export function mount(ctx) {
  const { domStage, player, data } = ctx;
  const info = data.is.modules['is-pyramid'];

  let txLog = [
    { code: 'HD-1001', product: 'Laptop Pro 14', qty: 2, unitPrice: 24000000, branch: 'TP.HCM', time: '09:15 26/12' },
    { code: 'HD-1002', product: 'Smartphone X', qty: 5, unitPrice: 11500000, branch: 'Hà Nội', time: '10:30 26/12' },
  ];
  let currentTx = { ...info.sampleTransactions[0], code: 'HD-1003', time: '14:20 26/12' };
  let kpiCfg = { quarterTarget: 500000000, initialStock: 40, lowStockAlert: 15, kpiTargetPct: 60 };
  let activeLevel = null;

  ctx.setTheoryHtml(`
    <h3 class="text-sm font-semibold text-emerald-300">${info.title}</h3>
    <p>${info.summary}</p>
    <ul class="list-disc pl-4 space-y-1 text-slate-300">
      ${info.levels.map((l) => `<li><strong class="text-slate-100">${l.id}:</strong> ${l.audience} — ${l.output}</li>`).join('')}
    </ul>`);
  ctx.setPseudocode(info.pseudocode);
  ctx.toolbarSlot.innerHTML = `
    <span class="text-xs font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-md">
      Luồng tùy chỉnh: TPS → MIS → DSS → ESS (Kèm ngưỡng cảnh báo KPI)
    </span>`;

  function computeMetrics() {
    const allTx = txLog.some((r) => r.code === currentTx.code) ? txLog : [...txLog, currentTx];
    const txVal = currentTx.qty * currentTx.unitPrice;
    const totalRev = allTx.reduce((s, r) => s + r.qty * r.unitPrice, 0);
    const totalQty = allTx.reduce((s, r) => s + r.qty, 0);
    const stockLeft = Math.max(0, kpiCfg.initialStock - totalQty);
    const lowStock = stockLeft <= kpiCfg.lowStockAlert;
    const kpiPct = Math.min(200, Math.round((totalRev / Math.max(1, kpiCfg.quarterTarget)) * 1000) / 10);
    const kpiAlert = kpiPct < kpiCfg.kpiTargetPct;
    const reorderSuggest = lowStock ? Math.max(kpiCfg.lowStockAlert * 2, totalQty) : 10;
    const byBranch = {};
    allTx.forEach((r) => { byBranch[r.branch] = (byBranch[r.branch] || 0) + r.qty * r.unitPrice; });
    const topBranch = Object.entries(byBranch).sort((a, b) => b[1] - a[1])[0] || [currentTx.branch, txVal];
    return { txVal, totalRev, totalQty, stockLeft, lowStock, kpiPct, kpiAlert, reorderSuggest, byBranch, topBranch };
  }

  function renderStage(highlightId = null, payloadText = '') {
    const m = computeMetrics();
    const tiers = [
      { id: 'ESS', width: 'w-[48%]', label: 'ESS — Điều hành chiến lược', sub: `KPI: ${m.kpiPct}% (${m.kpiAlert ? '⚠ Dưới ngưỡng ' + kpiCfg.kpiTargetPct + '%' : '✓ Đạt chuẩn'})`, bg: m.kpiAlert ? 'border-rose-400/60 bg-rose-500/10 text-rose-200' : 'border-purple-400/50 bg-purple-500/10 text-purple-200' },
      { id: 'DSS', width: 'w-[66%]', label: 'DSS — Phân tích What-If', sub: `Đề xuất nhập kho: +${m.reorderSuggest} sp · Top: ${m.topBranch[0]}`, bg: 'border-sky-400/50 bg-sky-500/10 text-sky-200' },
      { id: 'MIS', width: 'w-[82%]', label: 'MIS — Báo cáo quản lý', sub: `Tổng: ${vnd(m.totalRev)} · Kho: ${m.stockLeft} sp ${m.lowStock ? '(⚠ Thấp!)' : ''}`, bg: m.lowStock ? 'border-amber-400/70 bg-amber-500/15 text-amber-200' : 'border-emerald-400/50 bg-emerald-500/10 text-emerald-200' },
      { id: 'TPS', width: 'w-[98%]', label: 'TPS — Xử lý giao dịch', sub: `${currentTx.code} (${currentTx.time}): ${currentTx.qty} × ${currentTx.product}`, bg: 'border-amber-400/50 bg-amber-500/10 text-amber-200' },
    ];

    const pyramidHtml = tiers.map((t, i) => {
      const ring = highlightId === t.id ? 'ring-2 ring-amber-400 scale-[1.02] shadow-lg' : 'opacity-90 hover:opacity-100';
      return `
        <button type="button" data-tier="${t.id}" class="${t.width} mx-auto block rounded-lg border px-4 py-2.5 text-center transition-all cursor-pointer ${t.bg} ${ring}">
          <div class="text-xs font-bold tracking-wide">${t.label}</div>
          <div class="text-[11px] font-mono opacity-90 mt-0.5">${t.sub}</div>
        </button>
        ${i < tiers.length - 1 ? `<div class="text-center text-xs ${highlightId === tiers[i].id ? 'text-amber-300 font-bold' : 'text-slate-600'}">▲</div>` : ''}`;
    }).join('');

    const presetOpts = info.sampleTransactions.map((s) => `<option value="${s.id}" ${s.product === currentTx.product ? 'selected' : ''}>${s.label}</option>`).join('');

    domStage.innerHTML = `
      <div class="max-w-5xl mx-auto grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div class="xl:col-span-7 space-y-4">
          <div class="rounded-xl bg-panel border border-hairline p-5 space-y-2.5">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-sm font-bold text-slate-100">Kim tự tháp Phân cấp HTTT</h2>
              <span class="text-[11px] text-slate-400">Click từng tầng để xem chi tiết</span>
            </div>
            <div class="space-y-1.5 py-2">${pyramidHtml}</div>
            ${payloadText ? `<div class="rounded-lg bg-shell border-l-2 border-amber-500 p-3 text-xs text-slate-200 leading-relaxed">${payloadText}</div>` : ''}
          </div>
          <div class="rounded-xl bg-panel border border-hairline p-4 space-y-2.5 text-xs">
            <div class="flex items-center justify-between">
              <h3 class="font-display font-bold text-sky-300">Sổ giao dịch TPS (${txLog.length} đơn đã ghi)</h3>
              <button type="button" id="pyr-clear-log" class="text-[11px] text-rose-300 hover:underline">Đặt lại sổ</button>
            </div>
            <div class="overflow-x-auto custom-scroll">
              <table class="sim-table text-[11px]">
                <thead><tr><th>Mã</th><th>Thời gian</th><th>Sản phẩm</th><th>SL</th><th>Chi nhánh</th><th>Thành tiền</th></tr></thead>
                <tbody>
                  ${txLog.map((r) => `<tr><td class="font-mono text-amber-300">${r.code}</td><td class="font-mono text-slate-400">${r.time}</td><td class="text-left">${r.product}</td><td class="font-mono">${r.qty}</td><td>${r.branch}</td><td class="font-mono text-emerald-300">${vnd(r.qty * r.unitPrice)}</td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="xl:col-span-5 space-y-4 text-xs">
          <div class="rounded-xl bg-panel border border-hairline p-5 space-y-3">
            <h3 class="font-display text-sm font-bold text-amber-300">1. Nhập giao dịch tùy chỉnh (TPS)</h3>
            <select id="pyr-preset" class="w-full bg-shell text-slate-200 border border-hairline rounded-lg px-2.5 py-1.5">${presetOpts}</select>
            <form id="pyr-form" class="space-y-2.5">
              <div class="grid grid-cols-2 gap-2.5">
                <div><label class="text-slate-400 block mb-1">Sản phẩm</label><input id="pyr-prod" value="${currentTx.product}" class="w-full bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100" required /></div>
                <div><label class="text-slate-400 block mb-1">Thời gian</label><input id="pyr-time" value="${currentTx.time}" class="w-full font-mono bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100" required /></div>
              </div>
              <div class="grid grid-cols-3 gap-2.5">
                <div><label class="text-slate-400 block mb-1">Số lượng</label><input id="pyr-qty" type="number" min="1" max="999" value="${currentTx.qty}" class="w-full font-mono bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100" required /></div>
                <div class="col-span-2"><label class="text-slate-400 block mb-1">Đơn giá (VNĐ)</label><input id="pyr-price" type="number" min="1000" step="100000" value="${currentTx.unitPrice}" class="w-full font-mono bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100" required /></div>
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Chi nhánh</label>
                <input id="pyr-branch" list="pyr-branches" value="${currentTx.branch}" class="w-full bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100" required />
                <datalist id="pyr-branches"><option value="TP.HCM"></option><option value="Hà Nội"></option><option value="Đà Nẵng"></option><option value="Cần Thơ"></option></datalist>
              </div>
              <button type="submit" class="w-full py-2.5 rounded-lg bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400 transition-colors">
                Ghi nhận TPS &amp; Chạy mô phỏng
              </button>
            </form>
          </div>

          <div class="rounded-xl bg-panel border border-hairline p-5 space-y-2.5">
            <h3 class="font-display text-sm font-bold text-sky-300">2. Ngưỡng cảnh báo KPI (MIS / ESS)</h3>
            <div class="grid grid-cols-2 gap-2.5">
              <div><label class="text-slate-400 block mb-1">Mục tiêu quý (VNĐ)</label><input id="kpi-target" type="number" step="50000000" value="${kpiCfg.quarterTarget}" class="w-full font-mono bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100" /></div>
              <div><label class="text-slate-400 block mb-1">Ngưỡng đạt KPI (%)</label><input id="kpi-pct" type="number" min="5" max="100" value="${kpiCfg.kpiTargetPct}" class="w-full font-mono bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100" /></div>
              <div><label class="text-slate-400 block mb-1">Tồn kho đầu kỳ</label><input id="kpi-init-stock" type="number" min="1" value="${kpiCfg.initialStock}" class="w-full font-mono bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100" /></div>
              <div><label class="text-slate-400 block mb-1">Cảnh báo tồn thấp ≤</label><input id="kpi-low-stock" type="number" min="1" value="${kpiCfg.lowStockAlert}" class="w-full font-mono bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100" /></div>
            </div>
            <button type="button" id="kpi-apply" class="w-full py-2 rounded-lg bg-shell border border-hairline text-slate-200 font-semibold hover:bg-elevated transition-colors">
              Cập nhật ngưỡng cảnh báo
            </button>
          </div>
        </div>
      </div>`;

    domStage.querySelectorAll('[data-tier]').forEach((b) => b.addEventListener('click', () => { activeLevel = b.dataset.tier; renderInspector(activeLevel); renderStage(activeLevel); }));
    domStage.querySelector('#pyr-preset')?.addEventListener('change', (e) => {
      const f = info.sampleTransactions.find((s) => s.id === e.target.value);
      if (f) { currentTx = { ...f, code: `HD-${1001 + txLog.length}`, time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) }; setupSteps(false); }
    });
    domStage.querySelector('#pyr-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      currentTx = {
        code: `HD-${1001 + txLog.length}`,
        product: domStage.querySelector('#pyr-prod').value.trim(),
        time: domStage.querySelector('#pyr-time').value.trim(),
        qty: Math.max(1, Number(domStage.querySelector('#pyr-qty').value)),
        unitPrice: Math.max(1000, Number(domStage.querySelector('#pyr-price').value)),
        branch: domStage.querySelector('#pyr-branch').value.trim(),
      };
      txLog = [...txLog, currentTx];
      setupSteps(true);
    });
    domStage.querySelector('#kpi-apply')?.addEventListener('click', () => {
      kpiCfg = {
        quarterTarget: Math.max(1000000, Number(domStage.querySelector('#kpi-target').value) || 500000000),
        kpiTargetPct: Math.max(5, Math.min(100, Number(domStage.querySelector('#kpi-pct').value) || 60)),
        initialStock: Math.max(1, Number(domStage.querySelector('#kpi-init-stock').value) || 40),
        lowStockAlert: Math.max(1, Number(domStage.querySelector('#kpi-low-stock').value) || 15),
      };
      setupSteps(false);
      ctx.showToast('Đã cập nhật ngưỡng KPI — báo cáo MIS/DSS/ESS đã tự động tính lại');
    });
    domStage.querySelector('#pyr-clear-log')?.addEventListener('click', () => {
      txLog = [txLog[0]]; setupSteps(false); ctx.showToast('Đã đặt lại sổ giao dịch TPS');
    });
  }

  function renderInspector(levelId = null) {
    const lv = info.levels.find((l) => l.id === levelId) || info.levels[3];
    const m = computeMetrics();
    const branchRows = Object.entries(m.byBranch).map(([b, v]) => `<div class="flex justify-between"><span class="text-slate-400">${b}:</span><span class="font-mono text-sky-300">${vnd(v)}</span></div>`).join('');
    ctx.setStateHtml(`
      <div class="rounded-lg bg-shell border border-hairline p-3 space-y-1.5 text-xs">
        <div class="font-semibold text-emerald-300">${lv.name}</div>
        <div><span class="text-slate-400">Đối tượng:</span> <span class="text-slate-200">${lv.audience}</span></div>
        <div><span class="text-slate-400">Đầu ra:</span> <span class="text-sky-200">${lv.output}</span></div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1 text-xs">
        <div class="font-semibold text-slate-200">Chỉ số MIS / DSS / ESS thực tế</div>
        <div class="flex justify-between"><span class="text-slate-400">Doanh thu lũy kế:</span><span class="font-mono text-emerald-300">${vnd(m.totalRev)}</span></div>
        <div class="flex justify-between"><span class="text-slate-400">Tồn kho còn lại:</span><span class="font-mono ${m.lowStock ? 'text-rose-300 font-bold' : 'text-sky-300'}">${m.stockLeft} sp</span></div>
        <div class="flex justify-between"><span class="text-slate-400">Hoàn thành KPI:</span><span class="font-mono ${m.kpiAlert ? 'text-rose-300 font-bold' : 'text-purple-300'}">${m.kpiPct}% / ${kpiCfg.kpiTargetPct}%</span></div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1 text-xs">
        <div class="font-semibold text-amber-300">Doanh thu theo chi nhánh (MIS)</div>
        ${branchRows}
      </div>`);
  }

  function setupSteps(autoPlay) {
    const m = computeMetrics();
    const steps = [
      { line: 0, text: `[TPS — ${currentTx.time}] Ghi nhận hóa đơn ${currentTx.code} tại ${currentTx.branch}: ${currentTx.qty} × ${currentTx.product} = ${vnd(m.txVal)}. Tồn kho còn ${m.stockLeft} sp.`, apply() { renderInspector('TPS'); renderStage('TPS', `<strong>Tầng TPS:</strong> Đã lưu ${currentTx.code} (${vnd(m.txVal)}) lúc ${currentTx.time}.`); } },
      { line: 1, text: `[MIS] Tổng hợp ${txLog.length} giao dịch: doanh thu đạt ${vnd(m.totalRev)}. ${m.lowStock ? `CẢNH BÁO: Tồn kho (${m.stockLeft}) ≤ ngưỡng (${kpiCfg.lowStockAlert})!` : 'Tồn kho an toàn.'}`, apply() { renderInspector('MIS'); renderStage('MIS', `<strong>Tầng MIS:</strong> Doanh thu lũy kế ${vnd(m.totalRev)}. ${m.lowStock ? `⚠ Cảnh báo tồn kho thấp (${m.stockLeft} ≤ ${kpiCfg.lowStockAlert})!` : 'Kho ổn định.'}`); } },
      { line: 2, text: `[DSS] What-If: chi nhánh dẫn đầu là ${m.topBranch[0]} (${vnd(m.topBranch[1])}). Đề xuất nhập bổ sung +${m.reorderSuggest} sản phẩm.`, apply() { renderInspector('DSS'); renderStage('DSS', `<strong>Tầng DSS:</strong> Mô phỏng đề xuất nhập +${m.reorderSuggest} sản phẩm và phân bổ hàng ưu tiên về ${m.topBranch[0]}.`); } },
      { line: 3, text: `[ESS] KPI quý đạt ${m.kpiPct}% (mục tiêu ${vnd(kpiCfg.quarterTarget)}). ${m.kpiAlert ? `CẢNH BÁO: Chưa đạt ngưỡng ${kpiCfg.kpiTargetPct}%!` : `Vượt ngưỡng mục tiêu ${kpiCfg.kpiTargetPct}%!`}`, apply() { renderInspector('ESS'); renderStage('ESS', `<strong>Tầng ESS:</strong> KPI ${m.kpiPct}% (${m.kpiAlert ? '⚠ Dưới ngưỡng cảnh báo — cần kích cầu!' : '✓ Đạt/vượt kế hoạch chiến lược!'}).`); } },
    ];
    player.setSteps(steps);
    renderInspector('TPS');
    renderStage(null);
    ctx.setNarration('Nhập giao dịch mới hoặc thay đổi ngưỡng KPI bên phải để thấy MIS/DSS/ESS biến đổi tự động.', 'Sẵn sàng');
    if (autoPlay) player.play();
  }

  setupSteps(false);
  return { destroy() {} };
}
