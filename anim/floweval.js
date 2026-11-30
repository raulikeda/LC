(() => {
  // ---------- Estilo ----------
  if (!document.getElementById('fe-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="fe-style">
      .fe-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .fe-main { display: grid; grid-template-columns: 245px 595px 270px; gap: 15px; align-items: stretch; }
      .fe-col { display: flex; flex-direction: column; gap: 10px; }
      .fe-panel { border: 2px solid #ccc; border-radius: 10px; padding: 8px 10px; box-sizing: border-box; }
      .fe-plabel { font: italic 16px sans-serif; color: #888; margin-bottom: 4px; }
      .fe-line { font: 16px/23px ui-monospace, monospace; white-space: pre; }
      .fe-ln { display: inline-block; width: 18px; margin-right: 8px; text-align: right; color: #bbb; font-size: 12px; }
      .fe-t { border-radius: 4px; padding: 0 1px; transition: all .25s; }
      .fe-t.kw { color: #c0392b; }
      .fe-t.cur { background: #fdebd0; box-shadow: 0 0 0 2px #e67e22; }
      .fe-out { flex: 1; }
      .fe-out-line { font: bold 18px/25px ui-monospace, monospace; transition: color .4s; }
      .fe-out-line.new { color: #e67e22; }
      .fe-empty { font: italic 14px sans-serif; color: #bbb; }
      .fe-ast { border: 2px solid #ccc; border-radius: 10px; transition: border-color .3s; }
      .fe-ast.err { border-color: #c0392b; }
      .fe-ast svg { display: block; width: 591px; height: 356px; }
      .fe-ast .fe-label { font: italic 18px sans-serif; fill: #888; }
      .fe-ast line { stroke: #555; stroke-width: 2; transition: stroke .3s; }
      .fe-ast line.path { stroke: #e67e22; stroke-width: 4; }
      .fe-ast .elbl { font: italic 10px sans-serif; fill: #888; text-anchor: middle; dominant-baseline: central; }
      .fe-ast .an text {
        font-family: ui-monospace, monospace; font-weight: bold;
        text-anchor: middle; dominant-baseline: central; fill: #fff;
      }
      .fe-ast .an.num circle    { fill: #2e86c1; }
      .fe-ast .an.iden circle   { fill: #16a085; }
      .fe-ast .an.bin circle    { fill: #d35400; }
      .fe-ast .an.unary circle  { fill: #fff; stroke: #d35400; stroke-width: 3; }
      .fe-ast .an.unary text    { fill: #d35400; }
      .fe-ast .an.assign circle { fill: #34495e; }
      .fe-ast .an.block rect, .fe-ast .an.print rect, .fe-ast .an.vardecl rect,
      .fe-ast .an.if rect, .fe-ast .an.while rect { fill: #34495e; }
      .fe-ast .an.type rect     { fill: #7f8c8d; }
      .fe-ast .an.wait circle, .fe-ast .an.wait rect     { stroke: #bbb; stroke-width: 5; }
      .fe-ast .an.active circle, .fe-ast .an.active rect { stroke: #f5b041; stroke-width: 6; }
      .fe-ast .an.store circle  { stroke: #16a085; stroke-width: 6; }
      .fe-ast .an.root rect     { stroke: #27ae60; stroke-width: 6; }
      .fe-ast .badge circle { fill: #27ae60; stroke: #fff; stroke-width: 2; }
      .fe-ast .badge.false circle { fill: #c0392b; }
      .fe-ast .badge text {
        fill: #fff; font: bold 12px ui-monospace, monospace;
        text-anchor: middle; dominant-baseline: central;
      }
      .fe-ast .badge.new { animation: fe-pop .5s ease-out; transform-box: fill-box; transform-origin: center; }
      @keyframes fe-pop { from { transform: scale(1.8); } to { transform: scale(1); } }
      .fe-ast .mv-dot { fill: #e67e22; stroke: #fff; stroke-width: 2; }
      .fe-ast .mv-dot.back { fill: #95a5a6; }
      .fe-stackpanel { flex: 1; }
      .fe-stack { display: flex; flex-direction: column; gap: 5px; }
      .fe-frame {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        border: 2px solid #ccc; border-radius: 8px; padding: 3px 8px; background: #fff; transition: all .3s;
      }
      .fe-frame b { font: bold 14px ui-monospace, monospace; white-space: nowrap; }
      .fe-frame.active { border-color: #e67e22; background: #fdebd0; }
      .fe-frame.enter { opacity: 0; transform: translateY(-10px) scale(.9); }
      .fe-stack .fe-kids { display: flex; align-items: stretch; gap: 6px; }
      .fe-stack .fe-kids .kid { display: flex; flex-direction: column; align-items: center; }
      .fe-stack .fe-kids .kid .lbl {
        font-family: ui-monospace, monospace !important; font-size: 10px !important;
        line-height: 12px !important; height: 12px; color: #999; white-space: nowrap;
      }
      .fe-stack .fe-kids .kid .val { font: bold 15px/20px ui-monospace, monospace; min-width: 18px; text-align: center; }
      .fe-stack .fe-kids .kid .val.name { color: #16a085; }
      .fe-stack .fe-kids .kid .val.t { color: #27ae60; }
      .fe-stack .fe-kids .kid .val.f { color: #c0392b; }
      .fe-stack .fe-kids .kid.op .val { color: #d35400; min-width: 0; }
      .fe-sym-row {
        display: grid; grid-template-columns: 1fr 1fr; padding: 2px 8px; border-radius: 6px;
        font: 17px/24px ui-monospace, monospace; transition: background .3s;
      }
      .fe-sym-row.head { font: bold 12px/18px sans-serif; color: #888; border-bottom: 1px solid #ddd; border-radius: 0; }
      .fe-sym-row.write { background: #fdebd0; }
      .fe-sym-row.read  { background: #d1f2eb; }
      .fe-sym-row .nm { color: #16a085; font-weight: bold; }
      .fe-sym-row .vv { font-weight: bold; }
      .fe-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .fe-msg.err { color: #c0392b; font-weight: bold; }
    </style>`);
  }

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // ---------- Tokens ----------
  const KEYWORDS = { var: 'VAR', int: 'TYPE', print: 'PRINT', if: 'IF', else: 'ELSE', while: 'WHILE' };
  const OPS2 = { '==': 'EQ', '!=': 'NE', '<=': 'LE', '>=': 'GE' };
  const OPS1 = {
    '+': 'PLUS', '-': 'MINUS', '*': 'STAR', '/': 'SLASH', '=': 'ASSIGN', '<': 'LT', '>': 'GT',
    '(': 'LPAREN', ')': 'RPAREN', '{': 'LBRACE', '}': 'RBRACE',
  };
  const REL = { EQ: 1, NE: 1, LT: 1, GT: 1, LE: 1, GE: 1 };

  function tokenize(lines) {
    const toks = [];
    lines.forEach((line, ln) => {
      let i = 0;
      while (i < line.length) {
        const c = line[i], c2 = line.slice(i, i + 2);
        if (c === ' ' || c === '\t') { i++; continue; }
        if (/\d/.test(c)) {
          let j = i + 1;
          while (j < line.length && /\d/.test(line[j])) j++;
          toks.push({ type: 'INT', val: line.slice(i, j), ln, s: i, e: j });
          i = j;
        } else if (/[A-Za-z_]/.test(c)) {
          let j = i + 1;
          while (j < line.length && /\w/.test(line[j])) j++;
          const w = line.slice(i, j);
          toks.push({ type: KEYWORDS[w] || 'IDEN', val: w, ln, s: i, e: j, kw: !!KEYWORDS[w] });
          i = j;
        } else if (OPS2[c2]) {
          toks.push({ type: OPS2[c2], val: c2, ln, s: i, e: i + 2 });
          i += 2;
        } else {
          toks.push({ type: OPS1[c] || 'ERRO', val: c, ln, s: i, e: i + 1 });
          i++;
        }
      }
      toks.push({ type: 'EOL', val: '', ln, s: line.length, e: line.length });
    });
    toks.push({ type: 'EOF', val: '', ln: lines.length, s: 0, e: 0 });
    return toks;
  }

  // ---------- Parser (silencioso): monta a AST pronta ----------
  //   statement = ... | if expr block [ else block ] | while expr block
  //   if   → children: [condição, bloco do then, (bloco do else)]
  //   while → children: [condição, corpo]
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

    function program() {
      const kids = [];
      while (peek().type !== 'EOF') { const s = statement(); if (s !== null) kids.push(s); }
      return mk('Block', 'block', kids, 0, toks.length - 1);
    }
    function block() {
      const lb = expect('LBRACE');
      expect('EOL');
      const kids = [];
      while (peek().type !== 'RBRACE') {
        if (peek().type === 'EOF') fail();
        const s = statement();
        if (s !== null) kids.push(s);
      }
      const rb = expect('RBRACE');
      return mk('Block', 'block', kids, lb, rb + 1);
    }
    function statement() {
      const t = peek();
      let n = null;
      if (t.type === 'VAR') {
        const vs = k++;
        const ni = expect('IDEN'), ti = expect('TYPE');
        n = mk(`var:${toks[ti].val}`, 'vardecl', [mk(toks[ni].val, 'iden', [], ni, ni + 1)], vs, ti + 1);
      } else if (t.type === 'IDEN') {
        const name = mk(t.val, 'iden', [], k, k + 1);
        k++;
        expect('ASSIGN');
        const e = expr();
        n = mk('=', 'assign', [name, e], nodes[name].ts, nodes[e].te);
      } else if (t.type === 'PRINT') {
        const ps = k++;
        expect('LPAREN');
        const e = expr();
        const rp = expect('RPAREN');
        n = mk('print', 'print', [e], ps, rp + 1);
      } else if (t.type === 'IF' || t.type === 'WHILE') {
        const s = k++;
        const c = expr();
        const kids = [c, block()];
        if (t.type === 'IF' && peek().type === 'ELSE') { k++; kids.push(block()); }
        n = mk(t.val, t.type === 'IF' ? 'if' : 'while', kids, s, nodes[c].te);
      }
      expect('EOL');
      return n;
    }
    function expr() {
      let n = arith();
      if (REL[peek().type]) { const op = toks[k++].val, r = arith(); n = mk(op, 'bin', [n, r], nodes[n].ts, nodes[r].te); }
      return n;
    }
    function arith() {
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
      if (t.type === 'PLUS' || t.type === 'MINUS') { const os = k++; const c = factor(); return mk(t.val, 'unary', [c], os, nodes[c].te); }
      if (t.type === 'LPAREN') { const lp = k++; const n = expr(); const rp = expect('RPAREN'); nodes[n].ts = lp; nodes[n].te = rp + 1; return n; }
      fail();
    }
    const root = program();
    return { nodes, root };
  }

  // ---------- evaluate() recursivo, gravando cada passo ----------
  function evalSteps(nodes, root) {
    const steps = [], stack = [], vals = {}, ret = {}, sym = [], out = [];
    const L = id => nodes[id].label;
    const snap = (msg, extra = {}) => steps.push({
      stack: stack.map(f => ({ ...f, kids: f.kids.slice() })),
      vals: { ...vals }, ret: { ...ret }, sym: sym.map(e => ({ ...e })), out: out.slice(),
      msg, newVal: null, anim: null, symHi: null, nameHi: null, outNew: false, done: false, err: false, ...extra,
    });
    const STOP = {};
    // Apaga os valores de uma subárvore (nova volta do while)
    const clear = id => { delete vals[id]; delete ret[id]; nodes[id].children.forEach(clear); };

    function child(f, idx) {
      const c = nodes[f.node].children[idx];
      const v = ev(c, f.node, `avalia children[${idx}] → chama evaluate(${L(c)})`);
      stack.pop();
      f.kids[idx] = v;
      ret[c] = true;
      snap(`evaluate(${L(c)}) retornou ${v} → children[${idx}] = ${v}`, { anim: { kind: 'ret', from: c, to: f.node } });
      return v;
    }
    // Executa um filho que é Block (then, else ou corpo do while): sem valor de retorno
    function runBlock(f, idx, msg) {
      const b = nodes[f.node].children[idx];
      ev(b, f.node, msg);
      stack.pop();
      snap(`evaluate(Block) terminou → volta para ${L(f.node)}`, { anim: { kind: 'ret', from: b, to: f.node } });
    }

    function ev(id, from, callMsg) {
      const n = nodes[id];
      const f = { node: id, kids: n.children.map(() => null), i: 0, iter: 0 };
      stack.push(f);
      snap(callMsg, from === null ? {} : { anim: { kind: 'call', from, to: id } });

      if (n.kind === 'block') {
        n.children.forEach((c, i) => {
          f.i = i;
          ev(c, id, `Block: executa children[${i}] → chama evaluate(${L(c)})`);
          stack.pop();
          const last = i === n.children.length - 1;
          snap(`evaluate(${L(c)}) terminou → ${last ? 'era o último comando do Block' : 'Block segue para o próximo comando'}`,
            { anim: { kind: 'ret', from: c, to: id } });
        });
        return null;
      }
      if (n.kind === 'vardecl') {
        const name = L(n.children[0]), type = n.label.split(':')[1];
        if (sym.find(s => s.name === name)) { snap(`Erro: ${name} já foi declarada`, { err: true }); throw STOP; }
        sym.push({ name, value: 0 });
        snap(`var ${name} ${type} → cria ${name} na SymbolTable com o valor zero (0)`,
          { symHi: { name, mode: 'write' }, nameHi: n.children[0] });
        return null;
      }
      if (n.kind === 'assign') {
        const v = child(f, 1);
        const name = L(n.children[0]);
        const e = sym.find(s => s.name === name);
        if (!e) { snap(`Erro: ${name} não foi declarada`, { err: true }); throw STOP; }
        e.value = v;
        snap(`SymbolTable[${name}] = ${v}`, { symHi: { name, mode: 'write' }, nameHi: n.children[0] });
        return null;
      }
      if (n.kind === 'print') {
        const v = child(f, 0);
        out.push(String(v));
        snap(`print → escreve ${v} na saída`, { outNew: true });
        return null;
      }
      if (n.kind === 'if') {
        const c = child(f, 0);
        if (c) {
          runBlock(f, 1, 'if: condição é true → executa children[1] (bloco do then)');
        } else if (n.children.length > 2) {
          runBlock(f, 2, 'if: condição é false → executa children[2] (bloco do else)');
        } else {
          snap('if: condição é false e não há else → pula children[1]');
        }
        return null;
      }
      if (n.kind === 'while') {
        for (;;) {
          f.iter++;
          n.children.forEach(clear);
          f.kids = [null, null];
          const c = child(f, 0);
          if (!c) { snap(`while: condição é false na volta ${f.iter} → sai do laço`); break; }
          runBlock(f, 1, `while: condição é true → executa children[1] (volta ${f.iter})`);
          snap('while: fim do corpo → volta a testar a condição');
          if (f.iter > 50) { snap('laço interrompido: voltas demais', { err: true }); throw STOP; }
        }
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
        if (!e) { snap(`Erro: ${n.label} não está na SymbolTable`, { err: true }); throw STOP; }
        vals[id] = e.value;
        snap(`${n.label} é Var → SymbolTable[${n.label}] = ${e.value} → retorna ${e.value}`,
          { newVal: id, symHi: { name: n.label, mode: 'read' } });
        return e.value;
      }
      if (n.kind === 'unary') {
        const v = child(f, 0);
        const res = n.label === '-' ? -v : v;
        vals[id] = res;
        snap(`${n.label}children[0] = ${n.label}(${v}) = ${res} → retorna ${res}`, { newVal: id });
        return res;
      }
      const l = child(f, 0);
      const r = child(f, 1);
      const op = n.label;
      if (op === '/' && r === 0) { snap('Erro: divisão por zero!', { err: true }); throw STOP; }
      const res = {
        '+': () => l + r, '-': () => l - r, '*': () => l * r, '/': () => Math.trunc(l / r),
        '==': () => l === r, '!=': () => l !== r, '<': () => l < r, '>': () => l > r, '<=': () => l <= r, '>=': () => l >= r,
      }[op]();
      vals[id] = res;
      snap(`children[0] ${op} children[1] = ${l} ${op} ${r} = ${res} → retorna ${res}`, { newVal: id });
      return res;
    }

    snap('AST pronta: evaluate começa pela raiz (Block)');
    try {
      ev(root, null, 'chama evaluate(Block) na raiz');
      stack.pop();
      snap('evaluate(Block) terminou → fim do programa', { done: true });
    } catch (e) { if (e !== STOP) throw e; }
    return steps;
  }

  // ---------- Layout da árvore ----------
  const AW = 591, AH = 356, TOP = 40, BOTTOM = 30;
  const RECT = { block: 1, print: 1, vardecl: 1, type: 1, if: 1, while: 1 };
  // Etiquetas das arestas do if e do while
  const EDGE_LABELS = { if: ['cond', 'then', 'else'], while: ['cond', 'corpo'] };

  function layoutTree(nodes, root) {
    let maxD = 0;
    const depth = (id, d) => { maxD = Math.max(maxD, d); nodes[id].children.forEach(c => depth(c, d + 1)); };
    depth(root, 0);
    const DY = maxD ? Math.min(90, (AH - TOP - BOTTOM) / maxD) : 0;
    const R = Math.max(11, Math.min(17, (DY || 99) / 2 - 4));
    const FS = Math.round(R * 1.05);
    const GAP = 10;
    const ownW = n => RECT[n.kind] ? Math.max(2 * R, 10 + n.label.length * FS * 0.62) : 2 * R;
    const info = {};
    const measure = id => {
      const ws = nodes[id].children.map(measure);
      const sum = ws.reduce((a, b) => a + b, 0) + GAP * Math.max(0, ws.length - 1);
      const w = Math.max(ownW(nodes[id]), sum);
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
    const avail = AW - 24;
    const sx = total > avail ? avail / total : 1;
    const x0 = (AW - total * sx) / 2;
    for (const id in P) P[id].x = x0 + P[id].x * sx;
    return { P, R, FS };
  }

  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const fmt = v => (v === null || v === undefined) ? '' : String(v);
  const badgeR = txt => Math.max(12, 5 + 3.8 * txt.length);

  // ---------- Animação ----------
  function setup(root) {
    const delay = Number(root.dataset.delay) || 1200;
    let raf = null;

    function build(src) {
      cancelAnimationFrame(raf);
      const lines = src.replace(/\\n/g, '\n').split('\n').map(l => l.replace(/\s+$/, ''));
      const toks = tokenize(lines);
      let nodes = [], rootId = null, steps;
      try {
        ({ nodes, root: rootId } = parse(toks));
        steps = evalSteps(nodes, rootId);
      } catch (e) {
        nodes = [];
        steps = [{ stack: [], vals: {}, ret: {}, sym: [], out: [], msg: 'Programa inválido: não foi possível montar a AST', err: true, anim: null }];
      }
      const { P, R, FS } = nodes.length ? layoutTree(nodes, rootId) : { P: {}, R: 16, FS: 17 };
      const parent = {};
      nodes.forEach(n => n.children.forEach(c => { parent[c] = n.id; }));
      const toward = (a, b, d) => {
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
        return { x: a.x + dx / len * d, y: a.y + dy / len * d };
      };
      const badgeAt = (id, returned, txt) => returned
        ? toward(P[parent[id]], P[id], R + badgeR(txt) + 3)
        : toward(P[id], P[parent[id]], R);

      const codeHtml = lines.map((line, ln) => {
        let html = '', col = 0;
        toks.forEach((t, i) => {
          if (t.ln !== ln || t.type === 'EOL') return;
          html += esc(line.slice(col, t.s)) + `<span class="fe-t${t.kw ? ' kw' : ''}" data-t="${i}">${esc(t.val)}</span>`;
          col = t.e;
        });
        return `<div class="fe-line"><span class="fe-ln">${ln + 1}</span>${html}</div>`;
      }).join('');

      root.innerHTML = `<div class="fe-wrap">
        <div class="fe-main">
          <div class="fe-col">
            <div class="fe-panel"><div class="fe-plabel">código</div>${codeHtml}</div>
            <div class="fe-panel fe-out"><div class="fe-plabel">saída</div><div class="fe-outbox"></div></div>
          </div>
          <div class="fe-ast">
            <svg viewBox="0 0 ${AW} ${AH}">
              <text x="12" y="24" class="fe-label">AST</text>
              <g class="fe-layer"></g>
              <g class="fe-mover" style="display:none"></g>
            </svg>
          </div>
          <div class="fe-col">
            <div class="fe-panel fe-stackpanel"><div class="fe-plabel">pilha</div><div class="fe-stack"></div></div>
            <div class="fe-panel"><div class="fe-plabel">SymbolTable</div><div class="fe-sym"></div></div>
          </div>
        </div>
        <div class="fe-msg"></div>
      </div>`;
      const wrap = root.querySelector('.fe-wrap');
      const tokSpans = root.querySelectorAll('.fe-t');
      const outBox = root.querySelector('.fe-outbox');
      const astBox = root.querySelector('.fe-ast');
      const layer = root.querySelector('.fe-layer');
      const mover = root.querySelector('.fe-mover');
      const stackBox = root.querySelector('.fe-stack');
      const symBox = root.querySelector('.fe-sym');
      const msg = root.querySelector('.fe-msg');
      let lastLen = 0;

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

      const badgeSvg = (v, cls = '') => {
        const txt = String(v);
        return `<g class="badge${v === false ? ' false' : ''}${cls}"><circle r="${badgeR(txt)}"/><text x="0" y="0">${txt}</text></g>`;
      };

      function drawTree(st, animate) {
        const inStack = new Set(st.stack.map(f => f.node));
        const topNode = st.stack.length ? st.stack[st.stack.length - 1].node : null;
        const path = new Set();
        for (let i = 0; i + 1 < st.stack.length; i++) path.add(`${st.stack[i].node}-${st.stack[i + 1].node}`);
        let edges = '', labels = '', shapes = '', badges = '';
        for (const n of nodes) {
          n.children.forEach((c, i) => {
            const a = P[n.id], b = P[c];
            edges += `<line class="${path.has(`${n.id}-${c}`) ? 'path' : ''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
            const lbl = EDGE_LABELS[n.kind] && EDGE_LABELS[n.kind][i];
            if (lbl) {
              // etiqueta a 60% da aresta, deslocada para o lado de fora
              const mx = a.x + (b.x - a.x) * 0.6, my = a.y + (b.y - a.y) * 0.6;
              const side = b.x < a.x ? -14 : b.x > a.x ? 14 : 16;
              labels += `<text class="elbl" x="${mx + side}" y="${my}">${lbl}</text>`;
            }
          });
        }
        for (const n of nodes) {
          const p = P[n.id];
          let cls = `an ${n.kind}`;
          if (n.id === topNode) cls += ' active';
          else if (inStack.has(n.id)) cls += ' wait';
          if (n.id === st.nameHi) cls += ' store';
          if (st.done && n.id === rootId) cls += ' root';
          const shape = RECT[n.kind]
            ? (() => { const w = Math.max(2 * R, 10 + n.label.length * FS * 0.62); return `<rect x="${-w / 2}" y="${-R}" width="${w}" height="${2 * R}" rx="${R * 0.5}"/>`; })()
            : `<circle r="${R}"/>`;
          shapes += `<g class="${cls}" transform="translate(${p.x} ${p.y})">${shape}<text font-size="${FS}">${esc(n.label)}</text></g>`;
          if (n.id in st.vals) {
            const v = st.vals[n.id];
            const b = badgeAt(n.id, !!st.ret[n.id], String(v));
            badges += `<g transform="translate(${b.x} ${b.y})">${badgeSvg(v, animate && st.newVal === n.id ? ' new' : '')}</g>`;
          }
        }
        layer.innerHTML = edges + labels + shapes + badges;
      }

      function drawStack(st, animate) {
        const topIdx = st.stack.length - 1;
        const kid = (lbl, v, cls = '') => `<span class="kid"><span class="lbl">${lbl}</span><span class="val${cls}">${fmt(v)}</span></span>`;
        const op = sym => `<span class="kid op"><span class="lbl"></span><span class="val">${sym}</span></span>`;
        const tf = v => v === true ? ' t' : v === false ? ' f' : '';
        stackBox.innerHTML = st.stack.map((f, i) => {
          const n = nodes[f.node];
          let body = '';
          if (n.kind === 'block') body = kid('comando', `${f.i + 1}/${n.children.length}`);
          else if (n.kind === 'assign') body = kid('children[0]', nodes[n.children[0]].label, ' name') + op('=') + kid('children[1]', f.kids[1]);
          else if (n.kind === 'print') body = op('print') + kid('children[0]', f.kids[0]);
          else if (n.kind === 'if') body = kid('children[0]', f.kids[0], tf(f.kids[0]));
          else if (n.kind === 'while') body = kid('volta', f.iter) + kid('children[0]', f.kids[0], tf(f.kids[0]));
          else if (n.kind === 'bin') body = kid('children[0]', f.kids[0]) + op(n.label) + kid('children[1]', f.kids[1]);
          else if (n.kind === 'unary') body = op(n.label) + kid('children[0]', f.kids[0]);
          const isNew = animate && i === topIdx && st.stack.length > lastLen;
          return `<div class="fe-frame${i === topIdx ? ' active' : ''}${isNew ? ' enter' : ''}">
            <b>evaluate(${esc(n.label)})</b>${body ? `<div class="fe-kids">${body}</div>` : ''}
          </div>`;
        }).join('');
        lastLen = st.stack.length;
        const el = stackBox.querySelector('.enter');
        if (el) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter')));
      }

      function drawSym(st) {
        const hi = st.symHi;
        symBox.innerHTML = '<div class="fe-sym-row head"><span>nome</span><span>valor</span></div>' +
          (st.sym.length
            ? st.sym.map(e => `<div class="fe-sym-row${hi && hi.name === e.name ? ' ' + hi.mode : ''}"><span class="nm">${esc(e.name)}</span><span class="vv">${e.value}</span></div>`).join('')
            : '<div class="fe-empty">(vazia)</div>');
      }

      function drawOut(st) {
        outBox.innerHTML = st.out.length
          ? st.out.map((v, i) => `<div class="fe-out-line${st.outNew && i === st.out.length - 1 ? ' new' : ''}">${esc(v)}</div>`).join('')
          : '<div class="fe-empty">(nada ainda)</div>';
      }

      function paint(st, animate) {
        const top = st.stack[st.stack.length - 1];
        const span = top && top.node !== rootId ? nodes[top.node] : null;
        tokSpans.forEach(el => {
          const i = Number(el.dataset.t);
          el.classList.toggle('cur', !!span && i >= span.ts && i < span.te);
        });
        drawTree(st, animate);
        drawStack(st, animate);
        drawSym(st);
        drawOut(st);
        msg.textContent = st.msg;
        msg.classList.toggle('err', !!st.err);
        astBox.classList.toggle('err', !!st.err);
      }

      function travel(anim, st, done) {
        let a, b;
        const has = anim.kind === 'ret' && anim.from in st.vals;
        if (anim.kind === 'call') {
          a = toward(P[anim.from], P[anim.to], R);
          b = toward(P[anim.to], P[anim.from], R);
          mover.innerHTML = '<circle r="8" class="mv-dot"/>';
        } else if (has) {
          const v = st.vals[anim.from];
          a = badgeAt(anim.from, false, String(v));
          b = badgeAt(anim.from, true, String(v));
          mover.innerHTML = badgeSvg(v);
        } else {
          a = toward(P[anim.from], P[anim.to], R);
          b = toward(P[anim.to], P[anim.from], R);
          mover.innerHTML = '<circle r="7" class="mv-dot back"/>';
        }
        mover.style.display = '';
        const dur = Math.min(700, delay * 0.55);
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
          if (st.anim.kind === 'ret' && st.anim.from in prev.vals) {
            const hidden = { ...prev, vals: { ...prev.vals } };
            delete hidden.vals[st.anim.from];
            drawTree(hidden, false);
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

  const init = () => document.querySelectorAll('.floweval').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
