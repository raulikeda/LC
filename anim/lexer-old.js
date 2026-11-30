(() => {
  // ---------- Estilo (injetado na página) ----------
  if (!document.getElementById('lx-style')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="lx-style">
      .lx-src { display: flex; gap: 10px; justify-content: center; margin: 40px 0 16px; }
      .lx-ch {
        width: 60px; height: 76px; border: 3px solid #ccc; border-radius: 10px;
        display: flex; align-items: center; justify-content: center;
        font: 46px ui-monospace, monospace; transition: all .3s;
      }
      .lx-ch.done { opacity: .3; }
      .lx-ch.cur  { border-color: #e67e22; background: #fdebd0; transform: translateY(-8px); opacity: 1; }
      .lx-msg  { text-align: center; font-size: 26px; color: #555; min-height: 40px; }
      .lx-toks { display: flex; gap: 14px; justify-content: center; flex-wrap: wrap; min-height: 120px; margin-top: 24px; }
      .lx-tok {
        width: 130px; height: 80px; box-sizing: border-box;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        border-radius: 10px; color: #fff; font: bold 24px ui-monospace, monospace;
        transition: opacity .35s, transform .35s;
      }
      .lx-tok small { display: block; font-size: 18px; font-weight: normal; opacity: .85; }
      .lx-tok.enter { opacity: 0; transform: translateY(24px) scale(.8); }
      .lx-tok.num { background: #2e86c1; }
      .lx-tok.op  { background: #d35400; }
      .lx-tok.eof { background: #7f8c8d; }
      .lx-tok.err { background: #c0392b; }
      .lx-ctrl { text-align: center; margin-top: 20px; }
      .lx-ctrl button { font-size: 20px; padding: 4px 14px; margin: 0 4px; cursor: pointer; }
    </style>`);
  }

  // ---------- Lexer ----------
  const OPS = { '+': 'PLUS', '-': 'MINUS', '*': 'STAR', '/': 'SLASH', '(': 'LPAREN', ')': 'RPAREN' };

  function lex(src) {
    const steps = [];
    let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\d/.test(c)) {
        let j = i;
        while (j < src.length && /\d/.test(src[j])) j++;
        const v = src.slice(i, j);
        steps.push({ s: i, e: j, type: 'INT', cat: 'num', val: v, msg: `"${v}" é número → INT` });
        i = j;
      } else if (OPS[c]) {
        steps.push({ s: i, e: i + 1, type: OPS[c], cat: 'op', val: c, msg: `"${c}" é operador → ${OPS[c]}` });
        i++;
      } else {
        steps.push({ s: i, e: i + 1, type: 'ERRO', cat: 'err', val: c, msg: `"${c}" não reconhecido!` });
        i++;
      }
    }
    steps.push({ s: src.length, e: src.length, type: 'EOF', cat: 'eof', val: '', msg: 'fim da entrada → EOF' });
    return steps;
  }

  // ---------- Animação ----------
  function setup(root) {
    const src = root.dataset.expr.replace(/\s+/g, '');
    const steps = lex(src);
    root.innerHTML =
      `<div class="lx-src">${[...src].map(c => `<div class="lx-ch">${c}</div>`).join('')}</div>
       <div class="lx-msg"></div>
       <div class="lx-toks"></div>
       <div class="lx-ctrl">
         <button data-a="reset">⟲</button>
         <button data-a="prev">◀</button>
         <button data-a="play">⏵ play</button>
         <button data-a="next">▶</button>
       </div>`;
    const chs = root.querySelectorAll('.lx-ch');
    const msg = root.querySelector('.lx-msg');
    const toks = root.querySelector('.lx-toks');
    const playBtn = root.querySelector('[data-a=play]');
    let n = 0, timer = null;

    // Desenha o estado depois de n passos (é isso que permite voltar)
    function render(animate) {
      const cur = steps[n - 1];
      chs.forEach((el, k) => {
        el.classList.toggle('cur', !!cur && k >= cur.s && k < cur.e);
        el.classList.toggle('done', !!cur && k < cur.s);
      });
      msg.textContent = cur ? cur.msg : 'Clique em ▶ para começar';
      const shown = steps.slice(0, n);
      toks.innerHTML = shown.map((st, k) =>
        `<div class="lx-tok ${st.cat}${animate && k === shown.length - 1 ? ' enter' : ''}">${st.type}<small>${st.val || '&nbsp;'}</small></div>`
      ).join('');
      const el = toks.querySelector('.enter');
      if (el) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter')));
    }
    function go(d) {
      const m = Math.max(0, Math.min(steps.length, n + d));
      if (m === n) return false;
      n = m; render(d > 0); return true;
    }
    function stop() { clearInterval(timer); timer = null; playBtn.textContent = '⏵ play'; }
    function play() {
      if (n === steps.length) { n = 0; render(false); }
      playBtn.textContent = '⏸ pausar';
      timer = setInterval(() => { if (!go(1)) stop(); }, 2100);
    }
    function reset() { stop(); n = 0; render(false); }

    root.querySelector('.lx-ctrl').addEventListener('click', ev => {
      const a = ev.target.dataset.a;
      if (!a) return;
      ev.target.blur(); // devolve o teclado para a navegação do Marp
      if (a === 'play') return timer ? stop() : play();
      stop();
      if (a === 'next') go(1);
      if (a === 'prev') go(-1);
      if (a === 'reset') reset();
    });

    // Reseta ao sair do slide; dá play ao entrar (se tiver data-autoplay)
    const slide = root.closest('svg');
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

  const init = () => document.querySelectorAll('.lexer').forEach(setup);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
