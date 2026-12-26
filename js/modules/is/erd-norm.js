/**
 * ERD-to-Relational Mapping & Database Normalization Simulator (UNF -> 1NF -> 2NF -> 3NF).
 */
import { createErdCustomPanel } from './erd-custom.js';

const NORM_STAGES = [
  {
    code: 'UNF',
    title: 'UNF — Bảng chưa chuẩn hóa (Unnormalized Form)',
    fd: 'Chưa xác định khóa chuẩn — cột SanPham chứa nhiều giá trị (nhóm lặp).',
    issue: 'Lỗi lặp nhóm & đa trị: Không thể truy vấn hay cập nhật từng sản phẩm độc lập.',
    tables: [
      {
        name: 'DON_HANG_THO',
        cols: ['MaHD', 'NgayLap', 'MaKH', 'TenKH', 'KhuVuc', 'SanPham (Đa trị!)'],
        badCols: [5],
        rows: [
          ['HD01', '10/05', 'KH1', 'An', 'HCM', 'SP1: Laptop (1), SP2: Chuột (2)'],
          ['HD02', '11/05', 'KH1', 'An', 'HCM', 'SP2: Chuột (3)'],
        ],
      },
    ],
  },
  {
    code: '1NF',
    title: '1NF — Dạng chuẩn 1 (First Normal Form)',
    fd: 'Khóa tổ hợp (MaHD, MaSP). Phụ thuộc BỘ PHẬN: MaHD → {NgayLap, MaKH, TenKH, KhuVuc} và MaSP → {TenSP, DonGia}.',
    issue: 'Còn dư thừa vì TenSP lặp lại theo MaSP và TenKH lặp lại theo MaHD (phụ thuộc bộ phận vào khóa tổ hợp).',
    tables: [
      {
        name: 'DON_HANG_1NF',
        cols: ['MaHD (PK)', 'MaSP (PK)', 'TenSP', 'DonGia', 'SL', 'NgayLap', 'MaKH', 'TenKH', 'KhuVuc'],
        badCols: [2, 3, 5, 6, 7, 8],
        rows: [
          ['HD01', 'SP1', 'Laptop', '24tr', '1', '10/05', 'KH1', 'An', 'HCM'],
          ['HD01', 'SP2', 'Chuột', '0.5tr', '2', '10/05', 'KH1', 'An', 'HCM'],
          ['HD02', 'SP2', 'Chuột', '0.5tr', '3', '11/05', 'KH1', 'An', 'HCM'],
        ],
      },
    ],
  },
  {
    code: '2NF',
    title: '2NF — Dạng chuẩn 2 (Second Normal Form)',
    fd: 'Đã tách phụ thuộc bộ phận! Còn phụ thuộc BẮC CẦU trong HOA_DON: MaHD → MaKH → {TenKH, KhuVuc}.',
    issue: 'Trong bảng HOA_DON, nếu khách hàng KH1 đổi KhuVuc sẽ phải sửa ở nhiều dòng hóa đơn (Update Anomaly).',
    tables: [
      {
        name: 'HOA_DON',
        cols: ['MaHD (PK)', 'NgayLap', 'MaKH', 'TenKH (Bắc cầu!)', 'KhuVuc (Bắc cầu!)'],
        badCols: [3, 4],
        rows: [['HD01', '10/05', 'KH1', 'An', 'HCM'], ['HD02', '11/05', 'KH1', 'An', 'HCM']],
      },
      {
        name: 'SAN_PHAM',
        cols: ['MaSP (PK)', 'TenSP', 'DonGia'],
        badCols: [],
        rows: [['SP1', 'Laptop', '24tr'], ['SP2', 'Chuột', '0.5tr']],
      },
      {
        name: 'CHI_TIET_HD',
        cols: ['MaHD (PK,FK)', 'MaSP (PK,FK)', 'SoLuong'],
        badCols: [],
        rows: [['HD01', 'SP1', '1'], ['HD01', 'SP2', '2'], ['HD02', 'SP2', '3']],
      },
    ],
  },
  {
    code: '3NF',
    title: '3NF — Dạng chuẩn 3 (Third Normal Form — Đạt chuẩn)',
    fd: 'Mọi thuộc tính không khóa chỉ phụ thuộc trực tiếp vào Khóa chính: MaHD → {NgayLap, MaKH}; MaKH → {TenKH, KhuVuc}; MaSP → {TenSP, DonGia}; (MaHD, MaSP) → SoLuong.',
    issue: 'Hoàn hảo! Đã loại bỏ triệt để phụ thuộc đa trị, bộ phận và bắc cầu — không còn dị thường cập nhật.',
    tables: [
      { name: 'KHACH_HANG', cols: ['MaKH (PK)', 'TenKH', 'KhuVuc'], badCols: [], rows: [['KH1', 'An', 'HCM']] },
      { name: 'HOA_DON', cols: ['MaHD (PK)', 'NgayLap', 'MaKH (FK)'], badCols: [], rows: [['HD01', '10/05', 'KH1'], ['HD02', '11/05', 'KH1']] },
      { name: 'SAN_PHAM', cols: ['MaSP (PK)', 'TenSP', 'DonGia'], badCols: [], rows: [['SP1', 'Laptop', '24tr'], ['SP2', 'Chuột', '0.5tr']] },
      { name: 'CHI_TIET_HD', cols: ['MaHD (PK,FK)', 'MaSP (PK,FK)', 'SoLuong'], badCols: [], rows: [['HD01', 'SP1', '1'], ['HD01', 'SP2', '2'], ['HD02', 'SP2', '3']] },
    ],
  },
];

