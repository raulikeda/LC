(() => {
  // ---------- Estilo ----------
  if (!document.getElementById('cl-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="cl-style">
      .cl-wrap { display: flex; flex-direction: column; align-items: center; gap: 14px; margin-top: 6px; }
      .cl-src { display: flex; gap: 8px; justify-content: center; }
      .cl-gap { width: 12px; }
      .cl-ch {
        width: 48px; height: 60px; border: 3px solid #ccc; border-radius: 8px; box-sizing: border-box;
        display: flex; align-items: center; justify-content: center;
        font: 36px ui-monospace, monospace; transition: all .3s;
      }
      .cl-ch.done { opacity: .3; }
      .cl-ch.cur  { border-color: #e67e22; background: #fdebd0; transform: translateY(-6px); }
      .cl-toks { display: flex; gap: 10px; min-height: 72px; align-items: center; padding-top: 26px; }
      .cl-tok {
        position: relative;
        width: 96px; height: 56px; box-sizing: border-box; border-radius: 8px; color: #fff;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        font: bold 18px ui-monospace, monospace; transition: all .3s;
      }
      .cl-tok small { font-size: 14px; font-weight: normal; opacity: .85; }
      .cl-tok.num { background: #2e86c1; }
      .cl-tok.op  { background: #d35400; }
      .cl-tok.eof { background: #7f8c8d; }
      .cl-tok.err { background: #c0392b; }
      .cl-tok.next { transform: translateY(-6px); box-shadow: 0 0 0 4px #f5b041; }
      .cl-tok.next::before {
        content: 'next'; position: absolute; top: -30px; left: 0; right: 0; text-align: center;
        font: italic bold 16px sans-serif; color: #e67e22;
      }
      .cl-tok.enter { opacity: 0; transform: translateY(20px) scale(.8); }
      .cl-main { display: flex; gap: 40px; align-items: center; }
      .cl-svg { width: 540px; }
      .cl-svg .cl-label { font: italic 18px sans-serif; }
      .cl-svg .rail { fill: none; stroke: #333; stroke-width: 2.5; }
      .cl-svg .arrow { fill: #333; }
      .cl-svg .node rect { fill: #fff; stroke: #333; stroke-width: 2.5; transition: fill .3s, stroke .3s; }
      .cl-svg .node text { font: bold 18px ui-monospace, monospace; text-anchor: middle; dominant-baseline: central; }
      .cl-svg .node.on rect { fill: #fdebd0; stroke: #e67e22; }
      .cl-vars {
        display: grid; grid-template-columns: auto auto; gap: 8px 16px;
        font: 26px ui-monospace, monospace; border: 2px solid #ccc; border-radius: 10px; padding: 16px 24px;
      }
      .cl-val { display: inline-block; font-weight: bold; min-width: 60px; transition: color .3s, transform .3s; }
      .cl-val.flash { color: #e67e22; transform: scale(1.3); }
      .cl-val.err { color: #c0392b; }
      .cl-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .cl-msg.err { color: #c0392b; font-weight: bold; }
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
  const OPS = { '+': 'PLUS', '-': 'MINUS' };

  function tokenize(chars) {
    const toks = [];
    let i = 0;
    while (i < chars.length) {
      const c = chars[i].c;
      if (/\d/.test(c)) {
        // Um número termina num não-dígito ou num espaço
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

  // ---------- Percorre o diagrama: expr = INT { (+|-) INT } ----------
  // Cada passo consome o token k; o token k+1 passa a ser o next (lookahead)
  function trace(toks) {
    let res = null, op = null, expect = 'INT', at = 'start';
    const steps = [{ at, k: -1, res, op, msg: 'Início: lê o primeiro token como next' }];
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k];
      let msg, err = false;
      if (t.type === 'INT' && expect === 'INT') {
        const v = Number(t.val);
        if (res === null) {
          res = v;
          msg = `consome INT ${v} → resultado = ${v}`;
        } else {
          const old = res;
          res = op === '+' ? old + v : old - v;
          msg = `consome INT ${v} → resultado = ${old} ${op} ${v} = ${res}`;
        }
        op = null; expect = 'OP'; at = 'int';
      } else if ((t.type === 'PLUS' || t.type === 'MINUS') && expect === 'OP') {
        op = t.val; expect = 'INT'; at = t.type === 'PLUS' ? 'plus' : 'minus';
        msg = `consome ${t.type} → guarda o operador ${op}`;
      } else if (t.type === 'EOF' && expect === 'OP') {
        at = 'end';
        msg = `consome EOF → fim! resultado = ${res}`;
      } else {
        err = true;
        msg = `Erro: esperava ${expect === 'INT' ? 'INT' : '+, - ou EOF'}, mas next é ${t.type}`;
      }
      steps.push({ at, k, res, op, msg, err });
      if (err) break;
    }
    return steps;
  }

  // ---------- Diagrama sintático (SVG) ----------
  // Onde a bolinha para: logo depois de atravessar cada nó
  const POS = { start: [40, 60], int: [285, 60], plus: [210, 120], minus: [210, 170], end: [480, 60] };
  // Caminho que a bolinha percorre entre dois pontos, seguindo os trilhos
  const ROUTES = {
    'start>int': 'M40 60 H285',
    'int>plus':  'M285 60 H300 Q320 60 320 80 V100 Q320 120 300 120 H210',
    'int>minus': 'M285 60 H300 Q320 60 320 80 V150 Q320 170 300 170 H210',
    'plus>int':  'M210 120 H180 Q160 120 160 100 V80 Q160 60 180 60 H285',
    'minus>int': 'M210 170 H180 Q160 170 160 150 V80 Q160 60 180 60 H285',
    'int>end':   'M285 60 H480',
  };
  const SVG = `<svg class="cl-svg" viewBox="0 0 520 200">
    <text x="8" y="22" class="cl-label">expr:</text>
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
    <g class="dot"><circle r="8" fill="#e67e22" stroke="#fff" stroke-width="2"/></g>
    <g class="node" data-n="int"><rect x="205" y="45" width="70" height="30" rx="15"/><text x="240" y="60">int</text></g>
    <g class="node" data-n="plus"><rect x="220" y="106" width="40" height="28" rx="14"/><text x="240" y="120">+</text></g>
    <g class="node" data-n="minus"><rect x="220" y="156" width="40" height="28" rx="14"/><text x="240" y="170">-</text></g>
  </svg>`;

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
      root.innerHTML = `<div class="cl-wrap">
        <div class="cl-src">${chars.map(x =>
          `${x.gap ? '<div class="cl-gap"></div>' : ''}<div class="cl-ch">${x.c}</div>`).join('')}</div>
        <div class="cl-toks"></div>
        <div class="cl-main">
          ${SVG}
          <div class="cl-vars">
            <span>resultado:</span><span class="cl-val" data-v="res"></span>
            <span>operador:</span><span class="cl-val" data-v="op"></span>
          </div>
        </div>
        <div class="cl-msg"></div>
      </div>`;
      const chs = root.querySelectorAll('.cl-ch');
      const tokBox = root.querySelector('.cl-toks');
      const nodes = root.querySelectorAll('.node');
      const dot = root.querySelector('.dot');
      const route = root.querySelector('.route');
      const resEl = root.querySelector('[data-v=res]');
      const opEl = root.querySelector('[data-v=op]');
      const msg = root.querySelector('.cl-msg');

      function place([x, y]) { dot.setAttribute('transform', `translate(${x} ${y})`); }

      // Move a bolinha ao longo de um caminho SVG (sempre dentro do delay)
      function travel(d, done) {
        route.setAttribute('d', d);
        const len = route.getTotalLength();
        const dur = Math.min(1000, delay * 0.6, Math.max(400, len * 3.5));
        const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        const t0 = performance.now();
        const frame = now => {
          const t = Math.min(1, (now - t0) / dur);
          const p = route.getPointAtLength(ease(t) * len);
          place([p.x, p.y]);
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
      // Atualiza expressão, tokens (consumidos + next), nó aceso, variáveis e mensagem
      function paint(st, animate) {
        // Com erro, o token problemático continua como next (não foi consumido)
        const nextIdx = st.err ? st.k : st.k + 1;
        const next = toks[nextIdx];
        chs.forEach((el, i) => {
          el.classList.toggle('cur', !!next && i >= next.s && i < next.e);
          el.classList.toggle('done', next ? i < next.s : true);
        });
        const shown = toks.slice(0, nextIdx + 1);
        tokBox.innerHTML = shown.map((t, k) =>
          `<div class="cl-tok ${t.cat}${k === nextIdx ? ' next' : ''}${animate && !st.err && k === nextIdx ? ' enter' : ''}">${t.type}<small>${t.val || '&nbsp;'}</small></div>`
        ).join('');
        const el = tokBox.querySelector('.enter');
        if (el) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter')));
        nodes.forEach(el => el.classList.toggle('on', el.dataset.n === st.at));
        setVal(resEl, st.err ? 'Erro' : st.res === null ? '' : String(st.res), animate);
        resEl.classList.toggle('err', !!st.err);
        setVal(opEl, st.op ?? '', animate);
        msg.textContent = st.msg;
        msg.classList.toggle('err', !!st.err);
      }
      // Desenha o passo n; avançando, a bolinha anda e só depois o token é consumido
      function render(n, animate) {
        cancelAnimationFrame(raf);
        const st = steps[n], prev = steps[n - 1];
        const d = animate && prev && ROUTES[`${prev.at}>${st.at}`];
        if (d) {
          paint(prev, false);
          place(POS[prev.at]);
          travel(d, () => paint(st, true));
        } else {
          place(POS[st.at]);
          paint(st, animate);
        }
      }

      return { count: steps.length, render };
    }

    AnimPlayer.attach(root, { build, delay });
  }

  const init = () => document.querySelectorAll('.calc').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
