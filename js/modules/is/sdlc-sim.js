/**
 * SDLC & Project Schedule Simulator Module:
 * - Interactive Waterfall, Agile/Scrum, Spiral visual models
 * - Custom Project Task Scheduler (Task, Duration, Predecessors) with live Gantt Chart & Critical Path
 */
import { computeCPM } from '../../core/is-input.js';

const DEFAULT_TASKS = [
  { id: 'T1', name: 'Khảo sát & Yêu cầu', duration: 3, deps: [] },
  { id: 'T2', name: 'Thiết kế CSDL (ERD)', duration: 4, deps: ['T1'] },
  { id: 'T3', name: 'Thiết kế UI/UX', duration: 3, deps: ['T1'] },
  { id: 'T4', name: 'Lập trình Backend', duration: 6, deps: ['T2'] },
  { id: 'T5', name: 'Lập trình Frontend', duration: 5, deps: ['T3'] },
  { id: 'T6', name: 'Tích hợp & Kiểm thử', duration: 4, deps: ['T4', 'T5'] },
  { id: 'T7', name: 'Triển khai Production', duration: 2, deps: ['T6'] },
];

export function mount(ctx) {
  const { domStage, player, data } = ctx;
  const info = data.is.modules['sdlc-sim'];

  let modelKey = 'waterfall'; // 'waterfall' | 'agile' | 'spiral' | 'schedule'
  let tasks = DEFAULT_TASKS.map((t) => ({ ...t, deps: [...t.deps] }));

  ctx.setTheoryHtml(`<h3 class="text-sm font-semibold text-emerald-300">${info.title}</h3><p>${info.summary}</p>`);

  function renderToolbar() {
    ctx.toolbarSlot.innerHTML = `
      <div class="inline-flex flex-wrap rounded-md bg-shell p-0.5 border border-hairline">
        <button type="button" data-mdl="waterfall" class="tool-btn ${modelKey === 'waterfall' ? 'active' : ''}">Waterfall</button>
        <button type="button" data-mdl="agile" class="tool-btn ${modelKey === 'agile' ? 'active' : ''}">Agile / Scrum</button>
        <button type="button" data-mdl="spiral" class="tool-btn ${modelKey === 'spiral' ? 'active' : ''}">Spiral</button>
        <button type="button" data-mdl="schedule" class="tool-btn ${modelKey === 'schedule' ? 'active' : ''}">+ Tiến độ &amp; Đường găng (Gantt)</button>
      </div>`;
    ctx.toolbarSlot.querySelectorAll('[data-mdl]').forEach((b) => b.addEventListener('click', () => { modelKey = b.dataset.mdl; rebuild(); }));
  }

  function renderInspector(model, phaseIdx) {
    const phase = model.phases[Math.max(0, phaseIdx)];
    ctx.setStateHtml(`
      <div class="rounded-lg bg-shell border border-emerald-500/30 p-3 space-y-1.5 text-xs">
        <div class="text-emerald-300 font-semibold">${phase.name} (${phase.en})</div>
        <p class="text-slate-300 leading-relaxed">${phase.detail}</p>
        <div class="pt-1 border-t border-hairline"><span class="text-slate-400">Đầu ra:</span><div class="text-amber-300 font-medium mt-0.5">${phase.deliverable}</div></div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-1.5 text-xs">
        <div class="font-semibold text-slate-200">Phù hợp cho:</div>
        <p class="text-slate-300">${model.bestFor}</p>
        <div class="text-emerald-300"><strong>Ưu:</strong> ${model.pros.join('; ')}.</div>
        <div class="text-rose-300"><strong>Nhược:</strong> ${model.cons.join('; ')}.</div>
      </div>`);
  }

  function renderDiagram(model, activeIdx) {
    let visualHtml = '';
    if (modelKey === 'waterfall') {
      visualHtml = `<div class="space-y-2 max-w-2xl mx-auto">${model.phases.map((p, i) => {
        const cls = i === activeIdx ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/60' : i < activeIdx ? 'border-emerald-500/45 bg-emerald-500/10' : 'border-hairline bg-shell';
        return `<button type="button" data-phase="${i}" style="margin-left:${i * 20}px" class="w-[calc(100%-${i * 20}px)] max-w-md text-left rounded-lg border p-3 transition-all hover:border-sky-400 ${cls}">
          <div class="flex items-center justify-between gap-2"><span class="text-xs font-semibold text-slate-100">${p.name}</span><span class="text-[10px] font-mono text-slate-400">${p.en}</span></div>
          <div class="text-[11px] text-slate-400 mt-1">Đầu ra: ${p.deliverable}</div>
        </button>`;
      }).join('')}</div>`;
    } else if (modelKey === 'agile') {
      visualHtml = `<div class="max-w-3xl mx-auto space-y-3"><div class="grid grid-cols-1 sm:grid-cols-5 gap-2.5">${model.phases.map((p, i) => {
        const cls = i === activeIdx ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/60' : i < activeIdx ? 'border-emerald-500/45 bg-emerald-500/10' : 'border-hairline bg-shell';
        return `<button type="button" data-phase="${i}" class="rounded-lg border p-3 text-left transition-all hover:border-sky-400 ${cls}"><div class="text-[10px] font-mono text-sky-300 mb-1">Step ${i + 1}</div><div class="text-xs font-semibold text-slate-100">${p.name}</div><div class="text-[11px] text-slate-400 mt-1">${p.deliverable}</div></button>`;
      }).join('')}</div><div class="rounded-lg bg-shell border border-dashed border-emerald-500/40 px-4 py-2 text-center text-xs text-emerald-300">↺ Lặp Sprint 2–4 tuần: Sau Retrospective quay lại cập nhật Product Backlog.</div></div>`;
    } else {
      visualHtml = `<div class="max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3">${model.phases.map((p, i) => {
        const cls = i === activeIdx ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/60' : i < activeIdx ? 'border-purple-400/45 bg-purple-500/10' : 'border-hairline bg-shell';
        return `<button type="button" data-phase="${i}" class="rounded-xl border p-4 text-left transition-all hover:border-purple-400 ${cls}"><div class="flex justify-between mb-1"><span class="text-xs font-bold text-slate-100">${p.name}</span><span class="text-[10px] font-mono text-purple-300">Q${i + 1}</span></div><p class="text-[11px] text-slate-300">${p.detail}</p><div class="text-[11px] font-mono text-amber-300 mt-1.5">Đầu ra: ${p.deliverable}</div></button>`;
      }).join('')}</div>`;
    }

    domStage.innerHTML = `
      <div class="space-y-4">
        <div class="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div><h2 class="text-base font-bold text-slate-100">${model.name}</h2><p class="text-xs text-slate-400">Click giai đoạn hoặc bấm "Chạy" để xem mô phỏng.</p></div>
          <span class="text-xs font-mono px-2.5 py-1 rounded bg-panel border border-hairline text-emerald-300">${model.phases.length} giai đoạn</span>
        </div>
        <div class="rounded-xl bg-panel border border-hairline p-5">${visualHtml}</div>
      </div>`;
    domStage.querySelectorAll('[data-phase]').forEach((b) => b.addEventListener('click', () => player.goToStep(Number(b.dataset.phase))));
  }

  function renderSchedule(activeTaskIdx = -1) {
    const cpm = computeCPM(tasks);
    const totalDur = cpm.error ? 1 : Math.max(1, cpm.projectDuration);

    const ganttRows = cpm.error
      ? `<div class="rounded-lg bg-rose-500/15 border border-rose-500/40 p-3 text-xs text-rose-200">${cpm.error}</div>`
      : cpm.tasks.map((t, i) => {
          const leftPct = (t.es / totalDur) * 100;
          const widthPct = Math.max(3, (t.duration / totalDur) * 100);
          const isAct = i === activeTaskIdx;
          const barCls = t.critical ? 'bg-rose-500 border-rose-300 text-white' : 'bg-sky-500/80 border-sky-300 text-slate-950';
          return `
            <div class="grid grid-cols-12 items-center gap-2 py-1 border-b border-hairline/60 ${isAct ? 'bg-amber-500/15 rounded px-1' : ''}">
              <div class="col-span-4 text-[11px] truncate"><strong class="font-mono ${t.critical ? 'text-rose-300' : 'text-sky-300'}">${t.id}</strong> ${t.name}</div>
              <div class="col-span-6 h-6 bg-shell rounded relative overflow-hidden border border-hairline/70">
                <div style="left:${leftPct}%;width:${widthPct}%" class="absolute top-0.5 bottom-0.5 rounded border text-[10px] font-mono font-bold flex items-center justify-center ${barCls} ${isAct ? 'ring-2 ring-amber-300' : ''}">${t.es}→${t.ef}</div>
              </div>
              <div class="col-span-2 text-right font-mono text-[11px] ${t.critical ? 'text-rose-300 font-bold' : 'text-slate-400'}">Slack: ${t.slack}</div>
            </div>`;
        }).join('');

    domStage.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-4 text-xs">
        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-sm font-bold text-slate-100">Lập lịch dự án SDLC (Biểu đồ Gantt &amp; Đường găng)</h2>
              <p class="text-[11px] text-slate-400">Thanh đỏ là các công việc trên Đường găng (Slack = 0 — trễ 1 ngày sẽ trễ toàn dự án).</p>
            </div>
            ${!cpm.error ? `<span class="font-mono px-2.5 py-1 rounded bg-rose-500/15 border border-rose-400/40 text-rose-200 font-bold">Tổng thời gian: ${cpm.projectDuration} ngày · Găng: ${cpm.criticalPath.join(' → ')}</span>` : ''}
          </div>
          <div class="space-y-1">${ganttRows}</div>
        </div>

        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-3">
          <h3 class="font-semibold text-sky-300">Nhập &amp; Chỉnh sửa danh sách công việc</h3>
          <form id="sdlc-add-task" class="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input id="st-id" placeholder="Mã (vd: T8)" class="sm:col-span-2 font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" required />
            <input id="st-name" placeholder="Tên công việc" class="sm:col-span-4 bg-shell border border-hairline rounded px-2 py-1 text-slate-100" required />
            <input id="st-dur" type="number" min="1" step="0.5" value="3" placeholder="Ngày" class="sm:col-span-2 font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" required />
            <input id="st-deps" placeholder="Tiên quyết (vd: T4, T5)" class="sm:col-span-2 font-mono bg-shell border border-hairline rounded px-2 py-1 text-slate-100" />
            <button type="submit" class="sm:col-span-2 py-1 rounded bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400">+ Thêm</button>
          </form>
          <div class="overflow-x-auto custom-scroll">
            <table class="sim-table text-[11px]">
              <thead><tr><th>Mã</th><th class="text-left">Công việc</th><th>Ngày</th><th>Tiên quyết</th><th>Xóa</th></tr></thead>
              <tbody>
                ${tasks.map((t) => `<tr><td class="font-mono text-sky-300 font-bold">${t.id}</td><td class="text-left text-slate-200">${t.name}</td><td class="font-mono">${t.duration}</td><td class="font-mono text-slate-400">${t.deps.join(', ') || '—'}</td><td><button type="button" data-del-task="${t.id}" class="text-rose-400 hover:underline">Xóa</button></td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>`;

    domStage.querySelector('#sdlc-add-task').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = domStage.querySelector('#st-id').value.trim().toUpperCase();
      if (!id || tasks.some((t) => t.id === id)) return ctx.showToast('Mã công việc bị trống hoặc trùng');
      const name = domStage.querySelector('#st-name').value.trim();
      const duration = Math.max(0.5, Number(domStage.querySelector('#st-dur').value) || 1);
      const deps = domStage.querySelector('#st-deps').value.split(/[\s,;]+/).map((s) => s.trim().toUpperCase()).filter(Boolean);
      tasks.push({ id, name, duration, deps });
      rebuild();
    });
    domStage.querySelectorAll('[data-del-task]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.delTask;
      tasks = tasks.filter((t) => t.id !== id).map((t) => ({ ...t, deps: t.deps.filter((d) => d !== id) }));
      rebuild();
    }));

    if (!cpm.error) {
      ctx.setStateHtml(`
        <div class="rounded-lg bg-shell border border-rose-500/35 p-3 space-y-1.5 text-xs">
          <div class="font-semibold text-rose-300">Đường găng (Critical Path)</div>
          <div class="font-mono text-amber-200">${cpm.criticalPath.join(' → ')}</div>
          <div class="text-slate-300">Tổng thời lượng dự án: <strong class="font-mono text-emerald-300">${cpm.projectDuration} ngày</strong></div>
        </div>`);
    }
  }

  function rebuild() {
    renderToolbar();
    if (modelKey === 'schedule') {
      const cpm = computeCPM(tasks);
      ctx.setPseudocode(['1. Sắp xếp công việc theo thứ tự tiên quyết (Topo)', '2. Forward Pass: ES = max(EF tiên quyết), EF = ES + D', '3. Backward Pass: LF = min(LS kế tiếp), LS = LF - D', '4. Tính Slack = LS - ES; Slack = 0 ⇒ Đường găng']);
      if (cpm.error) { player.setSteps([]); renderSchedule(-1); return; }
      const steps = cpm.tasks.map((t, i) => ({
        line: t.critical ? 3 : 1,
        text: `Công việc ${t.id} (${t.name}): ES=${t.es}, EF=${t.ef}, LS=${t.ls}, LF=${t.lf}, Slack=${t.slack}${t.critical ? ' ⇒ THUỘC ĐƯỜNG GĂNG!' : ''}.`,
        apply: () => renderSchedule(i),
      }));
      player.setSteps(steps);
      renderSchedule(-1);
      ctx.setNarration(`Lập lịch ${tasks.length} công việc: Tổng ${cpm.projectDuration} ngày, Đường găng ${cpm.criticalPath.join(' → ')}. Bấm "Chạy" để duyệt từng công việc.`, `${cpm.projectDuration} ngày`);
      return;
    }
    const model = info.models[modelKey];
    ctx.setPseudocode(model.phases.map((p) => `${p.name} → ${p.deliverable}`));
    const steps = model.phases.map((p, i) => ({
      line: i, text: `[${model.name}] ${p.name}: ${p.detail} Đầu ra: ${p.deliverable}.`,
      apply() { renderDiagram(model, i); renderInspector(model, i); },
    }));
    player.setSteps(steps);
    renderDiagram(model, -1);
    renderInspector(model, 0);
    ctx.setNarration(`Đang xem ${model.name}. Bấm "Chạy" hoặc chuyển sang tab Tiến độ & Đường găng để tự nhập công việc.`, 'Sẵn sàng');
  }

  rebuild();
  return { destroy() {} };
}
