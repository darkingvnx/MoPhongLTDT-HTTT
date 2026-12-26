/**
 * Data Flow Diagram (DFD) Simulator:
 * - Level 0 (Context Diagram) & Level 1 (Sales Order Processing) with animated data packets
 * - Classic DFD Error Inspector: Black Hole, Miracle, and Gray Hole
 */

import { createDfdBuilder } from './dfd-builder.js';

export function mount(ctx) {
  const { domStage, player, data } = ctx;
  const info = data.is.modules['dfd-sim'];

  let viewMode = 'level1'; // 'level0' | 'level1' | 'errors' | 'builder'
  let errorCase = 'blackhole';
  const builder = createDfdBuilder(ctx);

  ctx.setTheoryHtml(`
    <h3 class="text-sm font-semibold text-emerald-300">${info.title}</h3>
    <p>${info.summary}</p>
    <ul class="list-disc pl-4 space-y-1 text-slate-300 mt-2">
      ${info.rules.map((r) => `<li>${r}</li>`).join('')}
    </ul>`);
  ctx.setPseudocode(info.pseudocode);

  function renderToolbar() {
    ctx.toolbarSlot.innerHTML = `
      <div class="inline-flex rounded-md bg-shell p-0.5 border border-hairline">
        <button type="button" data-v="level0" class="tool-btn ${viewMode === 'level0' ? 'active' : ''}">DFD Mức 0</button>
        <button type="button" data-v="level1" class="tool-btn ${viewMode === 'level1' ? 'active' : ''}">DFD Mức 1</button>
        <button type="button" data-v="errors" class="tool-btn ${viewMode === 'errors' ? 'active' : ''}">Lỗi mẫu</button>
        <button type="button" data-v="builder" class="tool-btn ${viewMode === 'builder' ? 'active' : ''}">+ Tự tạo &amp; Kiểm tra lỗi</button>
      </div>`;
    ctx.toolbarSlot.querySelectorAll('[data-v]').forEach((b) => {
      b.addEventListener('click', () => { viewMode = b.dataset.v; rebuild(); });
    });
  }

  function svgDefs() {
    return `<defs>
      <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b"/>
      </marker>
      <marker id="arr-act" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b"/>
      </marker>
      <marker id="arr-err" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#fb7185"/>
      </marker>
    </defs>`;
  }

  function renderLevel0(stepIdx) {
    const f1 = stepIdx === 0, f2 = stepIdx === 1, f3 = stepIdx === 2;
    const stroke = (on) => (on ? '#f59e0b' : '#475569');
    const mk = (on) => (on ? 'url(#arr-act)' : 'url(#arr)');
    const packetPos = stepIdx === 0 ? [225, 118] : stepIdx === 1 ? [225, 192] : stepIdx === 2 ? [535, 155] : null;

    domStage.innerHTML = `
      <div class="max-w-4xl mx-auto space-y-4">
        <div class="rounded-xl bg-panel border border-hairline p-4">
          <div class="flex items-center justify-between mb-2">
            <h2 class="text-sm font-semibold text-slate-100">DFD Mức 0 — Sơ đồ ngữ cảnh (Context Diagram)</h2>
            <span class="text-[11px] font-mono text-emerald-300">Cân bằng: 1 luồng vào · 2 luồng ra</span>
          </div>
          <svg viewBox="0 0 760 280" class="w-full h-auto bg-stage rounded-lg border border-hairline">
            ${svgDefs()}
            <!-- External Entity: Khach hang -->
            <rect x="30" y="105" width="135" height="90" rx="4" fill="#162030" stroke="${f1 || f2 ? '#38bdf8' : '#64748b'}" stroke-width="2"/>
            <text x="97" y="145" text-anchor="middle" fill="#e2e8f0" font-size="13" font-weight="600">KHÁCH HÀNG</text>
            <text x="97" y="165" text-anchor="middle" fill="#94a3b8" font-size="10">(Thực thể ngoài)</text>

            <!-- Central Process 0 -->
            <rect x="295" y="90" width="170" height="120" rx="16" fill="#0f2937" stroke="${stepIdx >= 0 ? '#34d399' : '#38bdf8'}" stroke-width="2.5"/>
            <line x1="295" y1="120" x2="465" y2="120" stroke="#34d399" stroke-opacity="0.5"/>
            <text x="380" y="110" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">0</text>
            <text x="380" y="152" text-anchor="middle" fill="#f8fafc" font-size="13" font-weight="600">HỆ THỐNG</text>
            <text x="380" y="172" text-anchor="middle" fill="#f8fafc" font-size="13" font-weight="600">QUẢN LÝ BÁN HÀNG</text>

            <!-- External Entity: Quan ly -->
            <rect x="595" y="105" width="135" height="90" rx="4" fill="#162030" stroke="${f3 ? '#38bdf8' : '#64748b'}" stroke-width="2"/>
            <text x="662" y="145" text-anchor="middle" fill="#e2e8f0" font-size="13" font-weight="600">BAN QUẢN LÝ</text>
            <text x="662" y="165" text-anchor="middle" fill="#94a3b8" font-size="10">(Thực thể ngoài)</text>

            <!-- Flows -->
            <line x1="165" y1="125" x2="290" y2="125" stroke="${stroke(f1)}" stroke-width="${f1 ? 3 : 2}" marker-end="${mk(f1)}"/>
            <text x="228" y="113" text-anchor="middle" fill="${f1 ? '#fde68a' : '#94a3b8'}" font-size="11">1. Đơn đặt hàng</text>

            <line x1="295" y1="180" x2="170" y2="180" stroke="${stroke(f2)}" stroke-width="${f2 ? 3 : 2}" marker-end="${mk(f2)}"/>
            <text x="228" y="202" text-anchor="middle" fill="${f2 ? '#fde68a' : '#94a3b8'}" font-size="11">2. Hóa đơn &amp; xác nhận</text>

            <line x1="465" y1="150" x2="590" y2="150" stroke="${stroke(f3)}" stroke-width="${f3 ? 3 : 2}" marker-end="${mk(f3)}"/>
            <text x="528" y="138" text-anchor="middle" fill="${f3 ? '#fde68a' : '#94a3b8'}" font-size="11">3. Báo cáo doanh thu</text>

            ${packetPos ? `<circle cx="${packetPos[0]}" cy="${packetPos[1]}" r="7" fill="#f59e0b" stroke="#fef3c7" stroke-width="2"/>` : ''}
          </svg>
        </div>
      </div>`;
  }

  function renderLevel1(stepIdx) {
    const active = (n) => stepIdx === n;
    const s = (n) => (active(n) ? '#f59e0b' : '#475569');
    const m = (n) => (active(n) ? 'url(#arr-act)' : 'url(#arr)');
    const packets = [[185, 85], [375, 150], [450, 85], [575, 195], [185, 155]];
    const pkt = stepIdx >= 0 && stepIdx < packets.length ? packets[stepIdx] : null;

    domStage.innerHTML = `
      <div class="max-w-4xl mx-auto space-y-4">
        <div class="rounded-xl bg-panel border border-hairline p-4">
          <div class="flex items-center justify-between mb-2">
            <h2 class="text-sm font-semibold text-slate-100">DFD Mức 1 — Phân rã Tiến trình 0 (Cân bằng với Mức 0)</h2>
            <span class="text-[11px] font-mono text-emerald-300">Khớp hoàn toàn luồng biên Mức 0</span>
          </div>
          <svg viewBox="0 0 760 320" class="w-full h-auto bg-stage rounded-lg border border-hairline">
            ${svgDefs()}
            <!-- Entity: Khach hang -->
            <rect x="20" y="80" width="115" height="75" rx="4" fill="#162030" stroke="${active(0) || active(4) ? '#38bdf8' : '#64748b'}" stroke-width="2"/>
            <text x="77" y="122" text-anchor="middle" fill="#e2e8f0" font-size="12" font-weight="600">KHÁCH HÀNG</text>

            <!-- Process 1.0 -->
            <rect x="220" y="55" width="145" height="82" rx="12" fill="#0f2937" stroke="${active(0) || active(1) || active(4) ? '#f59e0b' : '#34d399'}" stroke-width="2"/>
            <text x="292" y="75" text-anchor="middle" fill="#34d399" font-size="10" font-weight="700">1.0</text>
            <text x="292" y="102" text-anchor="middle" fill="#f8fafc" font-size="12" font-weight="600">Tiếp nhận đơn</text>
            <text x="292" y="120" text-anchor="middle" fill="#94a3b8" font-size="10">&amp; kiểm tra kho</text>

            <!-- Process 2.0 -->
            <rect x="465" y="55" width="145" height="82" rx="12" fill="#0f2937" stroke="${active(2) || active(3) ? '#f59e0b' : '#34d399'}" stroke-width="2"/>
            <text x="537" y="75" text-anchor="middle" fill="#34d399" font-size="10" font-weight="700">2.0</text>
            <text x="537" y="102" text-anchor="middle" fill="#f8fafc" font-size="12" font-weight="600">Lập hóa đơn</text>
            <text x="537" y="120" text-anchor="middle" fill="#94a3b8" font-size="10">&amp; tổng hợp BC</text>

            <!-- Data Store D1: Kho hang -->
            <path d="M 225 225 H 360 M 225 268 H 360 M 225 225 V 268 M 258 225 V 268" fill="none" stroke="${active(1) ? '#f59e0b' : '#38bdf8'}" stroke-width="2"/>
            <text x="242" y="250" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700">D1</text>
            <text x="310" y="250" text-anchor="middle" fill="#e2e8f0" font-size="11">Kho sản phẩm</text>

            <!-- Data Store D2: Don hang -->
            <path d="M 465 225 H 605 M 465 268 H 605 M 465 225 V 268 M 498 225 V 268" fill="none" stroke="${active(3) ? '#f59e0b' : '#38bdf8'}" stroke-width="2"/>
            <text x="482" y="250" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700">D2</text>
            <text x="552" y="250" text-anchor="middle" fill="#e2e8f0" font-size="11">CSDL Hóa đơn</text>

            <!-- Entity: Quan ly -->
            <rect x="645" y="140" width="100" height="72" rx="4" fill="#162030" stroke="${active(3) ? '#38bdf8' : '#64748b'}" stroke-width="2"/>
            <text x="695" y="180" text-anchor="middle" fill="#e2e8f0" font-size="11" font-weight="600">QUẢN LÝ</text>

            <!-- Flows -->
            <line x1="135" y1="95" x2="215" y2="95" stroke="${s(0)}" stroke-width="${active(0) ? 3 : 2}" marker-end="${m(0)}"/>
            <text x="175" y="84" text-anchor="middle" fill="#cbd5e1" font-size="10">Đơn đặt hàng</text>

            <line x1="292" y1="137" x2="292" y2="220" stroke="${s(1)}" stroke-width="${active(1) ? 3 : 2}" marker-end="${m(1)}" marker-start="${m(1)}"/>
            <text x="348" y="182" text-anchor="middle" fill="#cbd5e1" font-size="10">Tra cứu &amp; trừ kho</text>

            <line x1="365" y1="95" x2="460" y2="95" stroke="${s(2)}" stroke-width="${active(2) ? 3 : 2}" marker-end="${m(2)}"/>
            <text x="412" y="84" text-anchor="middle" fill="#cbd5e1" font-size="10">Đơn hợp lệ</text>

            <line x1="537" y1="137" x2="537" y2="220" stroke="${s(3)}" stroke-width="${active(3) ? 3 : 2}" marker-end="${m(3)}"/>
            <text x="585" y="185" text-anchor="middle" fill="#cbd5e1" font-size="10">Lưu HĐ</text>

            <line x1="610" y1="115" x2="645" y2="155" stroke="${s(3)}" stroke-width="${active(3) ? 3 : 2}" marker-end="${m(3)}"/>

            <path d="M 465 125 Q 300 190 140 142" fill="none" stroke="${s(4)}" stroke-width="${active(4) ? 3 : 2}" marker-end="${m(4)}"/>
            <text x="200" y="176" text-anchor="middle" fill="#cbd5e1" font-size="10">Hóa đơn thanh toán</text>

            ${pkt ? `<circle cx="${pkt[0]}" cy="${pkt[1]}" r="7" fill="#f59e0b" stroke="#fef3c7" stroke-width="2"/>` : ''}
          </svg>
        </div>
      </div>`;
  }

  function renderErrors() {
    const cases = {
      blackhole: {
        title: 'Lỗi Lỗ đen (Black Hole)',
        desc: 'Tiến trình 1.0 nhận luồng dữ liệu "Hồ sơ đăng ký" đi VÀO nhưng KHÔNG có bất kỳ luồng nào đi RA (dữ liệu bị nuốt mất).',
        fix: 'Bổ sung luồng dữ liệu đi ra (ví dụ: lưu vào kho dữ liệu D1 hoặc gửi thông báo xác nhận về Khách hàng).',
        svg: `
          <rect x="40" y="85" width="140" height="70" rx="4" fill="#162030" stroke="#64748b" stroke-width="2"/>
          <text x="110" y="124" text-anchor="middle" fill="#e2e8f0" font-size="12">KHÁCH HÀNG</text>
          <rect x="310" y="75" width="170" height="90" rx="14" fill="#4c0519" stroke="#fb7185" stroke-width="2.5"/>
          <text x="395" y="112" text-anchor="middle" fill="#fecdd3" font-size="12" font-weight="700">1.0 Xử lý hồ sơ</text>
          <text x="395" y="136" text-anchor="middle" fill="#fb7185" font-size="11">✗ Không có đầu ra!</text>
          <line x1="180" y1="120" x2="305" y2="120" stroke="#fb7185" stroke-width="3" marker-end="url(#arr-err)"/>
          <text x="242" y="108" text-anchor="middle" fill="#fda4af" font-size="11">Hồ sơ đăng ký</text>`,
      },
      miracle: {
        title: 'Lỗi Phép màu (Miracle)',
        desc: 'Tiến trình 2.0 tự sinh ra "Báo cáo doanh thu" đi RA mà KHÔNG nhận bất kỳ luồng dữ liệu đầu VÀO nào.',
        fix: 'Bổ sung luồng dữ liệu đầu vào từ Kho dữ liệu (D2: CSDL Hóa đơn) hoặc từ tiến trình trước.',
        svg: `
          <rect x="180" y="75" width="170" height="90" rx="14" fill="#4c0519" stroke="#fb7185" stroke-width="2.5"/>
          <text x="265" y="112" text-anchor="middle" fill="#fecdd3" font-size="12" font-weight="700">2.0 Xuất báo cáo</text>
          <text x="265" y="136" text-anchor="middle" fill="#fb7185" font-size="11">✗ Không có đầu vào!</text>
          <rect x="490" y="85" width="140" height="70" rx="4" fill="#162030" stroke="#64748b" stroke-width="2"/>
          <text x="560" y="124" text-anchor="middle" fill="#e2e8f0" font-size="12">BAN QUẢN LÝ</text>
          <line x1="350" y1="120" x2="485" y2="120" stroke="#fb7185" stroke-width="3" marker-end="url(#arr-err)"/>
          <text x="418" y="108" text-anchor="middle" fill="#fda4af" font-size="11">Báo cáo doanh thu</text>`,
      },
      grayhole: {
        title: 'Lỗi Lỗ xám (Gray Hole)',
        desc: 'Tiến trình 3.0 chỉ nhận "Mã sinh viên" nhưng lại xuất ra "Bảng điểm học kỳ" mà không hề tra cứu Kho Điểm.',
        fix: 'Nối thêm luồng đọc từ Kho dữ liệu D3 (Bảng điểm) vào Tiến trình 3.0 để đủ thông tin sinh đầu ra.',
        svg: `
          <rect x="30" y="85" width="130" height="70" rx="4" fill="#162030" stroke="#64748b" stroke-width="2"/>
          <text x="95" y="124" text-anchor="middle" fill="#e2e8f0" font-size="12">SINH VIÊN</text>
          <rect x="275" y="75" width="180" height="90" rx="14" fill="#451a03" stroke="#f59e0b" stroke-width="2.5"/>
          <text x="365" y="110" text-anchor="middle" fill="#fde68a" font-size="12" font-weight="700">3.0 In bảng điểm</text>
          <text x="365" y="134" text-anchor="middle" fill="#fbbf24" font-size="10">⚠ Thiếu dữ liệu nguồn!</text>
          <rect x="570" y="85" width="140" height="70" rx="4" fill="#162030" stroke="#64748b" stroke-width="2"/>
          <text x="640" y="124" text-anchor="middle" fill="#e2e8f0" font-size="12">PHÒNG ĐÀO TẠO</text>
          <line x1="160" y1="120" x2="270" y2="120" stroke="#f59e0b" stroke-width="2.5" marker-end="url(#arr-act)"/>
          <text x="215" y="108" text-anchor="middle" fill="#fde68a" font-size="11">Chỉ có Mã SV</text>
          <line x1="455" y1="120" x2="565" y2="120" stroke="#fb7185" stroke-width="2.5" marker-end="url(#arr-err)"/>
          <text x="510" y="108" text-anchor="middle" fill="#fda4af" font-size="11">Bảng điểm đầy đủ?</text>`,
      },
    };
    const cur = cases[errorCase];
    domStage.innerHTML = `
      <div class="max-w-3xl mx-auto space-y-4">
        <div class="flex flex-wrap gap-2">
          ${Object.entries(cases).map(([k, v]) => `<button type="button" data-err="${k}" class="px-3 py-1.5 rounded-md text-xs font-medium border ${k === errorCase ? 'bg-rose-500/20 border-rose-400 text-rose-200' : 'bg-panel border-hairline text-slate-300 hover:border-slate-500'}">${v.title}</button>`).join('')}
        </div>
        <div class="rounded-xl bg-panel border border-rose-500/35 p-4 space-y-3">
          <h3 class="text-sm font-bold text-rose-300">${cur.title}</h3>
          <svg viewBox="0 0 740 230" class="w-full h-auto bg-stage rounded-lg border border-hairline">${svgDefs()}${cur.svg}</svg>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div class="rounded-lg bg-rose-500/10 border border-rose-500/30 p-3 text-rose-200"><strong>Nguyên nhân lỗi:</strong> ${cur.desc}</div>
            <div class="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 text-emerald-200"><strong>Cách khắc phục:</strong> ${cur.fix}</div>
          </div>
        </div>
      </div>`;
    domStage.querySelectorAll('[data-err]').forEach((b) => b.addEventListener('click', () => { errorCase = b.dataset.err; rebuild(); }));
    ctx.setStateHtml(`<div class="rounded-lg bg-rose-500/10 border border-rose-500/35 p-3 text-xs text-rose-200 space-y-1.5"><div class="font-semibold">${cur.title}</div><p>${cur.desc}</p><p class="text-emerald-300">Sửa: ${cur.fix}</p></div>`);
  }

  function rebuild() {
    renderToolbar();
    if (viewMode === 'level0') {
      const steps = [
        { line: 0, text: 'Bước 1 (DFD Mức 0): Thực thể ngoài KHÁCH HÀNG gửi luồng "Đơn đặt hàng" vào Tiến trình 0.', apply: () => renderLevel0(0) },
        { line: 3, text: 'Bước 2 (DFD Mức 0): Hệ thống xử lý và trả về luồng "Hóa đơn & xác nhận" cho KHÁCH HÀNG.', apply: () => renderLevel0(1) },
        { line: 3, text: 'Bước 3 (DFD Mức 0): Hệ thống tổng hợp và gửi luồng "Báo cáo doanh thu" tới BAN QUẢN LÝ.', apply: () => renderLevel0(2) },
      ];
      player.setSteps(steps);
      renderLevel0(-1);
      ctx.setStateHtml('<div class="rounded-lg bg-shell border border-hairline p-3 text-xs text-slate-300"><strong>Kiểm tra cân bằng (Balancing):</strong> Mức 0 có 1 luồng vào (Đơn đặt hàng) và 2 luồng ra (Hóa đơn, Báo cáo doanh thu) — khớp hoàn toàn với biên của Mức 1.</div>');
      ctx.setNarration('DFD Mức 0 mô tả toàn bộ hệ thống như 1 tiến trình duy nhất (0). Bấm "Chạy" để xem gói dữ liệu di chuyển.', 'Mức 0');
    } else if (viewMode === 'level1') {
      const steps = [
        { line: 0, text: 'Bước 1: KHÁCH HÀNG gửi "Đơn đặt hàng" vào Tiến trình 1.0 (Tiếp nhận đơn).', apply: () => renderLevel1(0) },
        { line: 1, text: 'Bước 2: Tiến trình 1.0 tra cứu tồn kho và trừ số lượng trong Kho dữ liệu D1 (Kho sản phẩm).', apply: () => renderLevel1(1) },
        { line: 2, text: 'Bước 3: Tiến trình 1.0 chuyển "Đơn hợp lệ" sang Tiến trình 2.0 (Lập hóa đơn).', apply: () => renderLevel1(2) },
        { line: 2, text: 'Bước 4: Tiến trình 2.0 ghi dữ liệu vào Kho D2 (CSDL Hóa đơn) và xuất báo cáo sang QUẢN LÝ.', apply: () => renderLevel1(3) },
        { line: 3, text: 'Bước 5: Tiến trình 2.0 gửi "Hóa đơn thanh toán" phản hồi về KHÁCH HÀNG.', apply: () => renderLevel1(4) },
      ];
      player.setSteps(steps);
      renderLevel1(-1);
      ctx.setStateHtml('<div class="rounded-lg bg-shell border border-hairline p-3 text-xs text-slate-300 space-y-1"><div><strong class="text-emerald-300">4 ký hiệu DFD:</strong></div><div>• Hình chữ nhật: Thực thể ngoài (External Entity)</div><div>• Hình bo góc đánh số: Tiến trình (Process 1.0, 2.0)</div><div>• Thanh mở phải: Kho dữ liệu (D1, D2)</div><div>• Mũi tên có nhãn: Luồng dữ liệu (Data Flow)</div></div>');
      ctx.setNarration('DFD Mức 1 phân rã Hệ thống bán hàng thành 2 tiến trình và 2 kho dữ liệu. Bấm "Chạy" để theo dõi gói dữ liệu.', 'Mức 1');
    } else if (viewMode === 'builder') {
      player.setSteps([]);
      builder.render();
      ctx.setNarration('Tự thêm Thực thể ngoài, Tiến trình, Kho dữ liệu và nối Luồng dữ liệu, rồi bấm "Kiểm tra lỗi DFD".', 'Tự tạo DFD');
    } else {
      player.setSteps([]);
      renderErrors();
      ctx.setNarration('Chọn từng loại lỗi (Lỗ đen, Phép màu, Lỗ xám) để phân tích sai phạm ngữ nghĩa DFD và cách sửa.', 'Kiểm tra lỗi');
    }
  }

  rebuild();
  return { destroy() {} };
}
