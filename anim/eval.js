(() => {
  // ---------- Estilo (mesma identidade visual das outras animações) ----------
  if (!document.getElementById('ev-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="ev-style">
      .ev-wrap { display: flex; flex-direction: column; align-items: center; gap: 12px; }
      .ev-src { display: flex; gap: 8px; justify-content: center; }
      .ev-gap { width: 12px; }
      .ev-ch {
        width: 48px; height: 60px; border: 3px solid #ccc; border-radius: 8px; box-sizing: border-box;
        display: flex; align-items: center; justify-content: center;
        font: 36px ui-monospace, monospace; transition: all .3s;
      }
      .ev-ch.cur { border-color: #e67e22; background: #fdebd0; transform: translateY(-6px); }
      .ev-main { display: grid; grid-template-columns: 770px 350px; gap: 20px; align-items: stretch; }
      .ev-left { display: flex; flex-direction: column; gap: 10px; align-items: flex-start; }
      .ev-ast { border: 2px solid #ccc; border-radius: 10px; }
      .ev-ast svg { display: block; width: 766px; height: 300px; }
      .ev-ast .ev-label { font: italic 18px sans-serif; fill: #888; }
      .ev-ast line { stroke: #555; stroke-width: 2; transition: stroke .3s; }
      .ev-ast line.path { stroke: #e67e22; stroke-width: 4; }
      .ev-ast .an text {
        font-family: ui-monospace, monospace; font-weight: bold;
        text-anchor: middle; dominant-baseline: central; fill: #fff;
      }
      .ev-ast .an.num circle   { fill: #2e86c1; }
      .ev-ast .an.bin circle   { fill: #d35400; }
      .ev-ast .an.unary circle { fill: #fff; stroke: #d35400; stroke-width: 3; }
      .ev-ast .an.unary text   { fill: #d35400; }
      .ev-ast .an.wait circle   { stroke: #bbb; stroke-width: 5; }
      .ev-ast .an.active circle { stroke: #f5b041; stroke-width: 6; }
      .ev-ast .an.root circle   { stroke: #27ae60; stroke-width: 6; }
      .ev-ast .badge circle { fill: #27ae60; stroke: #fff; stroke-width: 2; }
      .ev-ast .badge text {
        fill: #fff; font: bold 14px ui-monospace, monospace;
        text-anchor: middle; dominant-baseline: central;
      }
      .ev-ast .badge.new { animation: ev-pop .5s ease-out; transform-box: fill-box; transform-origin: center; }
      @keyframes ev-pop { from { transform: scale(1.8); } to { transform: scale(1); } }
      .ev-ast .mv-dot { fill: #e67e22; stroke: #fff; stroke-width: 2; }
      .ev-result {
        font: 24px ui-monospace, monospace; border: 2px solid #ccc; border-radius: 10px;
        padding: 6px 20px; transition: border-color .3s;
      }
      .ev-result.on { border-color: #27ae60; }
      .ev-result b { display: inline-block; min-width: 50px; color: #27ae60; transition: transform .3s; }
      .ev-result b.flash { transform: scale(1.4); }
      .ev-right {
        border: 2px solid #ccc; border-radius: 10px; padding: 8px 10px;
        display: flex; flex-direction: column; box-sizing: border-box;
      }
      .ev-stack-label { font: italic 16px sans-serif; color: #888; margin-bottom: 6px; }
      .ev-stack { display: flex; flex-direction: column; gap: 6px; }
      .ev-frame {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        border: 2px solid #ccc; border-radius: 8px; padding: 5px 12px; background: #fff;
        transition: all .3s;
      }
      .ev-frame b { font: bold 16px ui-monospace, monospace; white-space: nowrap; }
      .ev-frame.active { border-color: #e67e22; background: #fdebd0; }
      .ev-frame.enter { opacity: 0; transform: translateY(-10px) scale(.9); }
      /* Filhos: cada item é uma coluna (rótulo em cima, valor embaixo); o operador
         também tem um rótulo vazio, para ficar na mesma linha dos valores */
      .ev-stack .ev-kids { display: flex; align-items: stretch; gap: 8px; }
      .ev-stack .ev-kids .kid { display: flex; flex-direction: column; align-items: center; }
      .ev-stack .ev-kids .kid .lbl {
        font-family: ui-monospace, monospace !important; font-size: 11px !important;
        line-height: 13px !important; height: 13px; color: #999; white-space: nowrap;
      }
      .ev-stack .ev-kids .kid .val {
        font: bold 18px/22px ui-monospace, monospace; min-width: 22px; text-align: center;
      }
      .ev-stack .ev-kids .kid.op .val { color: #d35400; min-width: 0; }
      .ev-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .ev-msg.err { color: #c0392b; font-weight: bold; }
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
  const OPS = { '+': 'PLUS', '-': 'MINUS', '*': 'STAR', '/': 'SLASH', '(': 'LPAREN', ')': 'RPAREN' };

  function tokenize(chars) {
    const toks = [];
    let i = 0;
    while (i < chars.length) {
      const c = chars[i].c;
      if (/\d/.test(c)) {
        let j = i + 1;
        while (j < chars.length && /\d/.test(chars[j].c) && !chars[j].gap) j++;
        toks.push({ type: 'INT', val: chars.slice(i, j).map(x => x.c).join(''), s: i, e: j });
        i = j;
      } else {
        toks.push({ type: OPS[c] || 'ERRO', val: c, s: i, e: i + 1 });
        i++;
      }
    }
    toks.push({ type: 'EOF', val: '', s: chars.length, e: chars.length });
    return toks;
  }

  // ---------- Parser (silencioso): monta a AST pronta ----------
  // Cada nó guarda o trecho s..e da expressão que ele representa
  function parse(toks) {
    const nodes = [];
    let k = 0;
    const mk = (label, kind, children, s, e) => {
      const id = nodes.length;
      nodes.push({ id, label, kind, children, s, e });
      return id;
    };
    const peek = () => toks[k];
    const fail = () => { throw new Error('sintaxe'); };
    function expr() {
      let n = term();
      while (peek().type === 'PLUS' || peek().type === 'MINUS') {
        const op = toks[k++].val, r = term();
        n = mk(op, 'bin', [n, r], nodes[n].s, nodes[r].e);
      }
      return n;
    }
    function term() {
      let n = factor();
      while (peek().type === 'STAR' || peek().type === 'SLASH') {
        const op = toks[k++].val, r = factor();
        n = mk(op, 'bin', [n, r], nodes[n].s, nodes[r].e);
      }
      return n;
    }
    function factor() {
      const t = peek();
      if (t.type === 'INT') { k++; return mk(t.val, 'num', [], t.s, t.e); }
      if (t.type === 'PLUS' || t.type === 'MINUS') {
        k++;
        const c = factor();
        return mk(t.val, 'unary', [c], t.s, nodes[c].e);
      }
      if (t.type === 'LPAREN') {
        k++;
        const n = expr();
        const t2 = peek();
        if (t2.type !== 'RPAREN') fail();
        k++;
        nodes[n].s = t.s; nodes[n].e = t2.e; // o trecho do nó inclui os parênteses
        return n;
      }
      fail();
    }
    const root = expr();
    if (peek().type !== 'EOF') fail();
    return { nodes, root };
  }

  // ---------- evaluate() recursivo, gravando cada passo ----------
  // vals: valores já calculados; ret: valores que já subiram até o pai
  function evalSteps(nodes, root) {
    const steps = [], stack = [], vals = {}, ret = {};
    const L = id => nodes[id].label;
    const snap = (msg, extra = {}) => steps.push({
      stack: stack.map(f => ({ ...f, kids: f.kids.slice() })), vals: { ...vals }, ret: { ...ret },
      msg, newVal: null, anim: null, done: false, err: false, ...extra,
    });
    const STOP = {};

    // Avalia o filho idx: anima a chamada, recursão, e o valor voltando ao pai
    function child(f, idx) {
      const c = nodes[f.node].children[idx];
      const v = ev(c, f.node, `avalia children[${idx}] → chama evaluate(${L(c)})`);
      stack.pop();
      f.kids[idx] = v;
      ret[c] = true;
      snap(`evaluate(${L(c)}) retornou ${v} → children[${idx}] = ${v}`,
        { anim: { kind: 'ret', from: c, to: f.node } });
      return v;
    }

    function ev(id, from, callMsg) {
      const n = nodes[id];
      const f = { node: id, kids: n.children.map(() => null) };
      stack.push(f);
      snap(callMsg, from === null ? {} : { anim: { kind: 'call', from, to: id } });
      let res;
      if (n.kind === 'num') {
        res = Number(n.label);
        vals[id] = res;
        snap(`${n.label} é Num → retorna ${res}`, { newVal: id });
      } else if (n.kind === 'unary') {
        const v = child(f, 0);
        res = n.label === '-' ? -v : v;
        vals[id] = res;
        snap(`${n.label}children[0] = ${n.label}(${v}) = ${res} → retorna ${res}`, { newVal: id });
      } else {
        const l = child(f, 0);
        const r = child(f, 1);
        const op = n.label;
        if (op === '/' && r === 0) { snap('Erro: divisão por zero!', { err: true }); throw STOP; }
        res = op === '+' ? l + r : op === '-' ? l - r : op === '*' ? l * r : Math.trunc(l / r);
        vals[id] = res;
        snap(`children[0] ${op} children[1] = ${l} ${op} ${r} = ${res} → retorna ${res}`, { newVal: id });
      }
      return res;
    }

    snap('AST pronta: evaluate começa pela raiz');
    try {
      const v = ev(root, null, `chama evaluate(${L(root)}) na raiz`);
      stack.pop();
      snap(`evaluate(${L(root)}) retornou ${v} → resultado final = ${v}`, { done: true, result: v });
    } catch (e) { if (e !== STOP) throw e; }
    return steps;
  }

  // ---------- Layout da árvore ----------
  const AW = 766, AH = 300, TOP = 60, BOTTOM = 30;

  function layoutTree(nodes, root) {
    const raw = {};
    let slot = 0, maxD = 0;
    const place = (id, d) => {
      const n = nodes[id];
      maxD = Math.max(maxD, d);
      if (!n.children.length) { raw[id] = { x: slot++, d }; return; }
      n.children.forEach(c => place(c, d + 1));
      const xs = n.children.map(c => raw[c].x);
      raw[id] = { x: (Math.min(...xs) + Math.max(...xs)) / 2, d };
    };
    place(root, 0);
    const span = Math.max(0, slot - 1);
    const DX = span ? Math.min(110, (AW - 120) / span) : 0;
    const DY = maxD ? Math.min(90, (AH - TOP - BOTTOM) / maxD) : 0;
    const x0 = (AW - span * DX) / 2;
    const P = {};
    for (const id in raw) P[id] = { x: x0 + raw[id].x * DX, y: TOP + raw[id].d * DY };
    const R = Math.max(12, Math.min(20, (DY || 99) / 2 - 4, (DX || 99) / 2 - 6));
    return { P, R };
  }

  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const fmt = v => (v === null || v === undefined) ? '' : String(v);
  // Raio do círculo verde (cresce para números longos ou negativos)
  const badgeR = txt => Math.max(13, 6 + 4.5 * txt.length);

  // ---------- Animação ----------
  function setup(root) {
    const delay = Number(root.dataset.delay) || 1500; // ms entre passos (data-delay)
    let raf = null; // fora do build, para cancelar ao trocar de entrada

    // Monta a animação para uma expressão (chamado pelo player a cada nova entrada)
    function build(expr) {
      cancelAnimationFrame(raf);
      const chars = scan(expr);
      let nodes = [], rootId = null, steps;
      try {
        ({ nodes, root: rootId } = parse(tokenize(chars)));
        steps = evalSteps(nodes, rootId);
      } catch (e) {
        nodes = [];
        steps = [{ stack: [], vals: {}, ret: {}, msg: 'Expressão inválida: não foi possível montar a AST', err: true, anim: null }];
      }
      const { P, R } = nodes.length ? layoutTree(nodes, rootId) : { P: {}, R: 16 };
      const FS = Math.round(R * 1.05);
      const parent = {};
      nodes.forEach(n => n.children.forEach(c => { parent[c] = n.id; }));

      // Ponto a uma distância d do centro de a, na direção de b
      const toward = (a, b, d) => {
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
        return { x: a.x + dx / len * d, y: a.y + dy / len * d };
      };
      // Onde fica o círculo verde de um nó:
      //   calculado → na borda do nó, do lado do pai
      //   retornado → sobre a aresta, logo abaixo do pai
      //   raiz      → acima dela
      const badgeAt = (id, returned, txt) => {
        if (parent[id] === undefined) return { x: P[id].x, y: P[id].y - R - 18 };
        return returned
          ? toward(P[parent[id]], P[id], R + badgeR(txt) + 3)
          : toward(P[id], P[parent[id]], R);
      };

      root.innerHTML = `<div class="ev-wrap">
        <div class="ev-src">${chars.map(x =>
          `${x.gap ? '<div class="ev-gap"></div>' : ''}<div class="ev-ch">${x.c}</div>`).join('')}</div>
        <div class="ev-main">
          <div class="ev-left">
            <div class="ev-ast">
              <svg viewBox="0 0 ${AW} ${AH}">
                <text x="12" y="24" class="ev-label">AST</text>
                <g class="ev-layer"></g>
                <g class="ev-mover" style="display:none"></g>
              </svg>
            </div>
            <div class="ev-result">resultado: <b></b></div>
          </div>
          <div class="ev-right">
            <div class="ev-stack-label">pilha</div>
            <div class="ev-stack"></div>
          </div>
        </div>
        <div class="ev-msg"></div>
      </div>`;
      const wrap = root.querySelector('.ev-wrap');
      const chs = root.querySelectorAll('.ev-ch');
      const layer = root.querySelector('.ev-layer');
      const mover = root.querySelector('.ev-mover');
      const stackBox = root.querySelector('.ev-stack');
      const resultBox = root.querySelector('.ev-result');
      const resEl = resultBox.querySelector('b');
      const msg = root.querySelector('.ev-msg');
      let lastLen = 0; // tamanho da pilha desenhada (para animar frames novos)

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

      const badgeSvg = (txt, cls = '') =>
        `<g class="badge${cls}"><circle r="${badgeR(txt)}"/><text x="0" y="0">${txt}</text></g>`;

      // Árvore: arestas, nós (ativo / esperando) e círculos verdes com os valores
      function drawTree(st, animate) {
        const inStack = new Set(st.stack.map(f => f.node));
        const topNode = st.stack.length ? st.stack[st.stack.length - 1].node : null;
        const path = new Set();
        for (let i = 0; i + 1 < st.stack.length; i++) path.add(`${st.stack[i].node}-${st.stack[i + 1].node}`);
        let edges = '', circles = '', badges = '';
        for (const n of nodes) {
          for (const c of n.children) {
            const a = P[n.id], b = P[c];
            edges += `<line class="${path.has(`${n.id}-${c}`) ? 'path' : ''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
          }
        }
        for (const n of nodes) {
          const p = P[n.id];
          let cls = `an ${n.kind}`;
          if (n.id === topNode) cls += ' active';
          else if (inStack.has(n.id)) cls += ' wait';
          if (st.done && n.id === rootId) cls += ' root';
          circles += `<g class="${cls}" transform="translate(${p.x} ${p.y})"><circle r="${R}"/><text font-size="${FS}">${n.label}</text></g>`;
          if (n.id in st.vals) {
            const txt = String(st.vals[n.id]);
            const b = badgeAt(n.id, !!st.ret[n.id], txt);
            const isNew = animate && st.newVal === n.id;
            badges += `<g transform="translate(${b.x} ${b.y})">${badgeSvg(txt, isNew ? ' new' : '')}</g>`;
          }
        }
        layer.innerHTML = edges + circles + badges;
      }

      // Pilha vertical crescendo para baixo: base no topo, chamada ativa embaixo
      function drawStack(st, animate) {
        const topIdx = st.stack.length - 1;
        const kid = (i, v) => `<span class="kid"><span class="lbl">children[${i}]</span><span class="val">${fmt(v)}</span></span>`;
        const op = sym => `<span class="kid op"><span class="lbl"></span><span class="val">${sym}</span></span>`;
        stackBox.innerHTML = st.stack.map((f, i) => {
          const n = nodes[f.node];
          const body = n.kind === 'bin' ? `${kid(0, f.kids[0])}${op(n.label)}${kid(1, f.kids[1])}`
                     : n.kind === 'unary' ? `${op(n.label)}${kid(0, f.kids[0])}`
                     : '';
          const isNew = animate && i === topIdx && st.stack.length > lastLen;
          return `<div class="ev-frame${i === topIdx ? ' active' : ''}${isNew ? ' enter' : ''}">
            <b>evaluate(${n.label})</b>${body ? `<div class="ev-kids">${body}</div>` : ''}
          </div>`;
        }).join('');
        lastLen = st.stack.length;
        const el = stackBox.querySelector('.enter');
        if (el) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter')));
      }

      // Desenha um estado completo
      function paint(st, animate) {
        const top = st.stack[st.stack.length - 1];
        const span = top ? nodes[top.node] : null;
        chs.forEach((el, i) => el.classList.toggle('cur', !!span && i >= span.s && i < span.e));
        drawTree(st, animate);
        drawStack(st, animate);
        resEl.textContent = st.done ? String(st.result) : '';
        resultBox.classList.toggle('on', !!st.done);
        if (animate && st.done) {
          resEl.classList.add('flash');
          setTimeout(() => resEl.classList.remove('flash'), 400);
        }
        msg.textContent = st.msg;
        msg.classList.toggle('err', !!st.err);
      }

      // Chamada: bolinha laranja desce da borda do pai até a borda do filho
      // Retorno: o círculo verde sobe pela aresta, do filho até logo abaixo do pai
      function travel(anim, st, done) {
        let a, b;
        if (anim.kind === 'call') {
          a = toward(P[anim.from], P[anim.to], R);
          b = toward(P[anim.to], P[anim.from], R);
          mover.innerHTML = '<circle r="9" class="mv-dot"/>';
        } else {
          const txt = String(st.vals[anim.from]);
          a = badgeAt(anim.from, false, txt);
          b = badgeAt(anim.from, true, txt);
          mover.innerHTML = badgeSvg(txt);
        }
        mover.style.display = '';
        const dur = Math.min(800, delay * 0.55);
        const t0 = performance.now();
        const frame = now => {
          const t = Math.min(1, (now - t0) / dur), e = ease(t);
          mover.setAttribute('transform', `translate(${a.x + (b.x - a.x) * e} ${a.y + (b.y - a.y) * e})`);
          if (t < 1) raf = requestAnimationFrame(frame);
          else { mover.style.display = 'none'; done(); }
        };
        raf = requestAnimationFrame(frame);
      }

      // Desenha o passo n; avançando, a bolinha/valor anda e só depois o estado muda
      function render(n, animate) {
        cancelAnimationFrame(raf);
        mover.style.display = 'none';
        const st = steps[n], prev = steps[n - 1];
        if (animate && prev && st.anim) {
          paint(prev, false);
          if (st.anim.kind === 'ret') {
            // esconde o círculo parado para não aparecer duplicado durante a subida
            const id = st.anim.from;
            const hidden = { ...prev, vals: { ...prev.vals } };
            delete hidden.vals[id];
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

  const init = () => document.querySelectorAll('.eval').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
