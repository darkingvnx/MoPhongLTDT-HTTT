/**
 * Shared Information Systems Engines:
 * 1. Functional Dependency (FD) Parser, Closure X+, Candidate Keys & 1NF -> 3NF Normalizer
 * 2. PERT / CPM Critical Path Method Calculator (ES, EF, LS, LF, Slack, Layers)
 * 3. Custom DFD Semantic Validator (Black Hole, Miracle, Gray Hole, Structural Rules)
 */

export function parseAttributes(str) {
  const cleaned = String(str || '').replace(/^[^\(]*\((.*)\)\s*$/, '$1');
  return [...new Set(cleaned.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean))];
}

export function parseFDs(fdStr) {
  // Split by newlines or semicolons; also split comma-separated FDs if each segment contains '->' or '→'
  const rawChunks = String(fdStr || '').split(/[\r\n;]+/).flatMap((line) => {
    const t = line.trim();
    if (!t) return [];
    const arrowCount = (t.match(/->|→/g) || []).length;
    if (arrowCount > 1) return t.split(/,(?![^,]*$)(?=[^,]*(?:->|→))/).map((s) => s.trim());
    return [t];
  });

  const fds = [];
  for (const chunk of rawChunks) {
    const parts = chunk.split(/->|→/);
    if (parts.length !== 2) continue;
    const lhs = [...new Set(parts[0].split(/[\s,]+/).map((s) => s.trim()).filter(Boolean))];
    const rhs = [...new Set(parts[1].split(/[\s,]+/).map((s) => s.trim()).filter(Boolean))];
    if (lhs.length && rhs.length) fds.push({ lhs, rhs });
  }
  return fds;
}

export function computeClosure(seedAttrs, fds) {
  const res = new Set(seedAttrs);
  const trace = [`Khởi tạo X⁺ = {${[...res].join(', ')}}`];
  let changed = true;
  while (changed) {
    changed = false;
    for (const fd of fds) {
      if (fd.lhs.every((a) => res.has(a))) {
        const added = fd.rhs.filter((b) => !res.has(b));
        if (added.length) {
          added.forEach((b) => res.add(b));
          trace.push(`Áp dụng ${fd.lhs.join(', ')} → ${fd.rhs.join(', ')} ⇒ thêm {${added.join(', ')}} → X⁺ = {${[...res].join(', ')}}`);
          changed = true;
        }
      }
    }
  }
  return { closure: [...res], trace };
}

export function findCandidateKeys(attrs, fds) {
  if (!attrs.length) return [];
  const allLhs = new Set(fds.flatMap((f) => f.lhs));
  const allRhs = new Set(fds.flatMap((f) => f.rhs));
  const mustHave = attrs.filter((a) => !allRhs.has(a));
  const middle = attrs.filter((a) => allLhs.has(a) && allRhs.has(a));

  const isSuper = (cand) => computeClosure(cand, fds).closure.length === attrs.length;
  if (isSuper(mustHave) && mustHave.length > 0) return [mustHave];

  const keys = [];
  const isSupersetOfKey = (cand) => keys.some((k) => k.every((a) => cand.includes(a)));
  const maxExtra = Math.min(middle.length, 6);

  function combine(start, need, picked) {
    if (picked.length === need) {
      const cand = [...mustHave, ...picked];
      if (!isSupersetOfKey(cand) && isSuper(cand)) keys.push(cand);
      return;
    }
    for (let i = start; i <= middle.length - (need - picked.length); i++) {
      picked.push(middle[i]);
      combine(i + 1, need, picked);
      picked.pop();
    }
  }

  for (let size = 1; size <= maxExtra; size++) combine(0, size, []);
  return keys.length ? keys : [attrs];
}

