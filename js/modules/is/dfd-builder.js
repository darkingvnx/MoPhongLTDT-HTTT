/**
 * Custom Interactive DFD Builder & Automated Error Validator
 * Allows adding/editing/deleting External Entities, Processes, Data Stores, and Data Flows,
 * then runs validateDFD() to highlight Black Hole, Miracle, Gray Hole, and structural errors.
 */
import { validateDFD } from '../../core/is-input.js';

const PRESET_VALID = {
  nodes: [
    { id: 'e1', type: 'entity', label: 'KHÁCH HÀNG' },
    { id: 'p1', type: 'process', label: '1.0 Xử lý đơn' },
    { id: 'p2', type: 'process', label: '2.0 Xuất hóa đơn' },
    { id: 'd1', type: 'store', label: 'D1: Kho hàng' },
  ],
  flows: [
    { id: 'f1', from: 'e1', to: 'p1', label: 'Đơn đặt hàng' },
    { id: 'f2', from: 'd1', to: 'p1', label: 'Thông tin tồn kho' },
    { id: 'f3', from: 'p1', to: 'p2', label: 'Đơn hợp lệ' },
    { id: 'f4', from: 'p2', to: 'e1', label: 'Hóa đơn thanh toán' },
  ],
};

const PRESET_BUGGY = {
  nodes: [
    { id: 'e1', type: 'entity', label: 'SINH VIÊN' },
    { id: 'p1', type: 'process', label: '1.0 Nhận hồ sơ' },
    { id: 'p2', type: 'process', label: '2.0 Xuất báo cáo' },
    { id: 'p3', type: 'process', label: '3.0 In bảng điểm' },
    { id: 'e2', type: 'entity', label: 'PHÒNG ĐÀO TẠO' },
  ],
  flows: [
    { id: 'f1', from: 'e1', to: 'p1', label: 'Hồ sơ đăng ký' },
    { id: 'f2', from: 'p2', to: 'e2', label: 'Báo cáo tổng hợp' },
    { id: 'f3', from: 'e1', to: 'p3', label: 'Mã SV' },
    { id: 'f4', from: 'p3', to: 'e2', label: 'Bảng điểm học kỳ' },
  ],
};

