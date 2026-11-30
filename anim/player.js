(() => {
  if (window.AnimPlayer) return;

  // ---------- Estilo dos controles ----------
  document.head.insertAdjacentHTML('beforeend', `<style id="ap-style">
    .ap-ctrl {
      position: absolute; right: 30px; bottom: 20px; z-index: 10;
      display: flex; gap: 2px; opacity: .45; transition: opacity .2s;
    }
    section[data-marpit-pagination] .ap-ctrl { right: 90px; }
    .ap-ctrl:hover { opacity: 1; }
    .ap-ctrl button {
      all: unset; width: 30px; height: 30px; border-radius: 6px; cursor: pointer;
      display: flex; align-items: center; justify-content: center; color: #555;
    }
    .ap-ctrl button:hover { background: rgba(0, 0, 0, .08); color: #000; }
    .ap-ctrl [data-a=input] { margin-right: 10px; }
    .ap-ctrl svg {
      width: 18px; height: 18px; fill: none; stroke: currentColor;
      stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round;
    }
    .ap-ctrl .fill { fill: currentColor; stroke: none; }
    .ap-error { font: bold 20px sans-serif; color: #c0392b; text-align: center; padding: 20px; }
  </style>`);

  const ICONS = {
    input: '<svg viewBox="0 0 24 24"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
    reset: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v4h4"/></svg>',
    prev:  '<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    play:  '<svg viewBox="0 0 24 24"><path class="fill" d="M7 4.5v15l12.5-7.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="3"/></svg>',
    next:  '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  };

  // Teclas (passadores de slide costumam enviar PageDown/PageUp)
  const KEYS_FWD  = ['ArrowRight', 'PageDown', ' '];
  const KEYS_BACK = ['ArrowLeft', 'PageUp'];

  // Remove linhas vazias nas pontas e a indentação comum a todas as linhas
  function dedent(s) {
    const lines = s.replace(/^\s*\n/, '').replace(/\s+$/, '').split('\n');
    const ind = Math.min(...lines.filter(l => l.trim()).map(l => l.match(/^\s*/)[0].length));
    return lines.map(l => l.slice(Number.isFinite(ind) ? ind : 0)).join('\n');
  }

  // build(expr): monta a animação para uma entrada e devolve { count, render }
  //   count: número de estados (0..count-1)
  //   render(n, animate): desenha o estado n (animate = true quando avançando)
  function attach(root, { build, delay = 1500 }) {
    // A entrada vem de data-src (id de um <script type="text/plain">) ou de data-expr
    let raw = '';
    if (root.dataset.src) {
      const el = document.getElementById(root.dataset.src);
      if (!el) {
        root.innerHTML = `<div class="ap-error">Não encontrei o elemento com id="${root.dataset.src}" (data-src)</div>`;
        return null;
      }
      raw = el.textContent;
    } else {
      raw = root.dataset.expr || '';
    }
    const inputs = raw.split(root.dataset.sep || ';').map(dedent).filter(s => s.trim());
    if (!inputs.length) {
      root.innerHTML = '<div class="ap-error">Nenhuma entrada: use data-expr="..." ou data-src="id"</div>';
      return null;
    }
    const autoplay = 'autoplay' in root.dataset;

    const host = root.closest('section') || root;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

    const bar = document.createElement('div');
    bar.className = 'ap-ctrl';
    bar.innerHTML = `
      ${inputs.length > 1 ? `<button data-a="input" title="Nova entrada (↑ ↓)">${ICONS.input}</button>` : ''}
      <button data-a="reset" title="Reiniciar">${ICONS.reset}</button>
      <button data-a="prev"  title="Voltar (←)">${ICONS.prev}</button>
      <button data-a="play"  title="Play">${ICONS.play}</button>
      <button data-a="next"  title="Avançar (→)">${ICONS.next}</button>`;
    host.appendChild(bar);
    const playBtn = bar.querySelector('[data-a=play]');
    let idx = 0, anim = null, n = 0, timer = null, active = null;

    // Carrega a entrada i da lista e volta ao estado inicial
    function load(i) {
      stop();
      idx = i;
      try {
        anim = build(inputs[idx]);
      } catch (e) {
        console.error(e);
        root.innerHTML = `<div class="ap-error">Erro ao montar a animação: ${e.message}</div>`;
        anim = { count: 1, render() {} };
      }
      n = 0;
      anim.render(0, false);
    }
    function changeInput(d) {
      load((idx + d + inputs.length) % inputs.length);
      if (autoplay) play();
    }
    function go(d) {
      const m = Math.max(0, Math.min(anim.count - 1, n + d));
      if (m === n) return false;
      n = m; anim.render(n, d > 0); return true;
    }
    function stop() { clearInterval(timer); timer = null; playBtn.innerHTML = ICONS.play; }
    function play() {
      if (n === anim.count - 1) { n = 0; anim.render(0, false); }
      playBtn.innerHTML = ICONS.pause;
      timer = setInterval(() => { if (!go(1)) stop(); }, delay);
    }
    function reset() { stop(); n = 0; anim.render(0, false); }

    // ---------- Mouse ----------
    bar.addEventListener('click', ev => {
      const btn = ev.target.closest('button');
      if (!btn) return;
      btn.blur(); // devolve o teclado para a navegação do Marp
      const a = btn.dataset.a;
      if (a === 'input') return changeInput(1);
      if (a === 'play') return timer ? stop() : play();
      stop();
      if (a === 'next') go(1);
      if (a === 'prev') go(-1);
      if (a === 'reset') reset();
    });

    // ---------- Teclado ----------
    // Só "rouba" a tecla quando a animação tem para onde ir; nas pontas, o Marp troca de slide.
    window.addEventListener('keydown', ev => {
      if (!active || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      let handled = false;
      if (KEYS_FWD.includes(ev.key) && n < anim.count - 1) {
        stop(); go(1); handled = true;
      } else if (KEYS_BACK.includes(ev.key) && n > 0) {
        stop(); go(-1); handled = true;
      } else if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && inputs.length > 1) {
        changeInput(ev.key === 'ArrowDown' ? 1 : -1); handled = true;
      }
      if (handled) { ev.preventDefault(); ev.stopImmediatePropagation(); }
    }, true);

    // ---------- Slide ativo ----------
    // Ao entrar ou sair do slide: volta para a primeira entrada
    const slide = root.closest('svg[data-marpit-svg]');
    function check() {
      const now = !slide || slide.classList.contains('bespoke-marp-active');
      if (now === active) return;
      active = now;
      load(0);
      if (now && autoplay) play();
    }
    if (slide) new MutationObserver(check).observe(slide, { attributes: true, attributeFilter: ['class'] });
    check();

    return { play, stop, reset, load };
  }

  window.AnimPlayer = { attach };
})();
