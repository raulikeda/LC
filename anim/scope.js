(() => {
  // ---------- Estilo ----------
  if (!document.getElementById('sc-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="sc-style">
      .sc-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .sc-main { display: grid; grid-template-columns: 360px 760px; gap: 20px; align-items: start; }
      .sc-panel { border: 2px solid #ccc; border-radius: 10px; padding: 8px 12px; box-sizing: border-box; }
      .sc-plabel { font: italic 16px sans-serif; color: #888; margin-bottom: 4px; }
      .sc-right { display: flex; flex-direction: column; gap: 10px; }
      /* Código */
      .sc-line {
        font: 17px/25px ui-monospace, monospace; white-space: pre; padding: 0 6px;
        border-left: 4px solid transparent; border-radius: 3px; transition: background .25s;
      }
      .sc-line.cur { background: #fdebd0; border-left-color: #e67e22; }
      .sc-line .ln { display: inline-block; width: 22px; color: #bbb; font-size: 13px; }
      .sc-line .kw { color: #c0392b; }
      .sc-line .fn { color: #b9770e; }
      .sc-line .nu { color: #2e86c1; }
      .sc-line .cm { color: #999; }
      /* Cadeia de Symbol Tables */
      .sc-chain { border: 2px solid #ccc; border-radius: 10px; }
      .sc-chain svg { display: block; width: 756px; height: 260px; }
      .sc-chain .tb-frame { fill: #fff; stroke: #333; stroke-width: 2; transition: stroke .3s, fill .3s; }
      .sc-chain .tb-title { font: 17px sans-serif; text-anchor: middle; fill: #333; }
      .sc-chain .tb-sep { stroke: #333; stroke-width: 1.5; }
      .sc-chain .tb-parent { font: 12px sans-serif; fill: #555; text-anchor: middle; dominant-baseline: central; }
      .sc-chain .tb-name { font: bold 18px ui-monospace, monospace; fill: #16a085; text-anchor: middle; dominant-baseline: central; }
      .sc-chain .tb-val { font: 16px sans-serif; fill: #333; dominant-baseline: central; }
      .sc-chain .tb-row { fill: transparent; }
      .sc-chain .tb-row.found { fill: #d1f2eb; }
      .sc-chain .tb-row.write { fill: #fdebd0; }
      .sc-chain .tbl.search .tb-frame { stroke: #e67e22; stroke-width: 4; }
      .sc-chain .tbl.miss { opacity: .45; }
      .sc-chain .tbl { transition: opacity .3s; }
      .sc-chain .tbl.leaving { opacity: 0; transform: translateY(20px); transition: opacity .5s, transform .5s; }
      .sc-chain .tbl.entering { animation: sc-in .5s ease-out; }
      @keyframes sc-in { from { opacity: 0; transform: translateY(-20px); } to { opacity: 1; transform: none; } }
      .sc-chain .parent-arrow { stroke: #333; stroke-width: 2; marker-end: url(#sc-arrow); }
      .sc-chain .none { font: 16px sans-serif; fill: #333; text-anchor: middle; dominant-baseline: central; }
      .sc-chain .none.hit { fill: #c0392b; font-weight: bold; }
      .sc-chain .none-err { font: bold 15px sans-serif; fill: #c0392b; text-anchor: middle; }
      .sc-chain .cur-ptr { transition: transform .45s ease-in-out; }
      .sc-chain .cur-ptr text { font: italic bold 16px sans-serif; fill: #e67e22; text-anchor: middle; }
      .sc-chain .cur-ptr line { stroke: #e67e22; stroke-width: 2.5; marker-end: url(#sc-arrow-o); }
      .sc-chain .mv-dot { fill: #e74c3c; stroke: #fff; stroke-width: 2; }
      /* Saída */
      .sc-out { display: flex; gap: 8px; flex-wrap: wrap; min-height: 34px; align-items: center; }
      .sc-o {
        font: bold 17px ui-monospace, monospace; border: 2px solid #ccc; border-radius: 8px; padding: 2px 10px;
        transition: all .3s;
      }
      .sc-o small { color: #999; font-weight: normal; margin-right: 6px; }
      .sc-o.err { color: #c0392b; border-color: #e6b0aa; }
      .sc-o.new { border-color: #e67e22; background: #fdebd0; }
      .sc-empty { font: italic 14px sans-serif; color: #bbb; }
      .sc-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .sc-msg.err { color: #c0392b; font-weight: bold; }
    </style>`);
  }

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // Realce simples de sintaxe para o painel de código
  function highlight(line) {
    let s = esc(line), com = '';
    const ci = s.indexOf('//');
    if (ci >= 0) { com = s.slice(ci); s = s.slice(0, ci); }
    s = s.replace(/\b(var|int|if|else|while)\b/g, '<span class="kw">$1</span>')
         .replace(/\b(print)\b/g, '<span class="fn">$1</span>')
         .replace(/\b(\d+)\b/g, '<span class="nu">$1</span>');
    return s + (com ? `<span class="cm">${com}</span>` : '');
  }

  // ---------- Interpretador linha a linha, gravando cada passo ----------
  // Cada escopo é uma Symbol Table; tables[0] é a global e o último elemento é o current.
  function run(lines) {
    const steps = [], tables = [{ id: 1, rows: [] }], out = [], blocks = [];
    let nextId = 2, line = -1;
    const ERR = {};
    const snap = (msg, extra = {}) => steps.push({
      line, tables: tables.map(t => ({ id: t.id, rows: t.rows.map(r => ({ ...r })) })),
      out: out.map(o => ({ ...o })), msg, hi: null, anim: null, newTable: false, outNew: false, err: false, ...extra,
    });

    // Busca: parte do current e segue os Parents até achar (ou chegar em None)
    function lookup(name) {
      const top = tables.length - 1;
      for (let t = top; t >= 0; t--) {
        snap(t === top
          ? `procura ${name} na Symbol Table #${tables[t].id} (current)`
          : `segue o Parent → procura ${name} na Symbol Table #${tables[t].id}`,
          { hi: { t, name, mode: 'search' }, anim: t === top ? null : { kind: 'parent', from: t + 1 } });
        const row = tables[t].rows.find(r => r.name === name);
        if (row) {
          snap(`encontrou ${name} na Symbol Table #${tables[t].id} → valor ${row.value}`, { hi: { t, name, mode: 'found' } });
          return { t, row };
        }
        snap(`${name} não está na Symbol Table #${tables[t].id}`, { hi: { t, name, mode: 'miss' } });
      }
      snap(`segue o Parent → chegou em None: ${name} não existe → Erro`,
        { hi: { t: -1, mode: 'none' }, anim: { kind: 'parent', from: 0 }, err: true });
      throw ERR;
    }

    // Expressões: números, variáveis (com busca), + - * /, comparações e parênteses
    function evalExpr(src) {
      const toks = src.match(/\d+|[A-Za-z_]\w*|==|!=|<=|>=|[-+*/()<>]/g) || [];
      let i = 0;
      const peek = () => toks[i];
      const atom = () => {
        const t = toks[i++];
        if (/^\d+$/.test(t)) return Number(t);
        if (/^[A-Za-z_]/.test(t)) return lookup(t).row.value;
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

    // Pares de chaves. A linha "} else {" fecha o then e abre o else.
    const code = lines.map(l => l.replace(/\/\/.*$/, '').trim());
    const isElse = c => /^\}\s*else\s*\{$/.test(c);
    const match = {}, open = [];
    code.forEach((c, i) => {
      if (c.startsWith('}')) match[open.pop()] = i;
      if (/\{$/.test(c)) open.push(i);
    });
    // Linha logo depois do if inteiro (pulando o else, se houver)
    const afterIf = i => { let t = match[i]; if (isElse(code[t])) t = match[t]; return t + 1; };
    const enter = why => {
      tables.push({ id: nextId++, rows: [] });
      const t = tables.length - 1;
      snap(`${why} → cria Symbol Table #${tables[t].id} com Parent → #${tables[t - 1].id}`, { newTable: true });
    };
    const leave = what => {
      const t = tables.length - 1;
      const gone = tables[t].id;
      tables.pop();
      snap(`${what}: descarta a Symbol Table #${gone}; current volta para #${tables[t - 1].id}`, { anim: { kind: 'exit', t } });
    };

    snap('Início: existe só a Symbol Table #1 (escopo global), com Parent → None');
    let pc = 0, guard = 0;
    while (pc < code.length && guard++ < 500) {
      const c = code[pc];
      line = pc;
      if (!c) { pc++; continue; }
      let m;
      try {
        if ((m = c.match(/^var\s+(\w+)\s+int(?:\s*=\s*(.+))?$/))) {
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
            snap(`${m[1]} ${m[2]} é falso → pula o bloco (nenhuma tabela é criada)`);
            pc = m[1] === 'if' ? afterIf(pc) : match[pc] + 1;
          }
        } else if (isElse(c)) {
          // Só chega aqui quem executou o then: sai do escopo do then e pula o else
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
          leave(`} → fim do ${b && b.kind === 'else' ? 'else' : b && b.kind === 'while' ? 'corpo do while' : 'escopo'}`);
          pc = b && b.kind === 'while' ? b.open : pc + 1;
        } else if ((m = c.match(/^(\w+)\s*=\s*(.+)$/))) {
          const v = evalExpr(m[2]);
          const f = lookup(m[1]);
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
          snap('print não executa: a variável não existe → Erro', { outNew: true, err: true });
        }
        pc = /^if\b/.test(c) ? afterIf(pc) : /^while\b/.test(c) ? match[pc] + 1 : pc + 1;
      }
    }
    line = -1;
    snap('fim do programa');
    return steps;
  }

  // ---------- Geometria da cadeia ----------
  const TW = 190, TY = 70, HEAD = 34, ROWH = 34, STRIP = 26, NAME_W = 64;
  const AY = TY + HEAD + ROWH / 2;          // altura das setas Parent
  const TX = i => 100 + i * 230;             // x de cada tabela (a #1 é a primeira)
  const NONE_X = 40;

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
      const VW = Math.max(756, TX(maxT - 1) + TW + 20); // muitas tabelas: o desenho encolhe

      root.innerHTML = `<div class="sc-wrap">
        <div class="sc-main">
          <div class="sc-panel"><div class="sc-plabel">código</div>
            ${lines.map((l, i) => `<div class="sc-line" data-l="${i}"><span class="ln">${i + 1}</span>${highlight(l) || ' '}</div>`).join('')}
          </div>
          <div class="sc-right">
            <div class="sc-chain">
              <svg viewBox="0 0 ${VW} 260">
                <defs>
                  <marker id="sc-arrow" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                    <path d="M0,0 L10,5 L0,10 z" fill="#333"/>
                  </marker>
                  <marker id="sc-arrow-o" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                    <path d="M0,0 L10,5 L0,10 z" fill="#e67e22"/>
                  </marker>
                </defs>
                <g class="sc-layer"></g>
                <g class="cur-ptr"><text x="0" y="24">current</text><line x1="0" y1="32" x2="0" y2="${TY - 4}"/></g>
                <g class="sc-mover" style="display:none"><circle r="8" class="mv-dot"/></g>
              </svg>
            </div>
            <div class="sc-panel"><div class="sc-plabel">saída</div><div class="sc-out"></div></div>
          </div>
        </div>
        <div class="sc-msg"></div>
      </div>`;
      const wrap = root.querySelector('.sc-wrap');
      const codeLines = root.querySelectorAll('.sc-line');
      const layer = root.querySelector('.sc-layer');
      const ptr = root.querySelector('.cur-ptr');
      const mover = root.querySelector('.sc-mover');
      const outBox = root.querySelector('.sc-out');
      const msg = root.querySelector('.sc-msg');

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

      // Desenha as tabelas, as setas Parent e o None
      function drawChain(st, animate) {
        const hi = st.hi;
        let s = `<text class="none${hi && hi.t === -1 ? ' hit' : ''}" x="${NONE_X}" y="${AY}">None</text>`;
        if (hi && hi.t === -1) s += `<text class="none-err" x="${NONE_X}" y="${AY - 24}">Erro</text>`;
        st.tables.forEach((t, i) => {
          const x = TX(i);
          const rows = Math.max(1, t.rows.length);
          const h = HEAD + rows * ROWH;
          const endX = i > 0 ? TX(i - 1) + TW + 2 : NONE_X + 26;
          let cls = 'tbl';
          if (hi && hi.t === i && hi.mode === 'search') cls += ' search';
          if (hi && hi.t === i && hi.mode === 'miss') cls += ' miss';
          if (animate && st.newTable && i === st.tables.length - 1) cls += ' entering';
          s += `<line class="parent-arrow" x1="${x + 6}" y1="${AY}" x2="${endX}" y2="${AY}"/>`;
          s += `<g class="${cls}" data-t="${i}">
            <rect class="tb-frame" x="${x}" y="${TY}" width="${TW}" height="${h}"/>
            <text class="tb-title" x="${x + TW / 2}" y="${TY + 23}">Symbol Table #${t.id}</text>
            <line class="tb-sep" x1="${x}" y1="${TY + HEAD}" x2="${x + TW}" y2="${TY + HEAD}"/>
            <line class="tb-sep" x1="${x + STRIP}" y1="${TY + HEAD}" x2="${x + STRIP}" y2="${TY + h}"/>
            <line class="tb-sep" x1="${x + STRIP + NAME_W}" y1="${TY + HEAD}" x2="${x + STRIP + NAME_W}" y2="${TY + h}"/>
            <text class="tb-parent" transform="translate(${x + STRIP / 2} ${TY + HEAD + (h - HEAD) / 2}) rotate(-90)">Parent</text>`;
          t.rows.forEach((r, k) => {
            const y = TY + HEAD + ROWH * (k + .5);
            const mode = hi && hi.t === i && hi.name === r.name && (hi.mode === 'found' || hi.mode === 'write') ? hi.mode : '';
            s += `<rect class="tb-row ${mode}" x="${x + STRIP + 2}" y="${y - ROWH / 2 + 2}" width="${TW - STRIP - 4}" height="${ROWH - 4}"/>
              <text class="tb-name" x="${x + STRIP + NAME_W / 2}" y="${y}">${esc(r.name)}</text>
              <text class="tb-val" x="${x + STRIP + NAME_W + 10}" y="${y}">value: ${esc(r.value)}</text>`;
          });
          s += '</g>';
        });
        layer.innerHTML = s;
        const top = st.tables.length - 1;
        ptr.style.transform = `translate(${TX(top) + TW / 2}px, 0px)`;
      }

      function paint(st, animate) {
        codeLines.forEach(el => el.classList.toggle('cur', Number(el.dataset.l) === st.line));
        drawChain(st, animate);
        outBox.innerHTML = st.out.length
          ? st.out.map((o, i) => `<span class="sc-o${o.err ? ' err' : ''}${st.outNew && i === st.out.length - 1 ? ' new' : ''}"><small>(${i + 1})</small>${esc(o.text)}</span>`).join('')
          : '<span class="sc-empty">(nada ainda)</span>';
        msg.textContent = st.msg;
        msg.classList.toggle('err', !!st.err);
      }

      // Bolinha vermelha seguindo a seta Parent (da tabela "from" até a anterior ou None)
      function followParent(from, done) {
        const a = { x: TX(from) + 6, y: AY };
        const b = { x: from > 0 ? TX(from - 1) + TW : NONE_X + 22, y: AY };
        mover.style.display = '';
        const dur = Math.min(700, delay * 0.5);
        const t0 = performance.now();
        const frame = now => {
          const t = Math.min(1, (now - t0) / dur);
          mover.setAttribute('transform', `translate(${a.x + (b.x - a.x) * t} ${a.y})`);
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
          if (st.anim.kind === 'parent') {
            followParent(st.anim.from, () => paint(st, true));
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

  const init = () => document.querySelectorAll('.scope').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
