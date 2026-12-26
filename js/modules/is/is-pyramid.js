/**
 * Information Systems Pyramid Module (TPS -> MIS -> DSS -> ESS).
 * Simulates how a real-time TPS sales transaction aggregates upward through MIS, DSS, and ESS.
 */

const vnd = (n) => `${Number(n).toLocaleString('vi-VN')}đ`;

export function mount(ctx) {
  const { domStage, player, data } = ctx;
  const info = data.is.modules['is-pyramid'];

  let txLog = [
    { code: 'HD-1001', product: 'Laptop Pro 14', qty: 2, unitPrice: 24000000, branch: 'TP.HCM' },
    { code: 'HD-1002', product: 'Smartphone X', qty: 5, unitPrice: 11500000, branch: 'Hà Nội' },
  ];
  let currentTx = { ...info.sampleTransactions[0], code: 'HD-1003' };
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
      Luồng tổng hợp dữ liệu: TPS → MIS → DSS → ESS
    </span>`;

  function computeMetrics(tx) {
    const txVal = tx.qty * tx.unitPrice;
    const baseRev = txLog.reduce((s, r) => s + r.qty * r.unitPrice, 0);
    const totalRev = baseRev + txVal;
    const stockLeft = Math.max(2, 35 - tx.qty);
    const quarterTarget = 600000000;
    const kpiPct = Math.min(100, Math.round((totalRev / quarterTarget) * 1000) / 10);
    const reorderSuggest = stockLeft < 20 ? Math.max(25, tx.qty * 3) : 10;
    return { txVal, totalRev, stockLeft, quarterTarget, kpiPct, reorderSuggest };
  }

  function renderStage(highlightId = null, payloadText = '') {
    const m = computeMetrics(currentTx);
    const tiers = [
      { id: 'ESS', width: 'w-[44%]', label: 'ESS — Điều hành chiến lược', sub: `KPI quý: ${m.kpiPct}% mục tiêu`, bg: 'border-purple-400/50 bg-purple-500/10 text-purple-200' },
      { id: 'DSS', width: 'w-[62%]', label: 'DSS — Hỗ trợ ra quyết định (What-If)', sub: `Đề xuất nhập kho: +${m.reorderSuggest} sp`, bg: 'border-sky-400/50 bg-sky-500/10 text-sky-200' },
      { id: 'MIS', width: 'w-[80%]', label: 'MIS — Báo cáo quản lý định kỳ', sub: `Doanh thu lũy kế: ${vnd(m.totalRev)}`, bg: 'border-emerald-400/50 bg-emerald-500/10 text-emerald-200' },
      { id: 'TPS', width: 'w-[98%]', label: 'TPS — Xử lý giao dịch hằng ngày', sub: `Đơn ${currentTx.code}: ${currentTx.qty} × ${currentTx.product}`, bg: 'border-amber-400/50 bg-amber-500/10 text-amber-200' },
    ];

    const pyramidHtml = tiers.map((t, i) => {
      const isAct = highlightId === t.id;
      const ring = isAct ? 'ring-2 ring-amber-400 scale-[1.02] shadow-lg shadow-amber-500/15' : 'opacity-90 hover:opacity-100';
      return `
        <button type="button" data-tier="${t.id}" class="${t.width} mx-auto block rounded-lg border px-4 py-3 text-center transition-all cursor-pointer ${t.bg} ${ring}">
          <div class="text-xs font-bold tracking-wide">${t.label}</div>
          <div class="text-[11px] font-mono opacity-85 mt-0.5">${t.sub}</div>
        </button>
        ${i < tiers.length - 1 ? `<div class="text-center text-xs ${highlightId === tiers[i].id ? 'text-amber-300 font-bold' : 'text-slate-600'}">▲</div>` : ''}`;
    }).join('');

    const presetOpts = info.sampleTransactions.map((s) => `<option value="${s.id}" ${s.product === currentTx.product ? 'selected' : ''}>${s.label}</option>`).join('');

    domStage.innerHTML = `
      <div class="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div class="lg:col-span-7 rounded-xl bg-panel border border-hairline p-5 space-y-2">
          <div class="flex items-center justify-between mb-2">
            <h2 class="text-sm font-semibold text-slate-100">Kim tự tháp Phân cấp HTTT</h2>
            <span class="text-[11px] text-slate-400">Click từng tầng để xem chi tiết</span>
          </div>
          <div class="space-y-1.5 py-2">${pyramidHtml}</div>
          ${payloadText ? `<div class="mt-3 rounded-lg bg-shell border border-amber-400/40 p-3 text-xs text-amber-200 leading-relaxed">${payloadText}</div>` : ''}
        </div>

        <div class="lg:col-span-5 rounded-xl bg-panel border border-hairline p-4 space-y-3">
          <h3 class="text-sm font-semibold text-amber-300">Nhập giao dịch mẫu (Tầng TPS)</h3>
          <select id="pyr-preset" class="w-full text-xs bg-shell text-slate-200 border border-hairline rounded-md px-2.5 py-1.5">${presetOpts}</select>
          <form id="pyr-form" class="space-y-2.5 text-xs">
            <div>
              <label class="text-slate-400 block mb-1">Sản phẩm</label>
              <input id="pyr-prod" value="${currentTx.product}" class="w-full bg-shell border border-hairline rounded px-2.5 py-1.5 text-slate-100" required />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="text-slate-400 block mb-1">Số lượng</label>
                <input id="pyr-qty" type="number" min="1" max="500" value="${currentTx.qty}" class="w-full font-mono bg-shell border border-hairline rounded px-2.5 py-1.5 text-slate-100" required />
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Đơn giá (VNĐ)</label>
                <input id="pyr-price" type="number" min="10000" step="100000" value="${currentTx.unitPrice}" class="w-full font-mono bg-shell border border-hairline rounded px-2.5 py-1.5 text-slate-100" required />
              </div>
            </div>
            <div>
              <label class="text-slate-400 block mb-1">Chi nhánh</label>
              <select id="pyr-branch" class="w-full bg-shell border border-hairline rounded px-2.5 py-1.5 text-slate-100">
                ${['TP.HCM', 'Hà Nội', 'Đà Nẵng'].map((b) => `<option ${b === currentTx.branch ? 'selected' : ''}>${b}</option>`).join('')}
              </select>
            </div>
            <button type="submit" class="w-full py-2 rounded-md bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 transition-colors">
              Ghi nhận TPS &amp; Chạy mô phỏng lên ESS
            </button>
          </form>
        </div>
      </div>`;

    domStage.querySelectorAll('[data-tier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeLevel = btn.dataset.tier;
        renderInspector(activeLevel);
        renderStage(activeLevel);
      });
    });

    domStage.querySelector('#pyr-preset')?.addEventListener('change', (e) => {
      const found = info.sampleTransactions.find((s) => s.id === e.target.value);
      if (found) {
        currentTx = { ...found, code: `HD-${1003 + txLog.length}` };
        setupSteps(false);
      }
    });

    domStage.querySelector('#pyr-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      currentTx = {
        code: `HD-${1003 + txLog.length}`,
        product: domStage.querySelector('#pyr-prod').value.trim(),
        qty: Math.max(1, Number(domStage.querySelector('#pyr-qty').value)),
        unitPrice: Math.max(1000, Number(domStage.querySelector('#pyr-price').value)),
        branch: domStage.querySelector('#pyr-branch').value,
      };
      txLog = [...txLog.slice(-4), currentTx];
      setupSteps(true);
    });
  }

  function renderInspector(levelId = null) {
    const lv = info.levels.find((l) => l.id === levelId) || info.levels[3];
    const m = computeMetrics(currentTx);
    ctx.setStateHtml(`
      <div class="rounded-lg bg-shell border border-hairline p-3 space-y-1.5 text-xs">
        <div class="font-semibold text-emerald-300">${lv.name}</div>
        <div><span class="text-slate-400">Đối tượng:</span> <span class="text-slate-200">${lv.audience}</span></div>
        <div><span class="text-slate-400">Đầu vào:</span> <span class="text-slate-200">${lv.input}</span></div>
        <div><span class="text-slate-400">Đầu ra:</span> <span class="text-sky-200">${lv.output}</span></div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5 text-xs">
        <div class="font-semibold text-slate-200">Dữ liệu tổng hợp hiện tại</div>
        <div class="flex justify-between"><span class="text-slate-400">Giá trị đơn mới:</span><span class="font-mono text-amber-300">${vnd(m.txVal)}</span></div>
        <div class="flex justify-between"><span class="text-slate-400">Doanh thu lũy kế:</span><span class="font-mono text-emerald-300">${vnd(m.totalRev)}</span></div>
        <div class="flex justify-between"><span class="text-slate-400">Tồn kho còn lại:</span><span class="font-mono text-sky-300">${m.stockLeft} sp</span></div>
        <div class="flex justify-between"><span class="text-slate-400">Hoàn thành KPI quý:</span><span class="font-mono text-purple-300">${m.kpiPct}%</span></div>
      </div>`);
  }

  function setupSteps(autoPlay) {
    const m = computeMetrics(currentTx);
    const steps = [
      {
        line: 0,
        text: `[TPS] Thu ngân chi nhánh ${currentTx.branch} lập hóa đơn ${currentTx.code}: ${currentTx.qty} × ${currentTx.product} = ${vnd(m.txVal)}. CSDL giao dịch trừ tồn kho còn ${m.stockLeft} sp.`,
        apply() { renderInspector('TPS'); renderStage('TPS', `<strong>Tầng TPS ghi nhận:</strong> Hóa đơn ${currentTx.code} (${vnd(m.txVal)}) đã lưu vào CSDL tác nghiệp, tồn kho còn ${m.stockLeft} sản phẩm.`); },
      },
      {
        line: 1,
        text: `[MIS] Hệ thống tự động tổng hợp hóa đơn vào Báo cáo doanh thu định kỳ: tổng lũy kế đạt ${vnd(m.totalRev)}. ${m.stockLeft < 20 ? 'Phát cảnh báo tồn kho thấp!' : 'Tồn kho trong ngưỡng an toàn.'}`,
        apply() { renderInspector('MIS'); renderStage('MIS', `<strong>Tầng MIS tổng hợp:</strong> Báo cáo tuần cập nhật doanh thu ${vnd(m.totalRev)} tại ${currentTx.branch}. Trạng thái kho: ${m.stockLeft < 20 ? 'Cảnh báo sắp hết hàng' : 'Ổn định'}.`); },
      },
      {
        line: 2,
        text: `[DSS] Chạy mô phỏng What-If trên tốc độ tiêu thụ ${currentTx.product}: đề xuất nhập bổ sung ${m.reorderSuggest} sản phẩm và tối ưu biên lợi nhuận 12%.`,
        apply() { renderInspector('DSS'); renderStage('DSS', `<strong>Tầng DSS phân tích What-If:</strong> Nếu nhập thêm ${m.reorderSuggest} sản phẩm ngay tuần này, xác suất thiếu hàng giảm từ 38% xuống dưới 5%.`); },
      },
      {
        line: 3,
        text: `[ESS] Bảng điều khiển Ban giám đốc cập nhật tiến độ KPI quý đạt ${m.kpiPct}% (mục tiêu ${vnd(m.quarterTarget)}), đề xuất mở rộng nguồn lực cho chi nhánh ${currentTx.branch}.`,
        apply() { renderInspector('ESS'); renderStage('ESS', `<strong>Tầng ESS điều hành:</strong> Tiến độ doanh thu quý đạt ${m.kpiPct}%. Xu hướng tăng trưởng tích cực tại khu vực ${currentTx.branch}.`); },
      },
    ];
    player.setSteps(steps);
    renderInspector('TPS');
    renderStage(null);
    ctx.setNarration('Nhập giao dịch mẫu bên phải rồi bấm "Ghi nhận TPS" hoặc bấm "Chạy" ở thanh điều khiển để xem dữ liệu đi từ TPS lên ESS.', 'Sẵn sàng');
    if (autoPlay) player.play();
  }

  setupSteps(false);
  return { destroy() {} };
}
