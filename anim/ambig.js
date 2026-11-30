(() => {
  // ---------- Estilo ----------
  if (!document.getElementById('am-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="am-style">
      .am-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .am-main { display: grid; grid-template-columns: 240px 440px 440px; gap: 10px; align-items: start; }
      .am-panel { border: 2px solid #ccc; border-radius: 10px; padding: 8px 10px; box-sizing: border-box; transition: border-color .3s; }
      .am-panel.active { border-color: #e67e22; }
      .am-plabel { font: italic 16px sans-serif; color: #888; margin-bottom: 4px; }
      /* Gramática */
      .am-g { font: 21px/36px 'Times New Roman', serif; white-space: nowrap; }
      .am-g .nt { font-style: italic; }
      .am-g .alt { padding: 0 4px; border-radius: 5px; transition: background .25s; }
      .am-g .alt.on { background: #fdebd0; box-shadow: 0 0 0 2px #e67e22; }
      .am-g .bar { color: #aaa; margin: 0 2px; }
      .am-input { margin-top: 10px; font: 15px sans-serif; color: #555; }
      .am-input b { font: bold 20px 'Times New Roman', serif; color: #333; }
      /* Forma sentencial */
      .am-form { font: 24px/34px 'Times New Roman', serif; min-height: 34px; text-align: center; }
      .am-form .nt { font-style: italic; }
      .am-form .s { padding: 0 2px; border-radius: 4px; }
      .am-form .next { color: #e67e22; font-weight: bold; }
      .am-form .fresh { text-decoration: underline; text-decoration-color: #27ae60; text-decoration-thickness: 2px; }
      .am-hist {
        font: 13px/18px 'Times New Roman', serif; color: #666; height: 38px; overflow: hidden;
        border-top: 1px solid #eee; margin-top: 4px; padding-top: 2px;
      }
      .am-hist .last { color: #333; font-weight: bold; }
      /* Árvore */
      .am-svg { display: block; width: 416px; height: 300px; }
      .am-svg line { stroke: #7f9cd1; stroke-width: 2; }
      .am-svg .nd rect { stroke-width: 2; }
      .am-svg .nd.ntm rect { fill: #4472c4; stroke: #2f5597; }
      .am-svg .nd.tm rect { fill: #dae3f3; stroke: #4472c4; }
      .am-svg .nd text { font: 16px 'Segoe UI', sans-serif; text-anchor: middle; dominant-baseline: central; }
      .am-svg .nd.ntm text { fill: #fff; font-style: italic; }
      .am-svg .nd.tm text { fill: #1f3864; font-weight: bold; }
      .am-svg .nd.next rect { stroke: #e67e22; stroke-width: 4; stroke-dasharray: 5 3; }
      .am-svg .nd.just rect { stroke: #e67e22; stroke-width: 4; }
      .am-svg .nd.diverge rect { stroke: #c0392b; stroke-width: 5; }
      .am-svg .nd.pop { animation: am-pop .45s ease-out; transform-box: fill-box; transform-origin: center top; }
      @keyframes am-pop { from { opacity: 0; transform: translateY(-14px) scale(.6); } to { opacity: 1; transform: none; } }
      .am-svg .val { font: bold 15px sans-serif; fill: #27ae60; text-anchor: middle; }
      .am-empty { font: italic 15px sans-serif; color: #bbb; text-align: center; padding-top: 120px; height: 300px; box-sizing: border-box; }
      .am-msg { font-size: 23px; color: #555; min-height: 34px; text-align: center; max-width: 1140px; }
      .am-msg.amb { color: #c0392b; font-weight: bold; }
    </style>`);
  }

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // ---------- Gramática ----------
  const P = {
    E: [['T'], ['E', '+', 'E'], ['E', '-', 'E']],
    T: [['F'], ['T', '*', 'T'], ['T', '/', 'T']],
    F: [['-', 'F'], ['+', 'F'], ['(', 'E', ')'], ['n']],
  };
  const isNT = s => s === 'E' || s === 'T' || s === 'F';
  const SHOW = { '-': '−', '*': '∗' };
  const pretty = s => SHOW[s] || s;
  const prodKey = (X, rhs) => `${X}→${rhs.join('')}`;
  const prodText = (X, rhs) => `${X} → ${rhs.map(pretty).join(' ')}`;

  // ---------- Tokens: n, números (tratados como n) e operadores ----------
  function tokenize(src) {
    const toks = [];
    let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/\d/.test(c)) {
        let j = i + 1;
        while (j < src.length && /\d/.test(src[j])) j++;
        toks.push({ sym: 'n', text: src.slice(i, j) }); // número conta como o terminal n
        i = j;
      } else if (c === 'n') {
        toks.push({ sym: 'n', text: 'n' });
        i++;
      } else if ('+-*/()'.includes(c)) {
        toks.push({ sym: c, text: c });
        i++;
      } else {
        throw new Error(`o símbolo "${c}" não está no alfabeto`);
      }
    }
    return toks;
  }

  // ---------- Todas as árvores (até 3 por trecho) via busca com memo ----------
  function allTrees(toks) {
    const memo = {};
    const LIMIT = 3;
    function parse(X, i, j) {
      const key = `${X},${i},${j}`;
      if (memo[key]) return memo[key];
      memo[key] = [];
      const res = [];
      for (const rhs of P[X]) {
        for (const kids of match(rhs, i, j)) {
          res.push({ sym: X, rhs, kids });
          if (res.length >= LIMIT) break;
        }
        if (res.length >= LIMIT) break;
      }
      memo[key] = res;
      return res;
    }
    function match(rhs, i, j) {
      if (!rhs.length) return i === j ? [[]] : [];
      const [first, ...rest] = rhs;
      const out = [];
      if (!isNT(first)) {
        if (i < j && toks[i].sym === first) {
          for (const r of match(rest, i + 1, j)) out.push([{ sym: first, text: toks[i].text, term: true }, ...r]);
        }
        return out;
      }
      for (let m = i + 1; m <= j - rest.length; m++) {
        const lefts = parse(first, i, m);
        if (!lefts.length) continue;
        const rights = match(rest, m, j);
        for (const Lt of lefts) for (const Rt of rights) {
          out.push([Lt, ...Rt]);
          if (out.length >= LIMIT) return out;
        }
      }
      return out;
    }
    return parse('E', 0, toks.length);
  }

  // ---------- Prepara uma árvore: nós, ordem da derivação mais à esquerda e layout ----------
  function prepare(tree) {
    const nodes = [], order = [];
    const walk = (t, parent, depth) => {
      const id = nodes.length;
      const n = { id, sym: t.sym, text: t.term ? t.text : t.sym, term: !!t.term, rhs: t.rhs, kids: [], parent, depth };
      nodes.push(n);
      if (!n.term) order.push(id); // pré-ordem dos não-terminais = derivação mais à esquerda
      (t.kids || []).forEach(k => n.kids.push(walk(k, id, depth + 1)));
      return id;
    };
    walk(tree, -1, 0);
    const pos = {};
    let slot = 0, maxD = 0;
    const place = id => {
      const n = nodes[id];
      maxD = Math.max(maxD, n.depth);
      if (!n.kids.length) { pos[id] = slot++; return; }
      n.kids.forEach(place);
      const xs = n.kids.map(k => pos[k]);
      pos[id] = (Math.min(...xs) + Math.max(...xs)) / 2;
    };
    place(0);
    return { nodes, order, pos, slots: slot, maxD };
  }
  // Forma sentencial depois de c expansões: folhas da árvore parcial
  function frontier(T, c) {
    const done = new Set(T.order.slice(0, c));
    const out = [];
    const dfs = id => { if (done.has(id)) T.nodes[id].kids.forEach(dfs); else out.push(id); };
    dfs(0);
    return out;
  }
  // Valor da árvore, se as folhas forem números
  function value(T, id = 0) {
    const n = T.nodes[id];
    if (n.term) return Number(n.text);
    const k = n.kids;
    if (n.rhs.length === 1) return value(T, k[0]);
    if (n.sym === 'F') return n.rhs[0] === '(' ? value(T, k[1]) : n.rhs[0] === '-' ? -value(T, k[1]) : value(T, k[1]);
    const a = value(T, k[0]), b = value(T, k[2]);
    return { '+': a + b, '-': a - b, '*': a * b, '/': Math.trunc(a / b) }[n.rhs[1]];
  }

  // ---------- Passos ----------
  function buildSteps(src) {
    const toks = tokenize(src);
    const trees = allTrees(toks).slice(0, 2).map(prepare);
    const str = toks.map(t => pretty(t.text)).join(' ');
    const steps = [];
    if (!trees.length) {
      steps.push({ cur: 0, c: [0, 0], prod: null, msg: `A cadeia ${str} não pode ser gerada por esta gramática`, bad: true });
      return { trees, steps, str };
    }
    const seq = T => T.order.map(id => prodKey(T.nodes[id].sym, T.nodes[id].rhs));
    let d = -1;
    if (trees[1]) {
      const a = seq(trees[0]), b = seq(trees[1]);
      d = a.findIndex((p, i) => p !== b[i]);
    }
    trees.forEach((T, t) => {
      steps.push({
        cur: t, c: [t ? trees[0].order.length : 0, 0], prod: null,
        msg: t ? `Derivação mais à esquerda nº 2 para a mesma cadeia: recomeça em E` : 'Derivação mais à esquerda nº 1: começa pelo símbolo inicial E',
      });
      T.order.forEach((id, i) => {
        const n = T.nodes[id];
        const c = t ? [trees[0].order.length, i + 1] : [i + 1, 0];
        let msg = `expande o ${n.sym} mais à esquerda com ${prodText(n.sym, n.rhs)}`;
        let diverge = false;
        if (t === 1 && i === d) {
          const o = trees[0].nodes[trees[0].order[d]];
          msg = `aqui a derivação 2 escolhe ${prodText(n.sym, n.rhs)} em vez de ${prodText(o.sym, o.rhs)} → as árvores passam a ser diferentes`;
          diverge = true;
        }
        steps.push({ cur: t, c, prod: prodKey(n.sym, n.rhs), msg, diverge });
      });
    });
    const full = [trees[0].order.length, trees[1] ? trees[1].order.length : 0];
    if (trees[1]) {
      const v = trees.map(T => value(T));
      const vals = v.every(Number.isFinite) ? ` A Árvore 1 vale ${v[0]} e a Árvore 2 vale ${v[1]}.` : '';
      steps.push({ cur: -1, c: full, prod: null, final: true, d, amb: true,
        msg: `Mesma cadeia ${str}, duas árvores diferentes → a gramática é AMBÍGUA!${vals}` });
    } else {
      steps.push({ cur: -1, c: full, prod: null, final: true,
        msg: `${str} tem uma única árvore nesta gramática: esta cadeia não mostra a ambiguidade` });
    }
    return { trees, steps, str };
  }

  // ---------- Animação ----------
  const SW = 416, SH = 300, BOX = 28;

  function setup(root) {
    const delay = Number(root.dataset.delay) || 1100;

    function build(src) {
      let data;
      try { data = buildSteps(src); }
      catch (e) { data = { trees: [], steps: [{ cur: 0, c: [0, 0], prod: null, msg: `Entrada inválida: ${e.message}`, bad: true }], str: src }; }
      const { trees, steps, str } = data;

      const alt = (X, rhs) => `<span class="alt" data-p="${prodKey(X, rhs)}">${rhs.map(s => isNT(s) ? `<span class="nt">${s}</span>` : pretty(s)).join(' ')}</span>`;
      const gHtml = Object.keys(P).map(X =>
        `<div><span class="nt">${X}</span> → ${P[X].map(r => alt(X, r)).join('<span class="bar">|</span>')}</div>`).join('');
      const panel = t => `<div class="am-panel" data-tree="${t}">
          <div class="am-plabel">Árvore ${t + 1}</div>
          <div class="am-form"></div>
          ${trees[t] ? `<svg class="am-svg" viewBox="0 0 ${SW} ${SH}"><g class="am-layer"></g></svg>` : `<div class="am-empty">${t === 1 && trees.length ? 'só existe uma árvore' : ''}</div>`}
          <div class="am-hist"></div>
        </div>`;

      root.innerHTML = `<div class="am-wrap">
        <div class="am-main">
          <div class="am-panel">
            <div class="am-plabel">gramática</div>
            <div class="am-g">${gHtml}</div>
            <div class="am-input">cadeia: <b>${esc(str)}</b></div>
          </div>
          ${panel(0)}${panel(1)}
        </div>
        <div class="am-msg"></div>
      </div>`;
      const wrap = root.querySelector('.am-wrap');
      const alts = root.querySelectorAll('.am-g .alt');
      const panels = [0, 1].map(t => root.querySelector(`[data-tree="${t}"]`));
      const msg = root.querySelector('.am-msg');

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

      // Coordenadas finais de cada nó (a árvore cresce sem se reorganizar)
      const coords = trees.map(T => {
        const DX = T.slots > 1 ? Math.min(64, (SW - 50) / (T.slots - 1)) : 0;
        const DY = T.maxD ? Math.min(58, (SH - 50) / T.maxD) : 0;
        const x0 = (SW - (T.slots - 1) * DX) / 2;
        return T.nodes.map(n => ({ x: x0 + T.pos[n.id] * DX, y: 24 + n.depth * DY }));
      });

      function drawTree(t, st, animate) {
        const T = trees[t], C = coords[t], c = st.c[t];
        const layer = panels[t].querySelector('.am-layer');
        const done = new Set(T.order.slice(0, c));
        const visible = new Set([0]);
        T.order.slice(0, c).forEach(id => T.nodes[id].kids.forEach(k => visible.add(k)));
        const last = c ? T.order[c - 1] : -1;
        const next = st.final ? -1 : T.order[c];
        const active = st.cur === t;
        let edges = '', boxes = '';
        T.nodes.forEach(n => {
          if (!visible.has(n.id) || n.parent < 0) return;
          const a = C[n.parent], b = C[n.id];
          edges += `<line x1="${a.x}" y1="${a.y + BOX / 2}" x2="${b.x}" y2="${b.y - BOX / 2}"/>`;
        });
        T.nodes.forEach(n => {
          if (!visible.has(n.id)) return;
          const p = C[n.id];
          let cls = `nd ${n.term ? 'tm' : 'ntm'}`;
          if (active && n.id === next) cls += ' next';
          if (active && n.id === last) cls += ' just';
          if (st.final && st.d >= 0 && n.id === T.order[st.d]) cls += ' diverge';
          if (animate && active && n.parent === last && last >= 0) cls += ' pop';
          const w = Math.max(BOX, 12 + n.text.length * 10);
          boxes += `<g transform="translate(${p.x} ${p.y})"><g class="${cls}"><rect x="${-w / 2}" y="${-BOX / 2}" width="${w}" height="${BOX}" rx="3"/><text>${esc(pretty(n.text))}</text></g></g>`;
        });
        if (st.final && st.amb) {
          const v = value(T);
          if (Number.isFinite(v)) boxes += `<text class="val" x="${C[0].x}" y="${C[0].y - 20}">= ${v}</text>`;
        }
        layer.innerHTML = edges + boxes;
      }

      function drawForm(t, st) {
        const T = trees[t], c = st.c[t];
        const formEl = panels[t].querySelector('.am-form');
        const histEl = panels[t].querySelector('.am-hist');
        const started = st.cur === t || st.final || (t === 0 && st.cur === 1);
        if (!started) { formEl.innerHTML = ''; histEl.innerHTML = ''; return; }
        const f = frontier(T, c);
        const last = c ? T.order[c - 1] : -1;
        const next = st.final ? -1 : T.order[c];
        formEl.innerHTML = f.map(id => {
          const n = T.nodes[id];
          let cls = 's';
          if (!n.term) cls += ' nt';
          if (st.cur === t && id === next) cls += ' next';
          if (st.cur === t && last >= 0 && n.parent === last) cls += ' fresh';
          return `<span class="${cls}">${esc(pretty(n.text))}</span>`;
        }).join(' ');
        const forms = [];
        for (let i = 0; i <= c; i++) forms.push(frontier(T, i).map(id => pretty(T.nodes[id].text)).join(''));
        histEl.innerHTML = forms.map((s, i) => i === forms.length - 1 ? `<span class="last">${esc(s)}</span>` : esc(s)).join(' ⇒ ');
        histEl.scrollTop = histEl.scrollHeight;
      }

      function render(n, animate) {
        const st = steps[n];
        alts.forEach(el => el.classList.toggle('on', el.dataset.p === st.prod));
        [0, 1].forEach(t => {
          panels[t].classList.toggle('active', st.cur === t);
          if (!trees[t]) return;
          drawTree(t, st, animate);
          drawForm(t, st);
        });
        msg.textContent = st.msg;
        msg.classList.toggle('amb', !!st.amb || !!st.diverge || !!st.bad);
      }

      // Esconde a Árvore 2 até a vez dela
      const baseRender = render;
      const renderWithHide = (n, animate) => {
        const st = steps[n];
        if (trees[1]) {
          const svg2 = panels[1].querySelector('.am-svg');
          svg2.style.visibility = st.cur === 1 || st.final ? 'visible' : 'hidden';
        }
        baseRender(n, animate);
      };

      return { count: steps.length, render: renderWithHide };
    }

    AnimPlayer.attach(root, { build, delay });
  }

  const init = () => document.querySelectorAll('.ambig').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
