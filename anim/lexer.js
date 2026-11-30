(() => {
  // ---------- Estilo (mesma identidade visual do calc) ----------
  if (!document.getElementById('lx-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="lx-style">
      .lx-wrap { display: flex; flex-direction: column; align-items: center; gap: 18px; margin-top: 60px; }
      .lx-row { position: relative; display: flex; gap: 8px; }
      .lx-gap { width: 12px; }
      .lx-ch {
        width: 48px; height: 60px; border: 3px solid #ccc; border-radius: 8px; box-sizing: border-box;
        display: flex; align-items: center; justify-content: center;
        font: 36px ui-monospace, monospace; transition: all .3s;
      }
      .lx-ch.done { opacity: .3; }
      .lx-ch.cur  { border-color: #e67e22; background: #fdebd0; transform: translateY(-6px); opacity: 1; }
      .lx-pos {
        position: absolute; top: -60px; transform: translateX(-50%);
        text-align: center; white-space: nowrap; pointer-events: none;
        font: italic bold 16px sans-serif; color: #e67e22; line-height: 1.1;
        transition: left .3s ease-in-out;
      }
      .lx-pos span { display: block; font-size: 22px; font-style: normal; }
      .lx-msg { font-size: 24px; color: #555; min-height: 34px; text-align: center; }
      .lx-msg.err { color: #c0392b; font-weight: bold; }
      .lx-toks {
        display: flex; gap: 10px; flex-wrap: wrap; justify-content: center;
        min-height: 72px; align-items: center; padding-top: 26px;
      }
      .lx-tok {
        position: relative;
        width: 96px; height: 56px; box-sizing: border-box; border-radius: 8px; color: #fff;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        font: bold 18px ui-monospace, monospace; transition: all .3s;
      }
      .lx-tok small { font-size: 14px; font-weight: normal; opacity: .85; }
      .lx-tok.num { background: #2e86c1; }
      .lx-tok.op  { background: #d35400; }
      .lx-tok.eof { background: #7f8c8d; }
      .lx-tok.err { background: #c0392b; box-shadow: 0 0 0 4px #f1948a; }
      .lx-tok.next { transform: translateY(-6px); box-shadow: 0 0 0 4px #f5b041; }
      .lx-tok.next::before {
        content: 'next'; position: absolute; top: -30px; left: 0; right: 0; text-align: center;
        font: italic bold 16px sans-serif; color: #e67e22;
      }
      .lx-tok.enter { opacity: 0; transform: translateY(20px) scale(.8); }
    </style>`);
  }

  // Geometria da expressão (deve bater com o CSS acima)
  const BOX = 48;              // largura da caixinha (.lx-ch)
  const GAP = 8;               // espaço entre itens (gap do .lx-row)
  const SPACE = 12;            // largura do vão de espaço (.lx-gap)
  const STEP = BOX + GAP;      // avanço de uma caixinha
  const SPACER = SPACE + GAP;  // avanço extra de um vão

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

  // ---------- Lexer (para no primeiro erro; s..e = índices em chars) ----------
  const OPS = { '+': 'PLUS', '-': 'MINUS', '*': 'STAR', '/': 'SLASH', '(': 'LPAREN', ')': 'RPAREN' };

  function lex(chars) {
    const steps = [];
    let i = 0;
    while (i < chars.length) {
      const c = chars[i].c;
      if (/\d/.test(c)) {
        // Um número termina num não-dígito ou num espaço
        let j = i + 1;
        while (j < chars.length && /\d/.test(chars[j].c) && !chars[j].gap) j++;
        const v = chars.slice(i, j).map(x => x.c).join('');
        steps.push({ s: i, e: j, type: 'INT', cat: 'num', val: v, msg: `"${v}" é número → INT` });
        i = j;
      } else if (OPS[c]) {
        steps.push({ s: i, e: i + 1, type: OPS[c], cat: 'op', val: c, msg: `"${c}" é operador → ${OPS[c]}` });
        i++;
      } else {
        steps.push({ s: i, e: i + 1, type: 'ERRO', cat: 'err', val: c, msg: `"${c}" não reconhecido! Análise interrompida.` });
        return steps;
      }
    }
    steps.push({ s: chars.length, e: chars.length, type: 'EOF', cat: 'eof', val: '', msg: 'fim da entrada → EOF' });
    return steps;
  }

  // ---------- Animação ----------
  function setup(root) {
    // Monta a animação para uma expressão (chamado pelo player a cada nova entrada)
    function build(expr) {
      const chars = scan(expr);
      const steps = lex(chars);

      // Posição x (borda esquerda) de cada caixinha, contando os vãos;
      // o último item é uma posição virtual logo depois do fim (usada no EOF)
      const xs = [];
      let x = 0;
      chars.forEach(ch => { if (ch.gap) x += SPACER; xs.push(x); x += STEP; });
      xs.push(x);

      root.innerHTML = `<div class="lx-wrap">
        <div class="lx-row">
          ${chars.map(ch => `${ch.gap ? '<div class="lx-gap"></div>' : ''}<div class="lx-ch">${ch.c}</div>`).join('')}
          <div class="lx-pos">position<span>↓</span></div>
        </div>
        <div class="lx-msg"></div>
        <div class="lx-toks"></div>
      </div>`;
      const chs = root.querySelectorAll('.lx-ch');
      const pos = root.querySelector('.lx-pos');
      const msg = root.querySelector('.lx-msg');
      const toks = root.querySelector('.lx-toks');

      // Estado n = quantos tokens já foram reconhecidos
      function render(n, animate) {
        const cur = steps[n - 1];
        // Expressão: caracteres do token atual acesos, anteriores já lidos
        chs.forEach((el, k) => {
          el.classList.toggle('cur', !!cur && k >= cur.s && k < cur.e);
          el.classList.toggle('done', !!cur && k < cur.s);
        });
        // Marcador "position": centralizado sobre o trecho lido
        // (no início fica na posição 0; no EOF, logo depois do último caractere)
        const s = cur ? cur.s : 0, e = cur ? cur.e : 0;
        const center = e > s ? (xs[s] + xs[e - 1] + BOX) / 2 : xs[s] + BOX / 2;
        pos.style.left = `${center}px`;
        // Mensagem
        msg.textContent = cur ? cur.msg : 'Início: next receberá o primeiro token a partir de position';
        msg.classList.toggle('err', !!cur && cur.cat === 'err');
        // Tokens: o último criado é o next (exceto se for erro)
        const shown = steps.slice(0, n);
        toks.innerHTML = shown.map((st, k) => {
          const newest = k === shown.length - 1;
          const isNext = newest && st.cat !== 'err';
          return `<div class="lx-tok ${st.cat}${isNext ? ' next' : ''}${animate && newest ? ' enter' : ''}">${st.type}<small>${st.val || '&nbsp;'}</small></div>`;
        }).join('');
        const el = toks.querySelector('.enter');
        if (el) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter')));
      }

      return { count: steps.length + 1, render };
    }

    AnimPlayer.attach(root, { build, delay: Number(root.dataset.delay) || 1100 });
  }

  const init = () => document.querySelectorAll('.lexer').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
