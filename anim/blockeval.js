(() => {
  // ---------- Estilo (mesma identidade visual das outras animações) ----------
  if (!document.getElementById('be-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="be-style">
      .be-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .be-main { display: grid; grid-template-columns: 250px 530px 330px; gap: 15px; align-items: stretch; }
      .be-col { display: flex; flex-direction: column; gap: 10px; }
      .be-panel { border: 2px solid #ccc; border-radius: 10px; padding: 8px 12px; box-sizing: border-box; }
      .be-plabel { font: italic 16px sans-serif; color: #888; margin-bottom: 4px; }
      /* Código */
      .be-line { font: 20px/30px ui-monospace, monospace; white-space: pre; }
      .be-ln { display: inline-block; width: 20px; margin-right: 10px; text-align: right; color: #bbb; font-size: 14px; }
      .be-t { border-radius: 4px; padding: 0 1px; transition: all .25s; }
      .be-t.cur { background: #fdebd0; box-shadow: 0 0 0 2px #e67e22; }
      /* Saída */
      .be-out { flex: 1; }
      .be-out-line { font: bold 20px/28px ui-monospace, monospace; transition: color .4s; }
      .be-out-line.new { color: #e67e22; }
      .be-out-empty { font: italic 15px sans-serif; color: #bbb; }
      /* AST */
      .be-ast { border: 2px solid #ccc; border-radius: 10px; transition: border-color .3s; }
      .be-ast.err { border-color: #c0392b; }
      .be-ast svg { display: block; width: 526px; height: 356px; }
      .be-ast .be-label { font: italic 18px sans-serif; fill: #888; }
      .be-ast line { stroke: #555; stroke-width: 2; transition: stroke .3s; }
      .be-ast line.path { stroke: #e67e22; stroke-width: 4; }
      .be-ast .an text {
        font-family: ui-monospace, monospace; font-weight: bold;
        text-anchor: middle; dominant-baseline: central; fill: #fff;
      }
      .be-ast .an.num circle    { fill: #2e86c1; }
      .be-ast .an.iden circle   { fill: #16a085; }
      .be-ast .an.bin circle    { fill: #d35400; }
      .be-ast .an.unary circle  { fill: #fff; stroke: #d35400; stroke-width: 3; }
      .be-ast .an.unary text    { fill: #d35400; }
      .be-ast .an.assign circle { fill: #34495e; }
      .be-ast .an.print rect, .be-ast .an.block rect { fill: #34495e; }
      .be-ast .an.wait circle, .be-ast .an.wait rect     { stroke: #bbb; stroke-width: 5; }
      .be-ast .an.active circle, .be-ast .an.active rect { stroke: #f5b041; stroke-width: 6; }
      .be-ast .an.store circle  { stroke: #16a085; stroke-width: 6; }
      .be-ast .an.root rect     { stroke: #27ae60; stroke-width: 6; }
      .be-ast .badge circle { fill: #27ae60; stroke: #fff; stroke-width: 2; }
      .be-ast .badge text {
        fill: #fff; font: bold 14px ui-monospace, monospace;
        text-anchor: middle; dominant-baseline: central;
      }
      .be-ast .badge.new { animation: be-pop .5s ease-out; transform-box: fill-box; transform-origin: center; }
      @keyframes be-pop { from { transform: scale(1.8); } to { transform: scale(1); } }
      .be-ast .mv-dot { fill: #e67e22; stroke: #fff; stroke-width: 2; }
      .be-ast .mv-dot.back { fill: #95a5a6; }
      /* Pilha */
      .be-stackpanel { flex: 1; }
      .be-stack { display: flex; flex-direction: column; gap: 6px; }
      .be-frame {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        border: 2px solid #ccc; border-radius: 8px; padding: 4px 10px; background: #fff;
        transition: all .3s;
      }
      .be-frame b { font: bold 15px ui-monospace, monospace; white-space: nowrap; }
      .be-frame.active { border-color: #e67e22; background: #fdebd0; }
      .be-frame.enter { opacity: 0; transform: translateY(-10px) scale(.9); }
      .be-stack .be-kids { display: flex; align-items: stretch; gap: 8px; }
      .be-stack .be-kids .kid { display: flex; flex-direction: column; align-items: center; }
      .be-stack .be-kids .kid .lbl {
        font-family: ui-monospace, monospace !important; font-size: 11px !important;
        line-height: 13px !important; height: 13px; color: #999; white-space: nowrap;
      }
      .be-stack .be-kids .kid .val {
        font: bold 17px/22px ui-monospace, monospace; min-width: 22px; text-align: center;
      }
      .be-stack .be-kids .kid .val.name { color: #16a085; }
      .be-stack .be-kids .kid.op .val { color: #d35400; min-width: 0; }
      /* SymbolTable */
      .be-sym-row {
        display: grid; grid-template-columns: 1fr 1fr; padding: 2px 8px; border-radius: 6px;
        font: 18px/26px ui-monospace, monospace; transition: background .3s;
      }
      .be-sym-row.head { font: bold 13px/20px sans-serif; color: #888; border-bottom: 1px solid #ddd; border-radius: 0; }
      .be-sym-row.write { background: #fdebd0; }
      .be-sym-row.read  { background: #d1f2eb; }
      .be-sym-row .nm { color: #16a085; font-weight: bold; }
      .be-sym-row .vv { font-weight: bold; }
      .be-sym-empty { font: italic 15px sans-serif; color: #bbb; padding: 4px 8px; }
      .be-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .be-msg.err { color: #c0392b; font-weight: bold; }
    </style>`);
  }

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // ---------- Tokens (ln = linha; s..e = colunas na linha) ----------
  const OPS = {
    '+': 'PLUS', '-': 'MINUS', '*': 'STAR', '/': 'SLASH',
    '=': 'ASSIGN', '(': 'LPAREN', ')': 'RPAREN',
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
          toks.push({ type: 'INT', val: line.slice(i, j), ln, s: i, e: j });
          i = j;
        } else if (/[A-Za-z_]/.test(c)) {
          let j = i + 1;
          while (j < line.length && /\w/.test(line[j])) j++;
          const w = line.slice(i, j);
          toks.push({ type: KEYWORDS[w] || 'IDEN', val: w, ln, s: i, e: j });
          i = j;
        } else {
          toks.push({ type: OPS[c] || 'ERRO', val: c, ln, s: i, e: i + 1 });
          i++;
        }
      }
      toks.push({ type: 'EOL', val: '', ln, s: line.length, e: line.length });
    });
    toks.push({ type: 'EOF', val: '', ln: lines.length, s: 0, e: 0 });
    return toks;
  }

  // ---------- Parser (silencioso): monta a AST pronta ----------
  // Cada nó guarda o intervalo de tokens ts..te (exclusivo) que ele representa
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
      while (peek().type !== 'EOF') {
        const s = statement();
        if (s !== null) kids.push(s);
      }
      return mk('Block', 'block', kids, 0, toks.length - 1);
    }
    function statement() {
      const t = peek();
      let n = null;
      if (t.type === 'IDEN') {
        const name = mk(t.val, 'iden', [], k, k + 1);
        k++;
        expect('ASSIGN');
        const e = expr();
        n = mk('=', 'assign', [name, e], nodes[name].ts, nodes[e].te);
      } else if (t.type === 'PRINT') {
        const ps = k;
        k++;
        expect('LPAREN');
        const e = expr();
        const rp = expect('RPAREN');
        n = mk('print', 'print', [e], ps, rp + 1);
      }
      expect('EOL');
      return n;
    }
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
        nodes[n].ts = lp; nodes[n].te = rp + 1; // o trecho do nó inclui os parênteses
        return n;
      }
      fail();
    }
    const root = program();
    return { nodes, root };
  }

  // ---------- evaluate() recursivo, gravando cada passo ----------
  //   vals: valores das expressões já calculadas; ret: valores que já subiram até o pai
  //   sym: SymbolTable (em ordem de criação); out: linhas escritas na saída
  function evalSteps(nodes, root) {
    const steps = [], stack = [], vals = {}, ret = {}, sym = [], out = [];
    const L = id => nodes[id].label;
    const snap = (msg, extra = {}) => steps.push({
      stack: stack.map(f => ({ ...f, kids: f.kids.slice() })),
      vals: { ...vals }, ret: { ...ret }, sym: sym.map(e => ({ ...e })), out: out.slice(),
      msg, newVal: null, anim: null, symHi: null, nameHi: null, outNew: false,
      done: false, err: false, ...extra,
    });
    const STOP = {};

    // Avalia um filho que é expressão: chamada, recursão e o valor subindo até o pai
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
      const f = { node: id, kids: n.children.map(() => null), i: 0 };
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
      if (n.kind === 'assign') {
        const v = child(f, 1);
        const name = L(n.children[0]);
        const e = sym.find(s => s.name === name);
        if (e) e.value = v; else sym.push({ name, value: v });
        snap(`SymbolTable[${name}] = ${v}`, { symHi: { name, mode: 'write' }, nameHi: n.children[0] });
        return null;
      }
      if (n.kind === 'print') {
        const v = child(f, 0);
        out.push(v);
        snap(`print → escreve ${v} na saída`, { outNew: true });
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
      // bin
      const l = child(f, 0);
      const r = child(f, 1);
      const op = n.label;
      if (op === '/' && r === 0) { snap('Erro: divisão por zero!', { err: true }); throw STOP; }
      const res = op === '+' ? l + r : op === '-' ? l - r : op === '*' ? l * r : Math.trunc(l / r);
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

  // ---------- Layout da árvore (larguras reais: retângulos ocupam mais espaço) ----------
  const AW = 526, AH = 356, TOP = 40, BOTTOM = 34;
  const RECT = { block: true, print: true };

  function layoutTree(nodes, root) {
    let maxD = 0;
    const depth = (id, d) => { maxD = Math.max(maxD, d); nodes[id].children.forEach(c => depth(c, d + 1)); };
    depth(root, 0);
    const DY = maxD ? Math.min(90, (AH - TOP - BOTTOM) / maxD) : 0;
    const R = Math.max(12, Math.min(20, (DY || 99) / 2 - 4));
    const FS = Math.round(R * 1.05);
    const GAP = 16;
    const ownW = n => RECT[n.kind] ? Math.max(2 * R, 12 + n.label.length * FS * 0.62) : 2 * R;

    const info = {};
    const measure = id => {
      const n = nodes[id];
      const ws = n.children.map(measure);
      const sum = ws.reduce((a, b) => a + b, 0) + GAP * Math.max(0, ws.length - 1);
      const w = Math.max(ownW(n), sum);
      info[id] = { ws, sum, w };
      return w;
    };
    const P = {};
    const place = (id, left, d) => {
      const n = nodes[id], { ws, sum, w } = info[id];
      const y = TOP + d * DY;
      if (!ws.length) { P[id] = { x: left + w / 2, y }; return; }
      let x = left + (w - sum) / 2;
      n.children.forEach((c, i) => { place(c, x, d + 1); x += ws[i] + GAP; });
      const xs = n.children.map(c => P[c].x);
      P[id] = { x: (xs[0] + xs[xs.length - 1]) / 2, y };
    };
    const total = measure(root);
    place(root, 0, 0);
    const avail = AW - 40;
    const sx = total > avail ? avail / total : 1;
    const x0 = (AW - total * sx) / 2;
    for (const id in P) P[id].x = x0 + P[id].x * sx;
    return { P, R, FS };
  }

  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const fmt = v => (v === null || v === undefined) ? '' : String(v);
  const badgeR = txt => Math.max(13, 6 + 4.5 * txt.length);

  // ---------- Animação ----------
  function setup(root) {
    const delay = Number(root.dataset.delay) || 1400; // ms entre passos (data-delay)
    let raf = null; // fora do build, para cancelar ao trocar de entrada

    // Monta a animação para um programa (chamado pelo player a cada nova entrada)
    function build(src) {
      cancelAnimationFrame(raf);
      const lines = src.replace(/\\n/g, '\n').split('\n').map(l => l.trim());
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

      // Ponto a uma distância d do centro de a, na direção de b
      const toward = (a, b, d) => {
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
        return { x: a.x + dx / len * d, y: a.y + dy / len * d };
      };
      // Círculo verde: calculado → borda do nó (lado do pai); retornado → sobre a aresta, abaixo do pai
      const badgeAt = (id, returned, txt) => returned
        ? toward(P[parent[id]], P[id], R + badgeR(txt) + 3)
        : toward(P[id], P[parent[id]], R);

      // Código: cada token vira um <span data-t="índice">
      const codeHtml = lines.map((line, ln) => {
        let html = '', col = 0;
        toks.forEach((t, i) => {
          if (t.ln !== ln || t.type === 'EOL') return;
          html += esc(line.slice(col, t.s)) + `<span class="be-t" data-t="${i}">${esc(t.val)}</span>`;
          col = t.e;
        });
        return `<div class="be-line"><span class="be-ln">${ln + 1}</span>${html}</div>`;
      }).join('');

      root.innerHTML = `<div class="be-wrap">
        <div class="be-main">
          <div class="be-col">
            <div class="be-panel"><div class="be-plabel">código</div>${codeHtml}</div>
            <div class="be-panel be-out"><div class="be-plabel">saída</div><div class="be-outbox"></div></div>
          </div>
          <div class="be-ast">
            <svg viewBox="0 0 ${AW} ${AH}">
              <text x="12" y="24" class="be-label">AST</text>
              <g class="be-layer"></g>
              <g class="be-mover" style="display:none"></g>
            </svg>
          </div>
          <div class="be-col">
            <div class="be-panel be-stackpanel"><div class="be-plabel">pilha</div><div class="be-stack"></div></div>
            <div class="be-panel"><div class="be-plabel">SymbolTable</div><div class="be-sym"></div></div>
          </div>
        </div>
        <div class="be-msg"></div>
      </div>`;
      const wrap = root.querySelector('.be-wrap');
      const tokSpans = root.querySelectorAll('.be-t');
      const outBox = root.querySelector('.be-outbox');
      const astBox = root.querySelector('.be-ast');
      const layer = root.querySelector('.be-layer');
      const mover = root.querySelector('.be-mover');
      const stackBox = root.querySelector('.be-stack');
      const symBox = root.querySelector('.be-sym');
      const msg = root.querySelector('.be-msg');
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

      // Árvore: arestas, nós (ativo / esperando / nome gravado) e círculos verdes
      function drawTree(st, animate) {
        const inStack = new Set(st.stack.map(f => f.node));
        const topNode = st.stack.length ? st.stack[st.stack.length - 1].node : null;
        const path = new Set();
        for (let i = 0; i + 1 < st.stack.length; i++) path.add(`${st.stack[i].node}-${st.stack[i + 1].node}`);
        let edges = '', shapes = '', badges = '';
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
          if (n.id === st.nameHi) cls += ' store';
          if (st.done && n.id === rootId) cls += ' root';
          const shape = RECT[n.kind]
            ? (() => { const w = Math.max(2 * R, 12 + n.label.length * FS * 0.62); return `<rect x="${-w / 2}" y="${-R}" width="${w}" height="${2 * R}" rx="${R * 0.5}"/>`; })()
            : `<circle r="${R}"/>`;
          shapes += `<g class="${cls}" transform="translate(${p.x} ${p.y})">${shape}<text font-size="${FS}">${esc(n.label)}</text></g>`;
          if (n.id in st.vals) {
            const txt = String(st.vals[n.id]);
            const b = badgeAt(n.id, !!st.ret[n.id], txt);
            const isNew = animate && st.newVal === n.id;
            badges += `<g transform="translate(${b.x} ${b.y})">${badgeSvg(txt, isNew ? ' new' : '')}</g>`;
          }
        }
        layer.innerHTML = edges + shapes + badges;
      }

      // Pilha vertical crescendo para baixo
      function drawStack(st, animate) {
        const topIdx = st.stack.length - 1;
        const kid = (lbl, v, cls = '') => `<span class="kid"><span class="lbl">${lbl}</span><span class="val${cls}">${fmt(v)}</span></span>`;
        const op = sym => `<span class="kid op"><span class="lbl"></span><span class="val">${sym}</span></span>`;
        stackBox.innerHTML = st.stack.map((f, i) => {
          const n = nodes[f.node];
          let body = '';
          if (n.kind === 'block') body = kid('comando', `${f.i + 1}/${n.children.length}`);
          else if (n.kind === 'assign') body = kid('children[0]', nodes[n.children[0]].label, ' name') + op('=') + kid('children[1]', f.kids[1]);
          else if (n.kind === 'print') body = op('print') + kid('children[0]', f.kids[0]);
          else if (n.kind === 'bin') body = kid('children[0]', f.kids[0]) + op(n.label) + kid('children[1]', f.kids[1]);
          else if (n.kind === 'unary') body = op(n.label) + kid('children[0]', f.kids[0]);
          const isNew = animate && i === topIdx && st.stack.length > lastLen;
          return `<div class="be-frame${i === topIdx ? ' active' : ''}${isNew ? ' enter' : ''}">
            <b>evaluate(${esc(n.label)})</b>${body ? `<div class="be-kids">${body}</div>` : ''}
          </div>`;
        }).join('');
        lastLen = st.stack.length;
        const el = stackBox.querySelector('.enter');
        if (el) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter')));
      }

      // SymbolTable: escrita acende em laranja, leitura em verde-azulado
      function drawSym(st) {
        const hi = st.symHi;
        symBox.innerHTML = '<div class="be-sym-row head"><span>nome</span><span>valor</span></div>' +
          (st.sym.length
            ? st.sym.map(e => `<div class="be-sym-row${hi && hi.name === e.name ? ' ' + hi.mode : ''}"><span class="nm">${esc(e.name)}</span><span class="vv">${e.value}</span></div>`).join('')
            : '<div class="be-sym-empty">(vazia)</div>');
      }

      // Saída: a linha recém-escrita aparece em laranja
      function drawOut(st) {
        outBox.innerHTML = st.out.length
          ? st.out.map((v, i) => `<div class="be-out-line${st.outNew && i === st.out.length - 1 ? ' new' : ''}">${v}</div>`).join('')
          : '<div class="be-out-empty">(nada ainda)</div>';
      }

      // Desenha um estado completo
      function paint(st, animate) {
        const top = st.stack[st.stack.length - 1];
        const span = top && nodes[top.node].kind !== 'block' ? nodes[top.node] : null;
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

      // Chamada: bolinha laranja desce; retorno com valor: círculo verde sobe;
      // retorno de comando (sem valor): bolinha cinza sobe
      function travel(anim, st, done) {
        let a, b;
        const txt = anim.kind === 'ret' && anim.from in st.vals ? String(st.vals[anim.from]) : null;
        if (anim.kind === 'call') {
          a = toward(P[anim.from], P[anim.to], R);
          b = toward(P[anim.to], P[anim.from], R);
          mover.innerHTML = '<circle r="9" class="mv-dot"/>';
        } else if (txt !== null) {
          a = badgeAt(anim.from, false, txt);
          b = badgeAt(anim.from, true, txt);
          mover.innerHTML = badgeSvg(txt);
        } else {
          a = toward(P[anim.from], P[anim.to], R);
          b = toward(P[anim.to], P[anim.from], R);
          mover.innerHTML = '<circle r="8" class="mv-dot back"/>';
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
          if (st.anim.kind === 'ret' && st.anim.from in prev.vals) {
            // esconde o círculo parado para não aparecer duplicado durante a subida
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

  const init = () => document.querySelectorAll('.blockeval').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
