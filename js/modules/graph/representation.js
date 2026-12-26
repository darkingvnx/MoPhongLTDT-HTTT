/**
 * Graph Representation Module: Real-time Adjacency Matrix & Adjacency List
 * with bidirectional hover highlighting and step-by-step construction trace.
 */

export function mount(ctx) {
  const { canvas, player, data } = ctx;
  const info = data.graph.modules.representation;

  let activeEdgeHighlight = null;
  let lastEditedKey = null;

  ctx.setTheoryHtml(ctx.renderTheory(info));
  ctx.setPseudocode(info.pseudocode);
  ctx.toolbarSlot.innerHTML = `
    <span class="text-[11px] font-mono text-sky-300 bg-sky-500/10 border border-sky-500/25 px-2 py-1 rounded-md">
      Đồng bộ trực tiếp Ma trận kề &amp; Danh sách kề
    </span>`;

  function buildData(graph) {
    const nodes = graph.nodes;
    const idxMap = new Map(nodes.map((n, i) => [n.id, i]));
    const n = nodes.length;
    const matrix = Array.from({ length: n }, () => Array(n).fill(0));
    const edgeLookup = Array.from({ length: n }, () => Array(n).fill(null));
    const adj = new Map(nodes.map((v) => [v.id, []]));

    for (const e of graph.edges) {
      const i = idxMap.get(e.from);
      const j = idxMap.get(e.to);
      if (i === undefined || j === undefined) continue;
      const val = graph.weighted ? e.weight : 1;
      matrix[i][j] = val;
      edgeLookup[i][j] = e.id;
      adj.get(e.from).push({ to: e.to, weight: val, edgeId: e.id });
      if (!graph.directed) {
        matrix[j][i] = val;
        edgeLookup[j][i] = e.id;
        adj.get(e.to).push({ to: e.from, weight: val, edgeId: e.id });
      }
    }
    return { nodes, idxMap, matrix, edgeLookup, adj };
  }

  function renderPanel(graph, opts = {}) {
    const { nodes, matrix, edgeLookup, adj } = buildData(graph);
    const labelOf = new Map(nodes.map((n) => [n.id, n.label]));
    const hlEdgeId = opts.hlEdgeId ?? activeEdgeHighlight;
    const hlNodeId = opts.hlNodeId ?? null;
    const filledSet = opts.filledEdges || null;

    if (!nodes.length) {
      ctx.setStateHtml('<p class="text-xs text-slate-400">Đồ thị đang trống. Hãy chọn "+ Đỉnh" hoặc nhấn đúp lên Canvas để thêm đỉnh.</p>');
      return;
    }

    const headCells = nodes.map((v) => `<th class="${hlNodeId === v.id ? 'text-amber-300' : ''}">${v.label}</th>`).join('');
    const bodyRows = nodes.map((u, i) => {
      const cells = nodes.map((v, j) => {
        const eid = edgeLookup[i][j];
        const visible = !filledSet || (eid && filledSet.has(eid));
        const val = visible ? matrix[i][j] : 0;
        const isHl = eid && eid === hlEdgeId;
        const isLast = eid && eid === lastEditedKey;
        const cls = isHl ? 'cell-active' : isLast ? 'cell-accepted' : val !== 0 ? 'text-sky-300 font-semibold' : 'text-slate-600';
        return `<td class="font-mono cursor-pointer transition-colors ${cls}" data-u="${u.id}" data-v="${v.id}" data-eid="${eid || ''}">${val}</td>`;
      }).join('');
      return `<tr><th class="${hlNodeId === u.id ? 'text-amber-300' : ''}">${u.label}</th>${cells}</tr>`;
    }).join('');

    const adjRows = nodes.map((u) => {
      const items = (adj.get(u.id) || []).filter((it) => !filledSet || filledSet.has(it.edgeId));
      const chips = items.length
        ? items.map((it) => {
            const isHl = it.edgeId === hlEdgeId;
            const cls = isHl
              ? 'bg-amber-500/25 border-amber-400 text-amber-200'
              : 'bg-elevated border-hairline text-sky-200 hover:border-sky-400';
            const txt = graph.weighted ? `${labelOf.get(it.to)}(${it.weight})` : labelOf.get(it.to);
            return `<span class="px-1.5 py-0.5 rounded border font-mono text-[11px] cursor-pointer ${cls}" data-u="${u.id}" data-v="${it.to}" data-eid="${it.edgeId}">${txt}</span>`;
          }).join('')
        : '<span class="text-[11px] text-slate-600 font-mono">∅</span>';
      const rowHl = hlNodeId === u.id ? 'border-amber-400/60 bg-amber-500/10' : 'border-hairline bg-shell/70';
      return `
        <div class="flex items-center gap-2 px-2 py-1.5 rounded border ${rowHl}">
          <span class="font-mono text-xs font-semibold text-emerald-300 w-7 shrink-0">${u.label} →</span>
          <div class="flex flex-wrap gap-1">${chips}</div>
        </div>`;
    }).join('');

    const degInfo = nodes.map((u) => {
      const outDeg = (adj.get(u.id) || []).length;
      const inDeg = graph.directed ? graph.edges.filter((e) => e.to === u.id).length : outDeg;
      return `<span class="px-1.5 py-0.5 rounded bg-shell border border-hairline font-mono text-[11px] text-slate-300">${u.label}: ${graph.directed ? `in=${inDeg}, out=${outDeg}` : `deg=${outDeg}`}</span>`;
    }).join('');

    ctx.setStateHtml(`
      <div class="space-y-1.5">
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-semibold text-sky-300">Ma trận kề (Adjacency Matrix)</h4>
          <span class="text-[10px] font-mono text-slate-400">${nodes.length}×${nodes.length} · ${graph.directed ? 'Có hướng' : 'Đối xứng'}</span>
        </div>
        <div class="overflow-x-auto custom-scroll rounded-lg border border-hairline">
          <table id="rep-matrix" class="sim-table">
            <thead><tr><th></th>${headCells}</tr></thead>
            <tbody>${bodyRows}</tbody>
          </table>
        </div>
      </div>
      <div class="space-y-1.5">
        <h4 class="text-xs font-semibold text-emerald-300">Danh sách kề (Adjacency List)</h4>
        <div id="rep-adj" class="space-y-1">${adjRows}</div>
      </div>
      <div class="space-y-1.5">
        <h4 class="text-xs font-semibold text-slate-300">Bậc của đỉnh (Vertex Degrees)</h4>
        <div class="flex flex-wrap gap-1">${degInfo}</div>
      </div>`);

    bindPanelHover(graph);
  }

  function bindPanelHover(graph) {
    const targets = document.querySelectorAll('#rep-matrix td[data-eid], #rep-adj span[data-eid]');
    targets.forEach((el) => {
      el.addEventListener('mouseenter', () => {
        const { u, v, eid } = el.dataset;
        canvas.resetVisualStates();
        if (u) canvas.setNodeState(u, 'active');
        if (v && v !== u) canvas.setNodeState(v, 'frontier');
        if (eid) canvas.setEdgeState(eid, 'active');
      });
      el.addEventListener('mouseleave', () => {
        canvas.resetVisualStates();
      });
    });
  }

  function buildSteps(graph) {
    const labelOf = new Map(graph.nodes.map((n) => [n.id, n.label]));
    const filled = new Set();
    const steps = [{
      line: 0,
      text: `Khởi tạo Ma trận kề ${graph.nodes.length}×${graph.nodes.length} toàn 0 và Danh sách kề rỗng cho ${graph.nodes.length} đỉnh.`,
      apply() {
        canvas.resetVisualStates();
        renderPanel(graph, { filledEdges: new Set() });
      },
    }];

    graph.edges.forEach((e, idx) => {
      const prevSet = new Set(filled);
      filled.add(e.id);
      const snapSet = new Set(filled);
      const uLbl = labelOf.get(e.from) || e.from;
      const vLbl = labelOf.get(e.to) || e.to;
      const wVal = graph.weighted ? e.weight : 1;
      steps.push({
        line: graph.directed ? 2 : 5,
        text: `Cạnh ${idx + 1}/${graph.edges.length} (${uLbl} ${graph.directed ? '→' : '—'} ${vLbl}, w=${wVal}): Ghi A[${uLbl}][${vLbl}] = ${wVal}${graph.directed ? '' : ` và đối xứng A[${vLbl}][${uLbl}] = ${wVal}`}.`,
        apply() {
          canvas.resetVisualStates();
          prevSet.forEach((pid) => canvas.setEdgeState(pid, 'accepted'));
          canvas.setNodeState(e.from, 'active');
          canvas.setNodeState(e.to, 'frontier');
          canvas.setEdgeState(e.id, 'active');
          renderPanel(graph, { filledEdges: snapSet, hlEdgeId: e.id });
        },
      });
    });
    return steps;
  }

  function refresh(reason) {
    const g = canvas.getGraph();
    if (reason === 'add-edge' || reason === 'edit-weight') {
      lastEditedKey = g.edges[g.edges.length - 1]?.id || null;
    } else {
      lastEditedKey = null;
    }
    renderPanel(g);
    player.setSteps(buildSteps(g));
    ctx.setNarration(
      `Biểu diễn trực tiếp đồ thị ${g.directed ? 'có hướng' : 'vô hướng'} (${g.nodes.length} đỉnh, ${g.edges.length} cạnh). Di chuột vào ô ma trận hoặc cạnh trên Canvas để đối chiếu.`,
      'Trực tiếp'
    );
  }

  const offChange = canvas.onChange((_g, reason) => refresh(reason));
  const offHover = canvas.onHover((hovered) => {
    if (player.currentIndex >= 0) return;
    const g = canvas.getGraph();
    if (!hovered) {
      activeEdgeHighlight = null;
      renderPanel(g);
    } else if (hovered.type === 'edge') {
      activeEdgeHighlight = hovered.id;
      renderPanel(g, { hlEdgeId: hovered.id });
    } else if (hovered.type === 'node') {
      activeEdgeHighlight = null;
      renderPanel(g, { hlNodeId: hovered.id });
    }
  });

  refresh('init');
  return {
    destroy() {
      offChange();
      offHover();
    },
  };
}
