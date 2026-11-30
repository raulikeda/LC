(() => {
  // ---------- Estilo (mesma identidade visual das outras animações) ----------
  if (!document.getElementById('st-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="st-style">
      .st-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .st-top { display: grid; grid-template-columns: 370px 755px; gap: 15px; align-items: stretch; }
      .st-bottom { display: grid; grid-template-columns: repeat(4, 276px); gap: 12px; align-items: start; }
      .st-stackcol { display: flex; flex-direction: column; gap: 4px; }
      /* Código-fonte */
      .st-code {
        border: 2px solid #ccc; border-radius: 10px; padding: 8px 12px;
        display: flex; flex-direction: column; justify-content: space-between;
      }
      .st-line { font: 22px/32px ui-monospace, monospace; white-space: pre; }
      .st-ln { display: inline-block; width: 24px; margin-right: 12px; text-align: right; color: #bbb; font-size: 15px; }
      .st-t { border-radius: 4px; padding: 0 1px; transition: all .25s; }
      .st-t.done { opacity: .3; }
      .st-t.next { background: #fdebd0; box-shadow: 0 0 0 2px #e67e22; }
      .st-eol { color: #bbb; font-size: 18px; }
      .st-eol.next { color: #e67e22; }
      .st-nextrow { display: flex; align-items: center; gap: 10px; margin-top: 8px; }
      .st-nextlbl { font: italic bold 16px sans-serif; color: #e67e22; }
      .st-tok {
        width: 96px; height: 50px; box-sizing: border-box; border-radius: 8px; color: #fff;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        font: bold 16px ui-monospace, monospace; transition: all .3s;
        box-shadow: 0 0 0 4px #f5b041;
      }
      .st-tok small { font-size: 14px; font-weight: normal; opacity: .85; }
      .st-tok.num  { background: #2e86c1; }
      .st-tok.iden { background: #16a085; }
      .st-tok.kw   { background: #34495e; }
      .st-tok.op   { background: #d35400; }
      .st-tok.par  { background: #8e44ad; }
      .st-tok.eol, .st-tok.eof { background: #7f8c8d; }
      .st-tok.err  { background: #c0392b; }
      .st-tok.none { background: #fff; color: #bbb; box-shadow: none; border: 2px dashed #ccc; }
      .st-tok.enter { opacity: 0; transform: translateY(14px) scale(.85); }
      /* Diagramas */
      .st-dg { transition: opacity .3s; }
      .st-dg.idle { opacity: .4; }
      .st-svg { width: 276px; display: block; }
      .st-svg .st-label { font: italic 22px sans-serif; }
      .st-svg .rail { fill: none; stroke: #333; stroke-width: 2.5; }
      .st-svg .arrow { fill: #333; }
      .st-svg .node rect { fill: #fff; stroke: #333; stroke-width: 2.5; transition: fill .3s, stroke .3s; }
      .st-svg .node text { font: bold 22px ui-monospace, monospace; text-anchor: middle; dominant-baseline: central; }
      .st-svg .node text.nt { font: italic 20px sans-serif; }
      .st-svg .node.on rect { fill: #fdebd0; stroke: #e67e22; }
      .st-svg .dot circle { fill: #e67e22; stroke: #fff; stroke-width: 2; }
      .st-svg .dot.wait circle { fill: #bbb; }
      /* AST */
      .st-ast { border: 2px solid #ccc; border-radius: 10px; transition: border-color .3s; }
      .st-ast.err { border-color: #c0392b; }
      .st-ast svg { display: block; width: 751px; height: 226px; }
      .st-ast .st-ast-label { font: italic 18px sans-serif; fill: #888; }
      .st-ast line { stroke: #555; stroke-width: 2; }
      .st-ast line.hole { stroke: #aaa; stroke-dasharray: 5 4; }
      .st-ast .an text {
        font-family: ui-monospace, monospace; font-weight: bold;
        text-anchor: middle; dominant-baseline: central; fill: #fff;
      }
      .st-ast .an.num circle    { fill: #2e86c1; }
      .st-ast .an.iden circle   { fill: #16a085; }
      .st-ast .an.bin circle    { fill: #d35400; }
      .st-ast .an.unary circle  { fill: #fff; stroke: #d35400; stroke-width: 3; }
      .st-ast .an.unary text    { fill: #d35400; }
      .st-ast .an.assign circle { fill: #34495e; }
      .st-ast .an.print rect, .st-ast .an.block rect { fill: #34495e; }
      .st-ast .an.hole circle   { fill: #fff; stroke: #aaa; stroke-width: 2; stroke-dasharray: 4 3; }
      .st-ast .an.hole text     { fill: #aaa; }
      .st-ast .an.new circle, .st-ast .an.new rect   { stroke: #f5b041; stroke-width: 5; }
      .st-ast .an.root circle, .st-ast .an.root rect { stroke: #27ae60; stroke-width: 5; }
      .st-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .st-msg.err { color: #c0392b; font-weight: bold; }
    </style>`);
  }

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // ---------- Tokens (ln = linha; s..e = colunas na linha) ----------
  const OPS = {
    '+': ['PLUS', 'op'], '-': ['MINUS', 'op'], '*': ['STAR', 'op'], '/': ['SLASH', 'op'],
    '=': ['ASSIGN', 'op'], '(': ['LPAREN', 'par'], ')': ['RPAREN', 'par'],
  };
  const KEYWORDS = { print: 'PRINT' };

  function tokenize(lines) {
    const toks = [];
    lines.forEach((line, ln) => {
      let i = 0;
      while (i < line.length) {
        const c = line[i];
        if (c === ' ' || c === '\t') { i++; continue; }
        if (/\d/.test(c)) {
          let j = i + 1;
          while (j < line.length && /\d/.test(line[j])) j++;
          toks.push({ type: 'INT', cat: 'num', val: line.slice(i, j), ln, s: i, e: j });
          i = j;
        } else if (/[A-Za-z_]/.test(c)) {
          let j = i + 1;
          while (j < line.length && /\w/.test(line[j])) j++;
          const w = line.slice(i, j);
          toks.push(KEYWORDS[w]
            ? { type: KEYWORDS[w], cat: 'kw', val: w, ln, s: i, e: j }
            : { type: 'IDEN', cat: 'iden', val: w, ln, s: i, e: j });
          i = j;
        } else if (OPS[c]) {
          toks.push({ type: OPS[c][0], cat: OPS[c][1], val: c, ln, s: i, e: i + 1 });
          i++;
        } else {
          toks.push({ type: 'ERRO', cat: 'err', val: c, ln, s: i, e: i + 1 });
          i++;
        }
      }
      toks.push({ type: 'EOL', cat: 'eol', val: '↵', ln, s: line.length, e: line.length });
    });
    toks.push({ type: 'EOF', cat: 'eof', val: '', ln: lines.length, s: 0, e: 0 });
    return toks;
  }

  // ---------- Parser descendente recursivo construindo a AST ----------
  //   program   = statement { statement }                  → Block (nasce no início)
  //   statement = [ iden '=' expr | print '(' expr ')' ] eol
  //               → '=' nasce ao consumir '='; print nasce ao consumir 'print'
  //   expr      = term   { (+|-) term }                    → BinOp nasce no operador
  //   term      = factor { (*|/) factor }                  → BinOp nasce no operador
  //   factor    = INT | IDEN | (+|-) factor | '(' expr ')'
  // Filhos ainda não conhecidos ficam como null (buraco) até serem preenchidos.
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

    function program() {
      const f = top();
      f.node = mk('Block', 'block', [], -1);
      snap('program: cria nó Block');
      let first = true;
      for (;;) {
        const idx = nodes[f.node].children.length;
        nodes[f.node].children.push(null); // buraco para o statement que vem
        f.at = 'stmtIn'; stack.push(frame('statement'));
        snap(first ? 'program: chama statement' : `program: next é ${toks[k].type}, não é EOF → chama statement`);
        first = false;
        const v = statement();
        stack.pop(); f.at = 'stmtOut';
        if (v === null) {
          nodes[f.node].children.splice(idx, 1);
          snap('program: statement vazio, nada a adicionar ao Block');
        } else {
          attach(f.node, idx, v);
          snap(`program: statement retornou nó ${L(v)} → vira filho de Block`);
        }
        if (toks[k].type === 'EOF') {
          f.at = 'end';
          snap('program: next é EOF → fim do diagrama');
          return f.node;
        }
      }
    }

    function statement() {
      const f = top();
      const t = toks[k];
      if (t.type === 'IDEN') {
        const name = mk(t.val, 'iden', [], k);
        k++; f.at = 'iden'; f.node = name;
        snap(`statement: consome IDEN ${t.val} → cria nó ${t.val}`);
        expect('ASSIGN', 'statement');
        f.node = mk('=', 'assign', [name, null], nodes[name].s);
        k++; f.at = 'assign';
        snap(`statement: consome ASSIGN → cria nó = com filho esquerdo ${t.val}`);
        f.at = 'aIn'; stack.push(frame('expr'));
        snap('statement: chama expr');
        const v = expr();
        stack.pop(); f.at = 'aOut';
        attach(f.node, 1, v);
        snap(`statement: expr retornou nó ${L(v)} → vira filho direito de =`);
      } else if (t.type === 'PRINT') {
        f.node = mk('print', 'print', [null], k);
        k++; f.at = 'print';
        snap('statement: consome PRINT → cria nó print');
        expect('LPAREN', 'statement');
        k++; f.at = 'lparen';
        snap('statement: consome LPAREN');
        f.at = 'pIn'; stack.push(frame('expr'));
        snap('statement: chama expr');
        const v = expr();
        stack.pop(); f.at = 'pOut';
        attach(f.node, 0, v);
        snap(`statement: expr retornou nó ${L(v)} → vira filho do print`);
        expect('RPAREN', 'statement');
        k++; f.at = 'rparen';
        snap('statement: consome RPAREN');
      }
      expect('EOL', 'statement');
      k++; f.at = 'eol';
      snap(f.node === null ? 'statement: linha vazia → consome EOL' : 'statement: consome EOL');
      f.at = 'end';
      snap(f.node === null ? 'statement: fim do diagrama → não retorna nó' : `statement: fim do diagrama → retorna nó ${L(f.node)}`);
      return f.node;
    }

    function expr() {
      const f = top();
      for (;;) {
        f.at = 'termIn'; stack.push(frame('term'));
        snap('expr: chama term');
        const v = term();
        stack.pop(); f.at = 'termOut';
        if (f.node === null) {
          f.node = v;
          snap(`expr: term retornou nó ${L(v)}`);
        } else {
          attach(f.node, 1, v);
          snap(`expr: term retornou nó ${L(v)} → vira filho direito de ${L(f.node)}`);
        }
        const t = toks[k];
        if (t.type === 'PLUS' || t.type === 'MINUS') {
          const left = f.node;
          f.node = mk(t.val, 'bin', [left, null], nodes[left].s);
          k++; f.at = t.type === 'PLUS' ? 'plus' : 'minus';
          snap(`expr: consome ${t.type} → cria nó ${t.val} com filho esquerdo ${L(left)}`);
        } else {
          f.at = 'end';
          snap(`expr: next é ${t.type}, não é + nem - → retorna nó ${L(f.node)}`);
          return f.node;
        }
      }
    }

    function term() {
      const f = top();
      for (;;) {
        f.at = 'factorIn'; stack.push(frame('factor'));
        snap('term: chama factor');
        const v = factor();
        stack.pop(); f.at = 'factorOut';
        if (f.node === null) {
          f.node = v;
          snap(`term: factor retornou nó ${L(v)}`);
        } else {
          attach(f.node, 1, v);
          snap(`term: factor retornou nó ${L(v)} → vira filho direito de ${L(f.node)}`);
        }
        const t = toks[k];
        if (t.type === 'STAR' || t.type === 'SLASH') {
          const left = f.node;
          f.node = mk(t.val, 'bin', [left, null], nodes[left].s);
          k++; f.at = t.type === 'STAR' ? 'star' : 'slash';
          snap(`term: consome ${t.type} → cria nó ${t.val} com filho esquerdo ${L(left)}`);
        } else {
          f.at = 'end';
          snap(`term: next é ${t.type}, não é * nem / → retorna nó ${L(f.node)}`);
          return f.node;
        }
      }
    }

    function factor() {
      const f = top();
      const t = toks[k];
      if (t.type === 'INT') {
        f.node = mk(t.val, 'num', [], k);
        k++; f.at = 'int';
        snap(`factor: consome INT ${t.val} → cria nó ${t.val}`);
      } else if (t.type === 'IDEN') {
        f.node = mk(t.val, 'iden', [], k);
        k++; f.at = 'iden';
        snap(`factor: consome IDEN ${t.val} → cria nó ${t.val}`);
      } else if (t.type === 'PLUS' || t.type === 'MINUS') {
        f.node = mk(t.val, 'unary', [null], k);
        k++; f.at = t.type === 'PLUS' ? 'plus' : 'minus';
        snap(`factor: consome ${t.type} → cria nó ${t.val} unário`);
        f.at = 'factorIn'; stack.push(frame('factor'));
        snap('factor: chama factor');
        const v = factor();
        stack.pop(); f.at = 'factorOut';
        attach(f.node, 0, v);
        snap(`factor: factor retornou nó ${L(v)} → vira filho do ${L(f.node)} unário`);
      } else if (t.type === 'LPAREN') {
        k++; f.at = 'lparen';
        snap('factor: consome LPAREN');
        f.at = 'exprIn'; stack.push(frame('expr'));
        snap('factor: chama expr');
        const v = expr();
        stack.pop(); f.at = 'exprOut'; f.node = v;
        snap(`factor: expr retornou nó ${L(v)} (parênteses não viram nó)`);
        expect('RPAREN', 'factor');
        k++; f.at = 'rparen';
        snap('factor: consome RPAREN');
      } else {
        snap(`factor: esperava INT, IDEN, +, - ou (, mas next é ${t.type}`, true);
        throw STOP;
      }
      f.at = 'end';
      snap(`factor: fim do diagrama → retorna nó ${L(f.node)}`);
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

  // ---------- Layout da AST (floresta: subárvores soltas, em ordem de leitura) ----------
  const AW = 751, AH = 226, TOP = 36, BOTTOM = 22;
  const holeKey = (parent, i) => `h${parent}_${i}`;
  const RECT = { block: true, print: true }; // nós desenhados como retângulo

  function layoutAst(nodes) {
    const isChild = new Set(nodes.flatMap(n => n.children.filter(c => c !== null)));
    const roots = nodes.filter(n => !isChild.has(n.id)).sort((a, b) => a.s - b.s);

    // Profundidade máxima (buracos contam como um nível abaixo do pai)
    let maxD = 0;
    const depth = (n, d) => {
      maxD = Math.max(maxD, d);
      n.children.forEach(c => {
        if (c === null) maxD = Math.max(maxD, d + 1);
        else depth(nodes[c], d + 1);
      });
    };
    roots.forEach(n => depth(n, 0));
    const DY = maxD ? Math.min(46, (AH - TOP - BOTTOM) / maxD) : 0;
    const r = Math.max(10, Math.min(16, (DY || 99) / 2 - 1));
    const fs = Math.round(r * 1.05);
    const GAP = 16, ROOT_GAP = 40;

    // Largura do próprio nó (mesma conta usada no desenho dos retângulos)
    const ownW = n => RECT[n.kind] ? Math.max(2 * r, 12 + n.label.length * fs * 0.62) : 2 * r;

    // Mede cada subárvore: largura = max(nó, soma dos filhos + espaços)
    const info = {};
    const measure = n => {
      const ws = n.children.map(c => c === null ? 2 * r : measure(nodes[c]));
      const sum = ws.reduce((a, b) => a + b, 0) + GAP * Math.max(0, ws.length - 1);
      const w = Math.max(ownW(n), sum);
      info[n.id] = { ws, sum, w };
      return w;
    };

    // Posiciona: filhos lado a lado dentro da largura da subárvore; pai centrado sobre eles
    const pos = {};
    const place = (n, left, d) => {
      const { ws, sum, w } = info[n.id];
      const y = TOP + d * DY;
      if (!ws.length) { pos[n.id] = { x: left + w / 2, y }; return; }
      let x = left + (w - sum) / 2;
      const centers = [];
      n.children.forEach((c, i) => {
        if (c === null) {
          pos[holeKey(n.id, i)] = { x: x + ws[i] / 2, y: y + DY };
          centers.push(x + ws[i] / 2);
        } else {
          place(nodes[c], x, d + 1);
          centers.push(pos[c].x);
        }
        x += ws[i] + GAP;
      });
      pos[n.id] = { x: (centers[0] + centers[centers.length - 1]) / 2, y };
    };

    // Floresta: subárvores lado a lado, centradas no painel (comprime se não couber)
    const widths = roots.map(measure);
    const total = widths.reduce((a, b) => a + b, 0) + ROOT_GAP * Math.max(0, roots.length - 1);
    let left = 0;
    roots.forEach((n, i) => { place(n, left, 0); left += widths[i] + ROOT_GAP; });
    const avail = AW - 40;
    const sx = total > avail ? avail / total : 1;
    const x0 = (AW - total * sx) / 2;
    for (const key in pos) pos[key].x = x0 + pos[key].x * sx;

    return { pos, r };
  }

  // ---------- Geometria dos diagramas ----------
  const PROGRAM_GEO = {
    pos: { start: [40, 40], stmtIn: [200, 40], stmtOut: [320, 40], end: [480, 40] },
    routes: {
      'start>stmtIn':   'M40 40 H200',
      'stmtIn>stmtOut': 'M200 40 H320',
      'stmtOut>stmtIn': 'M320 40 Q340 40 340 60 Q340 80 320 80 H190 Q170 80 170 60 Q170 40 190 40 H200',
      'stmtOut>end':    'M320 40 H480',
    },
    node: { stmtIn: 'statement', stmtOut: 'statement' },
  };
  const PROGRAM_SVG = `<svg class="st-svg" viewBox="0 0 520 95">
    <text x="8" y="18" class="st-label">program:</text>
    <path class="rail" d="M40 40 H474"/>
    <path class="rail" d="M320 40 Q340 40 340 60 Q340 80 320 80 H190 Q170 80 170 60 Q170 40 190 40"/>
    <polygon class="arrow" points="250,80 259,75 259,85"/>
    <circle cx="40" cy="40" r="6" fill="#333"/>
    <circle cx="480" cy="40" r="6" fill="#fff" stroke="#333" stroke-width="2.5"/>
    <circle cx="480" cy="40" r="2.5" fill="#333"/>
    <path class="route" d="" fill="none" stroke="none"/>
    <g class="dots"></g>
    <g class="node" data-n="statement"><rect x="210" y="25" width="100" height="30" rx="0"/><text x="260" y="40" class="nt">statement</text></g>
  </svg>`;

  const STATEMENT_GEO = {
    pos: {
      start: [20, 40], eol: [468, 40], end: [495, 40],
      iden: [140, 85], assign: [190, 85], aIn: [202, 85], aOut: [308, 85],
      print: [143, 130], lparen: [190, 130], pIn: [202, 130], pOut: [308, 130], rparen: [356, 130],
    },
    routes: {
      'start>eol':    'M20 40 H468',
      'start>iden':   'M20 40 H30 Q50 40 50 60 V65 Q50 85 70 85 H140',
      'iden>assign':  'M140 85 H190',
      'assign>aIn':   'M190 85 H202',
      'aIn>aOut':     'M202 85 H308',
      'aOut>eol':     'M308 85 H350 Q370 85 370 65 V60 Q370 40 390 40 H468',
      'start>print':  'M20 40 H30 Q50 40 50 60 V110 Q50 130 70 130 H143',
      'print>lparen': 'M143 130 H190',
      'lparen>pIn':   'M190 130 H202',
      'pIn>pOut':     'M202 130 H308',
      'pOut>rparen':  'M308 130 H356',
      'rparen>eol':   'M356 130 Q370 130 370 115 V60 Q370 40 390 40 H468',
      'eol>end':      'M468 40 H495',
    },
    node: {
      iden: 'iden', assign: 'assign', aIn: 'expr1', aOut: 'expr1',
      print: 'print', lparen: 'lparen', pIn: 'expr2', pOut: 'expr2', rparen: 'rparen', eol: 'eol',
    },
  };
  const STATEMENT_SVG = `<svg class="st-svg" viewBox="0 0 520 150">
    <text x="8" y="18" class="st-label">statement:</text>
    <path class="rail" d="M20 40 H489"/>
    <path class="rail" d="M30 40 Q50 40 50 60 V110 Q50 130 70 130 H350 Q370 130 370 110 V60 Q370 40 390 40"/>
    <path class="rail" d="M50 65 Q50 85 70 85 H350 Q370 85 370 65"/>
    <circle cx="20" cy="40" r="6" fill="#333"/>
    <circle cx="495" cy="40" r="6" fill="#fff" stroke="#333" stroke-width="2.5"/>
    <circle cx="495" cy="40" r="2.5" fill="#333"/>
    <path class="route" d="" fill="none" stroke="none"/>
    <g class="dots"></g>
    <g class="node" data-n="eol"><rect x="400" y="26" width="60" height="28" rx="14"/><text x="430" y="40">eol</text></g>
    <g class="node" data-n="iden"><rect x="70" y="71" width="60" height="28" rx="14"/><text x="100" y="85">iden</text></g>
    <g class="node" data-n="assign"><rect x="150" y="71" width="30" height="28" rx="14"/><text x="165" y="85">=</text></g>
    <g class="node" data-n="expr1"><rect x="210" y="70" width="90" height="30" rx="0"/><text x="255" y="85" class="nt">expr</text></g>
    <g class="node" data-n="print"><rect x="65" y="116" width="70" height="28" rx="14"/><text x="100" y="130">print</text></g>
    <g class="node" data-n="lparen"><rect x="150" y="116" width="30" height="28" rx="14"/><text x="165" y="130">(</text></g>
    <g class="node" data-n="expr2"><rect x="210" y="115" width="90" height="30" rx="0"/><text x="255" y="130" class="nt">expr</text></g>
    <g class="node" data-n="rparen"><rect x="318" y="116" width="30" height="28" rx="14"/><text x="333" y="130">)</text></g>
  </svg>`;

  // expr e term: [mid] com laço de dois operadores
  function loopGeo(mid, op1, op2) {
    const I = mid + 'In', O = mid + 'Out';
    return {
      pos: { start: [40, 60], [I]: [192, 60], [O]: [288, 60], [op1]: [210, 120], [op2]: [210, 170], end: [480, 60] },
      routes: {
        [`start>${I}`]: 'M40 60 H192',
        [`${I}>${O}`]:  'M192 60 H288',
        [`${O}>${op1}`]: 'M288 60 H300 Q320 60 320 80 V100 Q320 120 300 120 H210',
        [`${O}>${op2}`]: 'M288 60 H300 Q320 60 320 80 V150 Q320 170 300 170 H210',
        [`${op1}>${I}`]: 'M210 120 H180 Q160 120 160 100 V80 Q160 60 180 60 H192',
        [`${op2}>${I}`]: 'M210 170 H180 Q160 170 160 150 V80 Q160 60 180 60 H192',
        [`${O}>end`]:   'M288 60 H480',
      },
      node: { [I]: mid, [O]: mid, [op1]: op1, [op2]: op2 },
    };
  }
  function loopSvg(title, mid, op1, op2) {
    return `<svg class="st-svg" viewBox="0 0 520 200">
      <text x="8" y="22" class="st-label">${title}:</text>
      <path class="rail" d="M40 60 H474"/>
      <path class="rail" d="M300 60 Q320 60 320 80 V150 Q320 170 300 170 H180 Q160 170 160 150 V80 Q160 60 180 60"/>
      <path class="rail" d="M320 100 Q320 120 300 120 H180 Q160 120 160 100"/>
      <polygon class="arrow" points="288,120 297,115 297,125"/>
      <polygon class="arrow" points="288,170 297,165 297,175"/>
      <polygon class="arrow" points="160,84 155,93 165,93"/>
      <circle cx="40" cy="60" r="6" fill="#333"/>
      <circle cx="480" cy="60" r="6" fill="#fff" stroke="#333" stroke-width="2.5"/>
      <circle cx="480" cy="60" r="2.5" fill="#333"/>
      <path class="route" d="" fill="none" stroke="none"/>
      <g class="dots"></g>
      <g class="node" data-n="${mid}"><rect x="200" y="45" width="80" height="30" rx="0"/><text x="240" y="60" class="nt">${mid}</text></g>
      <g class="node" data-n="${op1[0]}"><rect x="220" y="106" width="40" height="28" rx="14"/><text x="240" y="120">${op1[1]}</text></g>
      <g class="node" data-n="${op2[0]}"><rect x="220" y="156" width="40" height="28" rx="14"/><text x="240" y="170">${op2[1]}</text></g>
    </svg>`;
  }

  // factor com a linha nova de iden
  const FACTOR_GEO = {
    pos: {
      start: [30, 40], int: [305, 40], iden: [305, 85], end: [490, 40],
      plus: [170, 130], minus: [170, 170], factorIn: [220, 130], factorOut: [340, 130],
      lparen: [150, 215], exprIn: [190, 215], exprOut: [310, 215], rparen: [410, 215],
    },
    routes: {
      'start>int':      'M30 40 H305',
      'int>end':        'M305 40 H490',
      'start>iden':     'M30 40 H50 Q70 40 70 60 V65 Q70 85 90 85 H305',
      'iden>end':       'M305 85 H430 Q450 85 450 65 V60 Q450 40 470 40 H490',
      'start>plus':     'M30 40 H50 Q70 40 70 60 V110 Q70 130 90 130 H170',
      'start>minus':    'M30 40 H50 Q70 40 70 60 V150 Q70 170 90 170 H170',
      'plus>factorIn':  'M170 130 H220',
      'minus>factorIn': 'M170 170 H175 Q195 170 195 150 Q195 130 215 130 H220',
      'factorIn>factorOut': 'M220 130 H340',
      'factorOut>end':  'M340 130 H430 Q450 130 450 110 V60 Q450 40 470 40 H490',
      'start>lparen':   'M30 40 H50 Q70 40 70 60 V195 Q70 215 90 215 H150',
      'lparen>exprIn':  'M150 215 H190',
      'exprIn>exprOut': 'M190 215 H310',
      'exprOut>rparen': 'M310 215 H410',
      'rparen>end':     'M410 215 H430 Q450 215 450 195 V60 Q450 40 470 40 H490',
    },
    node: {
      int: 'int', iden: 'iden', plus: 'plus', minus: 'minus', factorIn: 'factor', factorOut: 'factor',
      lparen: 'lparen', exprIn: 'expr', exprOut: 'expr', rparen: 'rparen',
    },
  };
  const FACTOR_SVG = `<svg class="st-svg" viewBox="0 0 520 255">
    <text x="8" y="18" class="st-label">factor:</text>
    <path class="rail" d="M30 40 H484"/>
    <path class="rail" d="M50 40 Q70 40 70 60 V195 Q70 215 90 215 H430 Q450 215 450 195 V60 Q450 40 470 40"/>
    <path class="rail" d="M70 65 Q70 85 90 85 H430 Q450 85 450 65"/>
    <path class="rail" d="M70 110 Q70 130 90 130 H430 Q450 130 450 110"/>
    <path class="rail" d="M70 150 Q70 170 90 170 H175 Q195 170 195 150 Q195 130 215 130"/>
    <circle cx="30" cy="40" r="6" fill="#333"/>
    <circle cx="490" cy="40" r="6" fill="#fff" stroke="#333" stroke-width="2.5"/>
    <circle cx="490" cy="40" r="2.5" fill="#333"/>
    <path class="route" d="" fill="none" stroke="none"/>
    <g class="dots"></g>
    <g class="node" data-n="int"><rect x="225" y="25" width="70" height="30" rx="15"/><text x="260" y="40">int</text></g>
    <g class="node" data-n="iden"><rect x="225" y="70" width="70" height="30" rx="15"/><text x="260" y="85">iden</text></g>
    <g class="node" data-n="plus"><rect x="120" y="116" width="40" height="28" rx="14"/><text x="140" y="130">+</text></g>
    <g class="node" data-n="minus"><rect x="120" y="156" width="40" height="28" rx="14"/><text x="140" y="170">-</text></g>
    <g class="node" data-n="factor"><rect x="230" y="115" width="100" height="30" rx="0"/><text x="280" y="130" class="nt">factor</text></g>
    <g class="node" data-n="lparen"><rect x="100" y="201" width="40" height="28" rx="14"/><text x="120" y="215">(</text></g>
    <g class="node" data-n="expr"><rect x="200" y="200" width="100" height="30" rx="0"/><text x="250" y="215" class="nt">expr</text></g>
    <g class="node" data-n="rparen"><rect x="360" y="201" width="40" height="28" rx="14"/><text x="380" y="215">)</text></g>
  </svg>`;

  const GEO = {
    program: PROGRAM_GEO,
    statement: STATEMENT_GEO,
    expr: loopGeo('term', 'plus', 'minus'),
    term: loopGeo('factor', 'star', 'slash'),
    factor: FACTOR_GEO,
  };
  const SVGS = {
    program: PROGRAM_SVG,
    statement: STATEMENT_SVG,
    expr: loopSvg('expr', 'term', ['plus', '+'], ['minus', '-']),
    term: loopSvg('term', 'factor', ['star', '*'], ['slash', '/']),
    factor: FACTOR_SVG,
  };
  const TYPES = ['program', 'statement', 'expr', 'term', 'factor'];
  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

  // ---------- Animação ----------
  function setup(root) {
    const delay = Number(root.dataset.delay) || 1300; // ms entre passos (data-delay)
    let raf = null, astRaf = null; // fora do build, para cancelar ao trocar de entrada

    // Monta a animação para um programa (chamado pelo player a cada nova entrada)
    function build(src) {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(astRaf);
      const lines = src.replace(/\\n/g, '\n').split('\n').map(l => l.trim());
      const toks = tokenize(lines);
      const steps = trace(toks);

      // Código-fonte: cada token vira um <span data-t="índice">; o EOL é o ↵ no fim da linha
      const codeHtml = lines.map((line, ln) => {
        let html = '', col = 0;
        toks.forEach((t, i) => {
          if (t.ln !== ln) return;
          if (t.type === 'EOL') {
            html += esc(line.slice(col)) + ` <span class="st-t st-eol" data-t="${i}">↵</span>`;
            col = line.length;
          } else {
            html += esc(line.slice(col, t.s)) + `<span class="st-t" data-t="${i}">${esc(t.val)}</span>`;
            col = t.e;
          }
        });
        return `<div class="st-line"><span class="st-ln">${ln + 1}</span>${html}</div>`;
      }).join('');

      const dg = t => `<div class="st-dg" data-c="${t}">${SVGS[t]}</div>`;
      root.innerHTML = `<div class="st-wrap">
        <div class="st-top">
          <div class="st-code">
            <div>${codeHtml}</div>
            <div class="st-nextrow"><span class="st-nextlbl">next</span><div class="st-nextbox"></div></div>
          </div>
          <div class="st-ast">
            <svg viewBox="0 0 ${AW} ${AH}">
              <text x="12" y="24" class="st-ast-label">AST</text>
              <g class="st-ast-layer"></g>
            </svg>
          </div>
        </div>
        <div class="st-bottom">
          <div class="st-stackcol">${dg('program')}${dg('statement')}</div>
          ${dg('expr')}${dg('term')}${dg('factor')}
        </div>
        <div class="st-msg"></div>
      </div>`;
      const wrap = root.querySelector('.st-wrap');
      const tokSpans = root.querySelectorAll('.st-t');
      const nextBox = root.querySelector('.st-nextbox');
      const astBox = root.querySelector('.st-ast');
      const astLayer = root.querySelector('.st-ast-layer');
      const msg = root.querySelector('.st-msg');
      const D = {};
      for (const t of TYPES) {
        const col = root.querySelector(`[data-c=${t}]`);
        D[t] = { col, route: col.querySelector('.route'), dots: col.querySelector('.dots'), nodes: col.querySelectorAll('.node') };
      }
      let shownK = -1;   // índice do next desenhado (para animar só tokens novos)
      let astPos = {};   // posições desenhadas agora (nós e buracos)
      let astKey = '';   // assinatura do estado da AST desenhado

      // Se o conteúdo não couber no slide, reduz tudo proporcionalmente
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

      // Move uma bolinha ao longo de um caminho (sempre dentro do delay)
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

      // Desenha a AST com as posições P; grow(key) = escala (0..1, para o que está nascendo)
      function drawAst(st, P, grow, r) {
        const fs = Math.round(r * 1.05);
        let edges = '', holes = '', shapes = '';
        for (const n of st.nodes) {
          n.children.forEach((c, i) => {
            const key = c === null ? holeKey(n.id, i) : c;
            const a = P[n.id], b = P[key];
            const op = Math.min(grow(n.id), grow(key));
            edges += `<line class="${c === null ? 'hole' : ''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" opacity="${op}"/>`;
            if (c === null) {
              holes += `<g class="an hole" transform="translate(${b.x} ${b.y}) scale(${grow(key)})"><circle r="${r}"/><text font-size="${fs}">?</text></g>`;
            }
          });
        }
        for (const n of st.nodes) {
          const p = P[n.id];
          const cls = `an ${n.kind}${n.id === st.newId ? ' new' : ''}${n.id === st.rootId ? ' root' : ''}`;
          let shape;
          if (RECT[n.kind]) {
            const w = Math.max(2 * r, 12 + n.label.length * fs * 0.62);
            shape = `<rect x="${-w / 2}" y="${-r}" width="${w}" height="${2 * r}" rx="${r * 0.5}"/>`;
          } else {
            shape = `<circle r="${r}"/>`;
          }
          shapes += `<g class="${cls}" transform="translate(${p.x} ${p.y}) scale(${grow(n.id)})">${shape}<text font-size="${fs}">${esc(n.label)}</text></g>`;
        }
        astLayer.innerHTML = edges + holes + shapes;
      }

      // Atualiza a AST: o que já existe desliza para a nova posição, o que é novo cresce
      function showAst(st, animate) {
        cancelAnimationFrame(astRaf);
        const { pos: target, r } = layoutAst(st.nodes);
        const key = st.nodes.map(n => n.children.join(',')).join('|') + `:${st.rootId}:${st.newId}`;
        if (!animate || key === astKey) {
          astKey = key; astPos = target;
          drawAst(st, target, () => 1, r);
          return;
        }
        astKey = key;
        const from = astPos;
        const dur = Math.min(500, delay * 0.4);
        const t0 = performance.now();
        const frame = now => {
          const t = Math.min(1, (now - t0) / dur), e = ease(t);
          const P = {};
          for (const k in target) {
            const a = from[k], b = target[k];
            P[k] = a ? { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e } : b;
          }
          drawAst(st, P, k => (from[k] ? 1 : e), r);
          if (t < 1) astRaf = requestAnimationFrame(frame);
          else astPos = target;
        };
        astRaf = requestAnimationFrame(frame);
      }

      // Desenha um estado completo
      function paint(st, animate) {
        // Código: next aceso, consumidos apagados
        tokSpans.forEach(el => {
          const i = Number(el.dataset.t);
          el.classList.toggle('next', i === st.k);
          el.classList.toggle('done', i < st.k);
        });
        // Caixinha do next
        const next = toks[st.k];
        const grew = animate && st.k > shownK;
        shownK = st.k;
        nextBox.innerHTML = next
          ? `<div class="st-tok ${next.cat}${grew ? ' enter' : ''}">${next.type}<small>${esc(next.val) || '&nbsp;'}</small></div>`
          : '<div class="st-tok none">fim</div>';
        const el = nextBox.querySelector('.enter');
        if (el) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter')));

        // Diagramas: uma bolinha por frame (laranja = ativo, cinza = esperando)
        const topIdx = st.stack.length - 1;
        const topType = st.stack[topIdx].type;
        for (const t of TYPES) {
          const d = D[t];
          d.col.classList.toggle('idle', t !== topType);
          d.dots.innerHTML = st.stack.map((f, i) => f.type !== t ? '' :
            `<g class="dot${i === topIdx ? '' : ' wait'}" data-depth="${i}" transform="translate(${GEO[t].pos[f.at].join(' ')})"><circle r="9"/></g>`
          ).join('');
          const on = new Set(st.stack.filter(f => f.type === t).map(f => GEO[t].node[f.at]).filter(Boolean));
          d.nodes.forEach(n => n.classList.toggle('on', on.has(n.dataset.n)));
        }

        // AST e mensagem
        showAst(st, animate);
        astBox.classList.toggle('err', !!st.err);
        msg.textContent = st.msg;
        msg.classList.toggle('err', !!st.err);
      }

      // Desenha o passo n; avançando, a bolinha do frame que mudou anda e só depois o estado muda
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

  const init = () => document.querySelectorAll('.stmt').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
