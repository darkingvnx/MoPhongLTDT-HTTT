/**
 * Interactive Decision Table & Decision Tree Module.
 * Lets users toggle business conditions or click rule columns to trace branches live.
 */

export function mount(ctx) {
  const { domStage, player, data } = ctx;
  const info = data.is.modules['decision-sim'];

  let scenarioKey = 'discount';
  let inputs = [true, true, false];

  ctx.setTheoryHtml(`
    <h3 class="text-sm font-semibold text-emerald-300">${info.title}</h3>
    <p>${info.summary}</p>`);
  ctx.setPseudocode(info.pseudocode);

  function renderToolbar() {
    ctx.toolbarSlot.innerHTML = `
      <div class="inline-flex rounded-md bg-shell p-0.5 border border-hairline">
        <button type="button" data-sc="discount" class="tool-btn ${scenarioKey === 'discount' ? 'active' : ''}">Chiết khấu bán hàng</button>
        <button type="button" data-sc="loan" class="tool-btn ${scenarioKey === 'loan' ? 'active' : ''}">Xét duyệt tín dụng SV</button>
      </div>`;
    ctx.toolbarSlot.querySelectorAll('[data-sc]').forEach((b) => {
      b.addEventListener('click', () => { scenarioKey = b.dataset.sc; rebuild(); });
    });
  }

  function matchedRuleIndex(sc) {
    return sc.rules.findIndex((r) => r.vals.every((v, i) => v === inputs[i]));
  }

  function renderTreeSvg(sc, activeDepth, matchIdx) {
    const [c0, c1, c2] = inputs;
    // Depth highlight: 0=root->c1, 1=c1->c2, 2=c2->leaf, 3=leaf matched
    const p1 = activeDepth >= 0 ? (c0 ? 'T' : 'F') : null;
    const p2 = activeDepth >= 1 ? `${p1}${c1 ? 'T' : 'F'}` : null;
    const p3 = activeDepth >= 2 ? `${p2}${c2 ? 'T' : 'F'}` : null;

    const line = (x1, y1, x2, y2, on, label, lx, ly) => `
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${on ? '#f59e0b' : '#334155'}" stroke-width="${on ? 3 : 1.6}"/>
      <text x="${lx}" y="${ly}" text-anchor="middle" fill="${on ? '#fde68a' : '#64748b'}" font-size="10" font-weight="600">${label}</text>`;

    const leafY = [24, 58, 92, 126, 160, 194, 228, 262];
    const c2Nodes = [
      { key: 'TT', y: 41, top: 0, bot: 1 },
      { key: 'TF', y: 109, top: 2, bot: 3 },
      { key: 'FT', y: 177, top: 4, bot: 5 },
      { key: 'FF', y: 245, top: 6, bot: 7 },
    ];

    const edges = [
      line(100, 143, 210, 75, p1 === 'T', 'Đúng (Y)', 145, 96),
      line(100, 143, 210, 211, p1 === 'F', 'Sai (N)', 145, 192),
      line(270, 75, 360, 41, p2 === 'TT', 'Y', 312, 50),
      line(270, 75, 360, 109, p2 === 'TF', 'N', 312, 102),
      line(270, 211, 360, 177, p2 === 'FT', 'Y', 312, 186),
      line(270, 211, 360, 245, p2 === 'FF', 'N', 312, 238),
      ...c2Nodes.flatMap((n) => [
        line(420, n.y, 515, leafY[n.top], p3 === `${n.key}T`, 'Y', 466, (n.y + leafY[n.top]) / 2 - 4),
        line(420, n.y, 515, leafY[n.bot], p3 === `${n.key}F`, 'N', 466, (n.y + leafY[n.bot]) / 2 + 10),
      ]),
    ].join('');

    const leaves = sc.rules.map((r, i) => {
      const isHit = activeDepth >= 2 && i === matchIdx;
      return `
        <g data-pick-rule="${i}" class="cursor-pointer">
          <rect x="518" y="${leafY[i] - 13}" width="218" height="26" rx="5" fill="${isHit ? '#064e3b' : '#111827'}" stroke="${isHit ? '#34d399' : '#26354a'}" stroke-width="${isHit ? 2 : 1}"/>
          <text x="528" y="${leafY[i] + 4}" fill="${isHit ? '#a7f3d0' : '#94a3b8'}" font-size="10" font-family="JetBrains Mono, monospace" font-weight="${isHit ? 700 : 400}">${r.id}: ${r.action.slice(0, 27)}${r.action.length > 27 ? '…' : ''}</text>
        </g>`;
    }).join('');

    const node = (x, y, txt, on) => `
      <rect x="${x}" y="${y - 16}" width="64" height="32" rx="8" fill="${on ? '#451a03' : '#162030'}" stroke="${on ? '#f59e0b' : '#475569'}" stroke-width="${on ? 2.2 : 1.5}"/>
      <text x="${x + 32}" y="${y + 4}" text-anchor="middle" fill="${on ? '#fef3c7' : '#e2e8f0'}" font-size="11" font-weight="600">${txt}</text>`;

    return `
      <svg viewBox="0 0 750 286" class="w-full h-auto bg-stage rounded-lg border border-hairline">
        ${edges}
        ${node(36, 143, 'C1', activeDepth >= 0)}
        ${node(208, 75, 'C2', p1 === 'T')}
        ${node(208, 211, 'C2', p1 === 'F')}
        ${c2Nodes.map((n) => node(358, n.y, 'C3', p2 === n.key)).join('')}
        ${leaves}
      </svg>`;
  }

  function renderView(activeDepth = 3) {
    const sc = info.scenarios[scenarioKey];
    const mIdx = matchedRuleIndex(sc);
    const matched = sc.rules[mIdx];

    const controlsHtml = sc.conditions.map((c, i) => `
      <label class="flex items-center justify-between gap-3 rounded-lg bg-shell border border-hairline px-3 py-2 cursor-pointer hover:border-sky-400/50">
        <span class="text-xs text-slate-200"><strong class="font-mono text-sky-300">C${i + 1}:</strong> ${c.label}</span>
        <button type="button" data-toggle="${i}" class="px-2.5 py-1 rounded font-mono text-xs font-semibold shrink-0 ${inputs[i] ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-rose-500/15 text-rose-300 border border-rose-500/35'}">
          ${inputs[i] ? 'Đúng (Y)' : 'Sai (N)'}
        </button>
      </label>`).join('');

    const ruleHeaders = sc.rules.map((r, i) => `<th data-pick-rule="${i}" class="cursor-pointer ${i === mIdx && activeDepth >= 2 ? '!bg-emerald-900/60 !text-emerald-200' : 'hover:text-sky-300'}">${r.id}</th>`).join('');
    const condRows = sc.conditions.map((c, ci) => `
      <tr>
        <td class="text-left font-medium text-slate-200 whitespace-nowrap">C${ci + 1}. ${c.label}</td>
        ${sc.rules.map((r, ri) => {
          const hit = ri === mIdx && activeDepth >= ci;
          return `<td data-pick-rule="${ri}" class="font-mono cursor-pointer ${hit ? 'cell-accepted' : r.vals[ci] ? 'text-sky-300' : 'text-slate-500'}">${r.vals[ci] ? 'Y' : 'N'}</td>`;
        }).join('')}
      </tr>`).join('');

    domStage.innerHTML = `
      <div class="max-w-4xl mx-auto space-y-4">
        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-sm font-bold text-slate-100">${sc.name}</h2>
            <span class="text-xs font-mono px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
              Khớp quy tắc ${matched.id}
            </span>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-2">${controlsHtml}</div>
          <div class="rounded-lg bg-emerald-500/10 border border-emerald-500/40 px-3.5 py-2.5 text-xs text-emerald-200">
            <strong>Hành động kết quả (${matched.id}):</strong> ${matched.action}
          </div>
        </div>

        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-2">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-semibold text-sky-300">Bảng quyết định (Decision Table — 2³ = 8 quy tắc)</h3>
            <span class="text-[11px] text-slate-400">Click cột R1–R8 để kiểm thử nhanh</span>
          </div>
          <div class="overflow-x-auto custom-scroll">
            <table class="sim-table">
              <thead><tr><th class="text-left">Điều kiện (Conditions)</th>${ruleHeaders}</tr></thead>
              <tbody>${condRows}</tbody>
            </table>
          </div>
        </div>

        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-2">
          <h3 class="text-xs font-semibold text-amber-300">Cây quyết định (Decision Tree)</h3>
          ${renderTreeSvg(sc, activeDepth, mIdx)}
        </div>
      </div>`;

    domStage.querySelectorAll('[data-toggle]').forEach((b) => {
      b.addEventListener('click', () => {
        const i = Number(b.dataset.toggle);
        inputs[i] = !inputs[i];
        rebuild();
      });
    });
    domStage.querySelectorAll('[data-pick-rule]').forEach((el) => {
      el.addEventListener('click', () => {
        inputs = [...sc.rules[Number(el.dataset.pickRule)].vals];
        rebuild();
      });
    });

    ctx.setStateHtml(`
      <div class="rounded-lg bg-shell border border-hairline p-3 space-y-2 text-xs">
        <div class="font-semibold text-emerald-300">Vector đầu vào hiện tại</div>
        ${sc.conditions.map((c, i) => `<div class="flex justify-between gap-2"><span class="text-slate-400">C${i + 1}:</span><span class="font-mono ${inputs[i] ? 'text-emerald-300' : 'text-rose-300'}">${inputs[i] ? 'Đúng (Y)' : 'Sai (N)'}</span></div>`).join('')}
        <div class="pt-2 border-t border-hairline">
          <div class="text-slate-400">Quy tắc trùng khớp: <strong class="font-mono text-amber-300">${matched.id}</strong></div>
          <div class="text-emerald-200 font-medium mt-1">${matched.action}</div>
        </div>
      </div>`);
  }

  function rebuild() {
    renderToolbar();
    const sc = info.scenarios[scenarioKey];
    const mIdx = matchedRuleIndex(sc);
    const matched = sc.rules[mIdx];
    const steps = [
      { line: 0, text: `Bước 1: Đọc C1 (${sc.conditions[0].label}) = ${inputs[0] ? 'Đúng (Y)' : 'Sai (N)'} → Rẽ nhánh ${inputs[0] ? 'trên' : 'dưới'}.`, apply: () => renderView(0) },
      { line: 1, text: `Bước 2: Kiểm tra C2 (${sc.conditions[1].label}) = ${inputs[1] ? 'Đúng (Y)' : 'Sai (N)'}.`, apply: () => renderView(1) },
      { line: 2, text: `Bước 3: Kiểm tra C3 (${sc.conditions[2].label}) = ${inputs[2] ? 'Đúng (Y)' : 'Sai (N)'} → Chốt cột ${matched.id}.`, apply: () => renderView(2) },
      { line: 3, text: `Kết luận (${matched.id}): ${matched.action}.`, apply: () => renderView(3) },
    ];
    player.setSteps(steps);
    renderView(3);
    ctx.setNarration(`Đầu vào [${inputs.map((v) => (v ? 'Y' : 'N')).join(', ')}] khớp quy tắc ${matched.id}: ${matched.action}. Bấm "Chạy" để xem quá trình duyệt cây.`, matched.id);
  }

  rebuild();
  return { destroy() {} };
}
