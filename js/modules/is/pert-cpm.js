/**
 * PERT / CPM (Critical Path Method) Simulator Module:
 * Interactive task editor (ID, Name, Duration or PERT O/M/P, Predecessors),
 * automatic Forward/Backward Pass (ES, EF, LS, LF, Slack), and AON Network SVG with red Critical Path.
 */
import { computeCPM } from '../../core/is-input.js';

const PRESET_TASKS = [
  { id: 'A', name: 'Khảo sát nghiệp vụ', duration: 3, deps: [] },
  { id: 'B', name: 'Phân tích yêu cầu', duration: 4, deps: ['A'] },
  { id: 'C', name: 'Thiết kế CSDL', duration: 5, deps: ['B'] },
  { id: 'D', name: 'Thiết kế Giao diện', duration: 3, deps: ['B'] },
  { id: 'E', name: 'Lập trình API', duration: 6, deps: ['C'] },
  { id: 'F', name: 'Lập trình Web UI', duration: 4, deps: ['D'] },
  { id: 'G', name: 'Kiểm thử tích hợp', duration: 3, deps: ['E', 'F'] },
  { id: 'H', name: 'Triển khai hệ thống', duration: 2, deps: ['G'] },
];

export function mount(ctx) {
  const { domStage, player, data } = ctx;
  const info = data.is.modules['pert-cpm'];

  let tasks = PRESET_TASKS.map((t) => ({ ...t, deps: [...t.deps] }));
  let usePert = false;

  ctx.setTheoryHtml(`
    <h3 class="text-sm font-semibold text-emerald-300">${info.title}</h3>
    <p>${info.summary}</p>
    <ul class="list-disc pl-4 space-y-1 text-slate-300 mt-1.5">
      ${info.keyPoints.map((p) => `<li>${p}</li>`).join('')}
    </ul>`);
  ctx.setPseudocode(info.pseudocode);

  function renderToolbar() {
    ctx.toolbarSlot.innerHTML = `
      <label class="inline-flex items-center gap-1.5 text-xs text-slate-300 px-2.5 py-1 rounded bg-shell border border-hairline cursor-pointer">
        <input id="cpm-pert-chk" type="checkbox" ${usePert ? 'checked' : ''} class="accent-emerald-400" />
        <span>Chế độ PERT 3 điểm (O, M, P → tₑ)</span>
      </label>
      <button type="button" id="cpm-reset-btn" class="px-2.5 py-1 text-xs rounded bg-sky-500/15 text-sky-300 border border-sky-500/35 hover:bg-sky-500/25">Tải mẫu chuẩn</button>`;
    ctx.toolbarSlot.querySelector('#cpm-pert-chk').addEventListener('change', (e) => { usePert = e.target.checked; rebuild(); });
    ctx.toolbarSlot.querySelector('#cpm-reset-btn').addEventListener('click', () => {
      tasks = PRESET_TASKS.map((t) => ({ ...t, deps: [...t.deps] }));
      rebuild();
    });
  }

  function renderAonSvg(cpm, phase = 'all') {
    const maxLayer = Math.max(0, ...cpm.tasks.map((t) => t.layer));
    const cols = Array.from({ length: maxLayer + 1 }, () => []);
    cpm.tasks.forEach((t) => cols[t.layer].push(t));
    const maxRows = Math.max(1, ...cols.map((c) => c.length));
    const w = Math.max(760, (maxLayer + 1) * 168 + 60);
    const h = Math.max(260, maxRows * 112 + 40);
    const pos = new Map();
    cols.forEach((col, ci) => {
      const x = 90 + ci * ((w - 180) / Math.max(1, maxLayer));
      col.forEach((t, ri) => pos.set(t.id, { x, y: ((ri + 1) * h) / (col.length + 1) }));
    });

    const showBack = phase === 'backward' || phase === 'all';
    const showCrit = phase === 'all';

    const edgesSvg = [];
    for (const t of cpm.tasks) {
      const b = pos.get(t.id);
      for (const d of t.deps) {
        const a = pos.get(d);
        if (!a || !b) continue;
        const depTask = cpm.tasks.find((x) => x.id === d);
        const isCritEdge = showCrit && t.critical && depTask?.critical && Math.abs(t.es - depTask.ef) < 0.05;
        edgesSvg.push(`<line x1="${a.x + 62}" y1="${a.y}" x2="${b.x - 66}" y2="${b.y}" stroke="${isCritEdge ? '#fb7185' : '#475569'}" stroke-width="${isCritEdge ? 3 : 1.8}" marker-end="url(#${isCritEdge ? 'cpm-red' : 'cpm-gray'})"/>`);
      }
    }

    const nodesSvg = cpm.tasks.map((t) => {
      const { x, y } = pos.get(t.id);
      const isCrit = showCrit && t.critical;
      const stroke = isCrit ? '#fb7185' : phase === 'forward' ? '#38bdf8' : '#34d399';
      const bg = isCrit ? '#4c0519' : '#111827';
      return `
        <g>
          <rect x="${x - 62}" y="${y - 36}" width="124" height="72" rx="8" fill="${bg}" stroke="${stroke}" stroke-width="${isCrit ? 2.6 : 1.8}"/>
          <line x1="${x - 62}" y1="${y - 14}" x2="${x + 62}" y2="${y - 14}" stroke="${stroke}" stroke-opacity="0.4"/>
          <line x1="${x - 62}" y1="${y + 14}" x2="${x + 62}" y2="${y + 14}" stroke="${stroke}" stroke-opacity="0.4"/>
          <text x="${x - 42}" y="${y - 21}" text-anchor="middle" fill="#7dd3fc" font-size="10" font-family="JetBrains Mono">${t.es}</text>
          <text x="${x}" y="${y - 21}" text-anchor="middle" fill="#fde68a" font-size="10" font-family="JetBrains Mono" font-weight="700">D=${t.duration}</text>
          <text x="${x + 42}" y="${y - 21}" text-anchor="middle" fill="#7dd3fc" font-size="10" font-family="JetBrains Mono">${t.ef}</text>
          <text x="${x}" y="${y + 4}" text-anchor="middle" fill="#f8fafc" font-size="11" font-weight="700">${t.id}: ${t.name.slice(0, 12)}${t.name.length > 12 ? '…' : ''}</text>
          <text x="${x - 42}" y="${y + 28}" text-anchor="middle" fill="${showBack ? '#a7f3d0' : '#475569'}" font-size="10" font-family="JetBrains Mono">${showBack ? t.ls : '—'}</text>
          <text x="${x}" y="${y + 28}" text-anchor="middle" fill="${isCrit ? '#fda4af' : showBack ? '#cbd5e1' : '#475569'}" font-size="10" font-family="JetBrains Mono" font-weight="700">${showBack ? `S=${t.slack}` : '—'}</text>
          <text x="${x + 42}" y="${y + 28}" text-anchor="middle" fill="${showBack ? '#a7f3d0' : '#475569'}" font-size="10" font-family="JetBrains Mono">${showBack ? t.lf : '—'}</text>
        </g>`;
    }).join('');

    return `
      <div class="overflow-x-auto custom-scroll">
        <svg viewBox="0 0 ${w} ${h}" class="w-full min-w-[680px] h-auto bg-stage rounded-lg border border-hairline">
          <defs>
            <marker id="cpm-gray" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b"/></marker>
            <marker id="cpm-red" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#fb7185"/></marker>
          </defs>
          ${edgesSvg.join('')}${nodesSvg}
        </svg>
      </div>`;
  }

  function renderView(phase = 'all') {
    const cpm = computeCPM(tasks);

    domStage.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-4 text-xs">
        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-sm font-bold text-slate-100">Sơ đồ mạng công việc AON — PERT / CPM</h2>
              <p class="text-[11px] text-slate-400">Hàng trên: [ES | D | EF] · Hàng dưới: [LS | Slack | LF]. Đường màu đỏ là Đường găng (Slack = 0).</p>
            </div>
            ${!cpm.error ? `<span class="font-mono px-2.5 py-1 rounded bg-rose-500/15 border border-rose-400/50 text-rose-200 font-bold">Đường găng: ${cpm.criticalPath.join(' → ')} (${cpm.projectDuration} ngày)</span>` : ''}
          </div>
          ${cpm.error ? `<div class="rounded-lg bg-rose-500/15 border border-rose-500/40 p-3 text-rose-200">${cpm.error}</div>` : renderAonSvg(cpm, phase)}
        </div>

        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-3">
          <h3 class="font-semibold text-sky-300">Bảng công việc &amp; Thông số ES, EF, LS, LF, Slack</h3>
          <form id="cpm-add-form" class="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input id="cf-id" placeholder="Mã (I)" class="sm:col-span-1 font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" required />
            <input id="cf-name" placeholder="Tên công việc" class="sm:col-span-4 bg-shell border border-hairline rounded px-2 py-1 text-slate-100" required />
            ${usePert
              ? `<input id="cf-o" type="number" min="1" value="2" placeholder="O" title="Lạc quan (O)" class="sm:col-span-1 font-mono bg-shell border border-hairline rounded px-1.5 py-1 text-slate-100" required />
                 <input id="cf-m" type="number" min="1" value="4" placeholder="M" title="Khả dĩ (M)" class="sm:col-span-1 font-mono bg-shell border border-hairline rounded px-1.5 py-1 text-slate-100" required />
                 <input id="cf-p" type="number" min="1" value="6" placeholder="P" title="Bi quan (P)" class="sm:col-span-1 font-mono bg-shell border border-hairline rounded px-1.5 py-1 text-slate-100" required />`
              : `<input id="cf-d" type="number" min="0.5" step="0.5" value="3" placeholder="Thời gian" class="sm:col-span-3 font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" required />`}
            <input id="cf-deps" placeholder="Tiên quyết (vd: E, F)" class="sm:col-span-2 font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" />
            <button type="submit" class="sm:col-span-2 py-1 rounded bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400">+ Thêm việc</button>
          </form>

          <div class="overflow-x-auto custom-scroll">
            <table class="sim-table text-[11px]">
              <thead><tr><th>Mã</th><th class="text-left">Công việc</th><th>D</th><th>Tiên quyết</th><th>ES</th><th>EF</th><th>LS</th><th>LF</th><th>Slack</th><th>Găng</th><th>Xóa</th></tr></thead>
              <tbody>
                ${(cpm.error ? tasks : cpm.tasks).map((t) => `
                  <tr class="${t.critical ? 'bg-rose-500/15' : ''}">
                    <td class="font-mono font-bold ${t.critical ? 'text-rose-300' : 'text-sky-300'}">${t.id}</td>
                    <td class="text-left text-slate-200">${t.name}</td>
                    <td class="font-mono">${t.duration}</td>
                    <td class="font-mono text-slate-400">${(t.deps || []).join(', ') || '—'}</td>
                    <td class="font-mono text-sky-300">${t.es ?? '—'}</td>
                    <td class="font-mono text-sky-300">${t.ef ?? '—'}</td>
                    <td class="font-mono text-emerald-300">${t.ls ?? '—'}</td>
                    <td class="font-mono text-emerald-300">${t.lf ?? '—'}</td>
                    <td class="font-mono font-bold ${t.critical ? 'text-rose-300' : 'text-slate-300'}">${t.slack ?? '—'}</td>
                    <td>${t.critical ? '<span class="px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 font-bold">GĂNG</span>' : '<span class="text-slate-500">Không</span>'}</td>
                    <td><button type="button" data-del="${t.id}" class="text-rose-400 hover:underline">Xóa</button></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>`;

    domStage.querySelector('#cpm-add-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = domStage.querySelector('#cf-id').value.trim().toUpperCase();
      if (!id || tasks.some((t) => t.id === id)) return ctx.showToast('Mã công việc bị trống hoặc đã tồn tại');
      const name = domStage.querySelector('#cf-name').value.trim();
      let duration = 1;
      if (usePert) {
        const o = Number(domStage.querySelector('#cf-o').value) || 1;
        const m = Number(domStage.querySelector('#cf-m').value) || 1;
        const p = Number(domStage.querySelector('#cf-p').value) || 1;
        duration = Math.round(((o + 4 * m + p) / 6) * 10) / 10;
      } else {
        duration = Math.max(0.5, Number(domStage.querySelector('#cf-d').value) || 1);
      }
      const deps = domStage.querySelector('#cf-deps').value.split(/[\s,;]+/).map((s) => s.trim().toUpperCase()).filter(Boolean);
      tasks.push({ id, name, duration, deps });
      rebuild();
    });

    domStage.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.del;
      tasks = tasks.filter((t) => t.id !== id).map((t) => ({ ...t, deps: t.deps.filter((d) => d !== id) }));
      rebuild();
    }));

    if (!cpm.error) {
      ctx.setStateHtml(`
        <div class="rounded-lg bg-shell border border-rose-500/40 p-3 space-y-1.5 text-xs">
          <div class="font-semibold text-rose-300">Kết quả CPM</div>
          <div>Thời gian hoàn thành tối thiểu: <strong class="font-mono text-emerald-300">${cpm.projectDuration} ngày</strong></div>
          <div>Đường găng (Slack = 0): <strong class="font-mono text-amber-300">${cpm.criticalPath.join(' → ')}</strong></div>
          <div class="text-slate-400">Số công việc không găng (có độ trễ dự phòng): <strong class="font-mono text-sky-300">${cpm.tasks.length - cpm.criticalPath.length}</strong></div>
        </div>`);
    }
  }

  function rebuild() {
    renderToolbar();
    const cpm = computeCPM(tasks);
    if (cpm.error) {
      player.setSteps([]);
      renderView('all');
      ctx.setNarration(cpm.error, 'Lỗi chu trình');
      return;
    }
    const steps = [
      { line: 0, text: `Bước 1 (Forward Pass): Tính ES = max(EF của các công việc tiên quyết) và EF = ES + Duration → Tổng thời gian dự án = ${cpm.projectDuration} ngày.`, apply: () => renderView('forward') },
      { line: 1, text: `Bước 2 (Backward Pass): Tính ngược từ cuối dự án (${cpm.projectDuration} ngày): LF = min(LS của các việc kế tiếp) và LS = LF - Duration.`, apply: () => renderView('backward') },
      { line: 2, text: `Bước 3 (Tính Slack & Đường găng): Slack = LS - ES. Các công việc Slack = 0 tạo thành Đường găng: ${cpm.criticalPath.join(' → ')}.`, apply: () => renderView('all') },
    ];
    player.setSteps(steps);
    renderView('all');
    ctx.setNarration(`Sơ đồ PERT/CPM gồm ${tasks.length} công việc, Đường găng: ${cpm.criticalPath.join(' → ')} (${cpm.projectDuration} ngày).`, `${cpm.projectDuration} ngày`);
  }

  rebuild();
  return { destroy() {} };
}
