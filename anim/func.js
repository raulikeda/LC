(() => {
  // ---------- Estilo ----------
  if (!document.getElementById('fn-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="fn-style">
      .fn-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .fn-main { display: grid; grid-template-columns: 380px 740px; gap: 20px; align-items: start; }
      .fn-col { display: flex; flex-direction: column; gap: 10px; }
      .fn-panel { border: 2px solid #ccc; border-radius: 10px; padding: 8px 12px; box-sizing: border-box; }
      .fn-plabel { font: italic 16px sans-serif; color: #888; margin-bottom: 4px; }
      /* Código */
      .fn-line {
        font: 16px/23px ui-monospace, monospace; white-space: pre; padding: 0 6px;
        border-left: 4px solid transparent; border-radius: 3px; transition: background .25s;
      }
      .fn-line.fdec { background: #f4ecf7; border-left-color: #8e44ad; }
      .fn-line.cur { background: #fdebd0; border-left-color: #e67e22; }
      .fn-line .ln { display: inline-block; width: 22px; color: #bbb; font-size: 12px; }
      .fn-line .kw { color: #c0392b; }
      .fn-line .fn { color: #b9770e; }
      .fn-line .nu { color: #2e86c1; }
      .fn-line .cm { color: #999; }
      /* Lista de tarefas do FuncCall */
      .fn-call { transition: opacity .3s; }
      .fn-call.finished { opacity: .5; }
      .fn-call-head { font: 15px sans-serif; color: #555; margin-bottom: 4px; }
      .fn-call-head b { font: bold 16px ui-monospace, monospace; color: #8e44ad; }
      .fn-item { display: flex; gap: 8px; font: 14px/21px sans-serif; color: #aaa; transition: color .3s; }
      .fn-item .ic { width: 16px; text-align: center; font-weight: bold; flex: none; }
      .fn-item.doing { color: #333; font-weight: bold; }
      .fn-item.doing .ic { color: #e67e22; }
      .fn-item.done { color: #333; }
      .fn-item.done .ic { color: #27ae60; }
      .fn-item.fail { color: #c0392b; font-weight: bold; }
      .fn-none { font: italic 14px sans-serif; color: #bbb; }
      /* Cadeia de Symbol Tables */
      .fn-chain { border: 2px solid #ccc; border-radius: 10px; }
      .fn-chain svg { display: block; width: 736px; height: 270px; }
      .fn-chain .tb-frame { fill: #fff; stroke: #333; stroke-width: 2; transition: stroke .3s; }
      .fn-chain .tb-title { font: 16px sans-serif; text-anchor: middle; fill: #333; }
      .fn-chain .tb-sep { stroke: #333; stroke-width: 1.5; }
      .fn-chain .tb-parent { font: 12px sans-serif; fill: #555; text-anchor: middle; dominant-baseline: central; }
      .fn-chain .tb-name { font: bold 17px ui-monospace, monospace; fill: #16a085; text-anchor: middle; dominant-baseline: central; }
      .fn-chain .tb-val { font: 15px sans-serif; fill: #333; dominant-baseline: central; }
      .fn-chain .tb-val.func { font: bold 13px ui-monospace, monospace; fill: #8e44ad; }
      .fn-chain .tb-row { fill: transparent; }
      .fn-chain .tb-row.found { fill: #d1f2eb; }
      .fn-chain .tb-row.write { fill: #fdebd0; }
      .fn-chain .tbl.search .tb-frame { stroke: #e67e22; stroke-width: 4; }
      .fn-chain .tbl.miss { opacity: .45; }
      .fn-chain .tbl { transition: opacity .3s; }
      .fn-chain .tbl.leaving { opacity: 0; transform: translateY(20px); transition: opacity .5s, transform .5s; }
      .fn-chain .tbl.entering { animation: fn-in .5s ease-out; }
      @keyframes fn-in { from { opacity: 0; transform: translateY(-20px); } to { opacity: 1; transform: none; } }
      .fn-chain .tb-tag { font: italic 12px sans-serif; fill: #8e44ad; text-anchor: middle; }
      .fn-chain .parent-arrow { fill: none; stroke: #333; stroke-width: 2; marker-end: url(#fn-arrow); }
      .fn-chain .parent-arrow.skip { stroke: #8e44ad; stroke-dasharray: 6 4; marker-end: url(#fn-arrow-p); }
      .fn-chain .none { font: 16px sans-serif; fill: #333; text-anchor: middle; dominant-baseline: central; }
      .fn-chain .none.hit { fill: #c0392b; font-weight: bold; }
      .fn-chain .none-err { font: bold 15px sans-serif; fill: #c0392b; text-anchor: middle; }
      .fn-chain .cur-ptr { transition: transform .45s ease-in-out; }
      .fn-chain .cur-ptr text { font: italic bold 16px sans-serif; fill: #e67e22; text-anchor: middle; }
      .fn-chain .cur-ptr line { stroke: #e67e22; stroke-width: 2.5; marker-end: url(#fn-arrow-o); }
      .fn-chain .mv-dot { fill: #e74c3c; stroke: #fff; stroke-width: 2; }
      /* Saída */
      .fn-out { display: flex; gap: 8px; flex-wrap: wrap; min-height: 32px; align-items: center; }
      .fn-o { font: bold 17px ui-monospace, monospace; border: 2px solid #ccc; border-radius: 8px; padding: 2px 10px; }
      .fn-o small { color: #999; font-weight: normal; margin-right: 6px; }
      .fn-o.err { color: #c0392b; border-color: #e6b0aa; }
      .fn-o.new { border-color: #e67e22; background: #fdebd0; }
      .fn-msg { font-size: 21px; line-height: 1.35; color: #555; min-height: 58px; padding: 0 4px; }
      .fn-msg.err { color: #c0392b; font-weight: bold; }
    </style>`);
  }

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function highlight(line) {
    let s = esc(line), com = '';
    const ci = s.indexOf('//');
    if (ci >= 0) { com = s.slice(ci); s = s.slice(0, ci); }
    s = s.replace(/\b(func|return|var|int|void|if|else|while)\b/g, '<span class="kw">$1</span>')
         .replace(/\b(print)\b/g, '<span class="fn">$1</span>')
         .replace(/\b(\d+)\b/g, '<span class="nu">$1</span>');
    return s + (com ? `<span class="cm">${com}</span>` : '');
  }

  const tok = src => src.match(/\d+|[A-Za-z_]\w*|==|!=|<=|>=|[-+*/()<>,]/g) || [];
  // Divide os tokens de uma lista de argumentos nas vírgulas de nível zero
  function splitArgs(toks) {
    const args = [];
    let cur = [], depth = 0;
    for (const u of toks) {
      if (u === '(') depth++;
      if (u === ')') depth--;
      if (u === ',' && depth === 0) { args.push(cur); cur = []; continue; }
      cur.push(u);
    }
    if (cur.length) args.push(cur);
    return args;
  }

  // ---------- Interpretador, gravando cada passo ----------
  // tables: Symbol Tables na ordem de criação; cada uma guarda o índice do seu Parent.
  // O current é sempre a última.
  function run(lines) {
    const steps = [], out = [], callStack = [];
    const tables = [{ id: 1, rows: [], parent: -1, tag: '' }];
    let nextId = 2, line = -1, fdec = null, lastCall = null, guard = 0;
    const ERR = {};
    const snap = (msg, extra = {}) => {
      const shown = callStack.length ? callStack[callStack.length - 1] : lastCall;
      steps.push({
        line, fdec,
        tables: tables.map(t => ({ id: t.id, parent: t.parent, tag: t.tag, rows: t.rows.map(r => ({ name: r.name, value: r.value, func: !!r.func })) })),
        out: out.map(o => ({ ...o })),
        call: shown && { ...shown, depth: callStack.length, items: shown.items.map(x => ({ ...x })) },
        msg, hi: null, anim: null, newTable: false, outNew: false, err: false, ...extra,
      });
    };

    // Busca pela cadeia de Parents, a partir da tabela "start"
    function lookup(name, start) {
      let t = start, prev = -1, first = true;
      while (t >= 0) {
        snap(first
          ? `procura ${name} na Symbol Table #${tables[t].id}${t === tables.length - 1 ? ' (current)' : ''}`
          : `segue o Parent → procura ${name} na Symbol Table #${tables[t].id}`,
          { hi: { t, name, mode: 'search' }, anim: first ? null : { kind: 'parent', from: prev } });
        first = false;
        const row = tables[t].rows.find(r => r.name === name);
        if (row) {
          snap(`encontrou ${name} na Symbol Table #${tables[t].id}${row.func ? ' → é uma referência a um nó FuncDec' : ` → valor ${row.value}`}`,
            { hi: { t, name, mode: 'found' } });
          return { t, row };
        }
        snap(`${name} não está na Symbol Table #${tables[t].id}`, { hi: { t, name, mode: 'miss' } });
        prev = t;
        t = tables[t].parent;
      }
      snap(`segue o Parent → chegou em None: ${name} não existe → Erro`,
        { hi: { t: -1, mode: 'none' }, anim: { kind: 'parent', from: prev }, err: true });
      throw ERR;
    }

    // Expressões; "start" é a tabela de onde as buscas partem
    function evalTokens(toks, start) {
      let i = 0;
      const peek = () => toks[i];
      const atom = () => {
        const t = toks[i++];
        if (t === undefined) throw new Error('expressão');
        if (/^\d+$/.test(t)) return Number(t);
        if (/^[A-Za-z_]/.test(t)) {
          if (peek() === '(') {
            i++;
            const inner = [];
            let depth = 0;
            while (i < toks.length) {
              const u = toks[i++];
              if (u === '(') depth++;
              if (u === ')') { if (depth === 0) break; depth--; }
              inner.push(u);
            }
            const v = funcCall(t, splitArgs(inner), start);
            if (v === undefined) { snap(`Erro: ${t} é void e não produz valor para a expressão`, { err: true }); throw ERR; }
            return v;
          }
          const f = lookup(t, start);
          if (f.row.func) { snap(`Erro: ${t} é uma função; faltou chamá-la com ( )`, { err: true }); throw ERR; }
          return f.row.value;
        }
        if (t === '(') { const v = cmp(); i++; return v; }
        if (t === '-') return -atom();
        throw new Error('expressão');
      };
      const mul = () => {
        let v = atom();
        while (peek() === '*' || peek() === '/') { const op = toks[i++], r = atom(); v = op === '*' ? v * r : Math.trunc(v / r); }
        return v;
      };
      const add = () => {
        let v = mul();
        while (peek() === '+' || peek() === '-') { const op = toks[i++], r = mul(); v = op === '+' ? v + r : v - r; }
        return v;
      };
      const cmp = () => {
        let v = add();
        while (['==', '!=', '<', '>', '<=', '>='].includes(peek())) {
          const op = toks[i++], r = add();
          v = ({ '==': v === r, '!=': v !== r, '<': v < r, '>': v > r, '<=': v <= r, '>=': v >= r })[op];
        }
        return v;
      };
      return cmp();
    }
    const evalExpr = src => evalTokens(tok(src), tables.length - 1);

    // ---------- O ciclo de chamada (FuncCall) ----------
    function funcCall(name, args, callerIdx) {
      const argText = args.map(a => a.join(' ')).join(', ');
      const call = {
        name, argText, finished: false,
        items: [
          { text: `verifica se ${name} foi declarada`, st: 'doing' },
          { text: `recupera o nó FuncDec de ${name}`, st: '' },
          { text: 'confere o número de argumentos', st: '' },
          { text: 'cria uma nova SymbolTable para os argumentos', st: '' },
          { text: 'declara os parâmetros e preenche com os argumentos avaliados', st: '' },
          { text: 'executa o Block da função e captura o return', st: '' },
        ],
      };
      const set = (i, st, text) => { call.items[i].st = st; if (text) call.items[i].text = text; };
      const callLine = line, savedFdec = fdec, saved = tables.length;
      callStack.push(call);
      try {
        snap(`FuncCall ${name}(${argText}): começa o ciclo de chamada`);
        // 1. declarada?
        let f;
        try { f = lookup(name, callerIdx); } catch (e) { set(0, 'fail'); snap(`Erro: ${name} não foi declarada`, { err: true }); throw e; }
        if (!f.row.func) { set(0, 'fail'); snap(`Erro: ${name} não é uma função`, { err: true }); throw ERR; }
        const fn = f.row.func;
        set(0, 'done');
        // 2. segue a referência guardada na ST e recupera o nó FuncDec
        fdec = [fn.start, fn.end];
        set(1, 'done', `recupera o nó FuncDec de ${name} (pela referência guardada na ST)`);
        snap(`segue a referência guardada em ${name} → recupera o nó FuncDec (linhas ${fn.start + 1} a ${fn.end + 1})`);
        // 3. número de argumentos
        if (args.length !== fn.params.length) {
          set(2, 'fail', `confere o número de argumentos: ${args.length} passados ≠ ${fn.params.length} declarados`);
          snap(`Erro: ${name} espera ${fn.params.length} argumento(s), mas recebeu ${args.length}`, { err: true });
          throw ERR;
        }
        set(2, 'done', `confere o número de argumentos: ${args.length} passados = ${fn.params.length} declarados`);
        snap(`${args.length} argumento(s) passados = ${fn.params.length} parâmetro(s) declarados`);
        // 4. ST dos argumentos, com Parent → current (quem chamou)
        tables.push({ id: nextId++, rows: [], parent: callerIdx, tag: `argumentos de ${name}` });
        const me = tables.length - 1;
        set(3, 'done', `cria a SymbolTable #${tables[me].id} para os argumentos (Parent → #${tables[callerIdx].id})`);
        snap(`cria a Symbol Table #${tables[me].id} para os argumentos, com Parent → #${tables[callerIdx].id} (o current no momento da chamada)`,
          { newTable: true });
        // 5. parâmetros ← argumentos avaliados no escopo de quem chamou
        set(4, 'doing');
        fn.params.forEach((p, i) => {
          snap(`avalia o argumento ${args[i].join(' ')} no escopo de quem chamou (Symbol Table #${tables[callerIdx].id})`);
          const v = evalTokens(args[i], callerIdx);
          tables[me].rows.push({ name: p, value: v });
          snap(`declara o parâmetro ${p} = ${v} na Symbol Table #${tables[me].id}`, { hi: { t: me, name: p, mode: 'write' } });
        });
        set(4, 'done');
        // 6. o Block da função cria a sua ST (Parent → ST dos argumentos) e executa
        set(5, 'doing');
        line = fn.start;
        tables.push({ id: nextId++, rows: [], parent: me, tag: `Block de ${name}` });
        const blk = tables.length - 1;
        snap(`executa o Block de ${name}: ele cria a Symbol Table #${tables[blk].id} com Parent → #${tables[me].id} (a dos argumentos)`,
          { newTable: true });
        let r = null;
        try { exec(fn.start + 1, fn.end); } catch (e) { if (e && e.ret) r = e; else throw e; }
        while (tables.length > blk + 1) tables.pop(); // blocos internos que o return interrompeu
        line = fn.end;
        const goneBlk = tables[blk].id;
        tables.pop();
        snap(`fim do Block de ${name}: descarta a Symbol Table #${goneBlk}`, { anim: { kind: 'exit', t: blk } });
        line = callLine;
        if (fn.ret !== 'void' && (!r || r.value === undefined)) {
          set(5, 'fail', `executa o Block e captura o return (esperava ${fn.ret})`);
          snap(`Erro: ${name} deveria retornar ${fn.ret}, mas terminou sem return`, { err: true });
          throw ERR;
        }
        if (fn.ret === 'void' && r && r.value !== undefined) {
          set(5, 'fail', 'executa o Block e captura o return (void não retorna valor)');
          snap(`Erro: ${name} é void, mas retornou ${r.value}`, { err: true });
          throw ERR;
        }
        const value = r ? r.value : undefined;
        set(5, 'done', fn.ret === 'void'
          ? 'executa o Block (void: nenhum valor retornado)'
          : `executa o Block e captura o return: ${value} (tipo ${fn.ret} ✓)`);
        // descarta a ST dos argumentos e volta para quem chamou
        const goneArgs = tables[me].id;
        tables.pop();
        fdec = savedFdec;
        call.finished = true;
        snap(`${name} ${fn.ret === 'void' ? 'termina' : `retorna ${value}`} → descarta a Symbol Table dos argumentos #${goneArgs}; volta para a linha ${callLine + 1}`,
          { anim: { kind: 'exit', t: me } });
        return value;
      } catch (e) {
        if (e === ERR) { while (tables.length > saved) tables.pop(); line = callLine; fdec = savedFdec; call.finished = true; }
        throw e;
      } finally {
        callStack.pop();
        lastCall = call;
      }
    }

    // ---------- Comandos ----------
    const code = lines.map(l => l.replace(/\/\/.*$/, '').trim());
    const isElse = c => /^\}\s*else\s*\{$/.test(c);
    const match = {}, open = [];
    code.forEach((c, i) => {
      if (c.startsWith('}')) match[open.pop()] = i;
      if (/\{$/.test(c)) open.push(i);
    });
    const afterIf = i => { let t = match[i]; if (isElse(code[t])) t = match[t]; return t + 1; };
    const enter = why => {
      tables.push({ id: nextId++, rows: [], parent: tables.length - 1, tag: '' });
      const t = tables.length - 1;
      snap(`${why} → cria Symbol Table #${tables[t].id} com Parent → #${tables[t - 1].id}`, { newTable: true });
    };
    const leave = what => {
      const t = tables.length - 1;
      const gone = tables[t].id, back = tables[tables[t].parent].id;
      tables.pop();
      snap(`${what}: descarta a Symbol Table #${gone}; current volta para #${back}`, { anim: { kind: 'exit', t } });
    };

    function exec(from, to) {
      const blocks = [];
      let pc = from;
      while (pc < to && guard++ < 1000) {
        const c = code[pc];
        line = pc;
        if (!c) { pc++; continue; }
        let m;
        try {
          if ((m = c.match(/^func\s+(\w+)\s*\(([^)]*)\)\s*(\w+)?\s*\{$/))) {
            const name = m[1];
            const params = m[2].split(',').map(s => s.trim()).filter(Boolean).map(s => s.split(/\s+/)[0]);
            const ret = m[3] || 'void';
            const cur = tables.length - 1, end = match[pc];
            if (tables[cur].rows.find(r => r.name === name)) {
              snap(`Erro: ${name} já foi declarada neste escopo`, { err: true });
            } else {
              tables[cur].rows.push({ name, value: '→ nó FuncDec', func: { params, ret, start: pc, end } });
              const keep = fdec;
              fdec = [pc, end];
              snap(`FuncDec: guarda em ${name} a referência ao nó FuncDec (linhas ${pc + 1} a ${end + 1}) na Symbol Table #${tables[cur].id}; o corpo NÃO é executado`,
                { hi: { t: cur, name, mode: 'write' } });
              fdec = keep;
            }
            pc = end + 1;
          } else if ((m = c.match(/^var\s+(\w+)\s+int(?:\s*=\s*(.+))?$/))) {
            const name = m[1];
            const v = m[2] !== undefined ? evalExpr(m[2]) : 0;
            const cur = tables.length - 1;
            if (tables[cur].rows.find(r => r.name === name)) {
              snap(`Erro: ${name} já foi declarada neste escopo (Symbol Table #${tables[cur].id})`, { err: true });
            } else {
              tables[cur].rows.push({ name, value: v });
              snap(`var ${name} int${m[2] !== undefined ? ` = ${v}` : ' (valor zero)'} → cria ${name} na Symbol Table #${tables[cur].id} (current)`,
                { hi: { t: cur, name, mode: 'write' } });
            }
            pc++;
          } else if ((m = c.match(/^return(?:\s+(.+))?$/))) {
            const v = m[1] !== undefined ? evalExpr(m[1]) : undefined;
            snap(m[1] !== undefined ? `return ${m[1]} → captura o valor ${v} e encerra a função` : 'return → encerra a função');
            throw { ret: true, value: v };
          } else if ((m = c.match(/^print\s*\((.+)\)$/))) {
            const v = evalExpr(m[1]);
            out.push({ text: String(v) });
            snap(`print(${m[1]}) → imprime ${v}`, { outNew: true });
            pc++;
          } else if ((m = c.match(/^(if|while)\s+(.+?)\s*\{$/))) {
            const v = evalExpr(m[2]);
            if (v) {
              enter(`${m[1]} ${m[2]} é verdadeiro → entra no bloco`);
              blocks.push({ kind: m[1], open: pc });
              pc++;
            } else if (m[1] === 'if' && isElse(code[match[pc]])) {
              const el = match[pc];
              line = el;
              enter(`if ${m[2]} é falso → vai para o else`);
              blocks.push({ kind: 'else', open: el });
              pc = el + 1;
            } else {
              snap(`${m[1]} ${m[2]} é falso → pula o bloco`);
              pc = m[1] === 'if' ? afterIf(pc) : match[pc] + 1;
            }
          } else if (isElse(c)) {
            blocks.pop();
            leave('} → fim do then');
            snap('o then já executou → pula o bloco do else');
            pc = match[pc] + 1;
          } else if (c === '{') {
            enter('{ → novo escopo');
            blocks.push({ kind: 'block', open: pc });
            pc++;
          } else if (c === '}') {
            const b = blocks.pop();
            leave(`} → fim do ${b && b.kind === 'while' ? 'corpo do while' : 'escopo'}`);
            pc = b && b.kind === 'while' ? b.open : pc + 1;
          } else if ((m = c.match(/^(\w+)\s*\((.*)\)$/))) {
            funcCall(m[1], splitArgs(tok(m[2])), tables.length - 1);
            pc++;
          } else if ((m = c.match(/^(\w+)\s*=\s*(.+)$/))) {
            const v = evalExpr(m[2]);
            const f = lookup(m[1], tables.length - 1);
            f.row.value = v;
            snap(`atualiza ${m[1]} = ${v} na Symbol Table #${tables[f.t].id} (onde foi encontrada)`,
              { hi: { t: f.t, name: m[1], mode: 'write' } });
            pc++;
          } else {
            snap(`Linha não reconhecida: ${c}`, { err: true });
            pc++;
          }
        } catch (e) {
          if (e !== ERR) throw e;
          if (/^print/.test(c)) {
            out.push({ text: 'Erro', err: true });
            snap('print não executa por causa do erro → Erro', { outNew: true, err: true });
          }
          pc = /^if\b/.test(c) ? afterIf(pc) : /^while\b/.test(c) ? match[pc] + 1 : pc + 1;
        }
      }
    }

    snap('Início: existe só a Symbol Table #1 (escopo global), com Parent → None');
    try { exec(0, code.length); } catch (e) {
      if (!(e && e.ret)) throw e;
      snap('Erro: return fora de função', { err: true });
    }
    line = -1;
    snap('fim do programa');
    return steps;
  }

  // ---------- Geometria da cadeia ----------
  const TW = 210, TY = 62, HEAD = 32, ROWH = 32, STRIP = 26, NAME_W = 56;
  const AY = TY + HEAD + ROWH / 2;
  const TX = i => 80 + i * 235;
  const NONE_X = 36, BY = 250;
  // Seta Parent: reta para a tabela vizinha; curva por baixo se pular tabelas
  const parentPath = (i, p) => {
    const x = TX(i) + 6;
    if (p < 0) return `M ${x} ${AY} H ${NONE_X + 24}`;
    const px = TX(p) + TW + 2;
    if (p === i - 1) return `M ${x} ${AY} H ${px}`;
    return `M ${x} ${AY} C ${x - 40} ${BY}, ${px + 40} ${BY}, ${px} ${AY}`;
  };

  // ---------- Animação ----------
  function setup(root) {
    const delay = Number(root.dataset.delay) || 1300;
    let timer = null, raf = null;

    function build(src) {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      const lines = src.replace(/\\n/g, '\n').split('\n').map(l => l.replace(/\s+$/, ''));
      const steps = run(lines);
      const maxT = Math.max(...steps.map(s => s.tables.length));
      const VW = Math.max(736, TX(maxT - 1) + TW + 20);

      root.innerHTML = `<div class="fn-wrap">
        <div class="fn-main">
          <div class="fn-col">
            <div class="fn-panel"><div class="fn-plabel">código</div>
              ${lines.map((l, i) => `<div class="fn-line" data-l="${i}"><span class="ln">${i + 1}</span>${highlight(l) || ' '}</div>`).join('')}
            </div>
            <div class="fn-panel"><div class="fn-plabel">FuncCall</div><div class="fn-callbox"></div></div>
          </div>
          <div class="fn-col">
            <div class="fn-chain">
              <svg viewBox="0 0 ${VW} 270">
                <defs>
                  <marker id="fn-arrow" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                    <path d="M0,0 L10,5 L0,10 z" fill="#333"/>
                  </marker>
                  <marker id="fn-arrow-p" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                    <path d="M0,0 L10,5 L0,10 z" fill="#8e44ad"/>
                  </marker>
                  <marker id="fn-arrow-o" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                    <path d="M0,0 L10,5 L0,10 z" fill="#e67e22"/>
                  </marker>
                </defs>
                <g class="fn-layer"></g>
                <g class="cur-ptr"><text x="0" y="22">current</text><line x1="0" y1="30" x2="0" y2="${TY - 4}"/></g>
                <path class="fn-route" d="" fill="none" stroke="none"/>
                <g class="fn-mover" style="display:none"><circle r="8" class="mv-dot"/></g>
              </svg>
            </div>
            <div class="fn-panel"><div class="fn-plabel">saída</div><div class="fn-out"></div></div>
            <div class="fn-msg"></div>
          </div>
        </div>
      </div>`;
      const wrap = root.querySelector('.fn-wrap');
      const codeLines = root.querySelectorAll('.fn-line');
      const callBox = root.querySelector('.fn-callbox');
      const layer = root.querySelector('.fn-layer');
      const ptr = root.querySelector('.cur-ptr');
      const route = root.querySelector('.fn-route');
      const mover = root.querySelector('.fn-mover');
      const outBox = root.querySelector('.fn-out');
      const msg = root.querySelector('.fn-msg');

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

      function drawChain(st, animate) {
        const hi = st.hi;
        let s = `<text class="none${hi && hi.t === -1 ? ' hit' : ''}" x="${NONE_X}" y="${AY}">None</text>`;
        if (hi && hi.t === -1) s += `<text class="none-err" x="${NONE_X}" y="${AY - 24}">Erro</text>`;
        st.tables.forEach((t, i) => {
          const skip = t.parent >= 0 && t.parent !== i - 1;
          s += `<path class="parent-arrow${skip ? ' skip' : ''}" d="${parentPath(i, t.parent)}"/>`;
        });
        st.tables.forEach((t, i) => {
          const x = TX(i);
          const h = HEAD + Math.max(1, t.rows.length) * ROWH;
          let cls = 'tbl';
          if (hi && hi.t === i && hi.mode === 'search') cls += ' search';
          if (hi && hi.t === i && hi.mode === 'miss') cls += ' miss';
          if (animate && st.newTable && i === st.tables.length - 1) cls += ' entering';
          s += `<g class="${cls}" data-t="${i}">
            <rect class="tb-frame" x="${x}" y="${TY}" width="${TW}" height="${h}"/>
            <text class="tb-title" x="${x + TW / 2}" y="${TY + 22}">Symbol Table #${t.id}</text>
            <line class="tb-sep" x1="${x}" y1="${TY + HEAD}" x2="${x + TW}" y2="${TY + HEAD}"/>
            <line class="tb-sep" x1="${x + STRIP}" y1="${TY + HEAD}" x2="${x + STRIP}" y2="${TY + h}"/>
            <line class="tb-sep" x1="${x + STRIP + NAME_W}" y1="${TY + HEAD}" x2="${x + STRIP + NAME_W}" y2="${TY + h}"/>
            <text class="tb-parent" transform="translate(${x + STRIP / 2} ${TY + HEAD + (h - HEAD) / 2}) rotate(-90)">Parent</text>
            ${t.tag ? `<text class="tb-tag" x="${x + TW / 2}" y="${TY + h + 16}">${esc(t.tag)}</text>` : ''}`;
          t.rows.forEach((r, k) => {
            const y = TY + HEAD + ROWH * (k + .5);
            const mode = hi && hi.t === i && hi.name === r.name && (hi.mode === 'found' || hi.mode === 'write') ? hi.mode : '';
            s += `<rect class="tb-row ${mode}" x="${x + STRIP + 2}" y="${y - ROWH / 2 + 2}" width="${TW - STRIP - 4}" height="${ROWH - 4}"/>
              <text class="tb-name" x="${x + STRIP + NAME_W / 2}" y="${y}">${esc(r.name)}</text>
              <text class="tb-val${r.func ? ' func' : ''}" x="${x + STRIP + NAME_W + 8}" y="${y}">${r.func ? esc(r.value) : `value: ${esc(r.value)}`}</text>`;
          });
          s += '</g>';
        });
        layer.innerHTML = s;
        ptr.style.transform = `translate(${TX(st.tables.length - 1) + TW / 2}px, 0px)`;
      }

      function drawCall(st) {
        const c = st.call;
        if (!c) { callBox.innerHTML = '<div class="fn-none">(nenhuma chamada ainda)</div>'; return; }
        const icon = { '': '○', doing: '▶', done: '✓', fail: '✗' };
        callBox.innerHTML = `<div class="fn-call${c.finished && !st.err ? ' finished' : ''}">
          <div class="fn-call-head"><b>${esc(c.name)}(${esc(c.argText)})</b>${c.depth > 1 ? ` · chamada aninhada (nível ${c.depth})` : ''}</div>
          ${c.items.map(it => `<div class="fn-item ${it.st}"><span class="ic">${icon[it.st]}</span><span>${esc(it.text)}</span></div>`).join('')}
        </div>`;
      }

      function paint(st, animate) {
        codeLines.forEach(el => {
          const l = Number(el.dataset.l);
          el.classList.toggle('cur', l === st.line);
          el.classList.toggle('fdec', !!st.fdec && l >= st.fdec[0] && l <= st.fdec[1]);
        });
        drawChain(st, animate);
        drawCall(st);
        outBox.innerHTML = st.out.length
          ? st.out.map((o, i) => `<span class="fn-o${o.err ? ' err' : ''}${st.outNew && i === st.out.length - 1 ? ' new' : ''}"><small>(${i + 1})</small>${esc(o.text)}</span>`).join('')
          : '<span class="fn-none">(nada ainda)</span>';
        msg.textContent = st.msg;
        msg.classList.toggle('err', !!st.err);
      }

      // Bolinha vermelha seguindo a seta Parent da tabela "from"
      function followParent(prevSt, from, done) {
        route.setAttribute('d', parentPath(from, prevSt.tables[from].parent));
        const len = route.getTotalLength();
        mover.style.display = '';
        const dur = Math.min(800, delay * 0.55);
        const t0 = performance.now();
        const frame = now => {
          const t = Math.min(1, (now - t0) / dur);
          const p = route.getPointAtLength(t * len);
          mover.setAttribute('transform', `translate(${p.x} ${p.y})`);
          if (t < 1) raf = requestAnimationFrame(frame);
          else { mover.style.display = 'none'; done(); }
        };
        raf = requestAnimationFrame(frame);
      }

      function render(n, animate) {
        clearTimeout(timer);
        cancelAnimationFrame(raf);
        mover.style.display = 'none';
        const st = steps[n], prev = steps[n - 1];
        if (animate && prev && st.anim) {
          paint(prev, false);
          if (st.anim.kind === 'parent' && prev.tables[st.anim.from]) {
            followParent(prev, st.anim.from, () => paint(st, true));
            return;
          }
          if (st.anim.kind === 'exit') {
            const g = layer.querySelector(`.tbl[data-t="${st.anim.t}"]`);
            if (g) g.classList.add('leaving');
            timer = setTimeout(() => paint(st, true), Math.min(550, delay * 0.45));
            return;
          }
        }
        paint(st, animate);
      }

      return { count: steps.length, render };
    }

    AnimPlayer.attach(root, { build, delay });
  }

  const init = () => document.querySelectorAll('.func').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
