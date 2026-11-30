(() => {
  // ---------- Estilo ----------
  if (!document.getElementById('bn-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="bn-style">
      .bn-wrap { display: flex; flex-direction: column; align-items: center; gap: 12px; }
      .bn-src { display: flex; gap: 8px; justify-content: center; }
      .bn-gap { width: 12px; }
      .bn-ch {
        width: 48px; height: 60px; border: 3px solid #ccc; border-radius: 8px; box-sizing: border-box;
        display: flex; align-items: center; justify-content: center;
        font: 36px ui-monospace, monospace; transition: all .3s;
      }
      .bn-ch.cur { border-color: #e67e22; background: #fdebd0; transform: translateY(-6px); }
      .bn-main { display: grid; grid-template-columns: 600px 520px; gap: 20px; align-items: stretch; }
      .bn-col { display: flex; flex-direction: column; gap: 10px; }
      .bn-panel { border: 2px solid #ccc; border-radius: 10px; padding: 8px 12px; box-sizing: border-box; }
      .bn-plabel { font: italic 16px sans-serif; color: #888; margin-bottom: 4px; }
      .bn-ast { border: 2px solid #ccc; border-radius: 10px; }
      .bn-ast svg { display: block; width: 596px; height: 320px; }
      .bn-ast .lbl { font: italic 18px sans-serif; fill: #888; }
      .bn-ast line { stroke: #555; stroke-width: 2; }
      .bn-ast line.path { stroke: #e67e22; stroke-width: 4; }
      .bn-ast .an text {
        font-family: ui-monospace, monospace; font-weight: bold;
        text-anchor: middle; dominant-baseline: central; fill: #fff;
      }
      .bn-ast .an.num circle   { fill: #2e86c1; }
      .bn-ast .an.bin circle   { fill: #d35400; }
      .bn-ast .an.unary circle { fill: #fff; stroke: #d35400; stroke-width: 3; }
      .bn-ast .an.unary text   { fill: #d35400; }
      .bn-ast .an.wait circle   { stroke: #bbb; stroke-width: 5; }
      .bn-ast .an.active circle { stroke: #f5b041; stroke-width: 6; }
      .bn-ast .ord circle { fill: #8e44ad; stroke: #fff; stroke-width: 2; }
      .bn-ast .ord text {
        fill: #fff; font: bold 12px ui-monospace, monospace;
        text-anchor: middle; dominant-baseline: central;
      }
      .bn-ast .ord.new { animation: bn-pop .5s ease-out; transform-box: fill-box; transform-origin: center; }
      @keyframes bn-pop { from { transform: scale(2); } to { transform: scale(1); } }
      .bn-ast .mv-dot { fill: #e67e22; stroke: #fff; stroke-width: 2; }
      .bn-ast .mv-eax rect { fill: #8e44ad; stroke: #fff; stroke-width: 2; }
      .bn-ast .mv-eax text {
        fill: #fff; font: bold 13px ui-monospace, monospace;
        text-anchor: middle; dominant-baseline: central;
      }
      .bn-asm { flex: 1; }
      .bn-line {
        display: flex; align-items: center; gap: 10px; padding: 1px 6px; border-radius: 4px;
        border-left: 4px solid transparent; font: 19px/28px ui-monospace, monospace; transition: background .4s;
      }
      .bn-line.new { background: #fdebd0; border-left-color: #e67e22; }
      .bn-line .no {
        width: 22px; height: 22px; border-radius: 50%; background: #8e44ad; color: #fff;
        font: bold 12px/22px ui-monospace, monospace; text-align: center; flex: none;
      }
      .bn-line .ins { flex: 1; white-space: pre; }
      .bn-line .ins b { color: #2c3e50; }
      .bn-line .tag {
        font: bold 13px/20px ui-monospace, monospace; color: #fff; padding: 0 8px; border-radius: 10px;
      }
      .bn-line .tag.num   { background: #2e86c1; }
      .bn-line .tag.bin   { background: #d35400; }
      .bn-line .tag.unary { background: #fff; color: #d35400; box-shadow: inset 0 0 0 2px #d35400; }
      .bn-empty { font: italic 14px sans-serif; color: #bbb; }
      .bn-mach { display: flex; gap: 12px; align-items: stretch; }
      .bn-reg {
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        border: 2px solid #ccc; border-radius: 8px; padding: 4px 14px; min-width: 70px; transition: all .3s;
      }
      .bn-reg .rn { font: bold 13px ui-monospace, monospace; color: #888; }
      .bn-reg .rv { font: bold 24px/30px ui-monospace, monospace; min-height: 30px; }
      .bn-reg.chg { border-color: #e67e22; background: #fdebd0; }
      .bn-stk { flex: 1; }
      .bn-stk .rv { display: flex; gap: 6px; align-items: center; font-size: 20px; }
      .bn-stk .cell { border: 2px solid #8e44ad; border-radius: 6px; padding: 0 8px; color: #8e44ad; }
      .bn-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .bn-msg.err { color: #c0392b; font-weight: bold; }
    </style>`);
  }

  // ---------- Caracteres e tokens ----------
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

  // ---------- Parser (silencioso) ----------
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
        nodes[n].s = t.s; nodes[n].e = t2.e;
        return n;
      }
      fail();
    }
    const root = expr();
    if (peek().type !== 'EOF') fail();
    return { nodes, root };
  }

  // ---------- generate(), gravando cada passo e simulando a máquina ----------
  function genSteps(nodes, root) {
    const steps = [], stack = [], asm = [];
    const m = { eax: null, ecx: null, st: [] };
    let newLine = -1, changed = null;
    const L = id => nodes[id].label;
    const STOP = {};
    const snap = (msg, extra = {}) => {
      steps.push({
        stack: stack.slice(), asm: asm.slice(), m: { eax: m.eax, ecx: m.ecx, st: m.st.slice() },
        msg, newLine, changed, anim: null, done: false, err: false, ...extra,
      });
      newLine = -1; changed = null;
    };
    // Executa a instrução na máquina simulada (o código é linear: ordem de escrita = ordem de execução)
    const exec = (op, args) => {
      if (op === 'mov') { m.eax = Number(args.split(',')[1]); changed = 'eax'; }
      else if (op === 'push') { m.st.push(m.eax); changed = 'stack'; }
      else if (op === 'pop') { m.ecx = m.st.pop(); changed = 'ecx'; }
      else if (op === 'add') { m.eax += m.ecx; changed = 'eax'; }
      else if (op === 'sub') { m.eax -= m.ecx; changed = 'eax'; }
      else if (op === 'imul') { m.eax *= m.ecx; changed = 'eax'; }
      else if (op === 'idiv') {
        if (m.ecx === 0) { snap('Erro: divisão por zero na simulação', { err: true }); throw STOP; }
        m.eax = Math.trunc(m.eax / m.ecx); changed = 'eax';
      }
      else if (op === 'neg') { m.eax = -m.eax; changed = 'eax'; }
    };
    const emit = (op, args, node) => {
      asm.push({ op, args, node });
      newLine = asm.length - 1;
      exec(op, args);
    };
    function gen(parentId, idx, msg) {
      const c = nodes[parentId].children[idx];
      ev(c, parentId, msg);
      stack.pop();
      snap(`generate(${L(c)}) terminou → resultado está em eax`, { anim: { kind: 'ret', from: c, to: parentId } });
    }
    function ev(id, from, callMsg) {
      const n = nodes[id];
      stack.push(id);
      snap(callMsg, from === null ? {} : { anim: { kind: 'call', from, to: id } });
      if (n.kind === 'num') {
        emit('mov', `eax, ${n.label}`, id);
        snap(`${n.label} é IntVal → mov eax, ${n.label}`);
        return;
      }
      if (n.kind === 'unary') {
        gen(id, 0, `${n.label} unário: gera children[0] → chama generate(${L(n.children[0])})`);
        if (n.label === '-') { emit('neg', 'eax', id); snap('- unário: neg eax → inverte o sinal de eax'); }
        else snap('+ unário: não precisa de instrução');
        return;
      }
      const op = n.label;
      const [left, right] = n.children;
      gen(id, 1, `${op}: gera PRIMEIRO children[1] → chama generate(${L(right)})`);
      emit('push', 'eax', id);
      snap(`${op}: push eax → guarda children[1] antes que children[0] sobrescreva eax`);
      gen(id, 0, `${op}: agora gera children[0] → chama generate(${L(left)})`);
      emit('pop', 'ecx', id);
      snap(`${op}: pop ecx → recupera children[1] em ecx (children[0] está em eax)`);
      if (op === '/') {
        emit('cdq', '', id);
        snap('/: cdq → prepara edx:eax para a divisão');
        emit('idiv', 'ecx', id);
        snap('/: idiv ecx → eax = children[0] / children[1]');
      } else {
        const ins = { '+': 'add', '-': 'sub', '*': 'imul' }[op];
        emit(ins, 'eax, ecx', id);
        snap(`${op}: ${ins} eax, ecx → eax = children[0] ${op} children[1]`);
      }
    }
    snap('AST pronta: generate começa pela raiz');
    try {
      ev(root, null, `chama generate(${L(root)}) na raiz`);
      stack.pop();
      snap(`código completo → o resultado da expressão fica em eax = ${m.eax}`, { done: true });
    } catch (e) { if (e !== STOP) throw e; }
    return steps;
  }

  // ---------- Layout da árvore ----------
  const AW = 596, AH = 320, TOP = 50, BOTTOM = 40;
  function layoutTree(nodes, root) {
    let maxD = 0;
    const depth = (id, d) => { maxD = Math.max(maxD, d); nodes[id].children.forEach(c => depth(c, d + 1)); };
    depth(root, 0);
    const DY = maxD ? Math.min(100, (AH - TOP - BOTTOM) / maxD) : 0;
    const R = Math.max(12, Math.min(22, (DY || 99) / 2 - 4));
    const GAP = 70; // espaço extra à direita de cada nó para as etiquetas de ordem
    const info = {};
    const measure = id => {
      const ws = nodes[id].children.map(measure);
      const sum = ws.reduce((a, b) => a + b, 0) + GAP * Math.max(0, ws.length - 1);
      const w = Math.max(2 * R, sum);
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
    const avail = AW - 140;
    const sx = total > avail ? avail / total : 1;
    const x0 = (AW - total * sx) / 2 - 30;
    for (const id in P) P[id].x = x0 + P[id].x * sx;
    return { P, R, FS: Math.round(R * 1.05) };
  }

  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const fmt = v => (v === null || v === undefined) ? '' : String(v);

  // ---------- Animação ----------
  function setup(root) {
    const delay = Number(root.dataset.delay) || 1500;
    let raf = null;

    function build(expr) {
      cancelAnimationFrame(raf);
      const chars = scan(expr);
      let nodes = [], rootId = null, steps;
      try {
        ({ nodes, root: rootId } = parse(tokenize(chars)));
        steps = genSteps(nodes, rootId);
      } catch (e) {
        nodes = [];
        steps = [{ stack: [], asm: [], m: { eax: null, ecx: null, st: [] }, newLine: -1, msg: 'Expressão inválida', err: true, anim: null }];
      }
      const { P, R, FS } = nodes.length ? layoutTree(nodes, rootId) : { P: {}, R: 20, FS: 21 };
      const toward = (a, b, d) => {
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
        return { x: a.x + dx / len * d, y: a.y + dy / len * d };
      };

      root.innerHTML = `<div class="bn-wrap">
        <div class="bn-src">${chars.map(x =>
          `${x.gap ? '<div class="bn-gap"></div>' : ''}<div class="bn-ch">${x.c}</div>`).join('')}</div>
        <div class="bn-main">
          <div class="bn-ast">
            <svg viewBox="0 0 ${AW} ${AH}">
              <text x="12" y="24" class="lbl">AST</text>
              <g class="bn-layer"></g>
              <g class="bn-mover" style="display:none"></g>
            </svg>
          </div>
          <div class="bn-col">
            <div class="bn-panel bn-asm"><div class="bn-plabel">assembly (em ordem de escrita)</div><div class="bn-asmbox"></div></div>
            <div class="bn-panel">
              <div class="bn-plabel">simulação da máquina</div>
              <div class="bn-mach">
                <div class="bn-reg" data-r="eax"><span class="rn">eax</span><span class="rv"></span></div>
                <div class="bn-reg" data-r="ecx"><span class="rn">ecx</span><span class="rv"></span></div>
                <div class="bn-reg bn-stk" data-r="stack"><span class="rn">pilha</span><span class="rv"></span></div>
              </div>
            </div>
          </div>
        </div>
        <div class="bn-msg"></div>
      </div>`;
      const wrap = root.querySelector('.bn-wrap');
      const chs = root.querySelectorAll('.bn-ch');
      const layer = root.querySelector('.bn-layer');
      const mover = root.querySelector('.bn-mover');
      const asmBox = root.querySelector('.bn-asmbox');
      const regs = {
        eax: root.querySelector('[data-r=eax]'),
        ecx: root.querySelector('[data-r=ecx]'),
        stack: root.querySelector('[data-r=stack]'),
      };
      const msg = root.querySelector('.bn-msg');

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

      // Árvore com etiquetas roxas: o número de cada linha que o nó emitiu
      function drawTree(st, animate) {
        const inStack = new Set(st.stack);
        const topNode = st.stack.length ? st.stack[st.stack.length - 1] : null;
        const path = new Set();
        for (let i = 0; i + 1 < st.stack.length; i++) path.add(`${st.stack[i]}-${st.stack[i + 1]}`);
        let edges = '', shapes = '', tags = '';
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
          shapes += `<g class="${cls}" transform="translate(${p.x} ${p.y})"><circle r="${R}"/><text font-size="${FS}">${n.label}</text></g>`;
          let j = 0;
          st.asm.forEach((l, i) => {
            if (l.node !== n.id) return;
            const x = p.x + R + 14 + j * 24, y = p.y - R + 6;
            tags += `<g transform="translate(${x} ${y})"><g class="ord${animate && i === st.newLine ? ' new' : ''}"><circle r="11"/><text>${i + 1}</text></g></g>`;
            j++;
          });
        }
        layer.innerHTML = edges + shapes + tags;
      }

      function drawAsm(st) {
        asmBox.innerHTML = st.asm.length
          ? st.asm.map((l, i) => {
              const n = nodes[l.node];
              return `<div class="bn-line${i === st.newLine ? ' new' : ''}">
                <span class="no">${i + 1}</span>
                <span class="ins"><b>${l.op}</b>${l.args ? ' ' + l.args : ''}</span>
                <span class="tag ${n.kind}">${n.label}</span>
              </div>`;
            }).join('')
          : '<div class="bn-empty">(nada gerado ainda)</div>';
      }

      function drawMach(st) {
        regs.eax.querySelector('.rv').textContent = fmt(st.m.eax);
        regs.ecx.querySelector('.rv').textContent = fmt(st.m.ecx);
        regs.stack.querySelector('.rv').innerHTML = st.m.st.length
          ? st.m.st.map(v => `<span class="cell">${v}</span>`).join('')
          : '';
        for (const k in regs) regs[k].classList.toggle('chg', st.changed === k);
      }

      function paint(st, animate) {
        const top = st.stack[st.stack.length - 1];
        const span = top !== undefined ? nodes[top] : null;
        chs.forEach((el, i) => el.classList.toggle('cur', !!span && i >= span.s && i < span.e));
        drawTree(st, animate);
        drawAsm(st);
        drawMach(st);
        msg.textContent = st.msg;
        msg.classList.toggle('err', !!st.err);
      }

      // Chamada: bolinha desce; retorno: pílula "eax" sobe
      function travel(anim, done) {
        const a = toward(P[anim.from], P[anim.to], R);
        const b = toward(P[anim.to], P[anim.from], anim.kind === 'ret' ? R + 14 : R);
        mover.innerHTML = anim.kind === 'call'
          ? '<circle r="9" class="mv-dot"/>'
          : '<g class="mv-eax"><rect x="-20" y="-12" width="40" height="24" rx="12"/><text>eax</text></g>';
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

      function render(n, animate) {
        cancelAnimationFrame(raf);
        mover.style.display = 'none';
        const st = steps[n], prev = steps[n - 1];
        if (animate && prev && st.anim) {
          paint(prev, false);
          travel(st.anim, () => paint(st, true));
        } else {
          paint(st, animate);
        }
      }

      return { count: steps.length, render };
    }

    AnimPlayer.attach(root, { build, delay });
  }

  const init = () => document.querySelectorAll('.bingen').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
