(() => {
  // ---------- Estilo ----------
  if (!document.getElementById('sa-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="sa-style">
      .sa-wrap { display: flex; flex-direction: column; align-items: center; gap: 14px; }
      .sa-code { font: 36px/50px ui-monospace, monospace; white-space: pre; }
      .sa-t { border-radius: 6px; padding: 0 3px; transition: all .25s; }
      .sa-t.cur { background: #fdebd0; box-shadow: 0 0 0 3px #e67e22; }
      .sa-panel { border: 2px solid #ccc; border-radius: 10px; transition: border-color .3s; }
      .sa-panel.err { border-color: #c0392b; }
      .sa-panel svg { display: block; width: 1000px; height: 330px; }
      .sa-panel .lbl { font: italic 18px sans-serif; fill: #888; }
      .sa-panel line.edge { stroke: #555; stroke-width: 2; }
      .sa-panel line.edge.path { stroke: #e67e22; stroke-width: 4; }
      .sa-panel .an text {
        font-family: ui-monospace, monospace; font-weight: bold;
        text-anchor: middle; dominant-baseline: central; fill: #fff;
      }
      .sa-panel .an.num circle    { fill: #2e86c1; }
      .sa-panel .an.iden circle   { fill: #16a085; }
      .sa-panel .an.bin circle    { fill: #d35400; }
      .sa-panel .an.unary circle  { fill: #fff; stroke: #d35400; stroke-width: 3; }
      .sa-panel .an.unary text    { fill: #d35400; }
      .sa-panel .an.assign circle { fill: #34495e; }
      .sa-panel .an.wait circle   { stroke: #bbb; stroke-width: 5; }
      .sa-panel .an.active circle { stroke: #f5b041; stroke-width: 6; }
      .sa-panel .an.store circle  { stroke: #e67e22; stroke-width: 6; }
      .sa-panel .badge circle { fill: #27ae60; stroke: #fff; stroke-width: 2; }
      .sa-panel .badge text {
        fill: #fff; font: bold 15px ui-monospace, monospace;
        text-anchor: middle; dominant-baseline: central;
      }
      .sa-panel .badge.new { animation: sa-pop .5s ease-out; transform-box: fill-box; transform-origin: center; }
      @keyframes sa-pop { from { transform: scale(1.8); } to { transform: scale(1); } }
      .sa-panel .mv-dot { fill: #e67e22; stroke: #fff; stroke-width: 2; }
      .sa-panel .tb-frame { fill: #fff; stroke: #ccc; stroke-width: 2; }
      .sa-panel .tb-head { font: bold 14px sans-serif; fill: #888; text-anchor: middle; }
      .sa-panel .tb-sep { stroke: #ddd; stroke-width: 1; }
      .sa-panel .tb-row { fill: transparent; }
      .sa-panel .tb-row.search { fill: #eaf2f8; stroke: #2e86c1; stroke-width: 2; stroke-dasharray: 6 4; }
      .sa-panel .tb-row.read   { fill: #d1f2eb; }
      .sa-panel .tb-row.new    { fill: #fef5e7; stroke: #e67e22; stroke-width: 2; stroke-dasharray: 6 4; }
      .sa-panel .tb-row.write  { fill: #fdebd0; }
      .sa-panel .tb-name {
        font: bold 24px ui-monospace, monospace; fill: #16a085;
        text-anchor: middle; dominant-baseline: central;
      }
      .sa-panel .tb-val {
        font: bold 24px ui-monospace, monospace; fill: #333;
        text-anchor: middle; dominant-baseline: central;
      }
      .sa-panel .tb-val.empty { fill: #bbb; }
      .sa-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .sa-msg.err { color: #c0392b; font-weight: bold; }
    </style>`);
  }

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // ---------- Tokens (s..e = colunas na linha) ----------
  const OPS = { '+': 'PLUS', '-': 'MINUS', '*': 'STAR', '/': 'SLASH', '=': 'ASSIGN', '(': 'LPAREN', ')': 'RPAREN' };

  function tokenize(line) {
    const toks = [];
    let i = 0;
    while (i < line.length) {
      const c = line[i];
      if (c === ' ') { i++; continue; }
      if (/\d/.test(c)) {
        let j = i + 1;
        while (j < line.length && /\d/.test(line[j])) j++;
        toks.push({ type: 'INT', val: line.slice(i, j), s: i, e: j });
        i = j;
      } else if (/[A-Za-z_]/.test(c)) {
        let j = i + 1;
        while (j < line.length && /\w/.test(line[j])) j++;
        toks.push({ type: 'IDEN', val: line.slice(i, j), s: i, e: j });
        i = j;
      } else {
        toks.push({ type: OPS[c] || 'ERRO', val: c, s: i, e: i + 1 });
        i++;
      }
    }
    toks.push({ type: 'EOF', val: '', s: line.length, e: line.length });
    return toks;
  }

  // ---------- Parser: iden '=' expr ----------
  function parse(toks) {
    const nodes = [];
    let k = 0;
    const mk = (label, kind, children, ts, te) => {
      const id = nodes.length;
      nodes.push({ id, label, kind, children, ts, te });
      return id;
    };
    const peek = () => toks[k];
    const fail = () => { throw new Error('sintaxe'); };
    const expect = type => { if (peek().type !== type) fail(); return k++; };
    function expr() {
      let n = term();
      while (peek().type === 'PLUS' || peek().type === 'MINUS') {
        const op = toks[k++].val, r = term();
        n = mk(op, 'bin', [n, r], nodes[n].ts, nodes[r].te);
      }
      return n;
    }
    function term() {
      let n = factor();
      while (peek().type === 'STAR' || peek().type === 'SLASH') {
        const op = toks[k++].val, r = factor();
        n = mk(op, 'bin', [n, r], nodes[n].ts, nodes[r].te);
      }
      return n;
    }
    function factor() {
      const t = peek();
      if (t.type === 'INT') { k++; return mk(t.val, 'num', [], k - 1, k); }
      if (t.type === 'IDEN') { k++; return mk(t.val, 'iden', [], k - 1, k); }
      if (t.type === 'PLUS' || t.type === 'MINUS') {
        const os = k++;
        const c = factor();
        return mk(t.val, 'unary', [c], os, nodes[c].te);
      }
      if (t.type === 'LPAREN') {
        const lp = k++;
        const n = expr();
        const rp = expect('RPAREN');
        nodes[n].ts = lp; nodes[n].te = rp + 1;
        return n;
      }
      fail();
    }
    if (peek().type !== 'IDEN') fail();
    const name = mk(peek().val, 'iden', [], k, k + 1);
    k++;
    expect('ASSIGN');
    const e = expr();
    if (peek().type !== 'EOF') fail();
    const root = mk('=', 'assign', [name, e], 0, nodes[e].te);
    return { nodes, root };
  }

  // ---------- evaluate(), gravando cada passo ----------
  function evalSteps(nodes, root, sym0) {
    const steps = [], stack = [], vals = {}, ret = {};
    const sym = sym0.map(e => ({ ...e }));
    const L = id => nodes[id].label;
    const snap = (msg, extra = {}) => steps.push({
      stack: stack.slice(), vals: { ...vals }, ret: { ...ret }, sym: sym.map(e => ({ ...e })),
      msg, newVal: null, anim: null, rowHi: null, nameHi: null, done: false, err: false, ...extra,
    });
    const STOP = {};

    function child(parentId, idx) {
      const c = nodes[parentId].children[idx];
      const v = ev(c, parentId, `avalia children[${idx}] → chama evaluate(${L(c)})`);
      stack.pop();
      ret[c] = true;
      snap(`evaluate(${L(c)}) retornou ${v} → children[${idx}] = ${v}`, { anim: { kind: 'ret', from: c, to: parentId } });
      return v;
    }

    function ev(id, from, callMsg) {
      const n = nodes[id];
      stack.push(id);
      snap(callMsg, from === null ? {} : { anim: { kind: 'call', from, to: id } });

      if (n.kind === 'assign') {
        const v = child(id, 1);
        const nameId = n.children[0], name = L(nameId);
        let e = sym.find(s => s.name === name);
        if (e) {
          snap(`=: procura ${name} na SymbolTable → já existe (vale ${e.value}), será substituído`,
            { rowHi: { name, mode: 'search' }, nameHi: nameId });
        } else {
          e = { name, value: null };
          sym.push(e);
          snap(`=: procura ${name} na SymbolTable → não existe, cria a entrada ${name}`,
            { rowHi: { name, mode: 'new' }, nameHi: nameId });
        }
        e.value = v;
        snap(`=: SymbolTable[${name}] = ${v}`,
          { anim: { kind: 'write', from: id, name }, rowHi: { name, mode: 'write' }, nameHi: nameId });
        return null;
      }
      if (n.kind === 'num') {
        const v = Number(n.label);
        vals[id] = v;
        snap(`${n.label} é Num → retorna ${v}`, { newVal: id });
        return v;
      }
      if (n.kind === 'iden') {
        const e = sym.find(s => s.name === n.label);
        snap(`${n.label} é Var → procura ${n.label} na SymbolTable`,
          { rowHi: e ? { name: n.label, mode: 'search' } : null });
        if (!e) { snap(`Erro: ${n.label} não está na SymbolTable`, { err: true }); throw STOP; }
        vals[id] = e.value;
        snap(`encontrou ${n.label} → lê o valor ${e.value} da tabela e retorna`,
          { anim: { kind: 'read', name: n.label, to: id }, newVal: id, rowHi: { name: n.label, mode: 'read' } });
        return e.value;
      }
      if (n.kind === 'unary') {
        const v = child(id, 0);
        const res = n.label === '-' ? -v : v;
        vals[id] = res;
        snap(`${n.label}children[0] = ${n.label}(${v}) = ${res} → retorna ${res}`, { newVal: id });
        return res;
      }
      const l = child(id, 0);
      const r = child(id, 1);
      const op = n.label;
      if (op === '/' && r === 0) { snap('Erro: divisão por zero!', { err: true }); throw STOP; }
      const res = op === '+' ? l + r : op === '-' ? l - r : op === '*' ? l * r : Math.trunc(l / r);
      vals[id] = res;
      snap(`children[0] ${op} children[1] = ${l} ${op} ${r} = ${res} → retorna ${res}`, { newVal: id });
      return res;
    }

    snap(sym.length ? `SymbolTable antes: ${sym.map(e => `${e.name} = ${e.value}`).join(', ')}` : 'SymbolTable começa vazia');
    try {
      ev(root, null, 'chama evaluate(=) na raiz');
      stack.pop();
      snap('fim da atribuição', { done: true });
    } catch (e) { if (e !== STOP) throw e; }
    return steps;
  }

  // ---------- Geometria: árvore à esquerda, SymbolTable à direita ----------
  const W = 1000, H = 330;
  const TX0 = 20, TW = 540, TOP = 70, BOTTOM = 40;
  const TBX = 610, TBW = 370, NAME_X = 700, VAL_X = 880, COL_X = 790;
  const rowY = i => 118 + i * 48;

  function layoutTree(nodes, root) {
    let maxD = 0;
    const depth = (id, d) => { maxD = Math.max(maxD, d); nodes[id].children.forEach(c => depth(c, d + 1)); };
    depth(root, 0);
    const DY = maxD ? Math.min(85, (H - TOP - BOTTOM) / maxD) : 0;
    const R = Math.max(12, Math.min(22, (DY || 99) / 2 - 4));
    const GAP = 60;
    const info = {};
    const measure = id => {
      const ws = nodes[id].children.map(measure);
      const sum = ws.reduce((a, b) => a + b, 0) + GAP * Math.max(0, ws.length - 1);
      const w = Math.max(2 * R, sum);
      info[id] = { ws, sum, w };
      return w;
    };
    const P = {};
    const place = (id, left, d) => {
      const { ws, sum, w } = info[id];
      const y = TOP + d * DY;
      if (!ws.length) { P[id] = { x: left + w / 2, y }; return; }
      let x = left + (w - sum) / 2;
      nodes[id].children.forEach((c, i) => { place(c, x, d + 1); x += ws[i] + GAP; });
      const xs = nodes[id].children.map(c => P[c].x);
      P[id] = { x: (xs[0] + xs[xs.length - 1]) / 2, y };
    };
    const total = measure(root);
    place(root, 0, 0);
    const sx = total > TW ? TW / total : 1;
    const x0 = TX0 + (TW - total * sx) / 2;
    for (const id in P) P[id].x = x0 + P[id].x * sx;
    return { P, R, FS: Math.round(R * 1.05) };
  }

  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const badgeR = txt => Math.max(14, 7 + 4.5 * txt.length);

  // ---------- Animação ----------
  function setup(root) {
    const delay = Number(root.dataset.delay) || 1500;
    const sym0 = (root.dataset.sym || '').split(',').map(s => s.trim()).filter(Boolean).map(p => {
      const [n, v] = p.split('=');
      return { name: n.trim(), value: Number(v) };
    });
    let raf = null;

    function build(src) {
      cancelAnimationFrame(raf);
      const line = src.trim();
      const toks = tokenize(line);
      let nodes = [], rootId = null, steps;
      try {
        ({ nodes, root: rootId } = parse(toks));
        steps = evalSteps(nodes, rootId, sym0);
      } catch (e) {
        nodes = [];
        steps = [{ stack: [], vals: {}, ret: {}, sym: sym0, msg: 'Atribuição inválida', err: true, anim: null }];
      }
      const { P, R, FS } = nodes.length ? layoutTree(nodes, rootId) : { P: {}, R: 20, FS: 21 };
      const parent = {};
      nodes.forEach(n => n.children.forEach(c => { parent[c] = n.id; }));
      const toward = (a, b, d) => {
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
        return { x: a.x + dx / len * d, y: a.y + dy / len * d };
      };
      const badgeAt = (id, returned, txt) => returned
        ? toward(P[parent[id]], P[id], R + badgeR(txt) + 3)
        : toward(P[id], P[parent[id]], R);
      const cellOf = (st, name) => ({ x: VAL_X, y: rowY(st.sym.findIndex(e => e.name === name)) });

      let codeHtml = '', col = 0;
      toks.forEach((t, i) => {
        if (t.type === 'EOF') return;
        codeHtml += esc(line.slice(col, t.s)) + `<span class="sa-t" data-t="${i}">${esc(t.val)}</span>`;
        col = t.e;
      });

      root.innerHTML = `<div class="sa-wrap">
        <div class="sa-code">${codeHtml}</div>
        <div class="sa-panel">
          <svg viewBox="0 0 ${W} ${H}">
            <g class="sa-layer"></g>
            <g class="sa-mover" style="display:none"></g>
          </svg>
        </div>
        <div class="sa-msg"></div>
      </div>`;
      const wrap = root.querySelector('.sa-wrap');
      const tokSpans = root.querySelectorAll('.sa-t');
      const panel = root.querySelector('.sa-panel');
      const layer = root.querySelector('.sa-layer');
      const mover = root.querySelector('.sa-mover');
      const msg = root.querySelector('.sa-msg');

      (function fit() {
        const sec = root.closest('section');
        if (!sec) return;
        const avail = sec.clientHeight - root.offsetTop - parseFloat(getComputedStyle(sec).paddingBottom);
        const h = wrap.offsetHeight;
        if (h > avail && avail > 100) {
          wrap.style.transformOrigin = 'top center';
          wrap.style.transform = `scale(${avail / h})`;
        }
      })();

      const badgeSvg = (txt, cls = '') =>
        `<g class="badge${cls}"><circle r="${badgeR(txt)}"/><text x="0" y="0">${txt}</text></g>`;

      function drawTable(st) {
        const hi = st.rowHi;
        const h = 62 + Math.max(1, st.sym.length) * 48;
        let s = `<text x="${TBX}" y="38" class="lbl">SymbolTable</text>
          <rect class="tb-frame" x="${TBX}" y="50" width="${TBW}" height="${h}" rx="10"/>
          <text class="tb-head" x="${NAME_X}" y="80">nome</text>
          <text class="tb-head" x="${VAL_X}" y="80">valor</text>
          <line class="tb-sep" x1="${TBX}" y1="94" x2="${TBX + TBW}" y2="94"/>
          <line class="tb-sep" x1="${COL_X}" y1="62" x2="${COL_X}" y2="${50 + h - 8}"/>`;
        st.sym.forEach((e, i) => {
          const y = rowY(i);
          const mode = hi && hi.name === e.name ? hi.mode : '';
          s += `<rect class="tb-row ${mode}" x="${TBX + 6}" y="${y - 21}" width="${TBW - 12}" height="42" rx="8"/>
            <text class="tb-name" x="${NAME_X}" y="${y}">${esc(e.name)}</text>
            <text class="tb-val${e.value === null ? ' empty' : ''}" x="${VAL_X}" y="${y}">${e.value === null ? '—' : e.value}</text>`;
        });
        if (!st.sym.length) s += `<text class="tb-head" x="${TBX + TBW / 2}" y="${rowY(0)}">(vazia)</text>`;
        return s;
      }

      function drawTree(st, animate) {
        const inStack = new Set(st.stack);
        const topNode = st.stack.length ? st.stack[st.stack.length - 1] : null;
        const path = new Set();
        for (let i = 0; i + 1 < st.stack.length; i++) path.add(`${st.stack[i]}-${st.stack[i + 1]}`);
        let edges = '', shapes = '', badges = '';
        for (const n of nodes) {
          for (const c of n.children) {
            const a = P[n.id], b = P[c];
            edges += `<line class="edge${path.has(`${n.id}-${c}`) ? ' path' : ''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
          }
        }
        for (const n of nodes) {
          const p = P[n.id];
          let cls = `an ${n.kind}`;
          if (n.id === topNode) cls += ' active';
          else if (inStack.has(n.id)) cls += ' wait';
          if (n.id === st.nameHi) cls += ' store';
          shapes += `<g class="${cls}" transform="translate(${p.x} ${p.y})"><circle r="${R}"/><text font-size="${FS}">${esc(n.label)}</text></g>`;
          if (n.id in st.vals) {
            const txt = String(st.vals[n.id]);
            const b = badgeAt(n.id, !!st.ret[n.id], txt);
            badges += `<g transform="translate(${b.x} ${b.y})">${badgeSvg(txt, animate && st.newVal === n.id ? ' new' : '')}</g>`;
          }
        }
        return `<text x="14" y="28" class="lbl">AST</text>` + edges + shapes + badges;
      }

      function paint(st, animate) {
        const top = st.stack[st.stack.length - 1];
        const span = top !== undefined ? nodes[top] : null;
        tokSpans.forEach(el => {
          const i = Number(el.dataset.t);
          el.classList.toggle('cur', !!span && i >= span.ts && i < span.te);
        });
        layer.innerHTML = drawTree(st, animate) + drawTable(st);
        msg.textContent = st.msg;
        msg.classList.toggle('err', !!st.err);
        panel.classList.toggle('err', !!st.err);
      }

      // call: bolinha desce; ret: valor sobe; read: valor voa da tabela ao nó; write: do nó à tabela
      function travel(anim, st, done) {
        let a, b, html;
        if (anim.kind === 'call') {
          a = toward(P[anim.from], P[anim.to], R);
          b = toward(P[anim.to], P[anim.from], R);
          html = '<circle r="9" class="mv-dot"/>';
        } else if (anim.kind === 'ret') {
          const txt = String(st.vals[anim.from]);
          a = badgeAt(anim.from, false, txt);
          b = badgeAt(anim.from, true, txt);
          html = badgeSvg(txt);
        } else if (anim.kind === 'read') {
          const txt = String(st.vals[anim.to]);
          a = cellOf(st, anim.name);
          b = badgeAt(anim.to, false, txt);
          html = badgeSvg(txt);
        } else {
          const e = st.sym.find(s => s.name === anim.name);
          const txt = String(e.value);
          b = cellOf(st, anim.name);
          a = toward(P[anim.from], b, R + badgeR(txt) + 2);
          html = badgeSvg(txt);
        }
        mover.innerHTML = html;
        mover.style.display = '';
        const dur = Math.min(anim.kind === 'read' || anim.kind === 'write' ? 1000 : 800, delay * 0.6);
        const t0 = performance.now();
        const frame = now => {
          const t = Math.min(1, (now - t0) / dur), e = ease(t);
          mover.setAttribute('transform', `translate(${a.x + (b.x - a.x) * e} ${a.y + (b.y - a.y) * e})`);
          if (t < 1) raf = requestAnimationFrame(frame);
          else { mover.style.display = 'none'; done(); }
        };
        raf = requestAnimationFrame(frame);
      }

      function render(n, animate) {
        cancelAnimationFrame(raf);
        mover.style.display = 'none';
        const st = steps[n], prev = steps[n - 1];
        if (animate && prev && st.anim) {
          paint(prev, false);
          if (st.anim.kind === 'ret') {
            const hidden = { ...prev, vals: { ...prev.vals } };
            delete hidden.vals[st.anim.from];
            layer.innerHTML = drawTree(hidden, false) + drawTable(prev);
          }
          travel(st.anim, st, () => paint(st, true));
        } else {
          paint(st, animate);
        }
      }

      return { count: steps.length, render };
    }

    AnimPlayer.attach(root, { build, delay });
  }

  const init = () => document.querySelectorAll('.assign').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
