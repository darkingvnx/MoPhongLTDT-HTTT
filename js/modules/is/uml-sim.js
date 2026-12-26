/**
 * Business Modeling & UML Basics Module:
 * 1. Interactive Use Case Diagram Builder (Actors, Use Cases, Association, <<include>>, <<extend>>)
 * 2. Interactive Class Diagram Builder (Classes, Attributes, Methods, Inheritance/Composition/Association)
 */

export function mount(ctx) {
  const { domStage, player, data } = ctx;
  const info = data.is.modules['uml-sim'];
  let mode = 'usecase'; // 'usecase' | 'class'
  let seq = 20;

  let ucModel = {
    systemName: 'HỆ THỐNG THƯƠNG MẠI ĐIỆN TỬ',
    actors: [{ id: 'a1', name: 'Khách hàng', side: 'left' }, { id: 'a2', name: 'Quản trị viên', side: 'right' }],
    useCases: [{ id: 'u1', name: 'Đặt hàng' }, { id: 'u2', name: 'Đăng nhập' }, { id: 'u3', name: 'Áp mã giảm giá' }, { id: 'u4', name: 'Quản lý sản phẩm' }],
    links: [
      { id: 'l1', from: 'a1', to: 'u1', type: 'assoc' }, { id: 'l2', from: 'u1', to: 'u2', type: 'include' },
      { id: 'l3', from: 'u3', to: 'u1', type: 'extend' }, { id: 'l4', from: 'a2', to: 'u4', type: 'assoc' },
      { id: 'l5', from: 'u4', to: 'u2', type: 'include' },
    ],
  };

  let clsModel = {
    classes: [
      { id: 'c1', name: 'NguoiDung', attrs: ['- maND: String', '# hoTen: String'], methods: ['+ dangNhap(): bool'] },
      { id: 'c2', name: 'KhachHang', attrs: ['- diemTichLuy: int'], methods: ['+ datHang(): DonHang'] },
      { id: 'c3', name: 'DonHang', attrs: ['- maDH: String', '- tongTien: double'], methods: ['+ tinhTong(): double'] },
    ],
    rels: [{ id: 'r1', from: 'c2', to: 'c1', type: 'inherit', mult: '' }, { id: 'r2', from: 'c2', to: 'c3', type: 'assoc', mult: '1 .. 0..*' }],
  };

  ctx.setTheoryHtml(`
    <h3 class="text-sm font-semibold text-emerald-300">${info.title}</h3>
    <p>${info.summary}</p>
    <ul class="list-disc pl-4 space-y-1 text-slate-300 mt-1.5">
      ${info.keyPoints.map((p) => `<li>${p}</li>`).join('')}
    </ul>`);

  function renderToolbar() {
    ctx.toolbarSlot.innerHTML = `
      <div class="inline-flex rounded-md bg-shell p-0.5 border border-hairline">
        <button type="button" data-um="usecase" class="tool-btn ${mode === 'usecase' ? 'active' : ''}">Use Case Diagram</button>
        <button type="button" data-um="class" class="tool-btn ${mode === 'class' ? 'active' : ''}">Class Diagram</button>
      </div>`;
    ctx.toolbarSlot.querySelectorAll('[data-um]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.um; rebuild(); }));
  }

  function renderUseCaseSvg(hlLinkIdx = -1) {
    const pos = new Map();
    const leftA = ucModel.actors.filter((a) => a.side !== 'right');
    const rightA = ucModel.actors.filter((a) => a.side === 'right');
    leftA.forEach((a, i) => pos.set(a.id, { x: 65, y: ((i + 1) * 320) / (leftA.length + 1), kind: 'actor' }));
    rightA.forEach((a, i) => pos.set(a.id, { x: 695, y: ((i + 1) * 320) / (rightA.length + 1), kind: 'actor' }));
    ucModel.useCases.forEach((u, i) => {
      const col = i % 2, row = Math.floor(i / 2), rows = Math.ceil(ucModel.useCases.length / 2);
      pos.set(u.id, { x: col === 0 ? 290 : 485, y: 72 + ((row + 0.5) * 230) / Math.max(1, rows), kind: 'uc' });
    });

    const stickFigure = (x, y, name) => `
      <g>
        <circle cx="${x}" cy="${y - 24}" r="10" fill="none" stroke="#38bdf8" stroke-width="2"/>
        <line x1="${x}" y1="${y - 14}" x2="${x}" y2="${y + 10}" stroke="#38bdf8" stroke-width="2"/>
        <line x1="${x - 14}" y1="${y - 4}" x2="${x + 14}" y2="${y - 4}" stroke="#38bdf8" stroke-width="2"/>
        <line x1="${x}" y1="${y + 10}" x2="${x - 11}" y2="${y + 26}" stroke="#38bdf8" stroke-width="2"/>
        <line x1="${x}" y1="${y + 10}" x2="${x + 11}" y2="${y + 26}" stroke="#38bdf8" stroke-width="2"/>
        <text x="${x}" y="${y + 42}" text-anchor="middle" fill="#e2e8f0" font-size="11" font-weight="600">${name}</text>
      </g>`;

    const linksSvg = ucModel.links.map((l, idx) => {
      const a = pos.get(l.from), b = pos.get(l.to);
      if (!a || !b) return '';
      const hl = idx === hlLinkIdx;
      const dashed = l.type === 'include' || l.type === 'extend';
      const stroke = hl ? '#f59e0b' : l.type === 'include' ? '#34d399' : l.type === 'extend' ? '#c084fc' : '#64748b';
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const sx = a.x + (dx / d) * (a.kind === 'actor' ? 20 : 62), sy = a.y + (dy / d) * 20;
      const ex = b.x - (dx / d) * (b.kind === 'actor' ? 20 : 68), ey = b.y - (dy / d) * 22;
      const mx = (sx + ex) / 2, my = (sy + ey) / 2 - 6;
      return `
        <line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${stroke}" stroke-width="${hl ? 2.8 : 1.8}" ${dashed ? 'stroke-dasharray="6,4" marker-end="url(#uml-arr)"' : ''}/>
        ${dashed ? `<text x="${mx}" y="${my}" text-anchor="middle" fill="${stroke}" font-size="10" font-family="JetBrains Mono">&lt;&lt;${l.type}&gt;&gt;</text>` : ''}`;
    }).join('');

    const ucsSvg = ucModel.useCases.map((u) => {
      const p = pos.get(u.id);
      return `<ellipse cx="${p.x}" cy="${p.y}" rx="68" ry="23" fill="#0f2937" stroke="#34d399" stroke-width="1.8"/>
        <text x="${p.x}" y="${p.y + 4}" text-anchor="middle" fill="#f8fafc" font-size="11" font-weight="600">${u.name.slice(0, 18)}</text>`;
    }).join('');

    return `<svg viewBox="0 0 760 330" class="w-full h-auto bg-stage rounded-lg border border-hairline">
      <defs><marker id="uml-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8"/></marker></defs>
      <rect x="165" y="18" width="430" height="295" rx="10" fill="#111827" fill-opacity="0.55" stroke="#334155" stroke-width="1.8" stroke-dasharray="6,4"/>
      <text x="380" y="38" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700">${ucModel.systemName}</text>
      ${linksSvg}
      ${ucModel.actors.map((a) => stickFigure(pos.get(a.id).x, pos.get(a.id).y, a.name)).join('')}
      ${ucsSvg}
    </svg>`;
  }

  function renderUseCaseView(hlLinkIdx = -1) {
    const allItems = [
      ...ucModel.actors.map((a) => ({ id: a.id, lbl: `[Actor] ${a.name}` })),
      ...ucModel.useCases.map((u) => ({ id: u.id, lbl: `[UC] ${u.name}` })),
    ];
    const opts = allItems.map((x) => `<option value="${x.id}">${x.lbl}</option>`).join('');

    domStage.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-4 text-xs">
        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-sm font-bold text-slate-100">Sơ đồ Ca sử dụng (UML Use Case Diagram)</h2>
            <span class="text-[11px] font-mono text-emerald-300">&lt;&lt;include&gt;&gt; bắt buộc · &lt;&lt;extend&gt;&gt; mở rộng tùy chọn</span>
          </div>
          ${renderUseCaseSvg(hlLinkIdx)}
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="rounded-xl bg-panel border border-hairline p-4 space-y-2.5">
            <h3 class="font-semibold text-sky-300">Thêm Actor / Use Case</h3>
            <form id="uc-add-item" class="flex flex-wrap gap-1.5">
              <select id="uc-kind" class="bg-shell border border-hairline rounded px-2 py-1 text-slate-200">
                <option value="uc">Use Case</option>
                <option value="actor-l">Actor (Trái)</option>
                <option value="actor-r">Actor (Phải)</option>
              </select>
              <input id="uc-name" placeholder="Tên (vd: Thanh toán VNPay)" class="flex-1 min-w-[140px] bg-shell border border-hairline rounded px-2 py-1 text-slate-100" required />
              <button type="submit" class="px-3 py-1 rounded bg-sky-500 text-slate-950 font-semibold">+ Thêm</button>
            </form>
            <div class="max-h-36 overflow-y-auto custom-scroll space-y-1">
              ${allItems.map((x) => `<div class="flex justify-between bg-shell border border-hairline rounded px-2.5 py-1"><span>${x.lbl}</span><button type="button" data-del-uc="${x.id}" class="text-rose-400">Xóa</button></div>`).join('')}
            </div>
          </div>
          <div class="rounded-xl bg-panel border border-hairline p-4 space-y-2.5">
            <h3 class="font-semibold text-amber-300">Thêm Quan hệ (&lt;&lt;include&gt;&gt; / &lt;&lt;extend&gt;&gt; / Association)</h3>
            <form id="uc-add-link" class="space-y-1.5">
              <div class="grid grid-cols-2 gap-1.5">
                <select id="ul-from" class="bg-shell border border-hairline rounded px-2 py-1 text-slate-200">${opts}</select>
                <select id="ul-to" class="bg-shell border border-hairline rounded px-2 py-1 text-slate-200">${opts}</select>
              </div>
              <div class="flex gap-1.5">
                <select id="ul-type" class="flex-1 bg-shell border border-hairline rounded px-2 py-1 text-slate-200">
                  <option value="assoc">Association (Actor — Use Case)</option>
                  <option value="include">&lt;&lt;include&gt;&gt; (Bắt buộc gọi)</option>
                  <option value="extend">&lt;&lt;extend&gt;&gt; (Mở rộng điều kiện)</option>
                </select>
                <button type="submit" class="px-3 py-1 rounded bg-emerald-500 text-slate-950 font-semibold">+ Nối</button>
              </div>
            </form>
            <div class="max-h-36 overflow-y-auto custom-scroll space-y-1">
              ${ucModel.links.map((l) => {
                const a = allItems.find((x) => x.id === l.from)?.lbl || l.from;
                const b = allItems.find((x) => x.id === l.to)?.lbl || l.to;
                return `<div class="flex justify-between gap-2 bg-shell border border-hairline rounded px-2.5 py-1"><span class="truncate">${a} <strong class="text-emerald-300">${l.type}</strong> ${b}</span><button type="button" data-del-ul="${l.id}" class="text-rose-400 shrink-0">Xóa</button></div>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>`;

    domStage.querySelector('#uc-add-item').addEventListener('submit', (e) => {
      e.preventDefault();
      const kind = domStage.querySelector('#uc-kind').value;
      const name = domStage.querySelector('#uc-name').value.trim();
      if (!name) return;
      if (kind === 'uc') ucModel.useCases.push({ id: `u${++seq}`, name });
      else ucModel.actors.push({ id: `a${++seq}`, name, side: kind === 'actor-r' ? 'right' : 'left' });
      rebuild();
    });
    domStage.querySelector('#uc-add-link').addEventListener('submit', (e) => {
      e.preventDefault();
      const from = domStage.querySelector('#ul-from').value, to = domStage.querySelector('#ul-to').value;
      const type = domStage.querySelector('#ul-type').value;
      if (from === to) return ctx.showToast('Chọn 2 thành phần khác nhau');
      ucModel.links.push({ id: `l${++seq}`, from, to, type });
      rebuild();
    });
    domStage.querySelectorAll('[data-del-uc]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.delUc;
      ucModel.actors = ucModel.actors.filter((a) => a.id !== id);
      ucModel.useCases = ucModel.useCases.filter((u) => u.id !== id);
      ucModel.links = ucModel.links.filter((l) => l.from !== id && l.to !== id);
      rebuild();
    }));
    domStage.querySelectorAll('[data-del-ul]').forEach((b) => b.addEventListener('click', () => {
      ucModel.links = ucModel.links.filter((l) => l.id !== b.dataset.delUl); rebuild();
    }));
  }

  function renderClassView() {
    const pos = new Map();
    clsModel.classes.forEach((c, i) => pos.set(c.id, { x: 110 + (i % 3) * 245, y: 80 + Math.floor(i / 3) * 165 }));
    const relSvg = clsModel.rels.map((r) => {
      const a = pos.get(r.from), b = pos.get(r.to);
      if (!a || !b) return '';
      const stroke = r.type === 'inherit' ? '#34d399' : r.type === 'comp' ? '#f59e0b' : '#38bdf8';
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${stroke}" stroke-width="2" marker-end="${r.type === 'inherit' ? 'url(#cls-inh)' : ''}"/>
        <text x="${(a.x + b.x) / 2}" y="${(a.y + b.y) / 2 - 6}" text-anchor="middle" fill="${stroke}" font-size="10" font-family="JetBrains Mono">${r.type === 'inherit' ? 'extends' : r.mult || r.type}</text>`;
    }).join('');
    const boxSvg = clsModel.classes.map((c) => {
      const p = pos.get(c.id);
      return `<g>
        <rect x="${p.x - 95}" y="${p.y - 52}" width="190" height="106" rx="6" fill="#111827" stroke="#38bdf8" stroke-width="1.8"/>
        <rect x="${p.x - 95}" y="${p.y - 52}" width="190" height="24" rx="6" fill="#1e2b3e"/>
        <text x="${p.x}" y="${p.y - 36}" text-anchor="middle" fill="#e0f2fe" font-size="11" font-weight="700">${c.name}</text>
        <line x1="${p.x - 95}" y1="${p.y + 10}" x2="${p.x + 95}" y2="${p.y + 10}" stroke="#334155"/>
        ${c.attrs.slice(0, 2).map((a, i) => `<text x="${p.x - 86}" y="${p.y - 12 + i * 14}" fill="#cbd5e1" font-size="10" font-family="JetBrains Mono">${a.slice(0, 24)}</text>`).join('')}
        ${c.methods.slice(0, 2).map((m, i) => `<text x="${p.x - 86}" y="${p.y + 26 + i * 14}" fill="#a7f3d0" font-size="10" font-family="JetBrains Mono">${m.slice(0, 24)}</text>`).join('')}
      </g>`;
    }).join('');

    const cOpts = clsModel.classes.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
    domStage.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-4 text-xs">
        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-2">
          <h2 class="text-sm font-bold text-slate-100">Sơ đồ Lớp (UML Class Diagram)</h2>
          <svg viewBox="0 0 740 310" class="w-full h-auto bg-stage rounded-lg border border-hairline">
            <defs><marker id="cls-inh" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M 1 1 L 11 6 L 1 11 z" fill="#0d131c" stroke="#34d399" stroke-width="1.5"/></marker></defs>
            ${relSvg}${boxSvg}
          </svg>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form id="cls-add" class="rounded-xl bg-panel border border-hairline p-4 space-y-2">
            <h3 class="font-semibold text-sky-300">Thêm Lớp (Class)</h3>
            <input id="cn-name" placeholder="Tên lớp (vd: SanPham)" class="w-full font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" required />
            <input id="cn-attrs" placeholder="Thuộc tính (phẩy, vd: - maSP: String, - gia: double)" class="w-full font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" />
            <input id="cn-meths" placeholder="Phương thức (phẩy, vd: + capNhatGia(): void)" class="w-full font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" />
            <button type="submit" class="px-3 py-1 rounded bg-sky-500 text-slate-950 font-semibold">+ Thêm Lớp</button>
          </form>
          <form id="cls-rel" class="rounded-xl bg-panel border border-hairline p-4 space-y-2">
            <h3 class="font-semibold text-emerald-300">Thêm Quan hệ giữa Lớp</h3>
            <div class="grid grid-cols-2 gap-1.5">
              <select id="cr-from" class="bg-shell border border-hairline rounded px-2 py-1 text-slate-200">${cOpts}</select>
              <select id="cr-to" class="bg-shell border border-hairline rounded px-2 py-1 text-slate-200">${cOpts}</select>
            </div>
            <div class="grid grid-cols-2 gap-1.5">
              <select id="cr-type" class="bg-shell border border-hairline rounded px-2 py-1 text-slate-200">
                <option value="assoc">Association (Kết hợp)</option>
                <option value="inherit">Inheritance (Kế thừa)</option>
                <option value="comp">Composition (Hợp thành)</option>
              </select>
              <input id="cr-mult" placeholder="Bội số (vd: 1 .. 1..*)" class="font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" />
            </div>
            <button type="submit" class="px-3 py-1 rounded bg-emerald-500 text-slate-950 font-semibold">+ Nối quan hệ</button>
          </form>
        </div>
      </div>`;

    domStage.querySelector('#cls-add').addEventListener('submit', (e) => {
      e.preventDefault();
      clsModel.classes.push({
        id: `c${++seq}`, name: domStage.querySelector('#cn-name').value.trim(),
        attrs: domStage.querySelector('#cn-attrs').value.split(',').map((s) => s.trim()).filter(Boolean),
        methods: domStage.querySelector('#cn-meths').value.split(',').map((s) => s.trim()).filter(Boolean),
      });
      rebuild();
    });
    domStage.querySelector('#cls-rel').addEventListener('submit', (e) => {
      e.preventDefault();
      const from = domStage.querySelector('#cr-from').value, to = domStage.querySelector('#cr-to').value;
      if (from === to) return;
      clsModel.rels.push({ id: `r${++seq}`, from, to, type: domStage.querySelector('#cr-type').value, mult: domStage.querySelector('#cr-mult').value.trim() });
      rebuild();
    });
  }

  function rebuild() {
    renderToolbar();
    ctx.setPseudocode(info.pseudocode);
    if (mode === 'usecase') {
      const steps = ucModel.links.map((l, i) => ({
        line: l.type === 'include' ? 1 : l.type === 'extend' ? 2 : 0,
        text: `Quan hệ #${i + 1} (${l.type.toUpperCase()}): ${l.type === 'include' ? 'Use Case nguồn BẮT BUỘC gọi Use Case đích.' : l.type === 'extend' ? 'Use Case mở rộng chỉ chạy khi thỏa điều kiện tùy chọn.' : 'Actor kích hoạt trực tiếp Use Case.'}`,
        apply: () => renderUseCaseView(i),
      }));
      player.setSteps(steps);
      renderUseCaseView(-1);
      ctx.setStateHtml(`<div class="rounded-lg bg-shell border border-hairline p-3 text-xs space-y-1"><div class="font-semibold text-emerald-300">Thống kê Use Case</div><div>Actors: <strong class="font-mono text-sky-300">${ucModel.actors.length}</strong> · Use Cases: <strong class="font-mono text-emerald-300">${ucModel.useCases.length}</strong> · Quan hệ: <strong class="font-mono text-amber-300">${ucModel.links.length}</strong></div></div>`);
      ctx.setNarration('Tự thêm Actor, Use Case và nối quan hệ <<include>> / <<extend>>. Bấm "Chạy" để duyệt từng quan hệ.', 'Use Case');
    } else {
      player.setSteps([]);
      renderClassView();
      ctx.setStateHtml(`<div class="rounded-lg bg-shell border border-hairline p-3 text-xs space-y-1"><div class="font-semibold text-sky-300">Thống kê Class Diagram</div><div>Lớp: <strong class="font-mono text-sky-300">${clsModel.classes.length}</strong> · Quan hệ: <strong class="font-mono text-emerald-300">${clsModel.rels.length}</strong></div></div>`);
      ctx.setNarration('Thêm Lớp (Thuộc tính, Phương thức) và nối Kế thừa / Kết hợp / Hợp thành.', 'Class');
    }
  }

  rebuild();
  return { destroy() {} };
}
