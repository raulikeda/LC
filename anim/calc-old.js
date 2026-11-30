(() => {
  // ---------- Estilo ----------
  if (!document.getElementById('cl-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="cl-style">
      .cl-wrap { display: flex; flex-direction: column; align-items: center; gap: 16px; margin-top: 10px; }
      .cl-toks { display: flex; gap: 10px; }
      .cl-tok {
        width: 96px; height: 56px; box-sizing: border-box; border-radius: 8px; color: #fff;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        font: bold 18px ui-monospace, monospace; transition: all .3s;
      }
      .cl-tok small { font-size: 14px; font-weight: normal; opacity: .85; }
      .cl-tok.num { background: #2e86c1; }
      .cl-tok.op  { background: #d35400; }
      .cl-tok.eof { background: #7f8c8d; }
      .cl-tok.err { background: #c0392b; }
      .cl-tok.done { opacity: .25; }
      .cl-tok.cur  { transform: translateY(-6px); box-shadow: 0 0 0 4px #f5b041; }
      .cl-main { display: flex; gap: 40px; align-items: center; }
      .cl-svg { width: 560px; }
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
      .cl-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .cl-msg.err { color: #c0392b; font-weight: bold; }
      .cl-ctrl button { font-size: 20px; padding: 4px 14px; margin: 0 4px; cursor: pointer; }
    </style>`);
  }

  // ---------- Tokens ----------
  const OPS = { '+': 'PLUS', '-': 'MINUS' };

  function tokenize(src) {
    const toks = [];
    let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\d/.test(c)) {
        let j = i;
        while (j < src.length && /\d/.test(src[j])) j++;
        toks.push({ type: 'INT', cat: 'num', val: src.slice(i, j) });
        i = j;
      } else if (OPS[c]) {
        toks.push({ type: OPS[c], cat: 'op', val: c });
        i++;
      } else {
        toks.push({ type: 'ERRO', cat: 'err', val: c });
        i++;
      }
    }
    toks.push({ type: 'EOF', cat: 'eof', val: '' });
    return toks;
  }

  // ---------- Percorre o diagrama: expr = INT { (+|-) INT } ----------
  function trace(toks) {
    let res = null, op = null, expect = 'INT', at = 'start';
    const steps = [{ at, k: -1, res, op, msg: 'Início: resultado ainda vazio' }];
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k];
      let msg, err = false;
      if (t.type === 'INT' && expect === 'INT') {
        const v = Number(t.val);
        if (res === null) {
          res = v;
          msg = `INT ${v} → resultado = ${v}`;
        } else {
          const old = res;
          res = op === '+' ? old + v : old - v;
          msg = `INT ${v} → resultado = ${old} ${op} ${v} = ${res}`;
        }
        op = null; expect = 'OP'; at = 'int';
      } else if ((t.type === 'PLUS' || t.type === 'MINUS') && expect === 'OP') {
        op = t.val; expect = 'INT'; at = t.type === 'PLUS' ? 'plus' : 'minus';
        msg = `${t.type} → guarda o operador ${op}`;
      } else if (t.type === 'EOF' && expect === 'OP') {
        at = 'end';
        msg = `EOF → fim! resultado = ${res}`;
      } else {
        err = true;
        msg = `Erro: esperava ${expect === 'INT' ? 'INT' : '+, - ou EOF'}, veio ${t.type}`;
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
    const toks = tokenize(root.dataset.expr.replace(/\s+/g, ''));
    const steps = trace(toks);
    root.innerHTML = `<div class="cl-wrap">
      <div class="cl-toks">${toks.map(t =>
        `<div class="cl-tok ${t.cat}">${t.type}<small>${t.val || '&nbsp;'}</small></div>`).join('')}</div>
      <div class="cl-main">
        ${SVG}
        <div class="cl-vars">
          <span>resultado:</span><span class="cl-val" data-v="res"></span>
          <span>operador:</span><span class="cl-val" data-v="op"></span>
        </div>
      </div>
      <div class="cl-msg"></div>
      <div class="cl-ctrl">
        <button data-a="reset">⟲</button>
        <button data-a="prev">◀</button>
        <button data-a="play">⏵ play</button>
        <button data-a="next">▶</button>
      </div>
    </div>`;
    const tokEls = root.querySelectorAll('.cl-tok');
    const nodes = root.querySelectorAll('.node');
    const dot = root.querySelector('.dot');
    const route = root.querySelector('.route');
    const resEl = root.querySelector('[data-v=res]');
    const opEl = root.querySelector('[data-v=op]');
    const msg = root.querySelector('.cl-msg');
    const playBtn = root.querySelector('[data-a=play]');
    let n = 0, timer = null, raf = null;

    function place([x, y]) { dot.setAttribute('transform', `translate(${x} ${y})`); }

    // Move a bolinha ao longo de um caminho SVG
    function travel(d, done) {
      route.setAttribute('d', d);
      const len = route.getTotalLength();
      const dur = Math.min(1000, Math.max(400, len * 3.5));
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
    // Atualiza nó aceso, variáveis e mensagem
    function paint(st, animate) {
      nodes.forEach(el => el.classList.toggle('on', el.dataset.n === st.at));
      setVal(resEl, st.res === null ? '0' : String(st.res), animate);
      setVal(opEl, st.op ?? '', animate);
      msg.textContent = st.msg;
      msg.classList.toggle('err', !!st.err);
    }
    // Desenha o passo n; avançando, a bolinha anda e só depois o estado muda
    function render(animate) {
      cancelAnimationFrame(raf);
      const st = steps[n], prev = steps[n - 1];
      tokEls.forEach((el, k) => {
        el.classList.toggle('done', k < st.k);
        el.classList.toggle('cur', k === st.k);
      });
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
    function go(d) {
      const m = Math.max(0, Math.min(steps.length - 1, n + d));
      if (m === n) return false;
      n = m; render(d > 0); return true;
    }
    function stop() { clearInterval(timer); timer = null; playBtn.textContent = '⏵ play'; }
    function play() {
      if (n === steps.length - 1) { n = 0; render(false); }
      playBtn.textContent = '⏸ pausar';
      timer = setInterval(() => { if (!go(1)) stop(); }, 1600);
    }
    function reset() { stop(); n = 0; render(false); }

    root.querySelector('.cl-ctrl').addEventListener('click', ev => {
      const a = ev.target.dataset.a;
      if (!a) return;
      ev.target.blur();
      if (a === 'play') return timer ? stop() : play();
      stop();
      if (a === 'next') go(1);
      if (a === 'prev') go(-1);
      if (a === 'reset') reset();
    });

    // Reseta ao sair do slide; dá play ao entrar (se tiver data-autoplay)
    const slide = root.closest('svg[data-marpit-svg]');
    let active = null;
    function check() {
      const now = !slide || slide.classList.contains('bespoke-marp-active');
      if (now === active) return;
      active = now;
      reset();
      if (now && 'autoplay' in root.dataset) play();
    }
    if (slide) new MutationObserver(check).observe(slide, { attributes: true, attributeFilter: ['class'] });
    check();
  }

  const init = () => document.querySelectorAll('.calc').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
