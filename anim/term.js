(() => {
  // ---------- Estilo (mesma identidade visual do calc) ----------
  if (!document.getElementById('pr-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="pr-style">
      .pr-wrap { display: flex; flex-direction: column; align-items: center; gap: 12px; }
      .pr-src { display: flex; gap: 8px; justify-content: center; }
      .pr-gap { width: 12px; }
      .pr-ch {
        width: 48px; height: 60px; border: 3px solid #ccc; border-radius: 8px; box-sizing: border-box;
        display: flex; align-items: center; justify-content: center;
        font: 36px ui-monospace, monospace; transition: all .3s;
      }
      .pr-ch.done { opacity: .3; }
      .pr-ch.cur  { border-color: #e67e22; background: #fdebd0; transform: translateY(-6px); }
      .pr-toks { display: flex; gap: 10px; min-height: 72px; align-items: center; padding-top: 26px; }
      .pr-tok {
        position: relative;
        width: 96px; height: 56px; box-sizing: border-box; border-radius: 8px; color: #fff;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        font: bold 18px ui-monospace, monospace; transition: all .3s;
      }
      .pr-tok small { font-size: 14px; font-weight: normal; opacity: .85; }
      .pr-tok.num { background: #2e86c1; }
      .pr-tok.op  { background: #d35400; }
      .pr-tok.eof { background: #7f8c8d; }
      .pr-tok.err { background: #c0392b; }
      .pr-tok.next { transform: translateY(-6px); box-shadow: 0 0 0 4px #f5b041; }
      .pr-tok.next::before {
        content: 'next'; position: absolute; top: -30px; left: 0; right: 0; text-align: center;
        font: italic bold 16px sans-serif; color: #e67e22;
      }
      .pr-tok.enter { opacity: 0; transform: translateY(20px) scale(.8); }
      .pr-main { display: flex; gap: 30px; align-items: flex-start; }
      .pr-col { display: flex; flex-direction: column; align-items: center; gap: 4px; transition: opacity .3s; }
      .pr-col.idle { opacity: .4; }
      .pr-svg { width: 460px; }
      .pr-svg .pr-label { font: italic 18px sans-serif; }
      .pr-svg .rail { fill: none; stroke: #333; stroke-width: 2.5; }
      .pr-svg .arrow { fill: #333; }
      .pr-svg .node rect { fill: #fff; stroke: #333; stroke-width: 2.5; transition: fill .3s, stroke .3s; }
      .pr-svg .node text { font: bold 18px ui-monospace, monospace; text-anchor: middle; dominant-baseline: central; }
      .pr-svg .node text.nt { font: italic 18px sans-serif; }
      .pr-svg .node.on rect { fill: #fdebd0; stroke: #e67e22; }
      .pr-svg .dot circle { fill: #e67e22; stroke: #fff; stroke-width: 2; transition: fill .3s; }
      .pr-svg .dot.wait circle { fill: #bbb; }
      .pr-vars {
        display: flex; gap: 28px; font: 22px ui-monospace, monospace;
        border: 2px solid #ccc; border-radius: 10px; padding: 8px 20px; margin-top: 4px;
      }
      .pr-val { display: inline-block; font-weight: bold; min-width: 48px; transition: color .3s, transform .3s; }
      .pr-val.flash { color: #e67e22; transform: scale(1.3); }
      .pr-val.err { color: #c0392b; }
      .pr-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .pr-msg.err { color: #c0392b; font-weight: bold; }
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
  const OPS = { '+': 'PLUS', '-': 'MINUS', '*': 'STAR', '/': 'SLASH' };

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
        toks.push({ type: OPS[c], cat: 'op', val: c, s: i, e: i + 1 });
        i++;
      } else {
        toks.push({ type: 'ERRO', cat: 'err', val: c, s: i, e: i + 1 });
        i++;
      }
    }
    toks.push({ type: 'EOF', cat: 'eof', val: '', s: chars.length, e: chars.length });
    return toks;
  }

  // ---------- Parser descendente recursivo, gravando cada passo ----------
  //   expr = term { (+|-) term }
  //   term = INT  { (*|/) INT  }
  // Cada passo guarda: k (índice do next), posição das bolinhas, variáveis de cada frame e mensagem.
  function trace(toks) {
    const steps = [];
    let k = 0, exprAt = 'start', termAt = null;
    let ex = { res: null, op: null }, tm = null;
    const snap = (msg, err = false) =>
      steps.push({ k, exprAt, termAt, ex: { ...ex }, tm: tm && { ...tm }, msg, err });
    const STOP = {};

    function term() {
      for (;;) {
        const t = toks[k];
        if (t.type !== 'INT') { snap(`term: esperava INT, mas next é ${t.type}`, true); throw STOP; }
        const v = Number(t.val);
        let msg;
        if (tm.res === null) {
          tm.res = v;
          msg = `term: consome INT ${v} → resultado = ${v}`;
        } else {
          if (tm.op === '/' && v === 0) { snap('term: erro, divisão por zero', true); throw STOP; }
          const old = tm.res;
          tm.res = tm.op === '*' ? old * v : Math.trunc(old / v);
          msg = `term: consome INT ${v} → resultado = ${old} ${tm.op} ${v} = ${tm.res}`;
        }
        k++; tm.op = null; termAt = 'int';
        snap(msg);
        const t2 = toks[k];
        if (t2.type === 'STAR' || t2.type === 'SLASH') {
          k++; tm.op = t2.val; termAt = t2.type === 'STAR' ? 'star' : 'slash';
          snap(`term: consome ${t2.type} → guarda o operador ${t2.val}`);
        } else {
          termAt = 'end';
          snap(`term: next é ${t2.type}, não é * nem / → retorna ${tm.res}`);
          return tm.res;
        }
      }
    }

    snap('Início: lê o primeiro token como next');
    try {
      for (;;) {
        // Chamada: a bolinha do expr para no nó term e nasce a bolinha do term
        exprAt = 'termIn'; termAt = 'start'; tm = { res: null, op: null };
        snap('expr: chama term');
        const v = term();
        // Retorno: o frame do term some e o expr usa o valor
        tm = null; termAt = null; exprAt = 'termOut';
        let msg;
        if (ex.res === null) {
          ex.res = v;
          msg = `expr: term retornou ${v} → resultado = ${v}`;
        } else {
          const old = ex.res;
          ex.res = ex.op === '+' ? old + v : old - v;
          msg = `expr: term retornou ${v} → resultado = ${old} ${ex.op} ${v} = ${ex.res}`;
        }
        ex.op = null;
        snap(msg);
        const t = toks[k];
        if (t.type === 'PLUS' || t.type === 'MINUS') {
          k++; ex.op = t.val; exprAt = t.type === 'PLUS' ? 'plus' : 'minus';
          snap(`expr: consome ${t.type} → guarda o operador ${t.val}`);
        } else if (t.type === 'EOF') {
          k++; exprAt = 'end';
          snap(`expr: consome EOF → fim! resultado = ${ex.res}`);
          break;
        } else {
          snap(`expr: esperava +, - ou EOF, mas next é ${t.type}`, true);
          break;
        }
      }
    } catch (e) { if (e !== STOP) throw e; }
    return steps;
  }

  // ---------- Diagramas sintáticos (SVG) ----------
  // Onde cada bolinha para e por onde anda entre dois pontos
  const EXPR_POS = { start: [40, 60], termIn: [192, 60], termOut: [288, 60], plus: [210, 120], minus: [210, 170], end: [480, 60] };
  const EXPR_ROUTES = {
    'start>termIn':   'M40 60 H192',
    'termIn>termOut': 'M192 60 H288',
    'termOut>plus':   'M288 60 H300 Q320 60 320 80 V100 Q320 120 300 120 H210',
    'termOut>minus':  'M288 60 H300 Q320 60 320 80 V150 Q320 170 300 170 H210',
    'plus>termIn':    'M210 120 H180 Q160 120 160 100 V80 Q160 60 180 60 H192',
    'minus>termIn':   'M210 170 H180 Q160 170 160 150 V80 Q160 60 180 60 H192',
    'termOut>end':    'M288 60 H480',
  };
  const TERM_POS = { start: [40, 60], int: [285, 60], star: [210, 120], slash: [210, 170], end: [480, 60] };
  const TERM_ROUTES = {
    'start>int': 'M40 60 H285',
    'int>star':  'M285 60 H300 Q320 60 320 80 V100 Q320 120 300 120 H210',
    'int>slash': 'M285 60 H300 Q320 60 320 80 V150 Q320 170 300 170 H210',
    'star>int':  'M210 120 H180 Q160 120 160 100 V80 Q160 60 180 60 H285',
    'slash>int': 'M210 170 H180 Q160 170 160 150 V80 Q160 60 180 60 H285',
    'int>end':   'M285 60 H480',
  };
  // Qual nó acende em cada posição
  const NODE_OF = { termIn: 'term', termOut: 'term', plus: 'plus', minus: 'minus', int: 'int', star: 'star', slash: 'slash' };

  function diagram(title, main, op1, op2) {
    return `<svg class="pr-svg" viewBox="0 0 520 200">
      <text x="8" y="22" class="pr-label">${title}:</text>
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
      <g class="dot"><circle r="8"/></g>
      ${main}
      <g class="node" data-n="${op1[0]}"><rect x="220" y="106" width="40" height="28" rx="14"/><text x="240" y="120">${op1[1]}</text></g>
      <g class="node" data-n="${op2[0]}"><rect x="220" y="156" width="40" height="28" rx="14"/><text x="240" y="170">${op2[1]}</text></g>
    </svg>`;
  }
  // term é não-terminal: retângulo de canto reto e texto em itálico
  const EXPR_SVG = diagram('expr',
    '<g class="node" data-n="term"><rect x="200" y="45" width="80" height="30" rx="0"/><text x="240" y="60" class="nt">term</text></g>',
    ['plus', '+'], ['minus', '-']);
  const TERM_SVG = diagram('term',
    '<g class="node" data-n="int"><rect x="205" y="45" width="70" height="30" rx="15"/><text x="240" y="60">int</text></g>',
    ['star', '*'], ['slash', '/']);
  const VARS = `<div class="pr-vars">
      <span>resultado: <b class="pr-val" data-v="res"></b></span>
      <span>operador: <b class="pr-val" data-v="op"></b></span>
    </div>`;

  // ---------- Animação ----------
  function setup(root) {
    const delay = Number(root.dataset.delay) || 1600; // ms entre passos (data-delay)
    let raf = null; // fora do build, para cancelar a bolinha ao trocar de entrada

    // Monta a animação para uma expressão (chamado pelo player a cada nova entrada)
    function build(expr) {
      cancelAnimationFrame(raf);
      const chars = scan(expr);
      const toks = tokenize(chars);
      const steps = trace(toks);
      root.innerHTML = `<div class="pr-wrap">
        <div class="pr-src">${chars.map(x =>
          `${x.gap ? '<div class="pr-gap"></div>' : ''}<div class="pr-ch">${x.c}</div>`).join('')}</div>
        <div class="pr-toks"></div>
        <div class="pr-main">
          <div class="pr-col" data-c="expr">${EXPR_SVG}${VARS}</div>
          <div class="pr-col" data-c="term">${TERM_SVG}${VARS}</div>
        </div>
        <div class="pr-msg"></div>
      </div>`;
      const chs = root.querySelectorAll('.pr-ch');
      const tokBox = root.querySelector('.pr-toks');
      const msg = root.querySelector('.pr-msg');
      const D = {};
      for (const id of ['expr', 'term']) {
        const col = root.querySelector(`[data-c=${id}]`);
        D[id] = {
          col,
          dot: col.querySelector('.dot'),
          route: col.querySelector('.route'),
          nodes: col.querySelectorAll('.node'),
          res: col.querySelector('[data-v=res]'),
          op: col.querySelector('[data-v=op]'),
        };
      }
      let shownK = -1; // índice do next desenhado (para animar só tokens novos)

      function place(dot, [x, y]) { dot.setAttribute('transform', `translate(${x} ${y})`); }

      // Move a bolinha de um diagrama ao longo de um caminho (sempre dentro do delay)
      function travel(dg, d, done) {
        dg.route.setAttribute('d', d);
        const len = dg.route.getTotalLength();
        const dur = Math.min(1000, delay * 0.6, Math.max(400, len * 3.5));
        const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        const t0 = performance.now();
        const frame = now => {
          const t = Math.min(1, (now - t0) / dur);
          const p = dg.route.getPointAtLength(ease(t) * len);
          place(dg.dot, [p.x, p.y]);
          if (t < 1) raf = requestAnimationFrame(frame);
          else done();
        };
        raf = requestAnimationFrame(frame);
      }

      function setVal(el, text, animate) {
        if (animate && el.textContent !== text) {
          el.classList.add('flash');
          setTimeout(() => el.classList.remove('flash'), 400);
        }
        el.textContent = text;
      }
      const fmt = v => (v === null || v === undefined) ? '' : String(v);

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
          `<div class="pr-tok ${t.cat}${i === st.k ? ' next' : ''}${grew && i === st.k ? ' enter' : ''}">${t.type}<small>${t.val || '&nbsp;'}</small></div>`
        ).join('');
        const el = tokBox.querySelector('.enter');
        if (el) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter')));

        // Bolinhas: a do expr fica cinza esperando enquanto o term executa
        const inTerm = st.termAt !== null;
        place(D.expr.dot, EXPR_POS[st.exprAt]);
        D.expr.dot.classList.toggle('wait', inTerm);
        D.term.dot.style.display = inTerm ? '' : 'none';
        if (inTerm) place(D.term.dot, TERM_POS[st.termAt]);
        D.expr.col.classList.toggle('idle', inTerm);
        D.term.col.classList.toggle('idle', !inTerm);
        D.expr.nodes.forEach(n => n.classList.toggle('on', n.dataset.n === NODE_OF[st.exprAt]));
        D.term.nodes.forEach(n => n.classList.toggle('on', inTerm && n.dataset.n === NODE_OF[st.termAt]));

        // Variáveis de cada frame (o erro aparece no frame onde aconteceu)
        const errIn = st.err ? (inTerm ? 'term' : 'expr') : null;
        setVal(D.expr.res, errIn === 'expr' ? 'Erro' : fmt(st.ex.res), animate);
        D.expr.res.classList.toggle('err', errIn === 'expr');
        setVal(D.expr.op, fmt(st.ex.op), animate);
        setVal(D.term.res, errIn === 'term' ? 'Erro' : fmt(st.tm && st.tm.res), animate);
        D.term.res.classList.toggle('err', errIn === 'term');
        setVal(D.term.op, fmt(st.tm && st.tm.op), animate);

        msg.textContent = st.msg;
        msg.classList.toggle('err', !!st.err);
      }

      // Desenha o passo n; avançando, a bolinha que mudou anda e só depois o estado muda
      function render(n, animate) {
        cancelAnimationFrame(raf);
        const st = steps[n], prev = steps[n - 1];
        let dg = null, d = null;
        if (animate && prev) {
          if (prev.exprAt !== st.exprAt) {
            dg = D.expr; d = EXPR_ROUTES[`${prev.exprAt}>${st.exprAt}`];
          } else if (prev.termAt && st.termAt && prev.termAt !== st.termAt) {
            dg = D.term; d = TERM_ROUTES[`${prev.termAt}>${st.termAt}`];
          }
        }
        if (d) {
          paint(prev, false);
          if (st.termAt === null) D.term.dot.style.display = 'none'; // retorno: term sai de cena
          travel(dg, d, () => paint(st, true));
        } else {
          paint(st, animate);
        }
      }

      return { count: steps.length, render };
    }

    AnimPlayer.attach(root, { build, delay });
  }

  const init = () => document.querySelectorAll('.term').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
