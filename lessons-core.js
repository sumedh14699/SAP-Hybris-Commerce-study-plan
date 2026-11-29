/* Lesson helpers: diagrams (inline SVG, theme aware), code blocks, callouts, tables */
window.LS = window.LS || {};
(function () {
  const E = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const wrap = (s, n) => { const w = String(s).split(" ").flatMap(x => x.length <= n ? [x] : x.split(/(?<=[.\/_-])/).flatMap(p => p.length <= n ? [p] : p.match(new RegExp(".{1," + n + "}", "g")))).reduce((a, p) => { const last = a[a.length - 1]; if (last && /[.\/_-]$/.test(last) && (last + p).length <= n) a[a.length - 1] = last + p; else a.push(p); return a }, []), l = []; let c = ""; w.forEach(x => { if (c && (c + " " + x).length > n) { l.push(c); c = x } else c = c ? c + " " + x : x }); if (c) l.push(c); return l };
  const DEFS = '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ahp"/></marker></defs>';
  const svg = (w, h, body, cap) => '<figure class="fig"><svg class="dg" viewBox="0 0 ' + w + ' ' + h + '" style="max-width:' + w + 'px" role="img">' + DEFS + body + '</svg>' + (cap ? '<figcaption>' + E(cap) + '</figcaption>' : '') + '</figure>';
  const txt = (x, y, lines, cls, lh, anchor) => { lh = lh || 15; const y0 = y - (lines.length - 1) * lh / 2; return lines.map((l, i) => '<text x="' + x + '" y="' + (y0 + i * lh + 4.5) + '" text-anchor="' + (anchor || "middle") + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + E(l) + '</text>').join("") };
  const arrow = (x1, y1, x2, y2, dash) => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" marker-end="url(#ah)"' + (dash ? ' stroke-dasharray="5 4"' : '') + '/>';

  const L = window.L = {
    esc: E,
    code(s) { return '<pre class="code"><code>' + E(String(s).replace(/^\n/, "").replace(/\s+$/, "")) + '</code></pre>' },
    info: t => '<div class="co info"><b>Note.</b> ' + t + '</div>',
    tip: t => '<div class="co tip"><b>Tip.</b> ' + t + '</div>',
    warn: t => '<div class="co warn"><b>Watch out.</b> ' + t + '</div>',
    iv: t => '<div class="co iv"><b>Interview angle.</b> ' + t + '</div>',
    plain: t => '<div class="co plain"><b>In plain words.</b> ' + t + '</div>',
    ex: (title, body) => '<div class="ex"><div class="ext">Worked example · ' + title + '</div>' + body + '</div>',
    deep: t => '<h4 class="deep">🏛 ' + t + '</h4>',
    src: a => '<p class="srcs">Sources: ' + a.map(([t, u]) => '<a href="' + u + '" target="_blank" rel="noopener">' + t + '</a>').join(" · ") + '</p>',
    table(head, rows) { return '<div class="tbl"><table><thead><tr>' + head.map(h => '<th>' + h + '</th>').join("") + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join("") + '</tr>').join("") + '</tbody></table></div>' },
    ul: a => '<ul>' + a.map(x => '<li>' + x + '</li>').join("") + '</ul>',
    ol: a => '<ol>' + a.map(x => '<li>' + x + '</li>').join("") + '</ol>',

    /* left-to-right boxes with arrows, snaking onto further rows */
    flow(labels, per, cap) {
      per = per || 4; const W = 150, H = 56, G = 38, n = labels.length, cols = Math.min(per, n), rows = Math.ceil(n / per);
      const w = cols * W + (cols - 1) * G + 20, h = rows * H + (rows - 1) * G + 20;
      const pos = i => { const r = Math.floor(i / per); let c = i % per; if (r % 2) c = per - 1 - c; return { x: 10 + c * (W + G), y: 10 + r * (H + G) } };
      let s = ""; labels.forEach((t, i) => { const p = pos(i); s += '<rect class="b" x="' + p.x + '" y="' + p.y + '" width="' + W + '" height="' + H + '" rx="9"/>' + txt(p.x + W / 2, p.y + H / 2, wrap(t, 19).slice(0, 3), "", 14) });
      for (let i = 0; i < n - 1; i++) { const a = pos(i), b = pos(i + 1); if (a.y === b.y) { s += b.x > a.x ? arrow(a.x + W + 2, a.y + H / 2, b.x - 3, b.y + H / 2) : arrow(a.x - 2, a.y + H / 2, b.x + W + 3, b.y + H / 2) } else s += arrow(a.x + W / 2, a.y + H + 2, b.x + W / 2, b.y - 3) }
      return svg(w, h, s, cap);
    },
    /* layered stack: rows "Title|description" */
    stack(rows, cap) {
      const W = 680, H = 42, G = 6, h = rows.length * (H + G) + 10; let s = "";
      rows.forEach((r, i) => { const [a, b] = r.split("|"), y = 6 + i * (H + G); s += '<rect class="' + (i % 2 ? "b2" : "b") + '" x="6" y="' + y + '" width="' + (W - 12) + '" height="' + H + '" rx="8"/><text x="20" y="' + (y + H / 2 + 4.5) + '" class="tb2">' + E(a) + '</text>' + (b ? '<text x="' + (W - 20) + '" y="' + (y + H / 2 + 4.5) + '" text-anchor="end" class="dm">' + E(b) + '</text>' : '') });
      return svg(W, h, s, cap);
    },
    /* sequence diagram. msgs: [fromIdx,toIdx,label,dashed] */
    seq(actors, msgs, cap) {
      const S = Math.max(130, Math.min(170, Math.floor(900 / actors.length))), w = actors.length * S + 10, top = 38, R = 34, h = top + msgs.length * R + 30; let s = "";
      actors.forEach((a, i) => { const x = 5 + S * i + S / 2; s += '<rect class="b" x="' + (x - S / 2 + 8) + '" y="4" width="' + (S - 16) + '" height="28" rx="7"/>' + txt(x, 18, [a], "tb2") + '<line x1="' + x + '" y1="34" x2="' + x + '" y2="' + (h - 6) + '" stroke-dasharray="3 4" class="lf"/>' });
      msgs.forEach((m, i) => { const y = top + 22 + i * R, x1 = 5 + S * m[0] + S / 2, x2 = 5 + S * m[1] + S / 2, d = x2 > x1 ? 1 : -1; s += arrow(x1 + 3 * d, y, x2 - 4 * d, y, m[3]) + '<text x="' + ((x1 + x2) / 2) + '" y="' + (y - 6) + '" text-anchor="middle" class="sq">' + E(m[2]) + '</text>' });
      return svg(w, h, s, cap);
    },
    /* array cells; hi = highlighted indices; ptr = {index:'label'} shown below */
    arr(vals, hi, ptr, cap) {
      hi = hi || []; ptr = ptr || {}; const W = 46, H = 40, w = vals.length * W + 20, h = 90; let s = "";
      vals.forEach((v, i) => { const x = 10 + i * W; s += '<rect class="' + (hi.includes(i) ? "hl" : "b") + '" x="' + x + '" y="10" width="' + W + '" height="' + H + '"/>' + txt(x + W / 2, 30, [String(v)]) + '<text x="' + (x + W / 2) + '" y="64" text-anchor="middle" class="dm">' + i + '</text>' + (ptr[i] ? '<text x="' + (x + W / 2) + '" y="80" text-anchor="middle" class="ptr">' + E(ptr[i]) + '</text>' : '') });
      return svg(w, h, s, cap);
    },
    /* linked list; opts {doubly:true} */
    list(vals, opts, cap) {
      opts = opts || {}; const W = 56, H = 36, G = 34, w = (vals.length + 1) * (W + G) + 10, h = 60; let s = "";
      vals.forEach((v, i) => { const x = 8 + i * (W + G); s += '<rect class="b" x="' + x + '" y="12" width="' + W + '" height="' + H + '" rx="6"/>' + txt(x + W / 2, 30, [String(v)]) + (i < vals.length - 1 || true ? arrow(x + W + 1, opts.doubly ? 24 : 30, x + W + G - 3, opts.doubly ? 24 : 30) : '') + (opts.doubly && i < vals.length ? arrow(x + W + G - 1, 38, x + W + 3, 38) : '') });
      const x = 8 + vals.length * (W + G); s += txt(x + 10, 30, ["null"], "dm");
      return svg(w, h, s, cap);
    },
    /* binary tree from nested {v,l,r}; hi = array of values to highlight */
    T: (v, l, r) => ({ v, l, r }),
    tree(t, hi, cap) {
      hi = hi || []; let cnt = 0, maxd = 0; const nodes = [], edges = [];
      const walk = (n, d, p) => { if (!n) return; walk(n.l, d + 1, n); n.x = cnt++; n.y = d; maxd = Math.max(maxd, d); nodes.push(n); if (p) edges.push([p, n]); walk(n.r, d + 1, n) };
      const set = (n, p) => { if (!n) return; set(n.l, n); set(n.r, n); if (p) edges.push([p, n]) };
      walk(t, 0, null); edges.length = 0; set(t, null);
      const X = 46, Y = 56, w = cnt * X + 20, h = (maxd + 1) * Y + 14; let s = "";
      edges.forEach(([a, b]) => { s += '<line x1="' + (18 + a.x * X) + '" y1="' + (22 + a.y * Y) + '" x2="' + (18 + b.x * X) + '" y2="' + (22 + b.y * Y) + '" class="ln"/>' });
      nodes.forEach(n => { s += '<circle class="' + (hi.includes(n.v) ? "hlc" : "bc") + '" cx="' + (18 + n.x * X) + '" cy="' + (22 + n.y * Y) + '" r="17"/>' + txt(18 + n.x * X, 22 + n.y * Y, [String(n.v)]) });
      return svg(w, h, s, cap);
    },
    /* graph: pos {A:[x,y]}, edges [[a,b,weight?]], directed bool */
    graph(pos, edges, directed, cap) {
      let mx = 0, my = 0; for (const k in pos) { mx = Math.max(mx, pos[k][0]); my = Math.max(my, pos[k][1]) } const w = mx + 40, h = my + 40; let s = "";
      edges.forEach(([a, b, wt]) => { const [x1, y1] = pos[a], [x2, y2] = pos[b], dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; const ax = x1 + 20 + ux * 17, ay = y1 + 20 + uy * 17, bx = x2 + 20 - ux * (directed ? 20 : 17), by = y2 + 20 - uy * (directed ? 20 : 17); s += directed ? arrow(ax, ay, bx, by) : '<line x1="' + ax + '" y1="' + ay + '" x2="' + bx + '" y2="' + by + '" class="ln"/>'; if (wt !== undefined) s += '<text x="' + ((x1 + x2) / 2 + 20 + (-uy * 9)) + '" y="' + ((y1 + y2) / 2 + 24 + (ux * 9)) + '" text-anchor="middle" class="ptr">' + wt + '</text>' });
      for (const k in pos) { s += '<circle class="bc" cx="' + (pos[k][0] + 20) + '" cy="' + (pos[k][1] + 20) + '" r="17"/>' + txt(pos[k][0] + 20, pos[k][1] + 20, [k]) }
      return svg(w, h, s, cap);
    },
    /* hash buckets: array of arrays of chain values (empty array = empty bucket) */
    buckets(rows, cap) {
      const H = 32, w = 420, h = rows.length * (H + 6) + 12; let s = "";
      rows.forEach((r, i) => { const y = 8 + i * (H + 6); s += '<rect class="b2" x="8" y="' + y + '" width="46" height="' + H + '"/>' + txt(31, y + H / 2, [String(i)], "dm"); r.forEach((v, j) => { const x = 72 + j * 90; s += '<rect class="b" x="' + x + '" y="' + y + '" width="64" height="' + H + '" rx="6"/>' + txt(x + 32, y + H / 2, [String(v)]) + arrow(j ? x - 22 : 56, y + H / 2, x - 2, y + H / 2) }) });
      return svg(w, h, s, cap);
    },
    /* step-by-step array snapshots: rows [{a:[...], hi:[idx], ptr:{idx:'l'}, note:'...'}] */
    steps(rows, cap) {
      const W = 40, H = 32, n = Math.max(...rows.map(r => r.a.length)), RH = H + 30, nx = 20 + n * W + 14, w = nx + 300, h = rows.length * RH + 6; let s = "";
      rows.forEach((r, i) => { const y = 6 + i * RH; s += '<text x="4" y="' + (y + H / 2 + 4) + '" class="dm">' + (i + 1) + '</text>';
        r.a.forEach((v, j) => { const x = 20 + j * W; s += '<rect class="' + ((r.hi || []).includes(j) ? "hl" : "b") + '" x="' + x + '" y="' + y + '" width="' + W + '" height="' + H + '"/>' + txt(x + W / 2, y + H / 2, [String(v)]) + ((r.ptr || {})[j] ? '<text x="' + (x + W / 2) + '" y="' + (y + H + 14) + '" text-anchor="middle" class="ptr">' + E(r.ptr[j]) + '</text>' : '') });
        if (r.note) s += txt(nx, y + H / 2, wrap(r.note, 42).slice(0, 2), "sq", 14, "start") });
      return svg(w, h, s, cap);
    },
    /* DP table: rowL, colL labels, m matrix, hi ["r,c"] */
    dp(rowL, colL, m, hi, cap) {
      hi = hi || []; const C = 38, ox = 46, oy = 30, w = ox + colL.length * C + 10, h = oy + rowL.length * C + 10; let s = "";
      colL.forEach((c, j) => { s += txt(ox + j * C + C / 2, 16, [String(c)], "tb2") });
      rowL.forEach((r, i) => { s += txt(ox / 2, oy + i * C + C / 2, [String(r)], "tb2"); (m[i] || []).forEach((v, j) => { s += '<rect class="' + (hi.includes(i + "," + j) ? "hl" : (i + j) % 2 ? "b2" : "b") + '" x="' + (ox + j * C) + '" y="' + (oy + i * C) + '" width="' + C + '" height="' + C + '"/>' + txt(ox + j * C + C / 2, oy + i * C + C / 2, [String(v)]) }) });
      return svg(w, h, s, cap);
    },
    /* elevation bars with trapped water: heights[], water[] */
    bars(hs, water, cap) {
      const W = 30, U = 22, mx = Math.max(...hs.map((x, i) => x + (water[i] || 0))), w = hs.length * W + 20, h = mx * U + 30; let s = "";
      hs.forEach((v, i) => { const x = 10 + i * W, base = 10 + mx * U; if (v) s += '<rect class="bx" x="' + x + '" y="' + (base - v * U) + '" width="' + (W - 2) + '" height="' + v * U + '"/>'; if (water[i]) s += '<rect class="water" x="' + x + '" y="' + (base - (v + water[i]) * U) + '" width="' + (W - 2) + '" height="' + water[i] * U + '"/>'; s += '<text x="' + (x + W / 2 - 1) + '" y="' + (base + 15) + '" text-anchor="middle" class="dm">' + v + '</text>' });
      return svg(w, h, s, cap);
    },
    /* grid of cells: matrix of strings; '1' = land, '0' = water, other = highlighted label */
    cells(mtx, cap) {
      const C = 34, w = mtx[0].length * C + 12, h = mtx.length * C + 12; let s = "";
      mtx.forEach((row, i) => row.forEach((v, j) => { const cls = v === "1" ? "land" : v === "0" ? "water" : "hl"; s += '<rect class="' + cls + '" x="' + (6 + j * C) + '" y="' + (6 + i * C) + '" width="' + C + '" height="' + C + '"/>' + (v !== "0" && v !== "1" ? txt(6 + j * C + C / 2, 6 + i * C + C / 2, [v]) : "") }));
      return svg(w, h, s, cap);
    },
    /* intervals on a timeline: [[start,end,label,hi]] */
    intervals(list, cap) {
      const U = 30, mx = Math.max(...list.map(x => x[1])), w = mx * U + 60, h = list.length * 30 + 40; let s = "";
      for (let t = 0; t <= mx; t++) s += '<text x="' + (20 + t * U) + '" y="' + (h - 8) + '" text-anchor="middle" class="dm">' + t + '</text><line x1="' + (20 + t * U) + '" y1="6" x2="' + (20 + t * U) + '" y2="' + (h - 22) + '" class="lf"/>';
      list.forEach(([a, b, l, hl], i) => { const y = 8 + i * 30; s += '<rect class="' + (hl ? "hl" : "b") + '" x="' + (20 + a * U) + '" y="' + y + '" width="' + (b - a) * U + '" height="22" rx="5"/>' + txt(20 + (a + b) / 2 * U, y + 11, [l || (a + "-" + b)]) });
      return svg(w, h, s, cap);
    },
    /* boxes and arrows with labels: pos {name:[x,y]} (box centres), edges [[a,b,label,dashed]] */
    net(pos, edges, cap) {
      const bw = k => Math.max(80, k.length * 7.4 + 18), H = 34; let mx = 0, my = 0; for (const k in pos) { mx = Math.max(mx, pos[k][0] + bw(k) / 2); my = Math.max(my, pos[k][1] + H / 2) }
      const w = mx + 12, h = my + 12; let s = "";
      const clip = (k, dx, dy) => { const hw = bw(k) / 2 + 3, hh = H / 2 + 3; const t = Math.min(dx ? hw / Math.abs(dx) : 1e9, dy ? hh / Math.abs(dy) : 1e9); return [dx * t, dy * t] };
      edges.forEach(([a, b, l, d]) => { const [x1, y1] = pos[a], [x2, y2] = pos[b], dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, [sx, sy] = clip(a, ux, uy), [ex, ey] = clip(b, ux, uy); s += arrow(x1 + sx, y1 + sy, x2 - ex, y2 - ey, d); if (l) s += '<text x="' + ((x1 + x2) / 2 - uy * 10) + '" y="' + ((y1 + y2) / 2 + ux * 10 + 4) + '" text-anchor="middle" class="ptr">' + E(l) + '</text>' });
      for (const k in pos) { const [x, y] = pos[k], W = bw(k); s += '<rect class="b" x="' + (x - W / 2) + '" y="' + (y - H / 2) + '" width="' + W + '" height="' + H + '" rx="8"/>' + txt(x, y, [k]) }
      return svg(w, h, s, cap);
    },
    /* simple labelled boxes in a grid with no arrows (for concept maps) */
    grid(items, per, cap) {
      per = per || 3; const W = 200, H = 64, G = 12, rows = Math.ceil(items.length / per), w = per * (W + G) + G, h = rows * (H + G) + G; let s = "";
      items.forEach((t, i) => { const [a, b] = t.split("|"), x = G + (i % per) * (W + G), y = G + Math.floor(i / per) * (H + G); s += '<rect class="' + ((i + Math.floor(i / per)) % 2 ? "b2" : "b") + '" x="' + x + '" y="' + y + '" width="' + W + '" height="' + H + '" rx="9"/>' + txt(x + W / 2, y + (b ? 18 : H / 2), [a], "tb2") + (b ? txt(x + W / 2, y + 42, wrap(b, 33).slice(0, 2), "dm", 14) : "") });
      return svg(w, h, s, cap);
    }
  };
})();
