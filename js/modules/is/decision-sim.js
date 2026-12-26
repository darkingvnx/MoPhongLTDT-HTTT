/**
 * Interactive Decision Table & Decision Tree Module.
 * Supports built-in scenarios plus live customization: add/edit/delete conditions (2–4),
 * edit actions per rule column, and test custom input vectors on both Table and Tree SVG.
 */

function generateRulesForCount(n, prevRules = []) {
  const total = 1 << n;
  return Array.from({ length: total }, (_, idx) => {
    const vals = Array.from({ length: n }, (__, bit) => ((idx >> (n - 1 - bit)) & 1) === 0);
    const old = prevRules[idx];
    return { id: `R${idx + 1}`, vals, action: old?.action || `Hành động cho tổ hợp R${idx + 1}` };
  });
}

export function mount(ctx) {
  const { domStage, player, data } = ctx;
  const info = data.is.modules['decision-sim'];

  const scenarios = {
    discount: structuredClone(info.scenarios.discount),
    loan: structuredClone(info.scenarios.loan),
    custom: {
      name: 'Kịch bản tự tạo (Tùy chỉnh điều kiện & hành động)',
      conditions: [
        { id: 'c1', label: 'Đủ điểm chuyên cần (≥ 80%)' },
        { id: 'c2', label: 'Điểm thi cuối kỳ ≥ 5.0' },
      ],
      rules: [
        { id: 'R1', vals: [true, true], action: 'Đạt môn học (Qua môn)' },
        { id: 'R2', vals: [true, false], action: 'Được đăng ký thi lại' },
        { id: 'R3', vals: [false, true], action: 'Cấm thi — Học lại' },
        { id: 'R4', vals: [false, false], action: 'Học lại toàn bộ môn' },
      ],
    },
  };

  let scenarioKey = 'discount';
  let inputs = [true, true, false];
  let editMode = false;

  ctx.setTheoryHtml(`<h3 class="text-sm font-semibold text-emerald-300">${info.title}</h3><p>${info.summary}</p>`);
  ctx.setPseudocode(info.pseudocode);

  function syncInputs(sc) {
    while (inputs.length < sc.conditions.length) inputs.push(true);
    if (inputs.length > sc.conditions.length) inputs = inputs.slice(0, sc.conditions.length);
  }

  function renderToolbar() {
    ctx.toolbarSlot.innerHTML = `
      <div class="inline-flex flex-wrap rounded-md bg-shell p-0.5 border border-hairline">
        <button type="button" data-sc="discount" class="tool-btn ${scenarioKey === 'discount' ? 'active' : ''}">Chiết khấu</button>
        <button type="button" data-sc="loan" class="tool-btn ${scenarioKey === 'loan' ? 'active' : ''}">Tín dụng SV</button>
        <button type="button" data-sc="custom" class="tool-btn ${scenarioKey === 'custom' ? 'active' : ''}">+ Kịch bản tự tạo</button>
      </div>
      <button type="button" id="dec-edit-btn" class="px-2.5 py-1 text-xs font-semibold rounded border ${editMode ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-sky-500/15 text-sky-300 border-sky-500/35 hover:bg-sky-500/25'}">
        ${editMode ? '✓ Xong chỉnh sửa' : '✎ Sửa Điều kiện / Quy tắc'}
      </button>`;
    ctx.toolbarSlot.querySelectorAll('[data-sc]').forEach((b) => b.addEventListener('click', () => { scenarioKey = b.dataset.sc; rebuild(); }));
    ctx.toolbarSlot.querySelector('#dec-edit-btn').addEventListener('click', () => { editMode = !editMode; rebuild(); });
  }

  function renderDynamicTreeSvg(sc, activeDepth, matchIdx) {
    const k = sc.conditions.length;
    const leafCount = 1 << k;
    const h = Math.max(200, leafCount * 32 + 24);
    const w = 760;
    const leafX = 520;
    const stepX = (leafX - 70) / k;
    const edges = [], nodes = [];

    function drawNode(depth, idxInLevel, pathKey, isOnPath) {
      const span = leafCount / (1 << depth);
      const y = ((idxInLevel * span + span / 2) / leafCount) * (h - 24) + 12;
      const x = 40 + depth * stepX;

      if (depth === k) {
        const rule = sc.rules[idxInLevel];
        const isHit = activeDepth >= k - 1 && idxInLevel === matchIdx;
        nodes.push(`
          <g data-pick-rule="${idxInLevel}" class="cursor-pointer">
            <rect x="${leafX}" y="${y - 12}" width="228" height="24" rx="5" fill="${isHit ? '#064e3b' : '#111827'}" stroke="${isHit ? '#34d399' : '#26354a'}" stroke-width="${isHit ? 2 : 1}"/>
            <text x="${leafX + 8}" y="${y + 4}" fill="${isHit ? '#a7f3d0' : '#94a3b8'}" font-size="10" font-family="JetBrains Mono, monospace" font-weight="${isHit ? 700 : 400}">${rule.id}: ${rule.action.slice(0, 28)}${rule.action.length > 28 ? '…' : ''}</text>
          </g>`);
        return { x: leafX, y };
      }

      const goTrue = isOnPath && activeDepth >= depth && inputs[depth] === true;
      const goFalse = isOnPath && activeDepth >= depth && inputs[depth] === false;
      const topChild = drawNode(depth + 1, idxInLevel * 2, pathKey + 'T', goTrue);
      const botChild = drawNode(depth + 1, idxInLevel * 2 + 1, pathKey + 'F', goFalse);

      edges.push(`<line x1="${x + 26}" y1="${y}" x2="${topChild.x}" y2="${topChild.y}" stroke="${goTrue ? '#f59e0b' : '#334155'}" stroke-width="${goTrue ? 2.8 : 1.5}"/>`);
      edges.push(`<text x="${(x + 26 + topChild.x) / 2}" y="${(y + topChild.y) / 2 - 4}" text-anchor="middle" fill="${goTrue ? '#fde68a' : '#64748b'}" font-size="9" font-weight="600">Y</text>`);
      edges.push(`<line x1="${x + 26}" y1="${y}" x2="${botChild.x}" y2="${botChild.y}" stroke="${goFalse ? '#f59e0b' : '#334155'}" stroke-width="${goFalse ? 2.8 : 1.5}"/>`);
      edges.push(`<text x="${(x + 26 + botChild.x) / 2}" y="${(y + botChild.y) / 2 + 9}" text-anchor="middle" fill="${goFalse ? '#fde68a' : '#64748b'}" font-size="9" font-weight="600">N</text>`);

      const lit = isOnPath && activeDepth >= depth;
      nodes.push(`
        <rect x="${x - 24}" y="${y - 13}" width="50" height="26" rx="7" fill="${lit ? '#451a03' : '#162030'}" stroke="${lit ? '#f59e0b' : '#475569'}" stroke-width="${lit ? 2 : 1.4}"/>
        <text x="${x + 1}" y="${y + 4}" text-anchor="middle" fill="${lit ? '#fef3c7' : '#e2e8f0'}" font-size="10" font-weight="600">C${depth + 1}</text>`);
      return { x: x - 24, y };
    }

    drawNode(0, 0, '', true);
    return `<svg viewBox="0 0 ${w} ${h}" class="w-full h-auto bg-stage rounded-lg border border-hairline">${edges.join('')}${nodes.join('')}</svg>`;
  }

  function renderView(activeDepth) {
    const sc = scenarios[scenarioKey];
    syncInputs(sc);
    const mIdx = Math.max(0, sc.rules.findIndex((r) => r.vals.every((v, i) => v === inputs[i])));
    const matched = sc.rules[mIdx];

    const editorHtml = !editMode ? '' : `
      <div class="rounded-xl bg-panel border border-amber-400/45 p-4 space-y-3 text-xs">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="font-bold text-amber-300">Chỉnh sửa Điều kiện (2–4 điều kiện) &amp; Hành động theo Quy tắc</h3>
          <div class="flex gap-1.5">
            ${sc.conditions.length < 4 ? '<button type="button" id="dec-add-cond" class="px-2.5 py-1 rounded bg-emerald-500 text-slate-950 font-semibold">+ Thêm điều kiện</button>' : ''}
          </div>
        </div>
        <div class="space-y-1.5">
          ${sc.conditions.map((c, i) => `
            <div class="flex items-center gap-2">
              <span class="font-mono text-sky-300 w-7">C${i + 1}:</span>
              <input data-edit-cond="${i}" value="${c.label}" class="flex-1 bg-shell border border-hairline rounded px-2 py-1 text-slate-100" />
              ${sc.conditions.length > 2 ? `<button type="button" data-del-cond="${i}" class="px-2 py-1 rounded bg-rose-500/15 text-rose-300 border border-rose-500/35">Xóa</button>` : ''}
            </div>`).join('')}
        </div>
        <div class="border-t border-hairline pt-2.5">
          <div class="font-semibold text-sky-300 mb-1.5">Hành động (Actions) cho từng cột quy tắc (${sc.rules.length} quy tắc):</div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto custom-scroll">
            ${sc.rules.map((r, ri) => `
              <div class="flex items-center gap-1.5 bg-shell border border-hairline rounded px-2 py-1">
                <span class="font-mono text-amber-300 shrink-0">${r.id} [${r.vals.map((v) => (v ? 'Y' : 'N')).join('')}]</span>
                <input data-edit-act="${ri}" value="${r.action}" class="flex-1 bg-panel border border-hairline rounded px-1.5 py-0.5 text-slate-100" />
              </div>`).join('')}
          </div>
        </div>
      </div>`;

    const controlsHtml = sc.conditions.map((c, i) => `
      <div class="flex items-center justify-between gap-2 rounded-lg bg-shell border border-hairline px-3 py-2">
        <span class="text-xs text-slate-200"><strong class="font-mono text-sky-300">C${i + 1}:</strong> ${c.label}</span>
        <button type="button" data-toggle="${i}" class="px-2.5 py-1 rounded font-mono text-xs font-semibold shrink-0 ${inputs[i] ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-rose-500/15 text-rose-300 border border-rose-500/35'}">
          ${inputs[i] ? 'Đúng (Y)' : 'Sai (N)'}
        </button>
      </div>`).join('');

    const ruleHeaders = sc.rules.map((r, i) => `<th data-pick-rule="${i}" class="cursor-pointer ${i === mIdx && activeDepth >= sc.conditions.length - 1 ? '!bg-emerald-900/60 !text-emerald-200' : 'hover:text-sky-300'}">${r.id}</th>`).join('');
    const condRows = sc.conditions.map((c, ci) => `
      <tr>
        <td class="text-left font-medium text-slate-200 whitespace-nowrap">C${ci + 1}. ${c.label}</td>
        ${sc.rules.map((r, ri) => `<td data-pick-rule="${ri}" class="font-mono cursor-pointer ${ri === mIdx && activeDepth >= ci ? 'cell-accepted' : r.vals[ci] ? 'text-sky-300' : 'text-slate-500'}">${r.vals[ci] ? 'Y' : 'N'}</td>`).join('')}
      </tr>`).join('');

    domStage.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-4">
        ${editorHtml}
        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-sm font-bold text-slate-100">${sc.name}</h2>
            <span class="text-xs font-mono px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">Khớp ${matched.id}</span>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2">${controlsHtml}</div>
          <div class="rounded-lg bg-emerald-500/10 border border-emerald-500/40 px-3.5 py-2.5 text-xs text-emerald-200">
            <strong>Hành động kết quả (${matched.id}):</strong> ${matched.action}
          </div>
        </div>

        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-2">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-semibold text-sky-300">Bảng quyết định (2^${sc.conditions.length} = ${sc.rules.length} quy tắc)</h3>
            <span class="text-[11px] text-slate-400">Click cột R1–R${sc.rules.length} để kiểm thử nhanh</span>
          </div>
          <div class="overflow-x-auto custom-scroll">
            <table class="sim-table"><thead><tr><th class="text-left">Điều kiện</th>${ruleHeaders}</tr></thead><tbody>${condRows}</tbody></table>
          </div>
        </div>

        <div class="rounded-xl bg-panel border border-hairline p-4 space-y-2">
          <h3 class="text-xs font-semibold text-amber-300">Cây quyết định (Decision Tree)</h3>
          ${renderDynamicTreeSvg(sc, activeDepth, mIdx)}
        </div>
      </div>`;

    domStage.querySelectorAll('[data-toggle]').forEach((b) => b.addEventListener('click', () => { inputs[Number(b.dataset.toggle)] = !inputs[Number(b.dataset.toggle)]; rebuild(); }));
    domStage.querySelectorAll('[data-pick-rule]').forEach((el) => el.addEventListener('click', () => { inputs = [...sc.rules[Number(el.dataset.pickRule)].vals]; rebuild(); }));
    domStage.querySelector('#dec-add-cond')?.addEventListener('click', () => {
      if (sc.conditions.length >= 4) return;
      sc.conditions.push({ id: `c${sc.conditions.length + 1}`, label: `Điều kiện mới C${sc.conditions.length + 1}` });
      sc.rules = generateRulesForCount(sc.conditions.length, sc.rules);
      rebuild();
    });
    domStage.querySelectorAll('[data-del-cond]').forEach((b) => b.addEventListener('click', () => {
      if (sc.conditions.length <= 2) return;
      sc.conditions.splice(Number(b.dataset.delCond), 1);
      sc.rules = generateRulesForCount(sc.conditions.length, sc.rules);
      rebuild();
    }));
    domStage.querySelectorAll('[data-edit-cond]').forEach((inp) => inp.addEventListener('change', (e) => {
      sc.conditions[Number(inp.dataset.editCond)].label = e.target.value.trim() || 'Điều kiện';
      rebuild();
    }));
    domStage.querySelectorAll('[data-edit-act]').forEach((inp) => inp.addEventListener('change', (e) => {
      sc.rules[Number(inp.dataset.editAct)].action = e.target.value.trim() || 'Hành động';
      rebuild();
    }));

    ctx.setStateHtml(`
      <div class="rounded-lg bg-shell border border-hairline p-3 space-y-2 text-xs">
        <div class="font-semibold text-emerald-300">Vector đầu vào kiểm thử</div>
        ${sc.conditions.map((c, i) => `<div class="flex justify-between gap-2"><span class="text-slate-400">C${i + 1}:</span><span class="font-mono ${inputs[i] ? 'text-emerald-300' : 'text-rose-300'}">${inputs[i] ? 'Đúng (Y)' : 'Sai (N)'}</span></div>`).join('')}
        <div class="pt-2 border-t border-hairline">
          <div class="text-slate-400">Quy tắc khớp: <strong class="font-mono text-amber-300">${matched.id}</strong></div>
          <div class="text-emerald-200 font-medium mt-1">${matched.action}</div>
        </div>
      </div>`);
  }

  function rebuild() {
    renderToolbar();
    const sc = scenarios[scenarioKey];
    syncInputs(sc);
    const mIdx = Math.max(0, sc.rules.findIndex((r) => r.vals.every((v, i) => v === inputs[i])));
    const matched = sc.rules[mIdx];
    const steps = sc.conditions.map((c, i) => ({
      line: Math.min(2, i),
      text: `Bước ${i + 1}: Kiểm tra C${i + 1} (${c.label}) = ${inputs[i] ? 'Đúng (Y)' : 'Sai (N)'}.`,
      apply: () => renderView(i),
    }));
    steps.push({ line: 3, text: `Kết luận (${matched.id}): ${matched.action}.`, apply: () => renderView(sc.conditions.length) });
    player.setSteps(steps);
    renderView(sc.conditions.length);
    ctx.setNarration(`Đầu vào [${inputs.map((v) => (v ? 'Y' : 'N')).join(', ')}] khớp ${matched.id}: ${matched.action}. Bấm "Sửa Điều kiện / Quy tắc" để tùy chỉnh.`, matched.id);
  }

  rebuild();
  return { destroy() {} };
}