export function mount(ctx) {
  const { domStage, player, data } = ctx;
  const info = data.is.modules['erd-norm'];

  let mode = 'norm'; // 'norm' | 'erd' | 'custom-erd' | 'fd-solver'
  let erdType = '1-N';
  const customPanel = createErdCustomPanel(ctx);

  ctx.setTheoryHtml(`
    <h3 class="text-sm font-semibold text-emerald-300">${info.title}</h3>
    <p>${info.summary}</p>`);
  ctx.setPseudocode(info.pseudocode);

  function renderToolbar() {
    ctx.toolbarSlot.innerHTML = `
      <div class="inline-flex flex-wrap rounded-md bg-shell p-0.5 border border-hairline">
        <button type="button" data-m="norm" class="tool-btn ${mode === 'norm' ? 'active' : ''}">Mẫu 1NF → 3NF</button>
        <button type="button" data-m="erd" class="tool-btn ${mode === 'erd' ? 'active' : ''}">Mẫu ERD</button>
        <button type="button" data-m="custom-erd" class="tool-btn ${mode === 'custom-erd' ? 'active' : ''}">+ Nhập ERD tùy chỉnh</button>
        <button type="button" data-m="fd-solver" class="tool-btn ${mode === 'fd-solver' ? 'active' : ''}">+ Tự giải FD &amp; Tách bảng</button>
      </div>`;
    ctx.toolbarSlot.querySelectorAll('[data-m]').forEach((b) => {
      b.addEventListener('click', () => { mode = b.dataset.m; rebuild(); });
    });
  }

  function renderNormStage(idx) {
    const st = NORM_STAGES[Math.max(0, idx)];
    const stepPills = NORM_STAGES.map((s, i) => {
      const cls = i === idx ? 'bg-emerald-500 text-slate-950 font-bold' : i < idx ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-shell text-slate-400 border-hairline';
      return `<button type="button" data-nstep="${i}" class="px-3 py-1 rounded-md border text-xs transition-colors ${cls}">${s.code}</button>`;
    }).join('<span class="text-slate-600">→</span>');

    const tablesHtml = st.tables.map((t) => {
      const head = t.cols.map((c, ci) => {
        const isBad = t.badCols.includes(ci);
        const isKey = c.includes('PK') || c.includes('FK');
        return `<th class="${isBad ? '!text-rose-300 !bg-rose-950/50' : isKey ? '!text-amber-300' : ''}">${c}</th>`;
      }).join('');
      const body = t.rows.map((r) => `<tr>${r.map((val, ci) => `<td class="font-mono ${t.badCols.includes(ci) ? 'text-rose-200 bg-rose-500/10' : 'text-slate-200'}">${val}</td>`).join('')}</tr>`).join('');
      return `
        <div class="rounded-lg bg-shell border border-hairline p-3 space-y-2">
          <div class="flex items-center justify-between">
            <span class="font-mono text-xs font-bold text-sky-300">${t.name}</span>
            <span class="text-[10px] font-mono text-slate-500">${t.cols.length} cột · ${t.rows.length} dòng</span>
          </div>
          <div class="overflow-x-auto custom-scroll">
            <table class="sim-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
          </div>
        </div>`;
    }).join('');

    domStage.innerHTML = `
      <div class="max-w-4xl mx-auto space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-sm font-bold text-slate-100">${st.title}</h2>
          <div class="flex items-center gap-1.5">${stepPills}</div>
        </div>
        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-3">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div class="rounded-lg bg-shell border border-sky-500/30 p-3 text-sky-200">
              <strong class="block text-sky-300 mb-0.5">Phụ thuộc hàm (Functional Dependency):</strong>${st.fd}
            </div>
            <div class="rounded-lg bg-shell border ${idx === 3 ? 'border-emerald-500/35 text-emerald-200' : 'border-amber-500/35 text-amber-200'} p-3">
              <strong class="block mb-0.5">${idx === 3 ? 'Kết quả chuẩn hóa:' : 'Vấn đề cần tách bảng:'}</strong>${st.issue}
            </div>
          </div>
          <div class="grid grid-cols-1 ${st.tables.length > 1 ? 'md:grid-cols-2' : ''} gap-3">${tablesHtml}</div>
        </div>
      </div>`;

    domStage.querySelectorAll('[data-nstep]').forEach((b) => {
      b.addEventListener('click', () => player.goToStep(Number(b.dataset.nstep)));
    });

    ctx.setStateHtml(`
      <div class="rounded-lg bg-shell border border-hairline p-3 space-y-2 text-xs">
        <div class="font-semibold text-emerald-300">Trạng thái hiện tại: ${st.code}</div>
        <div class="text-slate-300">Số lượng bảng quan hệ: <strong class="font-mono text-sky-300">${st.tables.length}</strong></div>
        <div class="text-slate-400">${st.fd}</div>
      </div>`);
  }

  function renderErdStage() {
    const rule = info.erdRules.find((r) => r.type === erdType) || info.erdRules[1];
    const [leftCard, rightCard] = rule.type.split('-');
    const btns = info.erdRules.map((r) => `
      <button type="button" data-erd="${r.type}" class="px-3 py-1.5 rounded-md border text-xs font-semibold ${r.type === erdType ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'bg-shell border-hairline text-slate-300 hover:border-slate-500'}">${r.label}</button>`).join('');

    const schemaCards = rule.tables.map((t) => `
      <div class="rounded-lg bg-shell border border-sky-500/30 p-3 space-y-1.5">
        <div class="font-mono text-xs font-bold text-emerald-300">${t.name}</div>
        <ul class="space-y-1">
          ${t.cols.map((c) => {
            const isPk = c.includes('PK'), isFk = c.includes('FK');
            const badge = isPk && isFk ? 'text-amber-300 font-semibold' : isPk ? 'text-amber-300 font-semibold' : isFk ? 'text-sky-300 font-semibold' : 'text-slate-300';
            return `<li class="font-mono text-[11px] px-2 py-0.5 rounded bg-elevated/70 ${badge}">${c}</li>`;
          }).join('')}
        </ul>
      </div>`).join('');

    domStage.innerHTML = `
      <div class="max-w-4xl mx-auto space-y-4">
        <div class="flex flex-wrap gap-2">${btns}</div>
        <div class="rounded-xl bg-panel border border-hairline p-5 space-y-4">
          <div class="text-center space-y-2">
            <div class="text-xs text-slate-400">Mô hình Thực thể — Kết hợp (ERD)</div>
            <div class="inline-flex flex-wrap items-center justify-center gap-3 bg-shell border border-hairline rounded-xl px-5 py-4">
              <span class="px-3.5 py-2 rounded border border-sky-400/60 bg-sky-500/10 font-mono text-xs font-bold text-sky-200">${rule.tables[0].name}</span>
              <span class="font-mono text-xs text-amber-300 font-bold">(${leftCard}) ———</span>
              <span class="px-3 py-1 rounded-full border border-emerald-400/50 bg-emerald-500/10 text-xs text-emerald-200">Quan hệ ${rule.type}</span>
              <span class="font-mono text-xs text-amber-300 font-bold">——— (${rightCard})</span>
              <span class="px-3.5 py-2 rounded border border-sky-400/60 bg-sky-500/10 font-mono text-xs font-bold text-sky-200">${rule.tables[1].name}</span>
            </div>
            <p class="text-xs text-slate-300 max-w-2xl mx-auto">${rule.rule}</p>
          </div>

          <div class="text-center text-emerald-400 text-xs font-mono">▼ Tự động sinh Lược đồ Quan hệ (Relational Schema) ▼</div>
          <div class="grid grid-cols-1 md:grid-cols-${rule.tables.length} gap-3">${schemaCards}</div>
        </div>
      </div>`;

    domStage.querySelectorAll('[data-erd]').forEach((b) => {
      b.addEventListener('click', () => { erdType = b.dataset.erd; renderErdStage(); });
    });

    ctx.setStateHtml(`
      <div class="rounded-lg bg-shell border border-hairline p-3 space-y-1.5 text-xs">
        <div class="font-semibold text-emerald-300">${rule.label}</div>
        <div class="font-mono text-sky-300">${rule.example}</div>
        <p class="text-slate-300">${rule.rule}</p>
      </div>`);
    ctx.setNarration(`Đang xem quy tắc chuyển đổi quan hệ ${rule.type}: ${rule.rule}`, rule.type);
  }

  function rebuild() {
    renderToolbar();
    if (mode === 'norm') {
      const steps = NORM_STAGES.map((s, i) => ({
        line: i,
        text: `${s.title}: ${s.fd}`,
        apply: () => renderNormStage(i),
      }));
      player.setSteps(steps, { goToFirst: true });
    } else if (mode === 'erd') {
      player.setSteps([]);
      renderErdStage();
    } else if (mode === 'custom-erd') {
      player.setSteps([]);
      customPanel.renderCustomErd();
      ctx.setNarration('Nhập tên Thực thể, Khóa chính (PK), thuộc tính và loại quan hệ (1-1, 1-N, N-N) để sinh Lược đồ Quan hệ.', 'ERD tùy chỉnh');
    } else {
      player.setSteps([]);
      customPanel.renderFdSolver();
      ctx.setNarration('Nhập tập thuộc tính R(...) và tập Phụ thuộc hàm F để tự động tính Bao đóng X⁺, Khóa ứng viên và tách bảng 1NF → 3NF.', 'Giải FD');
    }
  }

  rebuild();
  return { destroy() {} };
}
