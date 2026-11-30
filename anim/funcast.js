(() => {
  // ---------- Estilo ----------
  if (!document.getElementById('fa-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="fa-style">
      .fa-wrap { display: flex; flex-direction: column; align-items: center; }
      .fa-main { display: grid; grid-template-columns: 360px 760px; gap: 20px; align-items: start; }
      .fa-col { display: flex; flex-direction: column; gap: 8px; }
      /* Código */
      .fa-code { border: 2px solid #ccc; border-radius: 10px; padding: 6px 10px; }
      .fa-codehead { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
      .fa-plabel { font: italic 16px sans-serif; color: #888; }
      .fa-line { font: 15px/22px ui-monospace, monospace; white-space: pre; }
      .fa-ln { display: inline-block; width: 20px; margin-right: 8px; text-align: right; color: #bbb; font-size: 12px; }
      .fa-t { border-radius: 4px; padding: 0 1px; transition: all .25s; }
      .fa-t.kw { color: #c0392b; }
      .fa-t.done { opacity: .3; }
      .fa-t.next { background: #fdebd0; box-shadow: 0 0 0 2px #e67e22; opacity: 1; }
      .fa-eol { color: #bbb; font-size: 13px; }
      .fa-eol.next { color: #e67e22; }
      .fa-cm { color: #aaa; }
      .fa-next { display: flex; align-items: center; gap: 6px; font: italic bold 14px sans-serif; color: #e67e22; }
      .fa-tok {
        min-width: 64px; padding: 2px 8px; border-radius: 6px; color: #fff; text-align: center;
        font: bold 13px/18px ui-monospace, monospace;
      }
      .fa-tok small { font-weight: normal; opacity: .85; margin-left: 4px; }
      .fa-tok.num  { background: #2e86c1; }
      .fa-tok.iden { background: #16a085; }
      .fa-tok.kw   { background: #34495e; }
      .fa-tok.op   { background: #d35400; }
      .fa-tok.par  { background: #8e44ad; }
      .fa-tok.eol, .fa-tok.eof { background: #7f8c8d; }
      .fa-tok.err  { background: #c0392b; }
      .fa-tok.none { background: #fff; color: #bbb; border: 1px dashed #ccc; }
      /* Pilha do parser */
      .fa-stack { display: flex; align-items: center; gap: 3px; flex-wrap: wrap; min-height: 26px; }
      .fa-stack .lbl { font: italic 14px sans-serif; color: #888; margin-right: 4px; }
      .fa-fr {
        border: 2px solid #ccc; border-radius: 6px; padding: 0 6px; background: #fff;
        font: bold 12px/18px ui-monospace, monospace;
      }
      .fa-fr.active { border-color: #e67e22; background: #fdebd0; }
      .fa-sep { color: #bbb; font: bold 13px sans-serif; }
      /* AST */
      .fa-ast { border: 2px solid #ccc; border-radius: 10px; transition: border-color .3s; }
      .fa-ast.err { border-color: #c0392b; }
      .fa-ast svg { display: block; width: 756px; height: 400px; }
      .fa-ast .fa-ast-label { font: italic 18px sans-serif; fill: #888; }
      .fa-ast line { stroke: #555; stroke-width: 1.8; }
      .fa-ast line.hole { stroke: #aaa; stroke-dasharray: 5 4; }
      .fa-ast .an text {
        font-family: ui-monospace, monospace; font-weight: bold;
        text-anchor: middle; dominant-baseline: central; fill: #fff;
      }
      .fa-ast .an.num circle    { fill: #2e86c1; }
      .fa-ast .an.iden circle   { fill: #16a085; }
      .fa-ast .an.bin circle    { fill: #d35400; }
      .fa-ast .an.unary circle  { fill: #fff; stroke: #d35400; stroke-width: 3; }
      .fa-ast .an.unary text    { fill: #d35400; }
      .fa-ast .an.assign circle { fill: #34495e; }
      .fa-ast .an.block rect, .fa-ast .an.vardecl rect,
      .fa-ast .an.return rect, .fa-ast .an.print rect { fill: #34495e; }
      .fa-ast .an.funcdec rect  { fill: #8e44ad; }
      .fa-ast .an.call rect     { fill: #fff; stroke: #8e44ad; stroke-width: 3; }
      .fa-ast .an.call text     { fill: #8e44ad; }
      .fa-ast .an.type rect     { fill: #7f8c8d; }
      .fa-ast .an.hole circle   { fill: #fff; stroke: #aaa; stroke-width: 2; stroke-dasharray: 4 3; }
      .fa-ast .an.hole text     { fill: #aaa; }
      .fa-ast .an.new circle, .fa-ast .an.new rect   { stroke: #f5b041; stroke-width: 4; }
      .fa-ast .an.root circle, .fa-ast .an.root rect { stroke: #27ae60; stroke-width: 4; }
      .fa-msg { font-size: 21px; line-height: 1.35; color: #555; min-height: 58px; padding: 0 4px; }
      .fa-msg.err { color: #c0392b; font-weight: bold; }
    </style>`);
  }

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // ---------- Tokens (comentários // são ignorados; linhas sem tokens não geram EOL) ----------
  const KEYWORDS = { var: 'VAR', func: 'FUNC', return: 'RETURN', int: 'TYPE', Println: 'PRINTLN' };
  const OPS = {
    '+': 'PLUS', '-': 'MINUS', '*': 'STAR', '/': 'SLASH', '=': 'ASSIGN', ',': 'COMMA',
    '(': 'LPAREN', ')': 'RPAREN', '{': 'LBRACE', '}': 'RBRACE',
  };
  const catOf = t =>
    t.type === 'INT' ? 'num' : t.type === 'IDEN' ? 'iden' : t.kw ? 'kw' :
    /PAREN|BRACE/.test(t.type) ? 'par' : t.type === 'EOL' ? 'eol' : t.type === 'EOF' ? 'eof' :
    t.type === 'ERRO' ? 'err' : 'op';

  function tokenize(lines) {
    const toks = [];
    lines.forEach((full, ln) => {
      const ci = full.indexOf('//');
      const line = ci >= 0 ? full.slice(0, ci) : full;
      let i = 0, any = false;
      while (i < line.length) {
        const c = line[i];
        if (c === ' ' || c === '\t') { i++; continue; }
        any = true;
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
      if (any) toks.push({ type: 'EOL', val: '↵', ln, s: line.replace(/\s+$/, '').length, e: line.replace(/\s+$/, '').length });
    });
    toks.push({ type: 'EOF', val: '', ln: lines.length, s: 0, e: 0 });
    toks.forEach(t => { t.cat = catOf(t); });
    return toks;
  }

  // ---------- Parser descendente recursivo construindo a AST ----------
  //   program   = { vardec eol | funcdec }                         → Block raiz
  //   funcdec   = func iden '(' [ iden type { ',' iden type } ] ')' [ type ] block eol
  //               → FuncDec: [nome, tipo de retorno, var(parâmetro)..., Block]
  //   block     = '{' eol { statement } '}'                         → Block
  //   statement = [ vardec | return expr | Println '(' expr ')' | block
  //               | iden '=' expr | funccall ] eol
  //   vardec    = var iden type [ '=' expr ]                        → var: [nome, tipo, (valor)]
  //   factor    = INT | iden | funccall | (+|-) factor | '(' expr ')'
  //   funccall  = iden '(' [ expr { ',' expr } ] ')'                → FuncCall: [argumentos...]
  function trace(toks) {
    const steps = [], nodes = [], pstack = [];
    let k = 0, newId = null;
    const L = id => nodes[id].label;
    const mk = (label, kind, children, s) => {
      const id = nodes.length;
      nodes.push({ id, label, kind, children, s });
      newId = id;
      return id;
    };
    const attach = (p, i, c) => { nodes[p].children[i] = c; newId = p; };
    const hole = p => { nodes[p].children.push(null); newId = p; return nodes[p].children.length - 1; };
    const snap = (msg, err = false, rootId = null) => {
      steps.push({
        k, pstack: pstack.slice(),
        nodes: nodes.map(n => ({ ...n, children: n.children.slice() })),
        newId, rootId, msg, err,
      });
      newId = null;
    };
    const STOP = {};
    const want = (type, who) => {
      if (toks[k].type !== type) { snap(`${who}: esperava ${type}, mas next é ${toks[k].type}`, true); throw STOP; }
    };
    const eat = (type, who, msg) => { want(type, who); k++; snap(msg || `${who}: consome ${type}`); };
    const enter = name => pstack.push(name);
    const leave = () => pstack.pop();

    function program() {
      enter('program');
      const root = mk('Block', 'block', [], -1);
      snap('program: cria o nó Block raiz');
      while (toks[k].type !== 'EOF') {
        const i = hole(root);
        let d;
        if (toks[k].type === 'VAR') { d = varDec(); eat('EOL', 'program'); }
        else if (toks[k].type === 'FUNC') d = funcDec();
        else { snap(`program: esperava var ou func, mas next é ${toks[k].type}`, true); throw STOP; }
        attach(root, i, d);
        snap(`program: ${L(d)} vira filho do Block raiz`);
      }
      // Fim das declarações: acrescenta a chamada que dá início à execução
      const i = hole(root);
      snap('program: next é EOF → fim das declarações; o Block raiz ganha um último filho');
      const call = mk('main()', 'call', [], k);
      snap('program: cria o nó FuncCall main() (sem argumentos)');
      attach(root, i, call);
      snap('program: FuncCall main() vira o último filho do Block raiz → é ele que inicia a execução');
      leave();
      return root;
    }

    function varDec() {
      enter('vardec');
      const v = mk('var', 'vardecl', [null], k);
      k++;
      snap('vardec: consome VAR → cria nó var (nome pendente)');
      want('IDEN', 'vardec');
      attach(v, 0, mk(toks[k].val, 'iden', [], k));
      k++;
      snap(`vardec: consome IDEN ${toks[k - 1].val} → vira children[0] de var`);
      want('TYPE', 'vardec');
      nodes[v].label = `var:${toks[k].val}`;
      newId = v;
      k++;
      snap(`vardec: consome o tipo ${toks[k - 1].val} → fica guardado no próprio nó (var:${toks[k - 1].val})`);
      if (toks[k].type === 'ASSIGN') {
        const i = hole(v);
        k++;
        snap('vardec: consome = → var ganha children[1] (valor inicial)');
        const e = expr();
        attach(v, i, e);
        snap(`vardec: expr retornou nó ${L(e)} → vira children[1] de var`);
      }
      leave();
      return v;
    }

    function funcDec() {
      enter('funcdec');
      const f = mk('FuncDec', 'funcdec', [null], k);
      k++;
      snap('funcdec: consome FUNC → cria nó FuncDec (nome pendente)');
      want('IDEN', 'funcdec');
      attach(f, 0, mk(toks[k].val, 'iden', [], k));
      k++;
      snap(`funcdec: consome IDEN ${toks[k - 1].val} → nome da função em children[0]`);
      eat('LPAREN', 'funcdec');
      while (toks[k].type !== 'RPAREN') {
        want('IDEN', 'funcdec');
        const pn = toks[k].val;
        const name = mk(pn, 'iden', [], k);
        const p = mk('var', 'vardecl', [name], k);
        nodes[f].children.push(p);
        k++;
        snap(`funcdec: parâmetro ${pn} → cria nó var com o nome ${pn}, como novo filho de FuncDec`);
        want('TYPE', 'funcdec');
        nodes[p].label = `var:${toks[k].val}`;
        newId = p;
        k++;
        snap(`funcdec: consome o tipo ${toks[k - 1].val} do parâmetro ${pn} → guardado no nó (var:${toks[k - 1].val})`);
        if (toks[k].type === 'COMMA') eat('COMMA', 'funcdec');
      }
      eat('RPAREN', 'funcdec', 'funcdec: consome ) → fim dos parâmetros');
      if (toks[k].type === 'TYPE') {
        nodes[f].label = `FuncDec:${toks[k].val}`;
        newId = f;
        k++;
        snap(`funcdec: consome o tipo de retorno ${toks[k - 1].val} → guardado no próprio nó (FuncDec:${toks[k - 1].val})`);
      } else {
        nodes[f].label = 'FuncDec:void';
        newId = f;
        snap('funcdec: sem tipo de retorno → FuncDec:void');
      }
      const i = hole(f);
      snap('funcdec: o corpo vem a seguir → FuncDec ganha o último filho (Block)');
      const b = block();
      attach(f, i, b);
      snap('funcdec: block retornou nó Block → vira o corpo da função');
      eat('EOL', 'funcdec');
      leave();
      return f;
    }

    function block() {
      enter('block');
      want('LBRACE', 'block');
      const b = mk('Block', 'block', [], k);
      k++;
      snap('block: consome { → cria nó Block');
      eat('EOL', 'block');
      while (toks[k].type !== 'RBRACE') {
        if (toks[k].type === 'EOF') { snap('block: esperava }, mas o programa acabou', true); throw STOP; }
        const i = hole(b);
        const s = statement();
        if (s === null) { nodes[b].children.splice(i, 1); snap('block: statement vazio'); }
        else { attach(b, i, s); snap(`block: ${L(s)} vira filho do Block`); }
      }
      eat('RBRACE', 'block', 'block: consome } → fim do Block');
      leave();
      return b;
    }

    function statement() {
      enter('statement');
      const t = toks[k];
      let n = null;
      if (t.type === 'VAR') {
        n = varDec();
      } else if (t.type === 'RETURN') {
        n = mk('return', 'return', [null], k);
        k++;
        snap('statement: consome RETURN → cria nó return');
        const e = expr();
        attach(n, 0, e);
        snap(`statement: expr retornou nó ${L(e)} → vira filho de return`);
      } else if (t.type === 'PRINTLN') {
        n = mk('Println', 'print', [null], k);
        k++;
        snap('statement: consome PRINTLN → cria nó Println');
        eat('LPAREN', 'statement');
        const e = expr();
        attach(n, 0, e);
        snap(`statement: expr retornou nó ${L(e)} → vira filho de Println`);
        eat('RPAREN', 'statement');
      } else if (t.type === 'LBRACE') {
        n = block();
      } else if (t.type === 'IDEN' && toks[k + 1].type === 'ASSIGN') {
        const name = mk(t.val, 'iden', [], k);
        k++;
        snap(`statement: consome IDEN ${t.val} → cria nó ${t.val}`);
        n = mk('=', 'assign', [name, null], nodes[name].s);
        k++;
        snap(`statement: consome = → cria nó = com filho esquerdo ${t.val}`);
        const e = expr();
        attach(n, 1, e);
        snap(`statement: expr retornou nó ${L(e)} → vira filho direito de =`);
      } else if (t.type === 'IDEN' && toks[k + 1].type === 'LPAREN') {
        n = funcCall();
      }
      eat('EOL', 'statement');
      leave();
      return n;
    }

    function expr() {
      enter('expr');
      let n = term();
      while (toks[k].type === 'PLUS' || toks[k].type === 'MINUS') {
        const left = n, op = toks[k].val;
        n = mk(op, 'bin', [left, null], nodes[left].s);
        k++;
        snap(`expr: consome ${toks[k - 1].type} → cria nó ${op} com filho esquerdo ${L(left)}`);
        const r = term();
        attach(n, 1, r);
        snap(`expr: term retornou nó ${L(r)} → vira filho direito de ${op}`);
      }
      leave();
      return n;
    }

    function term() {
      enter('term');
      let n = factor();
      while (toks[k].type === 'STAR' || toks[k].type === 'SLASH') {
        const left = n, op = toks[k].val;
        n = mk(op, 'bin', [left, null], nodes[left].s);
        k++;
        snap(`term: consome ${toks[k - 1].type} → cria nó ${op} com filho esquerdo ${L(left)}`);
        const r = factor();
        attach(n, 1, r);
        snap(`term: factor retornou nó ${L(r)} → vira filho direito de ${op}`);
      }
      leave();
      return n;
    }

    function factor() {
      enter('factor');
      const t = toks[k];
      let n;
      if (t.type === 'INT') {
        n = mk(t.val, 'num', [], k);
        k++;
        snap(`factor: consome INT ${t.val} → cria nó ${t.val}`);
      } else if (t.type === 'IDEN' && toks[k + 1].type === 'LPAREN') {
        n = funcCall();
      } else if (t.type === 'IDEN') {
        n = mk(t.val, 'iden', [], k);
        k++;
        snap(`factor: consome IDEN ${t.val} → cria nó ${t.val}`);
      } else if (t.type === 'PLUS' || t.type === 'MINUS') {
        n = mk(t.val, 'unary', [null], k);
        k++;
        snap(`factor: consome ${t.type} → cria nó ${t.val} unário`);
        const c = factor();
        attach(n, 0, c);
        snap(`factor: factor retornou nó ${L(c)} → vira filho do ${t.val} unário`);
      } else if (t.type === 'LPAREN') {
        k++;
        snap('factor: consome LPAREN');
        n = expr();
        eat('RPAREN', 'factor', 'factor: consome RPAREN (parênteses não viram nó)');
      } else {
        snap(`factor: esperava INT, IDEN, +, - ou (, mas next é ${t.type}`, true);
        throw STOP;
      }
      leave();
      return n;
    }

    function funcCall() {
      enter('funccall');
      const name = toks[k].val;
      const c = mk(`${name}()`, 'call', [], k);
      k++;
      snap(`funccall: IDEN ${name} seguido de ( → cria nó FuncCall ${name}`);
      eat('LPAREN', 'funccall');
      while (toks[k].type !== 'RPAREN') {
        const i = hole(c);
        snap(`funccall: começa o argumento ${i + 1} → FuncCall ganha children[${i}]`);
        const a = expr();
        attach(c, i, a);
        snap(`funccall: expr retornou nó ${L(a)} → vira o argumento children[${i}]`);
        if (toks[k].type === 'COMMA') eat('COMMA', 'funccall');
      }
      eat('RPAREN', 'funccall', 'funccall: consome ) → fim dos argumentos');
      leave();
      return c;
    }

    snap('Início: lê o primeiro token como next');
    try {
      const root = program();
      k++;
      snap('consome EOF → AST completa: executar o programa = avaliar o Block raiz, cuja última instrução chama main()', false, root);
    } catch (e) { if (e !== STOP) throw e; }
    return steps;
  }

  // ---------- Layout da AST (floresta, larguras reais) ----------
  const AW = 756, AH = 400, TOP = 34, BOTTOM = 18;
  const holeKey = (parent, i) => `h${parent}_${i}`;
  const RECT = { block: 1, vardecl: 1, return: 1, print: 1, funcdec: 1, call: 1, type: 1 };

  function layoutAst(nodes) {
    const isChild = new Set(nodes.flatMap(n => n.children.filter(c => c !== null)));
    const roots = nodes.filter(n => !isChild.has(n.id)).sort((a, b) => a.s - b.s);
    let maxD = 0;
    const depth = (n, d) => {
      maxD = Math.max(maxD, d);
      n.children.forEach(c => { if (c === null) maxD = Math.max(maxD, d + 1); else depth(nodes[c], d + 1); });
    };
    roots.forEach(n => depth(n, 0));
    const DY = maxD ? Math.min(58, (AH - TOP - BOTTOM) / maxD) : 0;
    const r = Math.max(9, Math.min(14, (DY || 99) / 2 - 3));
    const fs = Math.round(r * 1.05);
    const GAP = 8, ROOT_GAP = 26;
    const ownW = n => RECT[n.kind] ? Math.max(2 * r, 10 + n.label.length * fs * 0.62) : 2 * r;
    const info = {};
    const measure = n => {
      const ws = n.children.map(c => c === null ? 2 * r : measure(nodes[c]));
      const sum = ws.reduce((a, b) => a + b, 0) + GAP * Math.max(0, ws.length - 1);
      const w = Math.max(ownW(n), sum);
      info[n.id] = { ws, sum, w };
      return w;
    };
    const pos = {};
    const place = (n, left, d) => {
      const { ws, sum, w } = info[n.id];
      const y = TOP + d * DY;
      if (!ws.length) { pos[n.id] = { x: left + w / 2, y }; return; }
      let x = left + (w - sum) / 2;
      const centers = [];
      n.children.forEach((c, i) => {
        if (c === null) { pos[holeKey(n.id, i)] = { x: x + ws[i] / 2, y: y + DY }; centers.push(x + ws[i] / 2); }
        else { place(nodes[c], x, d + 1); centers.push(pos[c].x); }
        x += ws[i] + GAP;
      });
      pos[n.id] = { x: (centers[0] + centers[centers.length - 1]) / 2, y };
    };
    const widths = roots.map(measure);
    const total = widths.reduce((a, b) => a + b, 0) + ROOT_GAP * Math.max(0, roots.length - 1);
    let left = 0;
    roots.forEach((n, i) => { place(n, left, 0); left += widths[i] + ROOT_GAP; });
    const avail = AW - 24;
    const sx = total > avail ? avail / total : 1;
    const x0 = (AW - total * sx) / 2;
    for (const key in pos) pos[key].x = x0 + pos[key].x * sx;
    return { pos, r, fs };
  }

  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

  // ---------- Animação ----------
  function setup(root) {
    const delay = Number(root.dataset.delay) || 1100;
    let astRaf = null;

    function build(src) {
      cancelAnimationFrame(astRaf);
      const lines = src.replace(/\\n/g, '\n').split('\n').map(l => l.replace(/\s+$/, ''));
      const toks = tokenize(lines);
      const steps = trace(toks);

      // Código: tokens viram <span data-t>; o EOL é o ↵; comentários ficam em cinza
      const codeHtml = lines.map((full, ln) => {
        const ci = full.indexOf('//');
        const line = ci >= 0 ? full.slice(0, ci) : full;
        let html = '', col = 0;
        toks.forEach((t, i) => {
          if (t.ln !== ln) return;
          if (t.type === 'EOL') {
            html += esc(line.slice(col, t.s)) + ` <span class="fa-t fa-eol" data-t="${i}">↵</span>`;
            col = t.s;
          } else {
            html += esc(line.slice(col, t.s)) + `<span class="fa-t${t.kw ? ' kw' : ''}" data-t="${i}">${esc(t.val)}</span>`;
            col = t.e;
          }
        });
        html += esc(line.slice(col));
        if (ci >= 0) html += `<span class="fa-cm">${esc(full.slice(ci))}</span>`;
        return `<div class="fa-line"><span class="fa-ln">${ln + 1}</span>${html}</div>`;
      }).join('');

      root.innerHTML = `<div class="fa-wrap">
        <div class="fa-main">
          <div class="fa-code">
            <div class="fa-codehead"><span class="fa-plabel">código</span><span class="fa-next">next <span class="fa-nextbox"></span></span></div>
            ${codeHtml}
          </div>
          <div class="fa-col">
            <div class="fa-stack"></div>
            <div class="fa-ast">
              <svg viewBox="0 0 ${AW} ${AH}">
                <text x="12" y="22" class="fa-ast-label">AST</text>
                <g class="fa-layer"></g>
              </svg>
            </div>
            <div class="fa-msg"></div>
          </div>
        </div>
      </div>`;
      const wrap = root.querySelector('.fa-wrap');
      const tokSpans = root.querySelectorAll('.fa-t');
      const nextBox = root.querySelector('.fa-nextbox');
      const stackBox = root.querySelector('.fa-stack');
      const astBox = root.querySelector('.fa-ast');
      const layer = root.querySelector('.fa-layer');
      const msg = root.querySelector('.fa-msg');
      let astPos = {}, astKey = '';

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

      function drawAst(st, P, grow, r, fs) {
        let edges = '', holes = '', shapes = '';
        for (const n of st.nodes) {
          n.children.forEach((c, i) => {
            const key = c === null ? holeKey(n.id, i) : c;
            const a = P[n.id], b = P[key];
            edges += `<line class="${c === null ? 'hole' : ''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" opacity="${Math.min(grow(n.id), grow(key))}"/>`;
            if (c === null) holes += `<g class="an hole" transform="translate(${b.x} ${b.y}) scale(${grow(key)})"><circle r="${r}"/><text font-size="${fs}">?</text></g>`;
          });
        }
        for (const n of st.nodes) {
          const p = P[n.id];
          const cls = `an ${n.kind}${n.id === st.newId ? ' new' : ''}${n.id === st.rootId ? ' root' : ''}`;
          const shape = RECT[n.kind]
            ? (() => { const w = Math.max(2 * r, 10 + n.label.length * fs * 0.62); return `<rect x="${-w / 2}" y="${-r}" width="${w}" height="${2 * r}" rx="${r * 0.5}"/>`; })()
            : `<circle r="${r}"/>`;
          shapes += `<g class="${cls}" transform="translate(${p.x} ${p.y}) scale(${grow(n.id)})">${shape}<text font-size="${fs}">${esc(n.label)}</text></g>`;
        }
        layer.innerHTML = edges + holes + shapes;
      }

      function showAst(st, animate) {
        cancelAnimationFrame(astRaf);
        const { pos: target, r, fs } = layoutAst(st.nodes);
        const key = st.nodes.map(n => n.children.join(',')).join('|') + `:${st.rootId}:${st.newId}`;
        if (!animate || key === astKey) {
          astKey = key; astPos = target;
          drawAst(st, target, () => 1, r, fs);
          return;
        }
        astKey = key;
        const from = astPos;
        const dur = Math.min(450, delay * 0.45);
        const t0 = performance.now();
        const frame = now => {
          const t = Math.min(1, (now - t0) / dur), e = ease(t);
          const P = {};
          for (const kk in target) {
            const a = from[kk], b = target[kk];
            P[kk] = a ? { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e } : b;
          }
          drawAst(st, P, kk => (from[kk] ? 1 : e), r, fs);
          if (t < 1) astRaf = requestAnimationFrame(frame);
          else astPos = target;
        };
        astRaf = requestAnimationFrame(frame);
      }

      function render(n, animate) {
        const st = steps[n];
        tokSpans.forEach(el => {
          const i = Number(el.dataset.t);
          el.classList.toggle('next', i === st.k);
          el.classList.toggle('done', i < st.k);
        });
        const next = toks[st.k];
        nextBox.innerHTML = next
          ? `<span class="fa-tok ${next.cat}">${next.type}${next.type !== 'EOL' && next.val ? `<small>${esc(next.val)}</small>` : ''}</span>`
          : '<span class="fa-tok none">fim</span>';
        stackBox.innerHTML = '<span class="lbl">parser:</span>' + st.pstack.map((f, i) =>
          `${i ? '<span class="fa-sep">›</span>' : ''}<span class="fa-fr${i === st.pstack.length - 1 ? ' active' : ''}">${f}</span>`
        ).join('');
        showAst(st, animate);
        astBox.classList.toggle('err', !!st.err);
        msg.textContent = st.msg;
        msg.classList.toggle('err', !!st.err);
      }

      return { count: steps.length, render };
    }

    AnimPlayer.attach(root, { build, delay });
  }

  const init = () => document.querySelectorAll('.funcast').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
