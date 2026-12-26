/**
 * SDLC Simulator Module: Interactive visual comparison of Waterfall, Agile/Scrum, and Spiral.
 * Supports step-by-step phase traversal, clickable phase inspection, deliverables, and pros/cons.
 */

export function mount(ctx) {
  const { domStage, player, data } = ctx;
  const info = data.is.modules['sdlc-sim'];

  let modelKey = 'waterfall';

  ctx.setTheoryHtml(`
    <h3 class="text-sm font-semibold text-emerald-300">${info.title}</h3>
    <p>${info.summary}</p>`);

  function renderToolbar() {
    ctx.toolbarSlot.innerHTML = `
      <div class="inline-flex rounded-md bg-shell p-0.5 border border-hairline">
        <button type="button" data-mdl="waterfall" class="tool-btn ${modelKey === 'waterfall' ? 'active' : ''}">Waterfall (Thác nước)</button>
        <button type="button" data-mdl="agile" class="tool-btn ${modelKey === 'agile' ? 'active' : ''}">Agile / Scrum</button>
        <button type="button" data-mdl="spiral" class="tool-btn ${modelKey === 'spiral' ? 'active' : ''}">Spiral (Xoắn ốc)</button>
      </div>`;
    ctx.toolbarSlot.querySelectorAll('[data-mdl]').forEach((btn) => {
      btn.addEventListener('click', () => { modelKey = btn.dataset.mdl; rebuild(); });
    });
  }

  function renderInspector(model, phaseIdx) {
    const phase = model.phases[Math.max(0, phaseIdx)];
    ctx.setStateHtml(`
      <div class="rounded-lg bg-shell border border-emerald-500/30 p-3 space-y-1.5 text-xs">
        <div class="text-emerald-300 font-semibold">${phase.name} (${phase.en})</div>
        <p class="text-slate-300 leading-relaxed">${phase.detail}</p>
        <div class="pt-1 border-t border-hairline">
          <span class="text-slate-400">Sản phẩm đầu ra (Deliverable):</span>
          <div class="text-amber-300 font-medium mt-0.5">${phase.deliverable}</div>
        </div>
      </div>
      <div class="rounded-lg bg-shell border border-hairline p-2.5 space-y-2 text-xs">
        <div class="font-semibold text-slate-200">Phù hợp nhất cho:</div>
        <p class="text-slate-300">${model.bestFor}</p>
        <div class="grid grid-cols-1 gap-1.5 pt-1">
          <div class="text-emerald-300"><strong>Ưu điểm:</strong> ${model.pros.join('; ')}.</div>
          <div class="text-rose-300"><strong>Nhược điểm:</strong> ${model.cons.join('; ')}.</div>
        </div>
      </div>`);
  }

  function renderDiagram(model, activeIdx) {
    let visualHtml = '';

    if (modelKey === 'waterfall') {
      visualHtml = `<div class="space-y-2 max-w-2xl mx-auto">
        ${model.phases.map((p, i) => {
          const isAct = i === activeIdx;
          const isDone = i < activeIdx;
          const cls = isAct ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/60' : isDone ? 'border-emerald-500/45 bg-emerald-500/10' : 'border-hairline bg-shell';
          return `
            <button type="button" data-phase="${i}" style="margin-left:${i * 22}px" class="w-[calc(100%-${i * 22}px)] max-w-md text-left rounded-lg border p-3 transition-all hover:border-sky-400 ${cls}">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-slate-100">${p.name}</span>
                <span class="text-[10px] font-mono ${isAct ? 'text-amber-300' : isDone ? 'text-emerald-300' : 'text-slate-500'}">${isAct ? 'Đang chạy' : isDone ? 'Hoàn tất' : p.en}</span>
              </div>
              <div class="text-[11px] text-slate-400 mt-1">Đầu ra: ${p.deliverable}</div>
            </button>`;
        }).join('')}
      </div>`;
    } else if (modelKey === 'agile') {
      visualHtml = `
        <div class="max-w-3xl mx-auto space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            ${model.phases.map((p, i) => {
              const isAct = i === activeIdx;
              const isDone = i < activeIdx;
              const cls = isAct ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/60' : isDone ? 'border-emerald-500/45 bg-emerald-500/10' : 'border-hairline bg-shell';
              return `
                <button type="button" data-phase="${i}" class="rounded-lg border p-3 text-left transition-all hover:border-sky-400 ${cls}">
                  <div class="text-[10px] font-mono text-sky-300 mb-1">Sprint Step ${i + 1}</div>
                  <div class="text-xs font-semibold text-slate-100">${p.name}</div>
                  <div class="text-[11px] text-slate-400 mt-1.5">${p.deliverable}</div>
                </button>`;
            }).join('')}
          </div>
          <div class="rounded-lg bg-shell/80 border border-dashed border-emerald-500/40 px-4 py-2.5 text-center text-xs text-emerald-300">
            ↺ Vòng lặp phản hồi liên tục (Iterative Sprint 2–4 tuần): Sau Sprint Retrospective quay lại cập nhật Product Backlog cho vòng mới.
          </div>
        </div>`;
    } else {
      visualHtml = `
        <div class="max-w-3xl mx-auto">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${model.phases.map((p, i) => {
              const isAct = i === activeIdx;
              const isDone = i < activeIdx;
              const cls = isAct ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/60' : isDone ? 'border-purple-400/45 bg-purple-500/10' : 'border-hairline bg-shell';
              return `
                <button type="button" data-phase="${i}" class="rounded-xl border p-4 text-left transition-all hover:border-purple-400 ${cls}">
                  <div class="flex items-center justify-between mb-1">
                    <span class="text-xs font-bold text-slate-100">${p.name}</span>
                    <span class="text-[10px] font-mono text-purple-300">Q${i + 1}</span>
                  </div>
                  <p class="text-[11px] text-slate-300 leading-relaxed">${p.detail}</p>
                  <div class="text-[11px] font-mono text-amber-300 mt-2">Đầu ra: ${p.deliverable}</div>
                </button>`;
            }).join('')}
          </div>
          <div class="mt-3 text-center text-xs text-purple-300">
            🌀 Mỗi vòng xoắn mở rộng bán kính = chi phí tích lũy tăng dần và độ hoàn thiện sản phẩm tăng cao, luôn đánh giá rủi ro trước khi code.
          </div>
        </div>`;
    }

    domStage.innerHTML = `
      <div class="space-y-5">
        <div class="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-bold text-slate-100">${model.name}</h2>
            <p class="text-xs text-slate-400">Click trực tiếp vào từng giai đoạn hoặc bấm "Chạy" bên dưới để mô phỏng quy trình.</p>
          </div>
          <span class="text-xs font-mono px-2.5 py-1 rounded bg-panel border border-hairline text-emerald-300">
            ${model.phases.length} giai đoạn
          </span>
        </div>

        <div class="rounded-xl bg-panel border border-hairline p-5">${visualHtml}</div>

        <div class="max-w-3xl mx-auto rounded-xl bg-panel border border-hairline p-4">
          <h3 class="text-xs font-semibold text-sky-300 mb-2">Bảng so sánh nhanh 3 mô hình SDLC</h3>
          <div class="overflow-x-auto custom-scroll">
            <table class="sim-table">
              <thead><tr><th>Tiêu chí</th><th>Waterfall</th><th>Agile / Scrum</th><th>Spiral</th></tr></thead>
              <tbody>
                <tr><td class="text-left font-medium text-slate-200">Thay đổi yêu cầu</td><td>Rất khó</td><td class="text-emerald-300">Rất linh hoạt</td><td>Linh hoạt theo vòng</td></tr>
                <tr><td class="text-left font-medium text-slate-200">Quản trị rủi ro</td><td>Thấp</td><td>Trung bình</td><td class="text-purple-300">Cao nhất</td></tr>
                <tr><td class="text-left font-medium text-slate-200">Bàn giao sản phẩm</td><td>Cuối dự án</td><td class="text-emerald-300">Mỗi Sprint (2–4 tuần)</td><td>Cuối mỗi vòng xoắn</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>`;

    domStage.querySelectorAll('[data-phase]').forEach((btn) => {
      btn.addEventListener('click', () => player.goToStep(Number(btn.dataset.phase)));
    });
  }

  function rebuild() {
    renderToolbar();
    const model = info.models[modelKey];
    ctx.setPseudocode(model.phases.map((p) => `${p.name} → ${p.deliverable}`));
    const steps = model.phases.map((p, i) => ({
      line: i,
      text: `[${model.name}] ${p.name}: ${p.detail} Sản phẩm đầu ra: ${p.deliverable}.`,
      apply() {
        renderDiagram(model, i);
        renderInspector(model, i);
      },
    }));
    player.setSteps(steps);
    renderDiagram(model, -1);
    renderInspector(model, 0);
    ctx.setNarration(`Đang xem ${model.name}. Bấm "Chạy" hoặc click từng giai đoạn để đối chiếu sản phẩm đầu ra.`, 'Sẵn sàng');
  }

  rebuild();
  return { destroy() {} };
}