export function analyzeNormalization(attrStr, fdStr) {
  const parsedAttrs = parseAttributes(attrStr);
  const fds = parseFDs(fdStr);
  const attrs = [...new Set([...parsedAttrs, ...fds.flatMap((f) => [...f.lhs, ...f.rhs])])];
  if (!attrs.length) return { error: 'Vui lòng nhập ít nhất 1 thuộc tính.' };

  const keys = findCandidateKeys(attrs, fds);
  const primeSet = new Set(keys.flat());
  const primaryKey = keys[0] || attrs;
  const isSuper = (x) => computeClosure(x, fds).closure.length === attrs.length;

  // Classify violations
  const partialViolations = [];
  const transitiveViolations = [];
  const bcnfViolations = [];

  for (const fd of fds) {
    const nonTrivialRhs = fd.rhs.filter((b) => !fd.lhs.includes(b));
    if (!nonTrivialRhs.length) continue;
    const superLhs = isSuper(fd.lhs);
    if (!superLhs) {
      bcnfViolations.push(`${fd.lhs.join(', ')} → ${nonTrivialRhs.join(', ')}`);
      const nonPrimeRhs = nonTrivialRhs.filter((b) => !primeSet.has(b));
      if (nonPrimeRhs.length) {
        const isPartial = keys.some((k) => fd.lhs.length < k.length && fd.lhs.every((a) => k.includes(a)));
        if (isPartial) partialViolations.push(`${fd.lhs.join(', ')} → ${nonPrimeRhs.join(', ')}`);
        else transitiveViolations.push(`${fd.lhs.join(', ')} → ${nonPrimeRhs.join(', ')}`);
      }
    }
  }

  const currentNF = partialViolations.length ? '1NF' : transitiveViolations.length ? '2NF' : bcnfViolations.length ? '3NF' : 'BCNF';

  // 2NF Decomposition (extract partial dependencies)
  const tables2NF = [];
  const removedIn2NF = new Set();
  for (const fd of fds) {
    const isPartial = fd.lhs.length < primaryKey.length && fd.lhs.every((a) => primaryKey.includes(a));
    if (isPartial) {
      const cl = computeClosure(fd.lhs, fds).closure.filter((a) => !primaryKey.includes(a) || fd.lhs.includes(a));
      cl.forEach((a) => { if (!fd.lhs.includes(a)) removedIn2NF.add(a); });
      tables2NF.push({ name: `R_${fd.lhs.join('')}`, pk: fd.lhs, cols: cl });
    }
  }
  const remain2NF = attrs.filter((a) => !removedIn2NF.has(a));
  tables2NF.unshift({ name: 'R_CHINH', pk: primaryKey, cols: remain2NF });

  // 3NF Synthesis (group canonical FDs by LHS, ensure key preservation)
  const grouped = new Map();
  for (const fd of fds) {
    // Minimize LHS slightly by removing redundant attributes
    let lhs = [...fd.lhs];
    for (const a of [...lhs]) {
      if (lhs.length > 1) {
        const test = lhs.filter((x) => x !== a);
        if (fd.rhs.every((b) => computeClosure(test, fds).closure.includes(b))) lhs = test;
      }
    }
    const key = lhs.slice().sort().join(',');
    if (!grouped.has(key)) grouped.set(key, { pk: lhs, cols: new Set(lhs) });
    fd.rhs.forEach((b) => grouped.get(key).cols.add(b));
  }
  let tables3NF = [...grouped.values()].map((g, i) => ({ name: `R${i + 1}`, pk: g.pk, cols: [...g.cols] }));
  // Remove subsumed tables
  tables3NF = tables3NF.filter((t, i) => !tables3NF.some((o, j) => i !== j && t.cols.every((c) => o.cols.includes(c)) && (o.cols.length > t.cols.length || j < i)));
  const hasKeyTable = tables3NF.some((t) => keys.some((k) => k.every((a) => t.cols.includes(a))));
  if (!hasKeyTable) tables3NF.push({ name: `R_KHOA`, pk: primaryKey, cols: [...primaryKey] });

  return { attrs, fds, keys, primeSet: [...primeSet], currentNF, partialViolations, transitiveViolations, bcnfViolations, tables2NF, tables3NF };
}

export function computeCPM(tasks) {
  const byId = new Map(tasks.map((t) => [t.id, { ...t, deps: (t.deps || []).filter((d) => d && d !== t.id && tasks.some((x) => x.id === d)) }]));
  const adj = new Map(tasks.map((t) => [t.id, []]));
  const inDeg = new Map(tasks.map((t) => [t.id, 0]));
  for (const t of byId.values()) {
    for (const d of t.deps) {
      adj.get(d).push(t.id);
      inDeg.set(t.id, inDeg.get(t.id) + 1);
    }
  }
  const q = [...inDeg.entries()].filter(([, d]) => d === 0).map(([id]) => id);
  const topo = [];
  const layer = new Map(tasks.map((t) => [t.id, 0]));
  while (q.length) {
    const u = q.shift();
    topo.push(u);
    for (const v of adj.get(u)) {
      layer.set(v, Math.max(layer.get(v), layer.get(u) + 1));
      inDeg.set(v, inDeg.get(v) - 1);
      if (inDeg.get(v) === 0) q.push(v);
    }
  }
  if (topo.length < tasks.length) return { error: 'Phát hiện chu trình phụ thuộc giữa các công việc! Vui lòng kiểm tra lại cột Tiên quyết.' };

  const res = new Map();
  // Forward pass
  for (const id of topo) {
    const t = byId.get(id);
    const dur = Math.max(0.5, Number(t.duration) || 1);
    const es = t.deps.length ? Math.max(...t.deps.map((d) => res.get(d).ef)) : 0;
    const ef = Math.round((es + dur) * 10) / 10;
    res.set(id, { ...t, duration: dur, es, ef, ls: 0, lf: 0, slack: 0, critical: false, layer: layer.get(id) });
  }
  const projectDuration = Math.max(0, ...[...res.values()].map((r) => r.ef));

  // Backward pass
  for (const id of [...topo].reverse()) {
    const r = res.get(id);
    const succs = adj.get(id);
    r.lf = succs.length ? Math.min(...succs.map((s) => res.get(s).ls)) : projectDuration;
    r.ls = Math.round((r.lf - r.duration) * 10) / 10;
    r.slack = Math.round((r.ls - r.es) * 10) / 10;
    r.critical = Math.abs(r.slack) < 0.05;
  }

  const ordered = topo.map((id) => res.get(id));
  const criticalPath = ordered.filter((r) => r.critical).map((r) => r.id);
  return { tasks: ordered, projectDuration, criticalPath, adj, error: null };
}

