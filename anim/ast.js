(() => {
  // ---------- Estilo (mesma identidade visual das outras animações) ----------
  if (!document.getElementById('as-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="as-style">
      .as-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .as-src { display: flex; gap: 8px; justify-content: center; }
      .as-gap { width: 12px; }
      .as-ch {
        width: 48px; height: 60px; border: 3px solid #ccc; border-radius: 8px; box-sizing: border-box;
        display: flex; align-items: center; justify-content: center;
        font: 36px ui-monospace, monospace; transition: all .3s;
      }
      .as-ch.done { opacity: .3; }
      .as-ch.cur  { border-color: #e67e22; background: #fdebd0; transform: translateY(-6px); }
      .as-toks { display: flex; gap: 10px; min-height: 72px; align-items: center; padding-top: 26px; }
      .as-tok {
        position: relative;
        width: 96px; height: 56px; box-sizing: border-box; border-radius: 8px; color: #fff;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        font: bold 18px ui-monospace, monospace; transition: all .3s;
      }
      .as-tok small { font-size: 14px; font-weight: normal; opacity: .85; }
      .as-tok.num { background: #2e86c1; }
      .as-tok.op  { background: #d35400; }
      .as-tok.par { background: #8e44ad; }
      .as-tok.eof { background: #7f8c8d; }
      .as-tok.err { background: #c0392b; }
      .as-tok.next { transform: translateY(-6px); box-shadow: 0 0 0 4px #f5b041; }
      .as-tok.next::before {
        content: 'next'; position: absolute; top: -30px; left: 0; right: 0; text-align: center;
        font: italic bold 16px sans-serif; color: #e67e22;
      }
      .as-tok.enter { opacity: 0; transform: translateY(20px) scale(.8); }
      .as-main { display: grid; grid-template-columns: 400px 720px; gap: 6px 20px; align-items: start; }
      .as-col { transition: opacity .3s; }
      .as-col.idle { opacity: .4; }
      .as-svg { width: 400px; display: block; }
      .as-svg .as-label { font: italic 20px sans-serif; }
      .as-svg .rail { fill: none; stroke: #333; stroke-width: 2.5; }
      .as-svg .arrow { fill: #333; }
      .as-svg .node rect { fill: #fff; stroke: #333; stroke-width: 2.5; transition: fill .3s, stroke .3s; }
      .as-svg .node text { font: bold 20px ui-monospace, monospace; text-anchor: middle; dominant-baseline: central; }
      .as-svg .node text.nt { font: italic 20px sans-serif; }
      .as-svg .node.on rect { fill: #fdebd0; stroke: #e67e22; }
      .as-svg .dot circle { fill: #e67e22; stroke: #fff; stroke-width: 2; }
      .as-svg .dot.wait circle { fill: #bbb; }
      .as-ast { border: 2px solid #ccc; border-radius: 10px; transition: border-color .3s; }
      .as-ast.err { border-color: #c0392b; }
      .as-ast svg { display: block; width: 716px; height: 169px; }
      .as-ast .as-ast-label { font: italic 18px sans-serif; fill: #888; }
      .as-ast line { stroke: #555; stroke-width: 2; }
      .as-ast line.hole { stroke: #aaa; stroke-dasharray: 5 4; }
      .as-ast .an text {
        font-family: ui-monospace, monospace; font-weight: bold;
        text-anchor: middle; dominant-baseline: central; fill: #fff;
      }
      .as-ast .an.num circle   { fill: #2e86c1; }
      .as-ast .an.bin circle   { fill: #d35400; }
      .as-ast .an.unary circle { fill: #fff; stroke: #d35400; stroke-width: 3; }
      .as-ast .an.unary text   { fill: #d35400; }
      .as-ast .an.hole circle  { fill: #fff; stroke: #aaa; stroke-width: 2; stroke-dasharray: 4 3; }
      .as-ast .an.hole text    { fill: #aaa; }
      .as-ast .an.new circle   { stroke: #f5b041; stroke-width: 5; }
      .as-ast .an.root circle  { stroke: #27ae60; stroke-width: 5; }
      .as-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .as-msg.err { color: #c0392b; font-weight: bold; }
    </style>`);
  }

  // ---------- Caracteres: tira os espaços, mas lembra onde havia separação ----------
  function scan(expr) {
    const chars = [];
    let gap = false;
    for (const c of expr.trim()) {
      if (/\s/.test(c)) { gap = true; continue; }
      chars.push({ c, gap });
      gap = false;
    }
    return chars;
  }

  // ---------- Tokens (s..e = índices em chars) ----------
  const OPS = {
    '+': ['PLUS', 'op'], '-': ['MINUS', 'op'], '*': ['STAR', 'op'], '/': ['SLASH', 'op'],
    '(': ['LPAREN', 'par'], ')': ['RPAREN', 'par'],
  };

  function tokenize(chars) {
    const toks = [];
    let i = 0;
    while (i < chars.length) {
      const c = chars[i].c;
      if (/\d/.test(c)) {
        let j = i + 1;
        while (j < chars.length && /\d/.test(chars[j].c) && !chars[j].gap) j++;
        toks.push({ type: 'INT', cat: 'num', val: chars.slice(i, j).map(x => x.c).join(''), s: i, e: j });
        i = j;
      } else if (OPS[c]) {
        toks.push({ type: OPS[c][0], cat: OPS[c][1], val: c, s: i, e: i + 1 });
        i++;
      } else {
        toks.push({ type: 'ERRO', cat: 'err', val: c, s: i, e: i + 1 });
        i++;
      }
    }
    toks.push({ type: 'EOF', cat: 'eof', val: '', s: chars.length, e: chars.length });
    return toks;
  }

  // ---------- Parser descendente recursivo construindo a AST ----------
  //   expr   = term   { (+|-) term }     → BinOp nasce ao consumir + / -
  //   term   = factor { (*|/) factor }   → BinOp nasce ao consumir * / /
  //   factor = INT | (+|-) factor | '(' expr ')'
  //            → folha | UnaryOp nasce ao consumir o sinal | (sem nó: repassa a subárvore)
  // Filhos ainda não conhecidos ficam como null (buraco) até o operando retornar.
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
    // Encaixa um filho num buraco e destaca o pai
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
        const t2 = toks[k];
        if (t2.type !== 'RPAREN') { snap(`factor: esperava RPAREN, mas next é ${t2.type}`, true); throw STOP; }
        k++; f.at = 'rparen';
        snap('factor: consome RPAREN');
      } else {
        snap(`factor: esperava INT, +, - ou (, mas next é ${t.type}`, true);
        throw STOP;
      }
      f.at = 'end';
      snap(`factor: fim do diagrama → retorna nó ${L(f.node)}`);
      return f.node;
    }

    stack.push(frame('expr'));
    snap('Início: lê o primeiro token como next');
    try {
      const v = expr();
      const t = toks[k];
      if (t.type === 'EOF') {
        k++;
        snap(`consome EOF → AST completa, raiz ${L(v)}`, false, v);
      } else {
        snap(`esperava EOF, mas next é ${t.type}`, true);
      }
    } catch (e) { if (e !== STOP) throw e; }
    return steps;
  }

  // ---------- Layout da AST (floresta: subárvores soltas, em ordem de leitura) ----------
  // Chaves: id do nó (número) ou 'h<pai>_<i>' para um buraco (filho pendente)
  const AW = 716, AH = 169, TOP = 36, BOTTOM = 22;
  const holeKey = (parent, i) => `h${parent}_${i}`;

  function layoutAst(nodes) {
    const isChild = new Set(nodes.flatMap(n => n.children.filter(c => c !== null)));
    const roots = nodes.filter(n => !isChild.has(n.id)).sort((a, b) => a.s - b.s);
    const raw = {};
    let slot = 0, maxD = 0;
    // Folhas e buracos recebem posições sequenciais; cada pai fica no meio dos filhos
    const place = (n, d) => {
      maxD = Math.max(maxD, d);
      if (!n.children.length) { raw[n.id] = { x: slot++, d }; return; }
      const xs = n.children.map((c, i) => {
        if (c === null) {
          maxD = Math.max(maxD, d + 1);
          raw[holeKey(n.id, i)] = { x: slot++, d: d + 1 };
          return raw[holeKey(n.id, i)].x;
        }
        place(nodes[c], d + 1);
        return raw[c].x;
      });
      raw[n.id] = { x: (Math.min(...xs) + Math.max(...xs)) / 2, d };
    };
    roots.forEach((r, i) => { if (i) slot += 0.5; place(r, 0); });
    const span = Math.max(0, slot - 1);
    const DX = span ? Math.min(60, (AW - 80) / span) : 0;
    const DY = maxD ? Math.min(44, (AH - TOP - BOTTOM) / maxD) : 0;
    const x0 = (AW - span * DX) / 2;
    const pos = {};
    for (const key in raw) pos[key] = { x: x0 + raw[key].x * DX, y: TOP + raw[key].d * DY };
    const r = Math.max(10, Math.min(16, (DY || 99) / 2 - 1, (DX || 99) / 2 - 2));
    return { pos, r };
  }

  // ---------- Geometria dos diagramas ----------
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
    return `<svg class="as-svg" viewBox="0 0 520 200">
      <text x="8" y="22" class="as-label">${title}:</text>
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

  const FACTOR_GEO = {
    pos: {
      start: [30, 40], int: [305, 40], end: [490, 40],
      plus: [170, 95], minus: [170, 135], factorIn: [220, 95], factorOut: [340, 95],
      lparen: [150, 195], exprIn: [190, 195], exprOut: [310, 195], rparen: [410, 195],
    },
    routes: {
      'start>int':       'M30 40 H305',
      'int>end':         'M305 40 H490',
      'start>plus':      'M30 40 H50 Q70 40 70 60 V75 Q70 95 90 95 H170',
      'start>minus':     'M30 40 H50 Q70 40 70 60 V115 Q70 135 90 135 H170',
      'plus>factorIn':   'M170 95 H220',
      'minus>factorIn':  'M170 135 H175 Q195 135 195 115 Q195 95 215 95 H220',
      'factorIn>factorOut': 'M220 95 H340',
      'factorOut>end':   'M340 95 H430 Q450 95 450 75 V60 Q450 40 470 40 H490',
      'start>lparen':    'M30 40 H50 Q70 40 70 60 V175 Q70 195 90 195 H150',
      'lparen>exprIn':   'M150 195 H190',
      'exprIn>exprOut':  'M190 195 H310',
      'exprOut>rparen':  'M310 195 H410',
      'rparen>end':      'M410 195 H430 Q450 195 450 175 V60 Q450 40 470 40 H490',
    },
    node: {
      int: 'int', plus: 'plus', minus: 'minus', factorIn: 'factor', factorOut: 'factor',
      lparen: 'lparen', exprIn: 'expr', exprOut: 'expr', rparen: 'rparen',
    },
  };
  const FACTOR_SVG = `<svg class="as-svg" viewBox="0 0 520 225">
    <text x="8" y="18" class="as-label">factor:</text>
    <path class="rail" d="M30 40 H484"/>
    <path class="rail" d="M50 40 Q70 40 70 60 V175 Q70 195 90 195 H430 Q450 195 450 175 V60 Q450 40 470 40"/>
    <path class="rail" d="M70 75 Q70 95 90 95 H430 Q450 95 450 75"/>
    <path class="rail" d="M70 115 Q70 135 90 135 H175 Q195 135 195 115 Q195 95 215 95"/>
    <circle cx="30" cy="40" r="6" fill="#333"/>
    <circle cx="490" cy="40" r="6" fill="#fff" stroke="#333" stroke-width="2.5"/>
    <circle cx="490" cy="40" r="2.5" fill="#333"/>
    <path class="route" d="" fill="none" stroke="none"/>
    <g class="dots"></g>
    <g class="node" data-n="int"><rect x="225" y="25" width="70" height="30" rx="15"/><text x="260" y="40">int</text></g>
    <g class="node" data-n="plus"><rect x="120" y="81" width="40" height="28" rx="14"/><text x="140" y="95">+</text></g>
    <g class="node" data-n="minus"><rect x="120" y="121" width="40" height="28" rx="14"/><text x="140" y="135">-</text></g>
    <g class="node" data-n="factor"><rect x="230" y="80" width="100" height="30" rx="0"/><text x="280" y="95" class="nt">factor</text></g>
    <g class="node" data-n="lparen"><rect x="100" y="181" width="40" height="28" rx="14"/><text x="120" y="195">(</text></g>
    <g class="node" data-n="expr"><rect x="200" y="180" width="100" height="30" rx="0"/><text x="250" y="195" class="nt">expr</text></g>
    <g class="node" data-n="rparen"><rect x="360" y="181" width="40" height="28" rx="14"/><text x="380" y="195">)</text></g>
  </svg>`;

  const GEO = {
    expr: loopGeo('term', 'plus', 'minus'),
    term: loopGeo('factor', 'star', 'slash'),
    factor: FACTOR_GEO,
  };
  const SVGS = {
    expr: loopSvg('expr', 'term', ['plus', '+'], ['minus', '-']),
    term: loopSvg('term', 'factor', ['star', '*'], ['slash', '/']),
    factor: FACTOR_SVG,
  };
  const TYPES = ['expr', 'term', 'factor'];
  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

  // ---------- Animação ----------
  function setup(root) {
    const delay = Number(root.dataset.delay) || 1400; // ms entre passos (data-delay)
    let raf = null, astRaf = null; // fora do build, para cancelar ao trocar de entrada

    // Monta a animação para uma expressão (chamado pelo player a cada nova entrada)
    function build(expr) {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(astRaf);
      const chars = scan(expr);
      const toks = tokenize(chars);
      const steps = trace(toks);
      root.innerHTML = `<div class="as-wrap">
        <div class="as-src">${chars.map(x =>
          `${x.gap ? '<div class="as-gap"></div>' : ''}<div class="as-ch">${x.c}</div>`).join('')}</div>
        <div class="as-toks"></div>
        <div class="as-main">
          ${TYPES.map(t => `<div class="as-col" data-c="${t}">${SVGS[t]}</div>`).join('')}
          <div class="as-ast">
            <svg viewBox="0 0 ${AW} ${AH}">
              <text x="12" y="24" class="as-ast-label">AST</text>
              <g class="as-ast-layer"></g>
            </svg>
          </div>
        </div>
        <div class="as-msg"></div>
      </div>`;
      const wrap = root.querySelector('.as-wrap');
      const chs = root.querySelectorAll('.as-ch');
      const tokBox = root.querySelector('.as-toks');
      const astBox = root.querySelector('.as-ast');
      const astLayer = root.querySelector('.as-ast-layer');
      const msg = root.querySelector('.as-msg');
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
      function travel(dg, dot, d, done) {
        dg.route.setAttribute('d', d);
        const len = dg.route.getTotalLength();
        const dur = Math.min(1000, delay * 0.6, Math.max(400, len * 3.5));
        const t0 = performance.now();
        const frame = now => {
          const t = Math.min(1, (now - t0) / dur);
          const p = dg.route.getPointAtLength(ease(t) * len);
          dot.setAttribute('transform', `translate(${p.x} ${p.y})`);
          if (t < 1) raf = requestAnimationFrame(frame);
          else done();
        };
        raf = requestAnimationFrame(frame);
      }

      // Desenha a AST com as posições P; grow(key) = escala (0..1, para o que está nascendo)
      function drawAst(st, P, grow, r) {
        const fs = Math.round(r * 1.05);
        let edges = '', holes = '', circles = '';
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
          circles += `<g class="${cls}" transform="translate(${p.x} ${p.y}) scale(${grow(n.id)})"><circle r="${r}"/><text font-size="${fs}">${n.label}</text></g>`;
        }
        astLayer.innerHTML = edges + holes + circles;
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
        // Expressão e tokens: o next é toks[k] (se ainda houver)
        const next = toks[st.k];
        chs.forEach((el, i) => {
          el.classList.toggle('cur', !!next && i >= next.s && i < next.e);
          el.classList.toggle('done', next ? i < next.s : true);
        });
        const grew = animate && st.k > shownK;
        shownK = st.k;
        tokBox.innerHTML = toks.slice(0, st.k + 1).map((t, i) =>
          `<div class="as-tok ${t.cat}${i === st.k ? ' next' : ''}${grew && i === st.k ? ' enter' : ''}">${t.type}<small>${t.val || '&nbsp;'}</small></div>`
        ).join('');
        const el = tokBox.querySelector('.enter');
        if (el) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter')));

        // Diagramas: uma bolinha por frame (laranja = ativo, cinza = esperando)
        const topIdx = st.stack.length - 1;
        const topType = st.stack[topIdx].type;
        for (const t of TYPES) {
          const dg = D[t];
          dg.col.classList.toggle('idle', t !== topType);
          dg.dots.innerHTML = st.stack.map((f, i) => f.type !== t ? '' :
            `<g class="dot${i === topIdx ? '' : ' wait'}" data-depth="${i}" transform="translate(${GEO[t].pos[f.at].join(' ')})"><circle r="8"/></g>`
          ).join('');
          const on = new Set(st.stack.filter(f => f.type === t).map(f => GEO[t].node[f.at]).filter(Boolean));
          dg.nodes.forEach(n => n.classList.toggle('on', on.has(n.dataset.n)));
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
          // Descobre qual frame mudou de posição (chamada, retorno ou consumo)
          let mover = -1;
          const m = Math.min(prev.stack.length, st.stack.length);
          for (let i = m - 1; i >= 0; i--) {
            if (prev.stack[i].at !== st.stack[i].at) { mover = i; break; }
          }
          if (mover >= 0) {
            const t = st.stack[mover].type;
            const d = GEO[t].routes[`${prev.stack[mover].at}>${st.stack[mover].at}`];
            if (d) {
              paint(prev, false);
              // Retorno: as bolinhas dos frames desempilhados saem de cena
              for (let i = st.stack.length; i < prev.stack.length; i++) {
                root.querySelectorAll(`.dot[data-depth="${i}"]`).forEach(e => e.remove());
              }
              const dot = D[t].dots.querySelector(`[data-depth="${mover}"]`);
              dot.classList.remove('wait');
              travel(D[t], dot, d, () => paint(st, true));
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

  const init = () => document.querySelectorAll('.ast').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
