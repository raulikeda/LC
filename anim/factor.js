(() => {
  // ---------- Estilo (mesma identidade visual das outras animações) ----------
  if (!document.getElementById('fc-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="fc-style">
      .fc-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .fc-src { display: flex; gap: 8px; justify-content: center; }
      .fc-gap { width: 12px; }
      .fc-ch {
        width: 48px; height: 60px; border: 3px solid #ccc; border-radius: 8px; box-sizing: border-box;
        display: flex; align-items: center; justify-content: center;
        font: 36px ui-monospace, monospace; transition: all .3s;
      }
      .fc-ch.done { opacity: .3; }
      .fc-ch.cur  { border-color: #e67e22; background: #fdebd0; transform: translateY(-6px); }
      .fc-toks { display: flex; gap: 10px; min-height: 72px; align-items: center; padding-top: 26px; }
      .fc-tok {
        position: relative;
        width: 96px; height: 56px; box-sizing: border-box; border-radius: 8px; color: #fff;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        font: bold 18px ui-monospace, monospace; transition: all .3s;
      }
      .fc-tok small { font-size: 14px; font-weight: normal; opacity: .85; }
      .fc-tok.num { background: #2e86c1; }
      .fc-tok.op  { background: #d35400; }
      .fc-tok.par { background: #8e44ad; }
      .fc-tok.eof { background: #7f8c8d; }
      .fc-tok.err { background: #c0392b; }
      .fc-tok.next { transform: translateY(-6px); box-shadow: 0 0 0 4px #f5b041; }
      .fc-tok.next::before {
        content: 'next'; position: absolute; top: -30px; left: 0; right: 0; text-align: center;
        font: italic bold 16px sans-serif; color: #e67e22;
      }
      .fc-tok.enter { opacity: 0; transform: translateY(20px) scale(.8); }
      .fc-main { display: flex; gap: 20px; align-items: flex-start; }
      .fc-col { transition: opacity .3s; }
      .fc-col.idle { opacity: .4; }
      .fc-svg { width: 360px; display: block; }
      .fc-svg .fc-label { font: italic 20px sans-serif; }
      .fc-svg .rail { fill: none; stroke: #333; stroke-width: 2.5; }
      .fc-svg .arrow { fill: #333; }
      .fc-svg .node rect { fill: #fff; stroke: #333; stroke-width: 2.5; transition: fill .3s, stroke .3s; }
      .fc-svg .node text { font: bold 20px ui-monospace, monospace; text-anchor: middle; dominant-baseline: central; }
      .fc-svg .node text.nt { font: italic 20px sans-serif; }
      .fc-svg .node.on rect { fill: #fdebd0; stroke: #e67e22; }
      .fc-svg .dot circle { fill: #e67e22; stroke: #fff; stroke-width: 2; }
      .fc-svg .dot.wait circle { fill: #bbb; }
      .fc-stack { display: flex; gap: 8px; align-items: center; min-height: 58px; }
      .fc-stack-label { font: italic 18px sans-serif; color: #888; margin-right: 4px; }
      .fc-frame {
        display: flex; flex-direction: column; align-items: center;
        border: 2px solid #ccc; border-radius: 10px; padding: 4px 12px; background: #fff;
        font: 16px ui-monospace, monospace; transition: all .3s;
      }
      .fc-frame b { font: italic bold 17px sans-serif; }
      .fc-frame.active { border-color: #e67e22; background: #fdebd0; }
      .fc-frame.enter { opacity: 0; transform: translateY(12px) scale(.85); }
      .fc-val { font-style: normal; font-weight: bold; display: inline-block; min-width: 18px; transition: color .3s, transform .3s; }
      .fc-val.flash { color: #e67e22; transform: scale(1.3); }
      .fc-val.err { color: #c0392b; }
      .fc-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .fc-msg.err { color: #c0392b; font-weight: bold; }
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

  // ---------- Parser descendente recursivo, gravando cada passo ----------
  //   expr   = term   { (+|-) term }
  //   term   = factor { (*|/) factor }
  //   factor = INT | (+|-) factor | '(' expr ')'
  // Cada passo guarda: k (índice do next), a pilha de frames (tipo, posição, res, op) e a mensagem.
  function trace(toks) {
    const steps = [];
    const stack = [];
    let k = 0, ids = 0;
    const frame = type => ({ id: ids++, type, at: 'start', res: null, op: null });
    const top = () => stack[stack.length - 1];
    const snap = (msg, err = false) => steps.push({ k, stack: stack.map(f => ({ ...f })), msg, err });
    const STOP = {};

    function expr() {
      const f = top();
      for (;;) {
        f.at = 'termIn'; stack.push(frame('term'));
        snap('expr: chama term');
        const v = term();
        stack.pop(); f.at = 'termOut';
        let msg;
        if (f.res === null) {
          f.res = v;
          msg = `expr: term retornou ${v} → resultado = ${v}`;
        } else {
          const old = f.res;
          f.res = f.op === '+' ? old + v : old - v;
          msg = `expr: term retornou ${v} → resultado = ${old} ${f.op} ${v} = ${f.res}`;
        }
        f.op = null;
        snap(msg);
        const t = toks[k];
        if (t.type === 'PLUS' || t.type === 'MINUS') {
          k++; f.op = t.val; f.at = t.type === 'PLUS' ? 'plus' : 'minus';
          snap(`expr: consome ${t.type} → guarda o operador ${t.val}`);
        } else {
          f.at = 'end';
          snap(`expr: next é ${t.type}, não é + nem - → retorna ${f.res}`);
          return f.res;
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
        let msg;
        if (f.res === null) {
          f.res = v;
          msg = `term: factor retornou ${v} → resultado = ${v}`;
        } else {
          if (f.op === '/' && v === 0) { snap('term: erro, divisão por zero', true); throw STOP; }
          const old = f.res;
          f.res = f.op === '*' ? old * v : Math.trunc(old / v);
          msg = `term: factor retornou ${v} → resultado = ${old} ${f.op} ${v} = ${f.res}`;
        }
        f.op = null;
        snap(msg);
        const t = toks[k];
        if (t.type === 'STAR' || t.type === 'SLASH') {
          k++; f.op = t.val; f.at = t.type === 'STAR' ? 'star' : 'slash';
          snap(`term: consome ${t.type} → guarda o operador ${t.val}`);
        } else {
          f.at = 'end';
          snap(`term: next é ${t.type}, não é * nem / → retorna ${f.res}`);
          return f.res;
        }
      }
    }

    function factor() {
      const f = top();
      const t = toks[k];
      if (t.type === 'INT') {
        const v = Number(t.val);
        k++; f.res = v; f.at = 'int';
        snap(`factor: consome INT ${v} → resultado = ${v}`);
      } else if (t.type === 'PLUS' || t.type === 'MINUS') {
        k++; f.op = t.val; f.at = t.type === 'PLUS' ? 'plus' : 'minus';
        snap(`factor: consome ${t.type} → guarda o sinal ${t.val}`);
        f.at = 'factorIn'; stack.push(frame('factor'));
        snap('factor: chama factor');
        const v = factor();
        stack.pop(); f.at = 'factorOut';
        f.res = f.op === '-' ? -v : v;
        snap(`factor: factor retornou ${v} → resultado = ${f.op}(${v}) = ${f.res}`);
      } else if (t.type === 'LPAREN') {
        k++; f.at = 'lparen';
        snap('factor: consome LPAREN');
        f.at = 'exprIn'; stack.push(frame('expr'));
        snap('factor: chama expr');
        const v = expr();
        stack.pop(); f.at = 'exprOut'; f.res = v;
        snap(`factor: expr retornou ${v} → resultado = ${v}`);
        const t2 = toks[k];
        if (t2.type !== 'RPAREN') { snap(`factor: esperava RPAREN, mas next é ${t2.type}`, true); throw STOP; }
        k++; f.at = 'rparen';
        snap('factor: consome RPAREN');
      } else {
        snap(`factor: esperava INT, +, - ou (, mas next é ${t.type}`, true);
        throw STOP;
      }
      f.at = 'end';
      snap(`factor: fim do diagrama → retorna ${f.res}`);
      return f.res;
    }

    stack.push(frame('expr'));
    snap('Início: lê o primeiro token como next');
    try {
      const v = expr();
      const t = toks[k];
      if (t.type === 'EOF') {
        k++;
        snap(`consome EOF → fim! resultado = ${v}`);
      } else {
        snap(`esperava EOF, mas next é ${t.type}`, true);
      }
    } catch (e) { if (e !== STOP) throw e; }
    return steps;
  }

  // ---------- Geometria dos diagramas ----------
  // expr e term têm o mesmo formato: [mid] com laço de dois operadores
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
    return `<svg class="fc-svg" viewBox="0 0 520 200">
      <text x="8" y="22" class="fc-label">${title}:</text>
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

  // factor: três caminhos (int | sinal factor | ( expr ))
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
  const FACTOR_SVG = `<svg class="fc-svg" viewBox="0 0 520 225">
    <text x="8" y="18" class="fc-label">factor:</text>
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

  // ---------- Animação ----------
  function setup(root) {
    const delay = Number(root.dataset.delay) || 1400; // ms entre passos (data-delay)
    let raf = null; // fora do build, para cancelar a bolinha ao trocar de entrada

    // Monta a animação para uma expressão (chamado pelo player a cada nova entrada)
    function build(expr) {
      cancelAnimationFrame(raf);
      const chars = scan(expr);
      const toks = tokenize(chars);
      const steps = trace(toks);
      root.innerHTML = `<div class="fc-wrap">
        <div class="fc-src">${chars.map(x =>
          `${x.gap ? '<div class="fc-gap"></div>' : ''}<div class="fc-ch">${x.c}</div>`).join('')}</div>
        <div class="fc-toks"></div>
        <div class="fc-main">
          ${TYPES.map(t => `<div class="fc-col" data-c="${t}">${SVGS[t]}</div>`).join('')}
        </div>
        <div class="fc-stack"></div>
        <div class="fc-msg"></div>
      </div>`;
      const chs = root.querySelectorAll('.fc-ch');
      const tokBox = root.querySelector('.fc-toks');
      const stackBox = root.querySelector('.fc-stack');
      const msg = root.querySelector('.fc-msg');
      const D = {};
      for (const t of TYPES) {
        const col = root.querySelector(`[data-c=${t}]`);
        D[t] = { col, route: col.querySelector('.route'), dots: col.querySelector('.dots'), nodes: col.querySelectorAll('.node') };
      }
      let shownK = -1;    // índice do next desenhado (para animar só tokens novos)
      let lastVals = [];  // valores da pilha desenhada (para piscar o que mudou)

      // Move uma bolinha ao longo de um caminho (sempre dentro do delay)
      function travel(dg, dot, d, done) {
        dg.route.setAttribute('d', d);
        const len = dg.route.getTotalLength();
        const dur = Math.min(1000, delay * 0.6, Math.max(400, len * 3.5));
        const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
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

      const fmt = v => (v === null || v === undefined) ? '' : String(v);

      // Pilha de chamadas: da base (esquerda) ao topo (direita)
      function drawStack(st, animate) {
        const topIdx = st.stack.length - 1;
        const vals = st.stack.map((f, i) => ({
          id: f.id, type: f.type,
          res: st.err && i === topIdx ? 'Erro' : fmt(f.res),
          op: fmt(f.op),
        }));
        stackBox.innerHTML = '<span class="fc-stack-label">pilha:</span>' + vals.map((v, i) => {
          const old = lastVals.find(o => o.id === v.id);
          const fl = key => animate && old && old[key] !== v[key] ? ' flash' : '';
          return `<div class="fc-frame${i === topIdx ? ' active' : ''}${animate && !old ? ' enter' : ''}">
            <b>${v.type}</b>
            <span>res <i class="fc-val${fl('res')}${v.res === 'Erro' ? ' err' : ''}">${v.res}</i> · op <i class="fc-val${fl('op')}">${v.op}</i></span>
          </div>`;
        }).join('');
        lastVals = vals;
        stackBox.querySelectorAll('.enter').forEach(el =>
          requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter'))));
        stackBox.querySelectorAll('.flash').forEach(el => setTimeout(() => el.classList.remove('flash'), 400));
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
          `<div class="fc-tok ${t.cat}${i === st.k ? ' next' : ''}${grew && i === st.k ? ' enter' : ''}">${t.type}<small>${t.val || '&nbsp;'}</small></div>`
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

        drawStack(st, animate);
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

  const init = () => document.querySelectorAll('.factor').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
