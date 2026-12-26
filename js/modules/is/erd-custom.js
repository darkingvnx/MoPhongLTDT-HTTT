/**
 * Custom ERD-to-Relational Mapper & Functional Dependency (FD) Closure / Normalization Solver.
 * Imported by erd-norm.js to keep modules clean and under 300 lines.
 */
import { parseAttributes, parseFDs, computeClosure, analyzeNormalization } from '../../core/is-input.js';

export function createErdCustomPanel(ctx) {
  let erdCfg = {
    e1Name: 'KHACH_HANG', e1Pk: 'MaKH', e1Attrs: 'HoTen, Email, DiaChi',
    e2Name: 'DON_HANG', e2Pk: 'MaDH', e2Attrs: 'NgayDat, TongTien',
    relName: 'DAT_MUA', relType: '1-N', relAttrs: 'GhiChu',
  };

  let fdCfg = {
    attrs: 'MaHD, MaSP, TenSP, DonGia, SoLuong, NgayLap, MaKH, TenKH',
    fds: 'MaHD, MaSP -> SoLuong\nMaSP -> TenSP, DonGia\nMaHD -> NgayLap, MaKH\nMaKH -> TenKH',
    testX: 'MaHD',
  };

  function buildErdTables() {
    const clean = (s) => s.split(/[,;]+/).map((x) => x.trim()).filter(Boolean);
    const e1A = clean(erdCfg.e1Attrs), e2A = clean(erdCfg.e2Attrs), rA = clean(erdCfg.relAttrs);
    const t1 = { name: erdCfg.e1Name || 'E1', cols: [`${erdCfg.e1Pk} (PK)`, ...e1A] };
    const t2 = { name: erdCfg.e2Name || 'E2', cols: [`${erdCfg.e2Pk} (PK)`, ...e2A] };
    if (erdCfg.relType === '1-1') {
      t2.cols.push(`${erdCfg.e1Pk} (FK, UNIQUE → ${t1.name})`, ...rA);
      return [t1, t2];
    }
    if (erdCfg.relType === '1-N') {
      t2.cols.push(`${erdCfg.e1Pk} (FK → ${t1.name})`, ...rA);
      return [t1, t2];
    }
    const junc = {
      name: erdCfg.relName || `${t1.name}_${t2.name}`,
      cols: [`${erdCfg.e1Pk} (PK, FK → ${t1.name})`, `${erdCfg.e2Pk} (PK, FK → ${t2.name})`, ...rA],
    };
    return [t1, t2, junc];
  }

  function renderCustomErd() {
    const tables = buildErdTables();
    const [leftC, rightC] = erdCfg.relType.split('-');
    const cards = tables.map((t) => `
      <div class="rounded-lg bg-shell border border-sky-500/30 p-3 space-y-1.5">
        <div class="font-mono text-xs font-bold text-emerald-300">${t.name}</div>
        <ul class="space-y-1">${t.cols.map((c) => `<li class="font-mono text-[11px] px-2 py-0.5 rounded bg-elevated/70 ${c.includes('PK') ? 'text-amber-300 font-semibold' : c.includes('FK') ? 'text-sky-300 font-semibold' : 'text-slate-300'}">${c}</li>`).join('')}</ul>
      </div>`).join('');

    ctx.domStage.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-4 text-xs">
        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-3">
          <h2 class="text-sm font-bold text-emerald-300">Tự thiết kế ERD &amp; Chuyển đổi sang Lược đồ Quan hệ</h2>
          <form id="cerd-form" class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div class="rounded-lg bg-shell border border-hairline p-3 space-y-2">
              <div class="font-semibold text-sky-300">Thực thể bên trái (${leftC})</div>
              <input id="ce-e1n" value="${erdCfg.e1Name}" placeholder="Tên thực thể 1" class="w-full font-mono bg-panel border border-hairline rounded px-2 py-1 text-slate-100" required />
              <input id="ce-e1p" value="${erdCfg.e1Pk}" placeholder="Khóa chính (PK)" class="w-full font-mono bg-panel border border-hairline rounded px-2 py-1 text-amber-200" required />
              <input id="ce-e1a" value="${erdCfg.e1Attrs}" placeholder="Thuộc tính khác (phẩy)" class="w-full bg-panel border border-hairline rounded px-2 py-1 text-slate-200" />
            </div>
            <div class="rounded-lg bg-shell border border-hairline p-3 space-y-2">
              <div class="font-semibold text-amber-300">Mối quan hệ (Relationship)</div>
              <input id="ce-rn" value="${erdCfg.relName}" placeholder="Tên quan hệ" class="w-full font-mono bg-panel border border-hairline rounded px-2 py-1 text-slate-100" required />
              <select id="ce-rt" class="w-full bg-panel border border-hairline rounded px-2 py-1 text-slate-100">
                ${['1-1', '1-N', 'N-N'].map((t) => `<option value="${t}" ${erdCfg.relType === t ? 'selected' : ''}>Quan hệ ${t}</option>`).join('')}
              </select>
              <input id="ce-ra" value="${erdCfg.relAttrs}" placeholder="Thuộc tính quan hệ (vd: DiemSo)" class="w-full bg-panel border border-hairline rounded px-2 py-1 text-slate-200" />
            </div>
            <div class="rounded-lg bg-shell border border-hairline p-3 space-y-2">
              <div class="font-semibold text-sky-300">Thực thể bên phải (${rightC})</div>
              <input id="ce-e2n" value="${erdCfg.e2Name}" placeholder="Tên thực thể 2" class="w-full font-mono bg-panel border border-hairline rounded px-2 py-1 text-slate-100" required />
              <input id="ce-e2p" value="${erdCfg.e2Pk}" placeholder="Khóa chính (PK)" class="w-full font-mono bg-panel border border-hairline rounded px-2 py-1 text-amber-200" required />
              <input id="ce-e2a" value="${erdCfg.e2Attrs}" placeholder="Thuộc tính khác (phẩy)" class="w-full bg-panel border border-hairline rounded px-2 py-1 text-slate-200" />
            </div>
            <div class="md:col-span-3 flex justify-end">
              <button type="submit" class="px-4 py-1.5 rounded-md bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400">Chuyển đổi sang Lược đồ Quan hệ</button>
            </div>
          </form>
        </div>

        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-center gap-3 bg-shell border border-hairline rounded-xl p-3">
            <span class="px-3 py-1.5 rounded border border-sky-400/60 bg-sky-500/10 font-mono font-bold text-sky-200">${erdCfg.e1Name}</span>
            <span class="font-mono text-amber-300 font-bold">(${leftC}) ———</span>
            <span class="px-3 py-1 rounded-full border border-emerald-400/50 bg-emerald-500/10 text-emerald-200 font-mono">${erdCfg.relName} [${erdCfg.relType}]</span>
            <span class="font-mono text-amber-300 font-bold">——— (${rightC})</span>
            <span class="px-3 py-1.5 rounded border border-sky-400/60 bg-sky-500/10 font-mono font-bold text-sky-200">${erdCfg.e2Name}</span>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-${tables.length} gap-3">${cards}</div>
        </div>
      </div>`;

    ctx.domStage.querySelector('#cerd-form').addEventListener('submit', (e) => {
      e.preventDefault();
      erdCfg = {
        e1Name: ctx.domStage.querySelector('#ce-e1n').value.trim().toUpperCase(),
        e1Pk: ctx.domStage.querySelector('#ce-e1p').value.trim(),
        e1Attrs: ctx.domStage.querySelector('#ce-e1a').value.trim(),
        e2Name: ctx.domStage.querySelector('#ce-e2n').value.trim().toUpperCase(),
        e2Pk: ctx.domStage.querySelector('#ce-e2p').value.trim(),
        e2Attrs: ctx.domStage.querySelector('#ce-e2a').value.trim(),
        relName: ctx.domStage.querySelector('#ce-rn').value.trim().toUpperCase(),
        relType: ctx.domStage.querySelector('#ce-rt').value,
        relAttrs: ctx.domStage.querySelector('#ce-ra').value.trim(),
      };
      renderCustomErd();
      ctx.showToast(`Đã chuyển đổi quan hệ ${erdCfg.relType} thành ${buildErdTables().length} bảng quan hệ`);
    });
    ctx.setStateHtml(`<div class="rounded-lg bg-shell border border-hairline p-3 text-xs space-y-1"><div class="font-semibold text-emerald-300">Kết quả ánh xạ (${erdCfg.relType})</div><div class="text-slate-300">Sinh ra <strong class="text-sky-300">${tables.length} bảng</strong>: ${tables.map((t) => t.name).join(', ')}.</div></div>`);
  }

  function renderFdSolver() {
    const res = analyzeNormalization(fdCfg.attrs, fdCfg.fds);
    const xAttrs = parseAttributes(fdCfg.testX);
    const closureRes = !res.error ? computeClosure(xAttrs, res.fds) : null;

    const mkTableCard = (t) => `
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1">
        <div class="font-mono font-bold text-sky-300">${t.name}</div>
        <div class="flex flex-wrap gap-1">${t.cols.map((c) => `<span class="px-1.5 py-0.5 rounded font-mono text-[11px] ${t.pk.includes(c) ? 'bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold' : 'bg-elevated text-slate-200'}">${c}${t.pk.includes(c) ? ' (PK)' : ''}</span>`).join('')}</div>
      </div>`;

    ctx.domStage.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-4 text-xs">
        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-sm font-bold text-sky-300">Giải thuật Phụ thuộc hàm (Closure X⁺, Khóa ứng viên &amp; Tách bảng 1NF → 3NF)</h2>
            <div class="flex gap-1.5">
              <button type="button" id="fd-ex1" class="px-2 py-1 rounded bg-elevated border border-hairline text-slate-200 hover:border-sky-400">Mẫu A,B,C,D,E</button>
              <button type="button" id="fd-ex2" class="px-2 py-1 rounded bg-elevated border border-hairline text-slate-200 hover:border-sky-400">Mẫu Hóa đơn</button>
            </div>
          </div>
          <form id="fd-form" class="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div class="md:col-span-5 space-y-2">
              <div>
                <label class="text-slate-400 block mb-1">Tập thuộc tính R(...)</label>
                <input id="fd-attrs" value="${fdCfg.attrs}" class="w-full font-mono bg-shell border border-hairline rounded px-2.5 py-1.5 text-slate-100" required />
              </div>
              <div>
                <label class="text-slate-400 block mb-1">Tính Bao đóng cho tập X =</label>
                <input id="fd-testx" value="${fdCfg.testX}" placeholder="vd: A, B" class="w-full font-mono bg-shell border border-hairline rounded px-2.5 py-1.5 text-amber-200" />
              </div>
            </div>
            <div class="md:col-span-7 space-y-2">
              <label class="text-slate-400 block mb-1">Tập Phụ thuộc hàm F (mỗi dòng hoặc cách nhau bởi dấu ; — vd: A -> B; B -> C)</label>
              <textarea id="fd-fds" rows="3" class="w-full font-mono bg-shell border border-hairline rounded px-2.5 py-1.5 text-slate-100">${fdCfg.fds}</textarea>
            </div>
            <div class="md:col-span-12 flex justify-end">
              <button type="submit" class="px-4 py-1.5 rounded-md bg-sky-500 text-slate-950 font-semibold hover:bg-sky-400">Phân tích Bao đóng, Khóa &amp; Chuẩn hóa</button>
            </div>
          </form>
        </div>

        ${res.error ? `<div class="rounded-lg bg-rose-500/15 border border-rose-500/40 p-3 text-rose-200">${res.error}</div>` : `
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div class="rounded-xl bg-panel border border-amber-500/35 p-3.5 space-y-1.5">
              <div class="font-semibold text-amber-300">Khóa ứng viên (Candidate Keys)</div>
              <div class="flex flex-wrap gap-1.5">${res.keys.map((k) => `<span class="px-2 py-1 rounded bg-amber-500/15 border border-amber-400/50 font-mono font-bold text-amber-200">{${k.join(', ')}}</span>`).join('')}</div>
              <div class="text-[11px] text-slate-400">Thuộc tính khóa (Prime): {${res.primeSet.join(', ')}}</div>
            </div>
            <div class="rounded-xl bg-panel border border-sky-500/35 p-3.5 space-y-1.5">
              <div class="font-semibold text-sky-300">Bao đóng {${xAttrs.join(', ')}}⁺</div>
              <div class="font-mono font-bold text-emerald-300">{${closureRes.closure.join(', ')}}</div>
              <div class="text-[11px] text-slate-400 space-y-0.5 max-h-20 overflow-y-auto custom-scroll">${closureRes.trace.map((t) => `<div>• ${t}</div>`).join('')}</div>
            </div>
            <div class="rounded-xl bg-panel border border-emerald-500/35 p-3.5 space-y-1.5">
              <div class="font-semibold text-emerald-300">Dạng chuẩn hiện tại: <span class="font-mono text-base">${res.currentNF}</span></div>
              <div class="text-[11px] text-rose-300">${res.partialViolations.length ? `Vi phạm 2NF (bộ phận): ${res.partialViolations.join('; ')}` : '✓ Không vi phạm 2NF'}</div>
              <div class="text-[11px] text-amber-300">${res.transitiveViolations.length ? `Vi phạm 3NF (bắc cầu): ${res.transitiveViolations.join('; ')}` : '✓ Không vi phạm 3NF'}</div>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div class="rounded-xl bg-panel border border-hairline p-4 space-y-2.5">
              <h3 class="font-semibold text-amber-300">Bước tách sang 2NF (${res.tables2NF.length} bảng)</h3>
              <div class="space-y-2">${res.tables2NF.map(mkTableCard).join('')}</div>
            </div>
            <div class="rounded-xl bg-panel border border-emerald-500/35 p-4 space-y-2.5">
              <h3 class="font-semibold text-emerald-300">Bước tổng hợp đạt 3NF (${res.tables3NF.length} bảng — Bảo toàn dữ liệu &amp; FD)</h3>
              <div class="space-y-2">${res.tables3NF.map(mkTableCard).join('')}</div>
            </div>
          </div>`}
      </div>`;

    ctx.domStage.querySelector('#fd-ex1')?.addEventListener('click', () => {
      fdCfg = { attrs: 'A, B, C, D, E', fds: 'A, B -> C\nA -> D\nC -> E', testX: 'A, B' }; renderFdSolver();
    });
    ctx.domStage.querySelector('#fd-ex2')?.addEventListener('click', () => {
      fdCfg = { attrs: 'MaHD, MaSP, TenSP, DonGia, SoLuong, NgayLap, MaKH, TenKH', fds: 'MaHD, MaSP -> SoLuong\nMaSP -> TenSP, DonGia\nMaHD -> NgayLap, MaKH\nMaKH -> TenKH', testX: 'MaHD' }; renderFdSolver();
    });
    ctx.domStage.querySelector('#fd-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      fdCfg = {
        attrs: ctx.domStage.querySelector('#fd-attrs').value.trim(),
        fds: ctx.domStage.querySelector('#fd-fds').value.trim(),
        testX: ctx.domStage.querySelector('#fd-testx').value.trim(),
      };
      renderFdSolver();
    });

    if (!res.error) {
      ctx.setStateHtml(`
        <div class="rounded-lg bg-shell border border-hairline p-3 space-y-1.5 text-xs">
          <div class="font-semibold text-emerald-300">Kết quả phân tích R(${res.attrs.join(', ')})</div>
          <div>Dạng chuẩn cao nhất: <strong class="font-mono text-amber-300">${res.currentNF}</strong></div>
          <div>Số Khóa ứng viên: <strong class="font-mono text-sky-300">${res.keys.length}</strong> (${res.keys.map((k) => `{${k.join(',')}}`).join(', ')})</div>
          <div>Tách 3NF: <strong class="font-mono text-emerald-300">${res.tables3NF.length} lược đồ</strong></div>
        </div>`);
    }
  }

  return { renderCustomErd, renderFdSolver };
}
