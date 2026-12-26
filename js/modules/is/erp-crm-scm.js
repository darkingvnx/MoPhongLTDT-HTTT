/**
 * Integrated Enterprise Systems Simulator (ERP · CRM · SCM):
 * Simulates real-time cross-department data flow around a shared Enterprise Database
 * triggered by a custom customer order entered by the user.
 */

const vnd = (n) => `${Number(n).toLocaleString('vi-VN')}đ`;

export function mount(ctx) {
  const { domStage, player, data } = ctx;
  const info = data.is.modules['erp-crm-scm'];

  let order = {
    customer: 'Công ty TNHH Minh An',
    tier: 'VIP Gold',
    product: 'Máy chủ Mini Server S4',
    qty: 25,
    unitPrice: 18000000,
    stockAvail: 15,
  };

  ctx.setTheoryHtml(`
    <h3 class="text-sm font-semibold text-emerald-300">${info.title}</h3>
    <p>${info.summary}</p>
    <ul class="list-disc pl-4 space-y-1 text-slate-300 mt-1.5">
      ${info.keyPoints.map((p) => `<li>${p}</li>`).join('')}
    </ul>`);
  ctx.setPseudocode(info.pseudocode);
  ctx.toolbarSlot.innerHTML = `<span class="text-xs font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-md">Tích hợp dữ liệu thời gian thực: CRM ↔ ERP Core ↔ SCM</span>`;

  function computeFlowState() {
    const totalVal = order.qty * order.unitPrice;
    const shortage = Math.max(0, order.qty - order.stockAvail);
    const needRestock = shortage > 0;
    const poQty = needRestock ? shortage + 10 : 0;
    const finalStock = needRestock ? order.stockAvail + poQty - order.qty : order.stockAvail - order.qty;
    const loyaltyPts = Math.round(totalVal / 1000000);
    return { totalVal, shortage, needRestock, poQty, finalStock, loyaltyPts };
  }

  function renderDiagram(activeDept = null, note = '') {
    const f = computeFlowState();
    const isAct = (id) => activeDept === id;
    const boxCls = (id, col) => isAct(id) ? `stroke="${col}" stroke-width="3" fill-opacity="0.35"` : `stroke="${col}" stroke-opacity="0.55" stroke-width="1.8" fill-opacity="0.12"`;

    const svg = `
      <svg viewBox="0 0 760 285" class="w-full h-auto bg-stage rounded-lg border border-hairline">
        <defs>
          <marker id="ent-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8"/></marker>
          <marker id="ent-act" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b"/></marker>
        </defs>
        <!-- Central Shared DB -->
        <ellipse cx="380" cy="215" rx="92" ry="34" fill="#1e2b3e" stroke="${activeDept ? '#f59e0b' : '#38bdf8'}" stroke-width="2.2"/>
        <text x="380" y="211" text-anchor="middle" fill="#e0f2fe" font-size="11" font-weight="700">CSDL TẬP TRUNG</text>
        <text x="380" y="227" text-anchor="middle" fill="#94a3b8" font-size="10">(Single Source of Truth)</text>

        <!-- CRM -->
        <rect x="28" y="28" width="190" height="96" rx="12" fill="#38bdf8" ${boxCls('CRM', '#38bdf8')}/>
        <text x="123" y="54" text-anchor="middle" fill="#7dd3fc" font-size="13" font-weight="700">CRM</text>
        <text x="123" y="74" text-anchor="middle" fill="#e2e8f0" font-size="11">Bán hàng &amp; Chăm sóc KH</text>
        <text x="123" y="96" text-anchor="middle" fill="#bae6fd" font-size="10" font-family="JetBrains Mono">${order.customer.slice(0, 20)} (${order.tier})</text>

        <!-- ERP Core -->
        <rect x="285" y="28" width="190" height="96" rx="12" fill="#34d399" ${boxCls('ERP', '#34d399')}/>
        <text x="380" y="54" text-anchor="middle" fill="#6ee7b7" font-size="13" font-weight="700">ERP CORE</text>
        <text x="380" y="74" text-anchor="middle" fill="#e2e8f0" font-size="11">Kho · Tài chính · Kế toán</text>
        <text x="380" y="96" text-anchor="middle" fill="#a7f3d0" font-size="10" font-family="JetBrains Mono">Tồn: ${order.stockAvail} | Đặt: ${order.qty}</text>

        <!-- SCM -->
        <rect x="542" y="28" width="190" height="96" rx="12" fill="#c084fc" ${boxCls('SCM', '#c084fc')}/>
        <text x="637" y="54" text-anchor="middle" fill="#d8b4fe" font-size="13" font-weight="700">SCM</text>
        <text x="637" y="74" text-anchor="middle" fill="#e2e8f0" font-size="11">Chuỗi cung ứng &amp; NCC</text>
        <text x="637" y="96" text-anchor="middle" fill="#f3e8ff" font-size="10" font-family="JetBrains Mono">${f.needRestock ? `Đặt PO: +${f.poQty} sp` : 'Điều phối giao vận'}</text>

        <!-- Links -->
        <line x1="218" y1="76" x2="280" y2="76" stroke="${isAct('CRM') || isAct('ERP') ? '#f59e0b' : '#475569'}" stroke-width="2.4" marker-end="url(#${isAct('CRM') ? 'ent-act' : 'ent-arr'})"/>
        <line x1="475" y1="76" x2="537" y2="76" stroke="${isAct('SCM') ? '#f59e0b' : '#475569'}" stroke-width="2.4" marker-end="url(#${isAct('SCM') ? 'ent-act' : 'ent-arr'})"/>
        <line x1="123" y1="124" x2="310" y2="195" stroke="#334155" stroke-dasharray="5,4" stroke-width="1.6"/>
        <line x1="380" y1="124" x2="380" y2="180" stroke="#334155" stroke-dasharray="5,4" stroke-width="1.6"/>
        <line x1="637" y1="124" x2="450" y2="195" stroke="#334155" stroke-dasharray="5,4" stroke-width="1.6"/>
      </svg>`;

    domStage.innerHTML = `
      <div class="max-w-5xl mx-auto grid grid-cols-1 xl:grid-cols-12 gap-5 items-start text-xs">
        <div class="xl:col-span-7 rounded-xl bg-panel border border-hairline p-5 space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="font-display text-sm font-bold text-slate-100">Luồng tương tác liên phòng ban ERP · CRM · SCM</h2>
            <span class="font-mono px-2.5 py-1 rounded-md ${f.needRestock ? 'bg-amber-500/15 text-amber-300 border border-amber-400/40' : 'bg-teal-500/15 text-emerald-300 border border-teal-400/40'}">
              ${f.needRestock ? `Thiếu ${f.shortage} sp → Gọi SCM nhập hàng` : 'Đủ tồn kho → Xuất kho ngay'}
            </span>
          </div>
          ${svg}
          ${note ? `<div class="rounded-lg bg-shell border-l-2 border-amber-500 p-3 text-slate-200 leading-relaxed">${note}</div>` : ''}
        </div>

        <form id="ent-form" class="xl:col-span-5 rounded-xl bg-panel border border-hairline p-5 space-y-3">
          <h3 class="font-display text-sm font-bold text-sky-300">Nhập đơn hàng mới</h3>
          <div>
            <label class="text-slate-400 block mb-1">Khách hàng</label>
            <input id="ef-cust" value="${order.customer}" class="w-full bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100" required />
          </div>
          <div>
            <label class="text-slate-400 block mb-1">Sản phẩm</label>
            <input id="ef-prod" value="${order.product}" class="w-full bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100" required />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="text-slate-400 block mb-1">Hạng CRM</label>
              <select id="ef-tier" class="w-full bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100">${['VIP Gold', 'Thân thiết', 'Khách mới'].map((t) => `<option ${t === order.tier ? 'selected' : ''}>${t}</option>`).join('')}</select>
            </div>
            <div>
              <label class="text-slate-400 block mb-1">Đơn giá (VNĐ)</label>
              <input id="ef-price" type="number" min="10000" step="500000" value="${order.unitPrice}" class="w-full font-mono bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100" required />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="text-slate-400 block mb-1">SL đặt mua</label>
              <input id="ef-qty" type="number" min="1" value="${order.qty}" class="w-full font-mono bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100" required />
            </div>
            <div>
              <label class="text-slate-400 block mb-1">Tồn kho sẵn có</label>
              <input id="ef-stock" type="number" min="0" value="${order.stockAvail}" class="w-full font-mono bg-shell border border-hairline rounded-lg px-2.5 py-1.5 text-slate-100" required />
            </div>
          </div>
          <button type="submit" class="w-full py-2.5 rounded-lg bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400 transition-colors">
            Tạo đơn hàng &amp; Chạy mô phỏng
          </button>
        </form>
      </div>`;

    domStage.querySelector('#ent-form').addEventListener('submit', (e) => {
      e.preventDefault();
      order = {
        customer: domStage.querySelector('#ef-cust').value.trim(),
        tier: domStage.querySelector('#ef-tier').value,
        product: domStage.querySelector('#ef-prod').value.trim(),
        qty: Math.max(1, Number(domStage.querySelector('#ef-qty').value)),
        stockAvail: Math.max(0, Number(domStage.querySelector('#ef-stock').value)),
        unitPrice: Math.max(1000, Number(domStage.querySelector('#ef-price').value)),
      };
      rebuild(true);
    });

    ctx.setStateHtml(`
      <div class="rounded-lg bg-shell border border-hairline p-3 space-y-1.5 text-xs">
        <div class="font-semibold text-emerald-300">Sổ cái tích hợp liên phòng ban</div>
        <div class="flex justify-between"><span class="text-slate-400">Giá trị đơn (ERP Kế toán):</span><span class="font-mono text-emerald-300">${vnd(f.totalVal)}</span></div>
        <div class="flex justify-between"><span class="text-slate-400">Lệnh mua NCC (SCM PO):</span><span class="font-mono text-purple-300">${f.needRestock ? `+${f.poQty} sp` : 'Không cần'}</span></div>
        <div class="flex justify-between"><span class="text-slate-400">Tồn kho sau giao (ERP Kho):</span><span class="font-mono text-sky-300">${f.finalStock} sp</span></div>
        <div class="flex justify-between"><span class="text-slate-400">Điểm tích lũy (CRM):</span><span class="font-mono text-amber-300">+${f.loyaltyPts} điểm</span></div>
      </div>`);
  }

  function rebuild(autoPlay = false) {
    const f = computeFlowState();
    const steps = [
      { line: 0, text: `[CRM] Tiếp nhận đơn hàng từ ${order.customer} (${order.tier}): đặt ${order.qty} × ${order.product} (${vnd(f.totalVal)}). Ghi vào CSDL tập trung.`, apply: () => renderDiagram('CRM', `<strong>Bước 1 — CRM:</strong> Xác thực hồ sơ ${order.customer} (${order.tier}) và tạo Sales Order trị giá ${vnd(f.totalVal)}.`) },
      { line: 1, text: `[ERP Kho] Kiểm tra tồn kho khả dụng: có ${order.stockAvail} sp so với nhu cầu ${order.qty} sp → ${f.needRestock ? `THIẾU ${f.shortage} sp!` : 'Đủ hàng xuất kho ngay.'}`, apply: () => renderDiagram('ERP', `<strong>Bước 2 — ERP Quản lý kho:</strong> Tồn kho ${order.stockAvail} sp vs đặt ${order.qty} sp ⇒ ${f.needRestock ? `Thiếu ${f.shortage} sp, tự động phát tín hiệu sang SCM.` : 'Đủ hàng, giữ chỗ xuất kho.'}`) },
      { line: 2, text: f.needRestock ? `[SCM] Tự động phát hành Purchase Order (PO) đặt thêm ${f.poQty} sp từ Nhà cung cấp và lên lịch giao vận về kho.` : `[SCM] Không cần đặt mua thêm; SCM đặt lịch đối tác vận chuyển đến kho lấy ${order.qty} sp giao khách.`, apply: () => renderDiagram('SCM', `<strong>Bước 3 — SCM Chuỗi cung ứng:</strong> ${f.needRestock ? `Gửi PO nhập bổ sung +${f.poQty} sp tới Nhà cung cấp (dự phòng an toàn 10 sp).` : `Điều phối vận tải giao ${order.qty} sp tới ${order.customer}.`}`) },
      { line: 3, text: `[ERP Tài chính] Phát hành hóa đơn điện tử ${vnd(f.totalVal)}, ghi nhận Doanh thu & cập nhật tồn kho cuối kỳ = ${f.finalStock} sp.`, apply: () => renderDiagram('ERP', `<strong>Bước 4 — ERP Tài chính &amp; Kế toán:</strong> Hạch toán doanh thu ${vnd(f.totalVal)}, xuất kho hoàn tất (tồn cuối ${f.finalStock} sp).`) },
      { line: 4, text: `[CRM Chăm sóc KH] Cộng +${f.loyaltyPts} điểm thưởng cho ${order.customer}, gửi mã vận đơn và khảo sát hài lòng.`, apply: () => renderDiagram('CRM', `<strong>Bước 5 — CRM Hậu mãi:</strong> Cập nhật lịch sử mua hàng, cộng +${f.loyaltyPts} điểm cho ${order.customer}.`) },
    ];
    player.setSteps(steps);
    renderDiagram(null);
    ctx.setNarration('Nhập thông số đơn hàng mới (thử chỉnh Số lượng > Tồn kho để thấy SCM tự động đặt hàng NCC) rồi bấm Chạy.', 'Sẵn sàng');
    if (autoPlay) player.play();
  }

  rebuild(false);
  return { destroy() {} };
}
