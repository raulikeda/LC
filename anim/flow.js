(() => {
  // ---------- Estilo ----------
  if (!document.getElementById('fl-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="fl-style">
      .fl-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .fl-top { display: grid; grid-template-columns: 360px 765px; gap: 15px; align-items: stretch; }
      .fl-bottom { display: grid; grid-template-columns: 520px 600px; gap: 20px; align-items: start; }
      .fl-leftcol { display: flex; flex-direction: column; gap: 6px; }
      /* Código */
      .fl-code { border: 2px solid #ccc; border-radius: 10px; padding: 6px 12px; }
      .fl-codehead { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
      .fl-plabel { font: italic 16px sans-serif; color: #888; }
      .fl-line { font: 18px/25px ui-monospace, monospace; white-space: pre; }
      .fl-ln { display: inline-block; width: 22px; margin-right: 10px; text-align: right; color: #bbb; font-size: 13px; }
      .fl-t { border-radius: 4px; padding: 0 1px; transition: all .25s; }
      .fl-t.kw { color: #c0392b; }
      .fl-t.done { opacity: .3; }
      .fl-t.next { background: #fdebd0; box-shadow: 0 0 0 2px #e67e22; opacity: 1; }
      .fl-eol { color: #bbb; font-size: 15px; }
      .fl-eol.next { color: #e67e22; }
      .fl-next { display: flex; align-items: center; gap: 6px; font: italic bold 14px sans-serif; color: #e67e22; }
      .fl-tok {
        min-width: 70px; padding: 2px 8px; border-radius: 6px; color: #fff; text-align: center;
        font: bold 13px/18px ui-monospace, monospace; transition: all .3s;
      }
      .fl-tok small { font-weight: normal; opacity: .85; margin-left: 4px; }
      .fl-tok.num  { background: #2e86c1; }
      .fl-tok.iden { background: #16a085; }
      .fl-tok.kw   { background: #34495e; }
      .fl-tok.op   { background: #d35400; }
      .fl-tok.par  { background: #8e44ad; }
      .fl-tok.eol, .fl-tok.eof { background: #7f8c8d; }
      .fl-tok.err  { background: #c0392b; }
      .fl-tok.none { background: #fff; color: #bbb; border: 1px dashed #ccc; }
      .fl-tok.enter { opacity: 0; transform: scale(.7); }
      /* Diagramas */
      .fl-dg { transition: opacity .3s; }
      .fl-dg.idle { opacity: .4; }
      .fl-svg { display: block; }
      .fl-svg .fl-label { font: italic 16px sans-serif; }
      .fl-svg .rail { fill: none; stroke: #333; stroke-width: 2; }
      .fl-svg .arrow { fill: #333; }
      .fl-svg .node rect { fill: #fff; stroke: #333; stroke-width: 2; transition: fill .3s, stroke .3s; }
      .fl-svg .node text { font: bold 16px ui-monospace, monospace; text-anchor: middle; dominant-baseline: central; }
      .fl-svg .node text.nt { font: italic 15px sans-serif; }
      .fl-svg .node.on rect { fill: #fdebd0; stroke: #e67e22; }
      .fl-svg .dot circle { fill: #e67e22; stroke: #fff; stroke-width: 2; }
      .fl-svg .dot.wait circle { fill: #bbb; }
      /* AST */
      .fl-ast { border: 2px solid #ccc; border-radius: 10px; transition: border-color .3s; }
      .fl-ast.err { border-color: #c0392b; }
      .fl-ast svg { display: block; width: 761px; height: 246px; }
      .fl-ast .fl-ast-label { font: italic 18px sans-serif; fill: #888; }
      .fl-ast line { stroke: #555; stroke-width: 2; }
      .fl-ast line.hole { stroke: #aaa; stroke-dasharray: 5 4; }
      .fl-ast .an text {
        font-family: ui-monospace, monospace; font-weight: bold;
        text-anchor: middle; dominant-baseline: central; fill: #fff;
      }
      .fl-ast .an.num circle    { fill: #2e86c1; }
      .fl-ast .an.iden circle   { fill: #16a085; }
      .fl-ast .an.bin circle    { fill: #d35400; }
      .fl-ast .an.unary circle  { fill: #fff; stroke: #d35400; stroke-width: 3; }
      .fl-ast .an.unary text    { fill: #d35400; }
      .fl-ast .an.assign circle { fill: #34495e; }
      .fl-ast .an.block rect, .fl-ast .an.print rect, .fl-ast .an.vardecl rect,
      .fl-ast .an.if rect, .fl-ast .an.while rect { fill: #34495e; }
      .fl-ast .an.type rect     { fill: #7f8c8d; }
      .fl-ast .an.hole circle   { fill: #fff; stroke: #aaa; stroke-width: 2; stroke-dasharray: 4 3; }
      .fl-ast .an.hole text     { fill: #aaa; }
      .fl-ast .an.new circle, .fl-ast .an.new rect   { stroke: #f5b041; stroke-width: 5; }
      .fl-ast .an.root circle, .fl-ast .an.root rect { stroke: #27ae60; stroke-width: 5; }
      .fl-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .fl-msg.err { color: #c0392b; font-weight: bold; }
    </style>`);
  }

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // ---------- Tokens (ln = linha; s..e = colunas na linha) ----------
  const KEYWORDS = { var: 'VAR', int: 'TYPE', print: 'PRINT', if: 'IF', while: 'WHILE' };
  const OPS2 = { '==': 'EQ', '!=': 'NE', '<=': 'LE', '>=': 'GE' };
  const OPS1 = {
    '+': 'PLUS', '-': 'MINUS', '*': 'STAR', '/': 'SLASH', '=': 'ASSIGN', '<': 'LT', '>': 'GT',
    '(': 'LPAREN', ')': 'RPAREN', '{': 'LBRACE', '}': 'RBRACE',
  };
  const REL = { EQ: 1, NE: 1, LT: 1, GT: 1, LE: 1, GE: 1 };
  const catOf = t =>
    t.type === 'INT' ? 'num' : t.type === 'IDEN' ? 'iden' : t.kw ? 'kw' :
    /PAREN|BRACE/.test(t.type) ? 'par' : t.type === 'EOL' ? 'eol' : t.type === 'EOF' ? 'eof' :
    t.type === 'ERRO' ? 'err' : 'op';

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
      toks.push({ type: 'EOL', val: '↵', ln, s: line.length, e: line.length });
    });
    toks.push({ type: 'EOF', val: '', ln: lines.length, s: 0, e: 0 });
    toks.forEach(t => { t.cat = catOf(t); });
    return toks;
  }

  // ---------- Parser descendente recursivo construindo a AST ----------
  //   program   = statement { statement }                      → Block
  //   statement = [ var iden int | iden '=' expr | print '(' expr ')'
  //               | if expr block | while expr block ] eol
  //   block     = '{' eol { statement } '}'                    → Block
  //   expr      = (recolhido nesta animação: a subárvore aparece montada)
  function trace(toks) {
    const steps = [], stack = [], nodes = [];
    let k = 0, ids = 0, newId = null;
    const frame = type => ({ id: ids++, type, at: 'start', node: null });
    const top = () => stack[stack.length - 1];
    const L = id => nodes[id].label;
    const mk = (label, kind, children, s) => {
      const id = nodes.length;
      nodes.push({ id, label, kind, children, s });
      newId = id;
      return id;
    };
    const attach = (parent, idx, child) => { nodes[parent].children[idx] = child; newId = parent; };
    const snap = (msg, err = false, rootId = null) => {
      steps.push({
        k, stack: stack.map(f => ({ ...f })),
        nodes: nodes.map(n => ({ ...n, children: n.children.slice() })),
        newId, rootId, msg, err,
      });
      newId = null;
    };
    const STOP = {};
    const expect = (type, who) => {
      if (toks[k].type !== type) { snap(`${who}: esperava ${type}, mas next é ${toks[k].type}`, true); throw STOP; }
    };
    const text = (a, b) => toks.slice(a, b).map(t => t.val).join(' ');

    // expr recolhido: monta a subárvore inteira sem animar os diagramas internos
    function exprSilent() {
      const fail = () => { snap(`expr: não reconheceu a expressão em ${toks[k].type}`, true); throw STOP; };
      const factor = () => {
        const t = toks[k];
        if (t.type === 'INT') { k++; return mk(t.val, 'num', [], k - 1); }
        if (t.type === 'IDEN') { k++; return mk(t.val, 'iden', [], k - 1); }
        if (t.type === 'PLUS' || t.type === 'MINUS') { const s = k++; const c = factor(); return mk(t.val, 'unary', [c], s); }
        if (t.type === 'LPAREN') { k++; const n = cmp(); if (toks[k].type !== 'RPAREN') fail(); k++; return n; }
        fail();
      };
      const term = () => {
        let n = factor();
        while (toks[k].type === 'STAR' || toks[k].type === 'SLASH') { const op = toks[k++].val; n = mk(op, 'bin', [n, factor()], nodes[n].s); }
        return n;
      };
      const arith = () => {
        let n = term();
        while (toks[k].type === 'PLUS' || toks[k].type === 'MINUS') { const op = toks[k++].val; n = mk(op, 'bin', [n, term()], nodes[n].s); }
        return n;
      };
      const cmp = () => {
        let n = arith();
        if (REL[toks[k].type]) { const op = toks[k++].val; n = mk(op, 'bin', [n, arith()], nodes[n].s); }
        return n;
      };
      const start = k;
      const root = cmp();
      newId = root;
      return { root, src: text(start, k) };
    }

    // Chama o expr recolhido a partir de um statement (in → out na mesma linha do diagrama)
    function callExpr(f, inAt, outAt, parent, idx, role) {
      f.at = inAt;
      snap(`statement: chama expr${role ? ` (${role})` : ''}`);
      const { root, src } = exprSilent();
      snap(`expr (já vista) monta a subárvore de ${src}`);
      f.at = outAt;
      attach(parent, idx, root);
      snap(`statement: expr retornou nó ${L(root)} → vira children[${idx}] de ${L(parent)}`);
    }

    // Chama block a partir de um statement
    function callBlock(f, inAt, outAt, parent) {
      f.at = inAt; stack.push(frame('block'));
      snap('statement: chama block');
      const b = block();
      stack.pop(); f.at = outAt;
      attach(parent, 1, b);
      snap(`statement: block retornou nó Block → vira children[1] (corpo) de ${L(parent)}`);
    }
    function program() {
      const f = top();
      f.node = mk('Block', 'block', [], -1);
      snap('program: cria nó Block');
      let first = true;
      while (toks[k].type !== 'EOF') {
        const idx = nodes[f.node].children.length;
        nodes[f.node].children.push(null);
        f.at = 'sIn'; stack.push(frame('statement'));
        snap(first
          ? `program: next é ${toks[k].type}, não é EOF → desce pelo laço e chama statement`
          : `program: next é ${toks[k].type}, não é EOF → volta pelo laço e chama statement`);
        first = false;
        const v = statement();
        stack.pop(); f.at = 'sOut';
        if (v === null) { nodes[f.node].children.splice(idx, 1); snap('program: statement vazio, nada a adicionar'); }
        else { attach(f.node, idx, v); snap(`program: statement retornou nó ${L(v)} → vira filho do Block`); }
      }
      f.at = 'end';
      snap(first
        ? 'program: next é EOF → programa vazio, segue direto para o fim'
        : 'program: next é EOF → sai do laço, fim do diagrama');
      return f.node;
    }

    function block() {
      const f = top();
      expect('LBRACE', 'block');
      f.node = mk('Block', 'block', [], k);
      k++; f.at = 'lbrace';
      snap('block: consome { → cria nó Block');
      expect('EOL', 'block');
      k++; f.at = 'beol';
      snap('block: consome EOL');
      let first = true;
      while (toks[k].type !== 'RBRACE') {
        if (toks[k].type === 'EOF') { snap('block: esperava }, mas o programa acabou', true); throw STOP; }
        const idx = nodes[f.node].children.length;
        nodes[f.node].children.push(null);
        f.at = 'sIn'; stack.push(frame('statement'));
        snap(first ? 'block: chama statement' : `block: next é ${toks[k].type}, não é } → chama statement`);
        first = false;
        const v = statement();
        stack.pop(); f.at = 'sOut';
        if (v === null) { nodes[f.node].children.splice(idx, 1); snap('block: statement vazio, nada a adicionar'); }
        else { attach(f.node, idx, v); snap(`block: statement retornou nó ${L(v)} → vira filho do Block`); }
      }
      k++; f.at = 'rbrace';
      snap(first ? 'block: next é } → bloco vazio, consome }' : 'block: next é } → consome }');
      f.at = 'end';
      snap('block: fim do diagrama → retorna nó Block');
      return f.node;
    }

    function statement() {
      const f = top();
      const t = toks[k];
      if (t.type === 'VAR') {
        f.node = mk('var', 'vardecl', [null], k);
        k++; f.at = 'var';
        snap('statement: consome VAR → cria nó var (nome pendente)');
        expect('IDEN', 'statement');
        attach(f.node, 0, mk(toks[k].val, 'iden', [], k));
        k++; f.at = 'viden';
        snap(`statement: consome IDEN ${toks[k - 1].val} → vira children[0] de var`);
        expect('TYPE', 'statement');
        nodes[f.node].label = `var:${toks[k].val}`;
        newId = f.node;
        k++; f.at = 'vtype';
        snap(`statement: consome o tipo ${toks[k - 1].val} → fica guardado no próprio nó (var:${toks[k - 1].val})`);
      } else if (t.type === 'IDEN') {
        const name = mk(t.val, 'iden', [], k);
        k++; f.at = 'aiden'; f.node = name;
        snap(`statement: consome IDEN ${t.val} → cria nó ${t.val}`);
        expect('ASSIGN', 'statement');
        f.node = mk('=', 'assign', [name, null], nodes[name].s);
        k++; f.at = 'assign';
        snap(`statement: consome ASSIGN → cria nó = com filho esquerdo ${t.val}`);
        callExpr(f, 'aIn', 'aOut', f.node, 1, '');
      } else if (t.type === 'PRINT') {
        f.node = mk('print', 'print', [null], k);
        k++; f.at = 'print';
        snap('statement: consome PRINT → cria nó print');
        expect('LPAREN', 'statement');
        k++; f.at = 'lparen';
        snap('statement: consome LPAREN');
        callExpr(f, 'pIn', 'pOut', f.node, 0, '');
        expect('RPAREN', 'statement');
        k++; f.at = 'rparen';
        snap('statement: consome RPAREN');
      } else if (t.type === 'IF') {
        f.node = mk('if', 'if', [null, null], k);
        k++; f.at = 'if';
        snap('statement: consome IF → cria nó if com condição e corpo pendentes');
        callExpr(f, 'iIn', 'iOut', f.node, 0, 'condição');
        callBlock(f, 'ibIn', 'ibOut', f.node);
      } else if (t.type === 'WHILE') {
        f.node = mk('while', 'while', [null, null], k);
        k++; f.at = 'while';
        snap('statement: consome WHILE → cria nó while com condição e corpo pendentes');
        callExpr(f, 'wIn', 'wOut', f.node, 0, 'condição');
        callBlock(f, 'wbIn', 'wbOut', f.node);
      }
      expect('EOL', 'statement');
      k++; f.at = 'eol';
      snap(f.node === null ? 'statement: linha vazia → consome EOL' : 'statement: consome EOL');
      f.at = 'end';
      snap(f.node === null ? 'statement: fim → não retorna nó' : `statement: fim do diagrama → retorna nó ${L(f.node)}`);
      return f.node;
    }

    stack.push(frame('program'));
    snap('Início: lê o primeiro token como next');
    try {
      const v = program();
      k++;
      snap('consome EOF → AST completa, raiz Block', false, v);
    } catch (e) { if (e !== STOP) throw e; }
    return steps;
  }

  // ---------- Layout da AST (floresta, larguras reais) ----------
  const AW = 761, AH = 246, TOP = 36, BOTTOM = 20;
  const holeKey = (parent, i) => `h${parent}_${i}`;
  const RECT = { block: 1, print: 1, vardecl: 1, type: 1, if: 1, while: 1 };

  function layoutAst(nodes) {
    const isChild = new Set(nodes.flatMap(n => n.children.filter(c => c !== null)));
    const roots = nodes.filter(n => !isChild.has(n.id)).sort((a, b) => a.s - b.s);
    let maxD = 0;
    const depth = (n, d) => {
      maxD = Math.max(maxD, d);
      n.children.forEach(c => { if (c === null) maxD = Math.max(maxD, d + 1); else depth(nodes[c], d + 1); });
    };
    roots.forEach(n => depth(n, 0));
    const DY = maxD ? Math.min(46, (AH - TOP - BOTTOM) / maxD) : 0;
    const r = Math.max(9, Math.min(15, (DY || 99) / 2 - 2));
    const fs = Math.round(r * 1.05);
    const GAP = 12, ROOT_GAP = 30;
    const ownW = n => RECT[n.kind] ? Math.max(2 * r, 10 + n.label.length * fs * 0.62) : 2 * r;
    const info = {};
    const measure = n => {
      const ws = n.children.map(c => c === null ? 2 * r : measure(nodes[c]));
      const sum = ws.reduce((a, b) => a + b, 0) + GAP * Math.max(0, ws.length - 1);
      const w = Math.max(ownW(n), sum);
      info[n.id] = { ws, sum, w };
      return w;
    };
    const pos = {};
    const place = (n, left, d) => {
      const { ws, sum, w } = info[n.id];
      const y = TOP + d * DY;
      if (!ws.length) { pos[n.id] = { x: left + w / 2, y }; return; }
      let x = left + (w - sum) / 2;
      const centers = [];
      n.children.forEach((c, i) => {
        if (c === null) { pos[holeKey(n.id, i)] = { x: x + ws[i] / 2, y: y + DY }; centers.push(x + ws[i] / 2); }
        else { place(nodes[c], x, d + 1); centers.push(pos[c].x); }
        x += ws[i] + GAP;
      });
      pos[n.id] = { x: (centers[0] + centers[centers.length - 1]) / 2, y };
    };
    const widths = roots.map(measure);
    const total = widths.reduce((a, b) => a + b, 0) + ROOT_GAP * Math.max(0, roots.length - 1);
    let left = 0;
    roots.forEach((n, i) => { place(n, left, 0); left += widths[i] + ROOT_GAP; });
    const avail = AW - 30;
    const sx = total > avail ? avail / total : 1;
    const x0 = (AW - total * sx) / 2;
    for (const key in pos) pos[key].x = x0 + pos[key].x * sx;
    return { pos, r, fs };
  }

  // ---------- Diagramas ----------
  const PROGRAM_GEO = {
    pos: { start: [40, 40], sIn: [318, 78], sOut: [202, 78], end: [480, 40] },
    routes: {
      'start>end':  'M40 40 H480',
      'start>sIn':  'M40 40 H320 Q335 40 335 55 V63 Q335 78 320 78 H318',
      'sIn>sOut':   'M318 78 H202',
      'sOut>sIn':   'M202 78 H180 Q165 78 165 63 V55 Q165 40 180 40 H320 Q335 40 335 55 V63 Q335 78 320 78 H318',
      'sOut>end':   'M202 78 H180 Q165 78 165 63 V55 Q165 40 180 40 H480',
    },
    node: { sIn: 'statement', sOut: 'statement' },
  };
  const PROGRAM_SVG = `<svg class="fl-svg" viewBox="0 0 520 95" style="width:520px">
    <text x="8" y="18" class="fl-label">program:</text>
    <path class="rail" d="M40 40 H474"/>
    <path class="rail" d="M320 40 Q335 40 335 55 V63 Q335 78 320 78 H180 Q165 78 165 63 V55 Q165 40 180 40"/>
    <polygon class="arrow" points="311,78 319,74 319,82"/>
    <circle cx="40" cy="40" r="6" fill="#333"/>
    <circle cx="480" cy="40" r="6" fill="#fff" stroke="#333" stroke-width="2.5"/>
    <circle cx="480" cy="40" r="2.5" fill="#333"/>
    <path class="route" d="" fill="none" stroke="none"/>
    <g class="dots"></g>
    <g class="node" data-n="statement"><rect x="210" y="65" width="100" height="26" rx="0"/><text x="260" y="78" class="nt">statement</text></g>
  </svg>`;

  const BLOCK_GEO = {
    pos: { start: [20, 40], lbrace: [88, 40], beol: [158, 40], sIn: [298, 80], sOut: [182, 80], rbrace: [368, 40], end: [400, 40] },
    routes: {
      'start>lbrace': 'M20 40 H88',
      'lbrace>beol':  'M88 40 H158',
      'beol>rbrace':  'M158 40 H368',
      'beol>sIn':     'M158 40 H300 Q315 40 315 55 V65 Q315 80 300 80 H298',
      'sIn>sOut':     'M298 80 H182',
      'sOut>sIn':     'M182 80 H180 Q165 80 165 65 V55 Q165 40 180 40 H300 Q315 40 315 55 V65 Q315 80 300 80 H298',
      'sOut>rbrace':  'M182 80 H180 Q165 80 165 65 V55 Q165 40 180 40 H368',
      'rbrace>end':   'M368 40 H400',
    },
    node: { lbrace: 'lbrace', beol: 'beol', sIn: 'statement', sOut: 'statement', rbrace: 'rbrace' },
  };
  const BLOCK_SVG = `<svg class="fl-svg" viewBox="0 0 420 100" style="width:520px">
    <text x="8" y="16" class="fl-label">block:</text>
    <path class="rail" d="M20 40 H394"/>
    <path class="rail" d="M300 40 Q315 40 315 55 V65 Q315 80 300 80 H180 Q165 80 165 65 V55 Q165 40 180 40"/>
    <polygon class="arrow" points="291,80 299,76 299,84"/>
    <circle cx="20" cy="40" r="6" fill="#333"/>
    <circle cx="400" cy="40" r="6" fill="#fff" stroke="#333" stroke-width="2.5"/>
    <circle cx="400" cy="40" r="2.5" fill="#333"/>
    <path class="route" d="" fill="none" stroke="none"/>
    <g class="dots"></g>
    <g class="node" data-n="lbrace"><rect x="50" y="28" width="30" height="24" rx="12"/><text x="65" y="40">{</text></g>
    <g class="node" data-n="beol"><rect x="100" y="28" width="50" height="24" rx="12"/><text x="125" y="40">eol</text></g>
    <g class="node" data-n="statement"><rect x="190" y="67" width="100" height="26" rx="0"/><text x="240" y="80" class="nt">statement</text></g>
    <g class="node" data-n="rbrace"><rect x="330" y="28" width="30" height="24" rx="12"/><text x="345" y="40">}</text></g>
  </svg>`;

  // statement: cinco caminhos além do vazio; cada linha tem sua altura y
  const SY = { var: 64, assign: 98, print: 132, if: 166, while: 200 };
  const down = (y, x) => `M20 30 H30 Q40 30 40 40 V${y - 10} Q40 ${y} 50 ${y} H${x}`;
  const up = (y, x) => `M${x} ${y} H380 Q390 ${y} 390 ${y - 10} V40 Q390 30 400 30 H478`;
  const hz = (y, a, b) => `M${a} ${y} H${b}`;
  const STATEMENT_GEO = {
    pos: {
      start: [20, 30], eol: [478, 30], end: [500, 30],
      var: [128, SY.var], viden: [208, SY.var], vtype: [278, SY.var],
      aiden: [138, SY.assign], assign: [184, SY.assign], aIn: [190, SY.assign], aOut: [284, SY.assign],
      print: [138, SY.print], lparen: [184, SY.print], pIn: [190, SY.print], pOut: [284, SY.print], rparen: [330, SY.print],
      if: [118, SY.if], iIn: [124, SY.if], iOut: [218, SY.if], ibIn: [224, SY.if], ibOut: [318, SY.if],
      while: [148, SY.while], wIn: [154, SY.while], wOut: [248, SY.while], wbIn: [254, SY.while], wbOut: [348, SY.while],
    },
    routes: {
      'start>eol': 'M20 30 H478',
      'start>var': down(SY.var, 128), 'var>viden': hz(SY.var, 128, 208), 'viden>vtype': hz(SY.var, 208, 278), 'vtype>eol': up(SY.var, 278),
      'start>aiden': down(SY.assign, 138), 'aiden>assign': hz(SY.assign, 138, 184), 'assign>aIn': hz(SY.assign, 184, 190),
      'aIn>aOut': hz(SY.assign, 190, 284), 'aOut>eol': up(SY.assign, 284),
      'start>print': down(SY.print, 138), 'print>lparen': hz(SY.print, 138, 184), 'lparen>pIn': hz(SY.print, 184, 190),
      'pIn>pOut': hz(SY.print, 190, 284), 'pOut>rparen': hz(SY.print, 284, 330), 'rparen>eol': up(SY.print, 330),
      'start>if': down(SY.if, 118), 'if>iIn': hz(SY.if, 118, 124), 'iIn>iOut': hz(SY.if, 124, 218),
      'iOut>ibIn': hz(SY.if, 218, 224), 'ibIn>ibOut': hz(SY.if, 224, 318), 'ibOut>eol': up(SY.if, 318),
      'start>while': down(SY.while, 148), 'while>wIn': hz(SY.while, 148, 154), 'wIn>wOut': hz(SY.while, 154, 248),
      'wOut>wbIn': hz(SY.while, 248, 254), 'wbIn>wbOut': hz(SY.while, 254, 348), 'wbOut>eol': up(SY.while, 348),
      'eol>end': 'M478 30 H500',
    },
    node: {
      var: 'var', viden: 'viden', vtype: 'vtype',
      aiden: 'aiden', assign: 'assign', aIn: 'aexpr', aOut: 'aexpr',
      print: 'print', lparen: 'lparen', pIn: 'pexpr', pOut: 'pexpr', rparen: 'rparen',
      if: 'if', iIn: 'iexpr', iOut: 'iexpr', ibIn: 'iblock', ibOut: 'iblock',
      while: 'while', wIn: 'wexpr', wOut: 'wexpr', wbIn: 'wblock', wbOut: 'wblock',
      eol: 'eol',
    },
  };
  const term = (n, x, y, w, label) =>
    `<g class="node" data-n="${n}"><rect x="${x}" y="${y - 12}" width="${w}" height="24" rx="12"/><text x="${x + w / 2}" y="${y}">${label}</text></g>`;
  const nterm = (n, x, y, w, label) =>
    `<g class="node" data-n="${n}"><rect x="${x}" y="${y - 13}" width="${w}" height="26" rx="0"/><text x="${x + w / 2}" y="${y}" class="nt">${label}</text></g>`;
  const STATEMENT_SVG = `<svg class="fl-svg" viewBox="0 0 520 220" style="width:600px">
    <text x="8" y="14" class="fl-label">statement:</text>
    <path class="rail" d="M20 30 H494"/>
    <path class="rail" d="M30 30 Q40 30 40 40 V190 Q40 200 50 200 H380 Q390 200 390 190 V40 Q390 30 400 30"/>
    ${[SY.var, SY.assign, SY.print, SY.if].map(y => `<path class="rail" d="M40 ${y - 10} Q40 ${y} 50 ${y} H380 Q390 ${y} 390 ${y - 10}"/>`).join('')}
    <circle cx="20" cy="30" r="6" fill="#333"/>
    <circle cx="500" cy="30" r="6" fill="#fff" stroke="#333" stroke-width="2.5"/>
    <circle cx="500" cy="30" r="2.5" fill="#333"/>
    <path class="route" d="" fill="none" stroke="none"/>
    <g class="dots"></g>
    ${term('eol', 420, 30, 50, 'eol')}
    ${term('var', 70, SY.var, 50, 'var')}${term('viden', 140, SY.var, 60, 'iden')}${term('vtype', 220, SY.var, 50, 'int')}
    ${term('aiden', 70, SY.assign, 60, 'iden')}${term('assign', 150, SY.assign, 26, '=')}${nterm('aexpr', 196, SY.assign, 80, 'expr')}
    ${term('print', 70, SY.print, 60, 'print')}${term('lparen', 150, SY.print, 26, '(')}${nterm('pexpr', 196, SY.print, 80, 'expr')}${term('rparen', 296, SY.print, 26, ')')}
    ${term('if', 70, SY.if, 40, 'if')}${nterm('iexpr', 130, SY.if, 80, 'expr')}${nterm('iblock', 230, SY.if, 80, 'block')}
    ${term('while', 70, SY.while, 70, 'while')}${nterm('wexpr', 160, SY.while, 80, 'expr')}${nterm('wblock', 260, SY.while, 80, 'block')}
  </svg>`;

  const GEO = { program: PROGRAM_GEO, statement: STATEMENT_GEO, block: BLOCK_GEO };
  const SVGS = { program: PROGRAM_SVG, statement: STATEMENT_SVG, block: BLOCK_SVG };
  const TYPES = ['program', 'statement', 'block'];
  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

  // ---------- Animação ----------
  function setup(root) {
    const delay = Number(root.dataset.delay) || 1300;
    let raf = null, astRaf = null;

    function build(src) {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(astRaf);
      const lines = src.replace(/\\n/g, '\n').split('\n').map(l => l.replace(/\s+$/, ''));
      const toks = tokenize(lines);
      const steps = trace(toks);

      const codeHtml = lines.map((line, ln) => {
        let html = '', col = 0;
        toks.forEach((t, i) => {
          if (t.ln !== ln) return;
          if (t.type === 'EOL') {
            html += esc(line.slice(col)) + ` <span class="fl-t fl-eol" data-t="${i}">↵</span>`;
            col = line.length;
          } else {
            html += esc(line.slice(col, t.s)) + `<span class="fl-t${t.kw ? ' kw' : ''}" data-t="${i}">${esc(t.val)}</span>`;
            col = t.e;
          }
        });
        return `<div class="fl-line"><span class="fl-ln">${ln + 1}</span>${html}</div>`;
      }).join('');

      const dg = t => `<div class="fl-dg" data-c="${t}">${SVGS[t]}</div>`;
      root.innerHTML = `<div class="fl-wrap">
        <div class="fl-top">
          <div class="fl-code">
            <div class="fl-codehead"><span class="fl-plabel">código</span><span class="fl-next">next <span class="fl-nextbox"></span></span></div>
            ${codeHtml}
          </div>
          <div class="fl-ast">
            <svg viewBox="0 0 ${AW} ${AH}">
              <text x="12" y="24" class="fl-ast-label">AST</text>
              <g class="fl-ast-layer"></g>
            </svg>
          </div>
        </div>
        <div class="fl-bottom">
          <div class="fl-leftcol">${dg('program')}${dg('block')}</div>
          ${dg('statement')}
        </div>
        <div class="fl-msg"></div>
      </div>`;
      const wrap = root.querySelector('.fl-wrap');
      const tokSpans = root.querySelectorAll('.fl-t');
      const nextBox = root.querySelector('.fl-nextbox');
      const astBox = root.querySelector('.fl-ast');
      const astLayer = root.querySelector('.fl-ast-layer');
      const msg = root.querySelector('.fl-msg');
      const D = {};
      for (const t of TYPES) {
        const col = root.querySelector(`[data-c=${t}]`);
        D[t] = { col, route: col.querySelector('.route'), dots: col.querySelector('.dots'), nodes: col.querySelectorAll('.node') };
      }
      let shownK = -1, astPos = {}, astKey = '';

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

      function travel(d, dot, path, done) {
        d.route.setAttribute('d', path);
        const len = d.route.getTotalLength();
        const dur = Math.min(1000, delay * 0.6, Math.max(400, len * 3.5));
        const t0 = performance.now();
        const frame = now => {
          const t = Math.min(1, (now - t0) / dur);
          const p = d.route.getPointAtLength(ease(t) * len);
          dot.setAttribute('transform', `translate(${p.x} ${p.y})`);
          if (t < 1) raf = requestAnimationFrame(frame);
          else done();
        };
        raf = requestAnimationFrame(frame);
      }

      function drawAst(st, P, grow, r, fs) {
        let edges = '', holes = '', shapes = '';
        for (const n of st.nodes) {
          n.children.forEach((c, i) => {
            const key = c === null ? holeKey(n.id, i) : c;
            const a = P[n.id], b = P[key];
            edges += `<line class="${c === null ? 'hole' : ''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" opacity="${Math.min(grow(n.id), grow(key))}"/>`;
            if (c === null) holes += `<g class="an hole" transform="translate(${b.x} ${b.y}) scale(${grow(key)})"><circle r="${r}"/><text font-size="${fs}">?</text></g>`;
          });
        }
        for (const n of st.nodes) {
          const p = P[n.id];
          const cls = `an ${n.kind}${n.id === st.newId ? ' new' : ''}${n.id === st.rootId ? ' root' : ''}`;
          const shape = RECT[n.kind]
            ? (() => { const w = Math.max(2 * r, 10 + n.label.length * fs * 0.62); return `<rect x="${-w / 2}" y="${-r}" width="${w}" height="${2 * r}" rx="${r * 0.5}"/>`; })()
            : `<circle r="${r}"/>`;
          shapes += `<g class="${cls}" transform="translate(${p.x} ${p.y}) scale(${grow(n.id)})">${shape}<text font-size="${fs}">${esc(n.label)}</text></g>`;
        }
        astLayer.innerHTML = edges + holes + shapes;
      }

      function showAst(st, animate) {
        cancelAnimationFrame(astRaf);
        const { pos: target, r, fs } = layoutAst(st.nodes);
        const key = st.nodes.map(n => n.children.join(',')).join('|') + `:${st.rootId}:${st.newId}`;
        if (!animate || key === astKey) {
          astKey = key; astPos = target;
          drawAst(st, target, () => 1, r, fs);
          return;
        }
        astKey = key;
        const from = astPos;
        const dur = Math.min(500, delay * 0.4);
        const t0 = performance.now();
        const frame = now => {
          const t = Math.min(1, (now - t0) / dur), e = ease(t);
          const P = {};
          for (const kk in target) {
            const a = from[kk], b = target[kk];
            P[kk] = a ? { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e } : b;
          }
          drawAst(st, P, kk => (from[kk] ? 1 : e), r, fs);
          if (t < 1) astRaf = requestAnimationFrame(frame);
          else astPos = target;
        };
        astRaf = requestAnimationFrame(frame);
      }

      function paint(st, animate) {
        tokSpans.forEach(el => {
          const i = Number(el.dataset.t);
          el.classList.toggle('next', i === st.k);
          el.classList.toggle('done', i < st.k);
        });
        const next = toks[st.k];
        const grew = animate && st.k > shownK;
        shownK = st.k;
        nextBox.innerHTML = next
          ? `<span class="fl-tok ${next.cat}${grew ? ' enter' : ''}">${next.type}${next.type !== 'EOL' && next.val ? `<small>${esc(next.val)}</small>` : ''}</span>`
          : '<span class="fl-tok none">fim</span>';
        const el = nextBox.querySelector('.enter');
        if (el) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter')));

        const topIdx = st.stack.length - 1;
        const topType = st.stack[topIdx].type;
        for (const t of TYPES) {
          const d = D[t];
          d.col.classList.toggle('idle', t !== topType);
          d.dots.innerHTML = st.stack.map((f, i) => f.type !== t ? '' :
            `<g class="dot${i === topIdx ? '' : ' wait'}" data-depth="${i}" transform="translate(${GEO[t].pos[f.at].join(' ')})"><circle r="8"/></g>`
          ).join('');
          const on = new Set(st.stack.filter(f => f.type === t).map(f => GEO[t].node[f.at]).filter(Boolean));
          d.nodes.forEach(n => n.classList.toggle('on', on.has(n.dataset.n)));
        }

        showAst(st, animate);
        astBox.classList.toggle('err', !!st.err);
        msg.textContent = st.msg;
        msg.classList.toggle('err', !!st.err);
      }

      function render(n, animate) {
        cancelAnimationFrame(raf);
        const st = steps[n], prev = steps[n - 1];
        if (animate && prev) {
          let mover = -1;
          const m = Math.min(prev.stack.length, st.stack.length);
          for (let i = m - 1; i >= 0; i--) {
            if (prev.stack[i].at !== st.stack[i].at) { mover = i; break; }
          }
          if (mover >= 0) {
            const t = st.stack[mover].type;
            const path = GEO[t].routes[`${prev.stack[mover].at}>${st.stack[mover].at}`];
            if (path) {
              paint(prev, false);
              for (let i = st.stack.length; i < prev.stack.length; i++) {
                root.querySelectorAll(`.dot[data-depth="${i}"]`).forEach(e => e.remove());
              }
              const dot = D[t].dots.querySelector(`[data-depth="${mover}"]`);
              dot.classList.remove('wait');
              travel(D[t], dot, path, () => paint(st, true));
              return;
            }
          }
        }
        paint(st, animate);
      }

      return { count: steps.length, render };
    }

    AnimPlayer.attach(root, { build, delay });
  }

  const init = () => document.querySelectorAll('.flow').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