export function createDfdBuilder(ctx) {
  let nodes = PRESET_BUGGY.nodes.map((n) => ({ ...n }));
  let flows = PRESET_BUGGY.flows.map((f) => ({ ...f }));
  let report = null;
  let seq = 10;

  function layoutNodes() {
    const ents = nodes.filter((n) => n.type === 'entity');
    const procs = nodes.filter((n) => n.type === 'process');
    const stores = nodes.filter((n) => n.type === 'store');
    const pos = new Map();
    const placeCol = (arr, x, yStart, ySpan) => {
      arr.forEach((n, i) => pos.set(n.id, { x, y: yStart + ((i + 1) * ySpan) / (arr.length + 1) }));
    };
    const leftEnts = ents.filter((_, i) => i % 2 === 0);
    const rightEnts = ents.filter((_, i) => i % 2 === 1);
    placeCol(leftEnts, 95, 10, 290);
    placeCol(procs, 365, 10, 240);
    placeCol(rightEnts, 650, 10, 290);
    stores.forEach((n, i) => pos.set(n.id, { x: 200 + ((i + 1) * 340) / (stores.length + 1), y: 278 }));
    return pos;
  }

  function renderSvg() {
    const pos = layoutNodes();
    const badN = report?.badNodeIds || new Set();
    const badF = report?.badFlowIds || new Set();

    const flowsSvg = flows.map((f) => {
      const a = pos.get(f.from), b = pos.get(f.to);
      if (!a || !b) return '';
      const isErr = badF.has(f.id);
      const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1;
      const sx = a.x + (dx / dist) * 56, sy = a.y + (dy / dist) * 26;
      const ex = b.x - (dx / dist) * 60, ey = b.y - (dy / dist) * 28;
      const mx = (sx + ex) / 2, my = (sy + ey) / 2 - 8;
      return `
        <line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${isErr ? '#fb7185' : '#38bdf8'}" stroke-width="${isErr ? 2.8 : 2}" marker-end="url(#${isErr ? 'arr-err' : 'arr-sky'})"/>
        <rect x="${mx - Math.max(36, f.label.length * 3.5)}" y="${my - 9}" width="${Math.max(72, f.label.length * 7)}" height="16" rx="4" fill="#0d131c" fill-opacity="0.88"/>
        <text x="${mx}" y="${my + 2}" text-anchor="middle" fill="${isErr ? '#fda4af' : '#bae6fd'}" font-size="10">${f.label}</text>`;
    }).join('');

    const nodesSvg = nodes.map((n) => {
      const p = pos.get(n.id);
      const err = badN.has(n.id);
      if (n.type === 'entity') {
        return `<rect x="${p.x - 56}" y="${p.y - 24}" width="112" height="48" rx="4" fill="${err ? '#4c0519' : '#162030'}" stroke="${err ? '#fb7185' : '#94a3b8'}" stroke-width="2"/>
          <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" fill="#f1f5f9" font-size="11" font-weight="600">${n.label.slice(0, 16)}</text>`;
      }
      if (n.type === 'process') {
        return `<rect x="${p.x - 66}" y="${p.y - 26}" width="132" height="52" rx="14" fill="${err ? '#4c0519' : '#0f2937'}" stroke="${err ? '#fb7185' : '#34d399'}" stroke-width="2.2"/>
          <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" fill="${err ? '#fecdd3' : '#f8fafc'}" font-size="11" font-weight="600">${n.label.slice(0, 18)}</text>`;
      }
      return `<path d="M ${p.x - 62} ${p.y - 18} H ${p.x + 62} M ${p.x - 62} ${p.y + 18} H ${p.x + 62} M ${p.x - 62} ${p.y - 18} V ${p.y + 18}" fill="none" stroke="${err ? '#fb7185' : '#38bdf8'}" stroke-width="2"/>
        <text x="${p.x + 4}" y="${p.y + 4}" text-anchor="middle" fill="#e0f2fe" font-size="11" font-weight="600">${n.label.slice(0, 18)}</text>`;
    }).join('');

    return `<svg viewBox="0 0 760 325" class="w-full h-auto bg-stage rounded-lg border border-hairline">
      <defs>
        <marker id="arr-sky" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8"/></marker>
        <marker id="arr-err" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#fb7185"/></marker>
      </defs>
      ${flowsSvg}${nodesSvg}
    </svg>`;
  }

  function render() {
    const nodeOpts = nodes.map((n) => `<option value="${n.id}">[${n.type === 'entity' ? 'TT' : n.type === 'process' ? 'P' : 'Kho'}] ${n.label}</option>`).join('');
    const typeLabel = { entity: 'Thực thể ngoài', process: 'Tiến trình', store: 'Kho dữ liệu' };

    const reportHtml = !report
      ? '<div class="rounded-lg bg-shell border border-hairline p-3 text-xs text-slate-400">Nhấn nút <strong>"Kiểm tra lỗi DFD"</strong> để hệ thống tự động phát hiện Lỗ đen, Phép màu, Lỗ xám và lỗi cấu trúc.</div>'
      : report.isValid
        ? '<div class="rounded-lg bg-emerald-500/15 border border-emerald-500/40 p-3 text-xs text-emerald-200"><strong>✓ Sơ đồ DFD HỢP LỆ!</strong> Không phát hiện Lỗ đen, Phép màu, Lỗ xám hay luồng nối sai quy tắc.</div>'
        : `<div class="rounded-lg bg-rose-500/10 border border-rose-500/40 p-3 space-y-2 text-xs">
            <div class="font-bold text-rose-300">Phát hiện ${report.errors.length} lỗi ngữ nghĩa / cấu trúc DFD:</div>
            ${report.errors.map((e) => `<div class="rounded bg-shell/80 border border-rose-500/25 p-2"><strong class="text-rose-200">${e.title}</strong><div class="text-slate-300 mt-0.5">${e.detail}</div></div>`).join('')}
          </div>`;

    ctx.domStage.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-4">
        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-sm font-bold text-slate-100">Trình tạo DFD Tùy chỉnh &amp; Kiểm tra lỗi tự động</h2>
              <p class="text-[11px] text-slate-400">Tự thêm Thực thể ngoài, Tiến trình, Kho dữ liệu, nối Luồng dữ liệu rồi bấm kiểm tra.</p>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button type="button" id="dfdb-load-bug" class="px-2.5 py-1 rounded text-xs bg-amber-500/15 text-amber-300 border border-amber-500/35 hover:bg-amber-500/25">Mẫu có 3 lỗi</button>
              <button type="button" id="dfdb-load-ok" class="px-2.5 py-1 rounded text-xs bg-sky-500/15 text-sky-300 border border-sky-500/35 hover:bg-sky-500/25">Mẫu chuẩn</button>
              <button type="button" id="dfdb-validate" class="px-3 py-1 rounded text-xs font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400">✓ Kiểm tra lỗi DFD</button>
            </div>
          </div>
          ${renderSvg()}
          ${reportHtml}
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div class="rounded-xl bg-panel border border-hairline p-4 space-y-3">
            <h3 class="font-semibold text-sky-300">1. Quản lý Thành phần (${nodes.length})</h3>
            <form id="dfdb-add-node" class="flex flex-wrap gap-1.5">
              <select id="dfdb-ntype" class="bg-shell border border-hairline rounded px-2 py-1 text-slate-200">
                <option value="entity">Thực thể ngoài</option>
                <option value="process" selected>Tiến trình (Process)</option>
                <option value="store">Kho dữ liệu (Data Store)</option>
              </select>
              <input id="dfdb-nlabel" placeholder="Tên (vd: 4.0 Thanh toán)" class="flex-1 min-w-[140px] bg-shell border border-hairline rounded px-2 py-1 text-slate-100" required />
              <button type="submit" class="px-3 py-1 rounded bg-sky-500 text-slate-950 font-semibold hover:bg-sky-400">+ Thêm</button>
            </form>
            <div class="max-h-44 overflow-y-auto custom-scroll space-y-1">
              ${nodes.map((n) => `
                <div class="flex items-center justify-between gap-2 bg-shell border border-hairline rounded px-2.5 py-1.5">
                  <span><strong class="text-emerald-300">[${typeLabel[n.type]}]</strong> ${n.label}</span>
                  <button type="button" data-del-node="${n.id}" class="text-rose-400 hover:text-rose-300 px-1">Xóa</button>
                </div>`).join('')}
            </div>
          </div>

          <div class="rounded-xl bg-panel border border-hairline p-4 space-y-3">
            <h3 class="font-semibold text-amber-300">2. Quản lý Luồng dữ liệu (${flows.length})</h3>
            <form id="dfdb-add-flow" class="space-y-1.5">
              <div class="grid grid-cols-2 gap-1.5">
                <select id="dfdb-from" class="bg-shell border border-hairline rounded px-2 py-1 text-slate-200">${nodeOpts}</select>
                <select id="dfdb-to" class="bg-shell border border-hairline rounded px-2 py-1 text-slate-200">${nodeOpts}</select>
              </div>
              <div class="flex gap-1.5">
                <input id="dfdb-flabel" placeholder="Nhãn luồng (vd: Đơn hàng, Mã SV, Báo cáo)" class="flex-1 bg-shell border border-hairline rounded px-2 py-1 text-slate-100" required />
                <button type="submit" class="px-3 py-1 rounded bg-amber-500 text-slate-950 font-semibold hover:bg-amber-400">+ Nối</button>
              </div>
            </form>
            <div class="max-h-44 overflow-y-auto custom-scroll space-y-1">
              ${flows.map((f) => {
                const a = nodes.find((x) => x.id === f.from)?.label || f.from;
                const b = nodes.find((x) => x.id === f.to)?.label || f.to;
                return `<div class="flex items-center justify-between gap-2 bg-shell border border-hairline rounded px-2.5 py-1.5">
                  <span class="truncate"><span class="text-slate-300">${a}</span> → <span class="text-slate-300">${b}</span>: <strong class="text-sky-300">${f.label}</strong></span>
                  <button type="button" data-del-flow="${f.id}" class="text-rose-400 hover:text-rose-300 px-1 shrink-0">Xóa</button>
                </div>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>`;

    ctx.domStage.querySelector('#dfdb-load-bug').addEventListener('click', () => {
      nodes = PRESET_BUGGY.nodes.map((n) => ({ ...n })); flows = PRESET_BUGGY.flows.map((f) => ({ ...f })); report = null; render();
    });
    ctx.domStage.querySelector('#dfdb-load-ok').addEventListener('click', () => {
      nodes = PRESET_VALID.nodes.map((n) => ({ ...n })); flows = PRESET_VALID.flows.map((f) => ({ ...f })); report = null; render();
    });
    ctx.domStage.querySelector('#dfdb-validate').addEventListener('click', () => {
      report = validateDFD(nodes, flows);
      render();
      ctx.setNarration(report.isValid ? 'Kiểm tra DFD hoàn tất: Sơ đồ hợp lệ 100%!' : `Phát hiện ${report.errors.length} lỗi trên sơ đồ DFD bạn vừa tạo!`, report.isValid ? 'Hợp lệ' : `${report.errors.length} lỗi`);
    });
    ctx.domStage.querySelector('#dfdb-add-node').addEventListener('submit', (e) => {
      e.preventDefault();
      const type = ctx.domStage.querySelector('#dfdb-ntype').value;
      const label = ctx.domStage.querySelector('#dfdb-nlabel').value.trim();
      if (!label) return;
      nodes.push({ id: `n${++seq}`, type, label }); report = null; render();
    });
    ctx.domStage.querySelector('#dfdb-add-flow').addEventListener('submit', (e) => {
      e.preventDefault();
      const from = ctx.domStage.querySelector('#dfdb-from').value;
      const to = ctx.domStage.querySelector('#dfdb-to').value;
      const label = ctx.domStage.querySelector('#dfdb-flabel').value.trim();
      if (!from || !to || from === to || !label) return ctx.showToast('Chọn 2 thành phần khác nhau và nhập nhãn luồng');
      flows.push({ id: `f${++seq}`, from, to, label }); report = null; render();
    });
    ctx.domStage.querySelectorAll('[data-del-node]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.delNode;
      nodes = nodes.filter((n) => n.id !== id);
      flows = flows.filter((f) => f.from !== id && f.to !== id);
      report = null; render();
    }));
    ctx.domStage.querySelectorAll('[data-del-flow]').forEach((b) => b.addEventListener('click', () => {
      flows = flows.filter((f) => f.id !== b.dataset.delFlow); report = null; render();
    }));

    ctx.setStateHtml(reportHtml);
  }

  return { render };
}
