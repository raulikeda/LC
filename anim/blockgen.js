(() => {
  // ---------- Estilo (mesma identidade visual das outras animações) ----------
  if (!document.getElementById('bg-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="bg-style">
      .bg-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .bg-main { display: grid; grid-template-columns: 250px 520px 340px; gap: 15px; align-items: stretch; height: 380px; }
      .bg-col { display: flex; flex-direction: column; gap: 10px; min-height: 0; }
      .bg-panel { border: 2px solid #ccc; border-radius: 10px; padding: 8px 12px; box-sizing: border-box; }
      .bg-plabel { font: italic 16px sans-serif; color: #888; margin-bottom: 4px; display: flex; justify-content: space-between; }
      .bg-plabel b { font: bold 14px ui-monospace, monospace; color: #555; font-style: normal; }
      /* Código-fonte */
      .bg-line { font: 19px/29px ui-monospace, monospace; white-space: pre; }
      .bg-ln { display: inline-block; width: 20px; margin-right: 10px; text-align: right; color: #bbb; font-size: 14px; }
      .bg-t { border-radius: 4px; padding: 0 1px; transition: all .25s; }
      .bg-t.cur { background: #fdebd0; box-shadow: 0 0 0 2px #e67e22; }
      .bg-t.kw { color: #c0392b; }
      /* SymbolTable */
      .bg-sym { flex: 1; }
      .bg-sym-row {
        display: grid; grid-template-columns: 1fr 1fr 1.4fr; padding: 2px 6px; border-radius: 6px;
        font: 16px/24px ui-monospace, monospace; transition: background .3s;
      }
      .bg-sym-row.head { font: bold 12px/18px sans-serif; color: #888; border-bottom: 1px solid #ddd; border-radius: 0; }
      .bg-sym-row.write { background: #fdebd0; }
      .bg-sym-row.read  { background: #d1f2eb; }
      .bg-sym-row .nm { color: #16a085; font-weight: bold; }
      .bg-sym-empty { font: italic 14px sans-serif; color: #bbb; padding: 4px 6px; }
      /* AST */
      .bg-ast { border: 2px solid #ccc; border-radius: 10px; transition: border-color .3s; }
      .bg-ast.err { border-color: #c0392b; }
      .bg-ast svg { display: block; width: 516px; height: 300px; }
      .bg-ast .bg-label { font: italic 18px sans-serif; fill: #888; }
      .bg-ast line { stroke: #555; stroke-width: 2; transition: stroke .3s; }
      .bg-ast line.path { stroke: #e67e22; stroke-width: 4; }
      .bg-ast .an text {
        font-family: ui-monospace, monospace; font-weight: bold;
        text-anchor: middle; dominant-baseline: central; fill: #fff;
      }
      .bg-ast .an.num circle    { fill: #2e86c1; }
      .bg-ast .an.iden circle   { fill: #16a085; }
      .bg-ast .an.bin circle    { fill: #d35400; }
      .bg-ast .an.unary circle  { fill: #fff; stroke: #d35400; stroke-width: 3; }
      .bg-ast .an.unary text    { fill: #d35400; }
      .bg-ast .an.assign circle { fill: #34495e; }
      .bg-ast .an.block rect, .bg-ast .an.print rect, .bg-ast .an.vardecl rect { fill: #34495e; }
      .bg-ast .an.type rect     { fill: #7f8c8d; }
      .bg-ast .an.wait circle, .bg-ast .an.wait rect     { stroke: #bbb; stroke-width: 5; }
      .bg-ast .an.active circle, .bg-ast .an.active rect { stroke: #f5b041; stroke-width: 6; }
      .bg-ast .an.store circle  { stroke: #16a085; stroke-width: 6; }
      .bg-ast .an.root rect     { stroke: #27ae60; stroke-width: 6; }
      .bg-ast .mv-dot { fill: #e67e22; stroke: #fff; stroke-width: 2; }
      .bg-ast .mv-dot.back { fill: #95a5a6; }
      .bg-ast .mv-eax rect { fill: #8e44ad; stroke: #fff; stroke-width: 2; }
      .bg-ast .mv-eax text {
        fill: #fff; font: bold 13px ui-monospace, monospace;
        text-anchor: middle; dominant-baseline: central;
      }
      /* Pilha de chamadas (horizontal) */
      .bg-stack { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; min-height: 34px; }
      .bg-frame {
        border: 2px solid #ccc; border-radius: 8px; padding: 2px 8px; background: #fff;
        font: bold 14px ui-monospace, monospace; white-space: nowrap; transition: all .3s;
      }
      .bg-frame.active { border-color: #e67e22; background: #fdebd0; }
      .bg-frame.enter { opacity: 0; transform: translateX(-10px) scale(.9); }
      .bg-sep { color: #bbb; font: bold 16px sans-serif; }
      /* Assembly */
      .bg-asm { flex: 1; display: flex; flex-direction: column; min-height: 0; }
      .bg-asmbox { flex: 1; overflow: hidden; }
      .bg-asm-line {
        font: 16px/22px ui-monospace, monospace; white-space: pre; padding: 0 6px;
        border-left: 4px solid transparent; border-radius: 3px; transition: background .4s;
      }
      .bg-asm-line .op { font-weight: bold; color: #2c3e50; }
      .bg-asm-line .cm { color: #999; }
      .bg-asm-line.new { background: #fdebd0; border-left-color: #e67e22; }
      .bg-asm-empty { font: italic 14px sans-serif; color: #bbb; }
      .bg-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .bg-msg.err { color: #c0392b; font-weight: bold; }
    </style>`);
  }

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // ---------- Tokens (ln = linha; s..e = colunas na linha) ----------
  const OPS = {
    '+': 'PLUS', '-': 'MINUS', '*': 'STAR', '/': 'SLASH',
    '=': 'ASSIGN', '(': 'LPAREN', ')': 'RPAREN',
  };
  const KEYWORDS = { print: 'PRINT', var: 'VAR', int: 'TYPE' };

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
          toks.push({ type: KEYWORDS[w] || 'IDEN', val: w, ln, s: i, e: j, kw: !!KEYWORDS[w] });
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
  //   statement = [ var iden type | iden '=' expr | print '(' expr ')' ] eol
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
      if (t.type === 'VAR') {
        const vs = k++;
        const ni = expect('IDEN');
        const ti = expect('TYPE');
        const name = mk(toks[ni].val, 'iden', [], ni, ni + 1);
        n = mk(`var:${toks[ti].val}`, 'vardecl', [name], vs, ti + 1);
      } else if (t.type === 'IDEN') {
        const name = mk(t.val, 'iden', [], k, k + 1);
        k++;
        expect('ASSIGN');
        const e = expr();
        n = mk('=', 'assign', [name, e], nodes[name].ts, nodes[e].te);
      } else if (t.type === 'PRINT') {
        const ps = k++;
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
        nodes[n].ts = lp; nodes[n].te = rp + 1;
        return n;
      }
      fail();
    }
    const root = program();
    return { nodes, root };
  }

  // ---------- generate() recursivo, gravando cada passo ----------
  //   asm: linhas emitidas ({ op, args, cm }); sym: SymbolTable; shift: último deslocamento usado
  function genSteps(nodes, root) {
    const steps = [], stack = [], asm = [], sym = [];
    let shift = 0, newLine = -1;
    const L = id => nodes[id].label;
    const emit = (op, args = '', cm = '') => { asm.push({ op, args, cm }); newLine = asm.length - 1; };
    const blank = () => { if (asm.length && (asm[asm.length - 1].op || asm[asm.length - 1].cm)) asm.push({ op: '', args: '', cm: '' }); };
    const snap = (msg, extra = {}) => {
      steps.push({
        stack: stack.map(f => ({ ...f })), asm: asm.slice(), sym: sym.map(e => ({ ...e })), shift,
        msg, newLine, anim: null, symHi: null, nameHi: null, done: false, err: false, ...extra,
      });
      newLine = -1;
    };
    const STOP = {};
    const lookup = (name) => {
      const e = sym.find(s => s.name === name);
      if (!e) { snap(`Erro: ${name} não foi declarada (não está na SymbolTable)`, { err: true }); throw STOP; }
      return e;
    };

    // Gera um filho que é expressão: o resultado fica em eax
    function gen(f, idx, msg) {
      const c = nodes[f.node].children[idx];
      ev(c, f.node, msg);
      stack.pop();
      snap(`generate(${L(c)}) terminou → resultado está em eax`,
        { anim: { kind: 'ret', from: c, to: f.node, eax: true } });
    }

    function ev(id, from, callMsg) {
      const n = nodes[id];
      const f = { node: id, i: 0 };
      stack.push(f);
      snap(callMsg, from === null ? {} : { anim: { kind: 'call', from, to: id } });

      if (n.kind === 'block') {
        n.children.forEach((c, i) => {
          f.i = i;
          ev(c, id, `Block: gera children[${i}] → chama generate(${L(c)})`);
          stack.pop();
          const last = i === n.children.length - 1;
          snap(`generate(${L(c)}) terminou → ${last ? 'era o último comando do Block' : 'Block segue para o próximo comando'}`,
            { anim: { kind: 'ret', from: c, to: id } });
        });
        return;
      }
      if (n.kind === 'vardecl') {
        const name = L(n.children[0]), type = n.label.split(':')[1];
        if (sym.find(s => s.name === name)) { snap(`Erro: ${name} já foi declarada`, { err: true }); throw STOP; }
        shift += 4;
        const addr = `[ebp-${shift}]`;
        sym.push({ name, type, addr });
        emit('sub', 'esp, 4', `aloc. de ${name} (shift=${shift})`);
        snap(`var ${name} ${type}: reserva 4 bytes → sub esp, 4 e SymbolTable[${name}] = ${addr}`,
          { symHi: { name, mode: 'write' }, nameHi: n.children[0] });
        return;
      }
      if (n.kind === 'assign') {
        const name = L(n.children[0]);
        const e = lookup(name);
        blank();
        emit('', '', `atribuição em ${name}`);
        snap(`=: começa a atribuição em ${name}`);
        gen(f, 1, `=: gera children[1] → chama generate(${L(n.children[1])})`);
        emit('mov', `${e.addr}, eax`);
        snap(`=: SymbolTable[${name}] = ${e.addr} → mov ${e.addr}, eax`,
          { symHi: { name, mode: 'read' }, nameHi: n.children[0] });
        return;
      }
      if (n.kind === 'print') {
        blank();
        emit('', '', 'print');
        snap('print: começa o print');
        gen(f, 0, `print: gera children[0] → chama generate(${L(n.children[0])})`);
        emit('push', 'eax');
        snap('print: push eax → empilha o argumento');
        emit('call', 'print');
        snap('print: call print');
        emit('add', 'esp, 4');
        snap('print: add esp, 4 → descarta o argumento da pilha');
        return;
      }
      if (n.kind === 'num') {
        emit('mov', `eax, ${n.label}`);
        snap(`${n.label} é IntVal → mov eax, ${n.label}`);
        return;
      }
      if (n.kind === 'iden') {
        const e = lookup(n.label);
        emit('mov', `eax, ${e.addr}`);
        snap(`${n.label} é Identifier → SymbolTable[${n.label}] = ${e.addr} → mov eax, ${e.addr}`,
          { symHi: { name: n.label, mode: 'read' } });
        return;
      }
      if (n.kind === 'unary') {
        gen(f, 0, `${n.label} unário: gera children[0] → chama generate(${L(n.children[0])})`);
        if (n.label === '-') {
          emit('neg', 'eax');
          snap('- unário: neg eax → inverte o sinal de eax');
        } else {
          snap('+ unário: não precisa de instrução');
        }
        return;
      }
      // bin: children[1] primeiro, guarda na pilha, depois children[0]
      const op = n.label;
      gen(f, 1, `${op}: gera primeiro children[1] → chama generate(${L(n.children[1])})`);
      emit('push', 'eax');
      snap(`${op}: push eax → guarda o resultado de children[1] na pilha`);
      gen(f, 0, `${op}: gera children[0] → chama generate(${L(n.children[0])})`);
      emit('pop', 'ecx');
      snap(`${op}: pop ecx → recupera children[1] em ecx`);
      if (op === '/') {
        emit('cdq');
        snap('/: cdq → estende eax para edx:eax antes da divisão');
        emit('idiv', 'ecx');
        snap('/: idiv ecx → eax = children[0] / children[1]');
      } else {
        const ins = { '+': 'add', '-': 'sub', '*': 'imul' }[op];
        emit(ins, 'eax, ecx');
        snap(`${op}: ${ins} eax, ecx → eax = children[0] ${op} children[1]`);
      }
    }

    snap('AST pronta: generate começa pela raiz (Block)');
    try {
      ev(root, null, 'chama generate(Block) na raiz');
      stack.pop();
      snap('generate(Block) terminou → código completo', { done: true });
    } catch (e) { if (e !== STOP) throw e; }
    return steps;
  }

  // ---------- Layout da árvore (larguras reais: retângulos ocupam mais espaço) ----------
  const AW = 516, AH = 300, TOP = 40, BOTTOM = 30;
  const RECT = { block: true, print: true, vardecl: true, type: true };

  function layoutTree(nodes, root) {
    let maxD = 0;
    const depth = (id, d) => { maxD = Math.max(maxD, d); nodes[id].children.forEach(c => depth(c, d + 1)); };
    depth(root, 0);
    const DY = maxD ? Math.min(90, (AH - TOP - BOTTOM) / maxD) : 0;
    const R = Math.max(12, Math.min(18, (DY || 99) / 2 - 4));
    const FS = Math.round(R * 1.05);
    const GAP = 12;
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
    const avail = AW - 30;
    const sx = total > avail ? avail / total : 1;
    const x0 = (AW - total * sx) / 2;
    for (const id in P) P[id].x = x0 + P[id].x * sx;
    return { P, R, FS };
  }

  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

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
        steps = genSteps(nodes, rootId);
      } catch (e) {
        nodes = [];
        steps = [{ stack: [], asm: [], sym: [], shift: 0, newLine: -1, msg: 'Programa inválido: não foi possível montar a AST', err: true, anim: null }];
      }
      const { P, R, FS } = nodes.length ? layoutTree(nodes, rootId) : { P: {}, R: 16, FS: 17 };

      // Ponto a uma distância d do centro de a, na direção de b
      const toward = (a, b, d) => {
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
        return { x: a.x + dx / len * d, y: a.y + dy / len * d };
      };

      // Código-fonte: cada token vira um <span data-t="índice">; palavras-chave em vermelho
      const codeHtml = lines.map((line, ln) => {
        let html = '', col = 0;
        toks.forEach((t, i) => {
          if (t.ln !== ln || t.type === 'EOL') return;
          html += esc(line.slice(col, t.s)) + `<span class="bg-t${t.kw ? ' kw' : ''}" data-t="${i}">${esc(t.val)}</span>`;
          col = t.e;
        });
        return `<div class="bg-line"><span class="bg-ln">${ln + 1}</span>${html}</div>`;
      }).join('');

      root.innerHTML = `<div class="bg-wrap">
        <div class="bg-main">
          <div class="bg-col">
            <div class="bg-panel"><div class="bg-plabel">código</div>${codeHtml}</div>
            <div class="bg-panel bg-sym"><div class="bg-plabel">SymbolTable <b class="bg-shift"></b></div><div class="bg-symbox"></div></div>
          </div>
          <div class="bg-col">
            <div class="bg-ast">
              <svg viewBox="0 0 ${AW} ${AH}">
                <text x="12" y="24" class="bg-label">AST</text>
                <g class="bg-layer"></g>
                <g class="bg-mover" style="display:none"></g>
              </svg>
            </div>
            <div class="bg-panel"><div class="bg-plabel">pilha</div><div class="bg-stack"></div></div>
          </div>
          <div class="bg-panel bg-asm"><div class="bg-plabel">assembly</div><div class="bg-asmbox"></div></div>
        </div>
        <div class="bg-msg"></div>
      </div>`;
      const wrap = root.querySelector('.bg-wrap');
      const tokSpans = root.querySelectorAll('.bg-t');
      const symBox = root.querySelector('.bg-symbox');
      const shiftEl = root.querySelector('.bg-shift');
      const astBox = root.querySelector('.bg-ast');
      const layer = root.querySelector('.bg-layer');
      const mover = root.querySelector('.bg-mover');
      const stackBox = root.querySelector('.bg-stack');
      const asmBox = root.querySelector('.bg-asmbox');
      const msg = root.querySelector('.bg-msg');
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

      // Árvore: arestas, nós (ativo / esperando / nome usado na SymbolTable)
      function drawTree(st) {
        const inStack = new Set(st.stack.map(f => f.node));
        const topNode = st.stack.length ? st.stack[st.stack.length - 1].node : null;
        const path = new Set();
        for (let i = 0; i + 1 < st.stack.length; i++) path.add(`${st.stack[i].node}-${st.stack[i + 1].node}`);
        let edges = '', shapes = '';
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
        }
        layer.innerHTML = edges + shapes;
      }

      // Pilha de chamadas: generate(Block) › generate(=) › ...
      function drawStack(st, animate) {
        const topIdx = st.stack.length - 1;
        stackBox.innerHTML = st.stack.map((f, i) => {
          const isNew = animate && i === topIdx && st.stack.length > lastLen;
          return `${i ? '<span class="bg-sep">›</span>' : ''}<span class="bg-frame${i === topIdx ? ' active' : ''}${isNew ? ' enter' : ''}">generate(${esc(nodes[f.node].label)})</span>`;
        }).join('');
        lastLen = st.stack.length;
        const el = stackBox.querySelector('.enter');
        if (el) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter')));
      }

      // SymbolTable: declaração acende em laranja, consulta em verde-azulado
      function drawSym(st) {
        const hi = st.symHi;
        shiftEl.textContent = `shift = ${st.shift}`;
        symBox.innerHTML = '<div class="bg-sym-row head"><span>nome</span><span>tipo</span><span>endereço</span></div>' +
          (st.sym.length
            ? st.sym.map(e => `<div class="bg-sym-row${hi && hi.name === e.name ? ' ' + hi.mode : ''}"><span class="nm">${esc(e.name)}</span><span>${esc(e.type)}</span><span>${e.addr}</span></div>`).join('')
            : '<div class="bg-sym-empty">(vazia)</div>');
      }

      // Assembly: instrução em negrito, comentários em cinza, última linha destacada
      function drawAsm(st) {
        asmBox.innerHTML = st.asm.length
          ? st.asm.map((l, i) => {
              const ins = l.op ? `<span class="op">${l.op}</span>${l.args ? ' ' + esc(l.args) : ''}` : '';
              const cm = l.cm ? `<span class="cm">${ins ? ' ' : ''}; ${esc(l.cm)}</span>` : '';
              return `<div class="bg-asm-line${i === st.newLine ? ' new' : ''}">${ins}${cm}${!ins && !cm ? ' ' : ''}</div>`;
            }).join('')
          : '<div class="bg-asm-empty">(nada gerado ainda)</div>';
        asmBox.scrollTop = asmBox.scrollHeight; // programas longos: mostra o fim
      }

      // Desenha um estado completo
      function paint(st, animate) {
        const top = st.stack[st.stack.length - 1];
        const span = top && nodes[top.node].kind !== 'block' ? nodes[top.node] : null;
        tokSpans.forEach(el => {
          const i = Number(el.dataset.t);
          el.classList.toggle('cur', !!span && i >= span.ts && i < span.te);
        });
        drawTree(st);
        drawStack(st, animate);
        drawSym(st);
        drawAsm(st);
        msg.textContent = st.msg;
        msg.classList.toggle('err', !!st.err);
        astBox.classList.toggle('err', !!st.err);
      }

      // Chamada: bolinha laranja desce; retorno de expressão: pílula "eax" sobe;
      // retorno de comando: bolinha cinza sobe
      function travel(anim, done) {
        let a, b;
        if (anim.kind === 'call') {
          a = toward(P[anim.from], P[anim.to], R);
          b = toward(P[anim.to], P[anim.from], R);
          mover.innerHTML = '<circle r="9" class="mv-dot"/>';
        } else {
          a = toward(P[anim.from], P[anim.to], R);
          b = toward(P[anim.to], P[anim.from], R + (anim.eax ? 14 : 0));
          mover.innerHTML = anim.eax
            ? '<g class="mv-eax"><rect x="-20" y="-12" width="40" height="24" rx="12"/><text>eax</text></g>'
            : '<circle r="8" class="mv-dot back"/>';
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

      // Desenha o passo n; avançando, a bolinha anda e só depois o estado muda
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

  const init = () => document.querySelectorAll('.blockgen').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