export function validateDFD(nodes, flows) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const inMap = new Map(nodes.map((n) => [n.id, []]));
  const outMap = new Map(nodes.map((n) => [n.id, []]));
  flows.forEach((f) => { inMap.get(f.to)?.push(f); outMap.get(f.from)?.push(f); });

  const errors = [];
  const badNodeIds = new Set();
  const badFlowIds = new Set();

  // Structural flow checks
  for (const f of flows) {
    const a = byId.get(f.from), b = byId.get(f.to);
    if (!a || !b) continue;
    if (a.type === 'entity' && b.type === 'entity') {
      badFlowIds.add(f.id);
      errors.push({ type: 'structural', title: 'Luồng sai: Thực thể → Thực thể', detail: `Luồng "${f.label}" nối trực tiếp ${a.label} → ${b.label} mà không qua Tiến trình nào.` });
    } else if (a.type === 'store' && b.type === 'store') {
      badFlowIds.add(f.id);
      errors.push({ type: 'structural', title: 'Luồng sai: Kho → Kho', detail: `Luồng "${f.label}" nối trực tiếp giữa 2 Kho dữ liệu (${a.label} → ${b.label}) — dữ liệu không tự di chuyển nếu thiếu Tiến trình.` });
    } else if ((a.type === 'entity' && b.type === 'store') || (a.type === 'store' && b.type === 'entity')) {
      badFlowIds.add(f.id);
      errors.push({ type: 'structural', title: 'Luồng sai: Thực thể ↔ Kho dữ liệu', detail: `Luồng "${f.label}" nối trực tiếp ${a.label} ↔ ${b.label} — Thực thể ngoài chỉ được tương tác qua Tiến trình.` });
    }
  }

  const narrowKeyRe = /(mã|ma\b|id\b|số\s*thẻ|keyword|từ khóa)/i;
  const richOutRe = /(báo cáo|bảng điểm|hóa đơn|thống kê|tổng hợp|danh sách|chi tiết|phiếu)/i;

  for (const n of nodes) {
    const ins = inMap.get(n.id) || [];
    const outs = outMap.get(n.id) || [];
    if (n.type === 'process') {
      if (ins.length === 0 && outs.length === 0) {
        badNodeIds.add(n.id);
        errors.push({ type: 'isolated', title: `Tiến trình cô lập: ${n.label}`, detail: `Tiến trình "${n.label}" không có luồng dữ liệu vào hoặc ra nào.` });
      } else if (ins.length > 0 && outs.length === 0) {
        badNodeIds.add(n.id);
        errors.push({ type: 'blackhole', title: `Lỗ đen (Black Hole): ${n.label}`, detail: `Tiến trình "${n.label}" nhận ${ins.length} luồng vào (${ins.map((f) => f.label).join(', ')}) nhưng KHÔNG có luồng nào đi ra!` });
      } else if (ins.length === 0 && outs.length > 0) {
        badNodeIds.add(n.id);
        errors.push({ type: 'miracle', title: `Phép màu (Miracle): ${n.label}`, detail: `Tiến trình "${n.label}" tự sinh ${outs.length} luồng ra (${outs.map((f) => f.label).join(', ')}) mà KHÔNG nhận bất kỳ đầu vào nào!` });
      } else {
        const readsStore = ins.some((f) => byId.get(f.from)?.type === 'store');
        const allNarrowIn = ins.every((f) => narrowKeyRe.test(f.label));
        const hasRichOut = outs.some((f) => richOutRe.test(f.label));
        if (!readsStore && allNarrowIn && hasRichOut) {
          badNodeIds.add(n.id);
          errors.push({ type: 'grayhole', title: `Lỗ xám (Gray Hole): ${n.label}`, detail: `Tiến trình "${n.label}" chỉ nhận dữ liệu mã khóa (${ins.map((f) => f.label).join(', ')}) và không đọc Kho dữ liệu nào, nhưng lại xuất "${outs.map((f) => f.label).join(', ')}"!` });
        }
      }
    } else if (ins.length === 0 && outs.length === 0) {
      badNodeIds.add(n.id);
      errors.push({ type: 'isolated', title: `Thành phần cô lập: ${n.label}`, detail: `"${n.label}" chưa được nối với bất kỳ luồng dữ liệu nào.` });
    }
  }
  return { errors, badNodeIds, badFlowIds, isValid: errors.length === 0 };
}
