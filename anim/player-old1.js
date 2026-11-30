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
    .ap-ctrl svg {
      width: 18px; height: 18px; fill: none; stroke: currentColor;
      stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round;
    }
    .ap-ctrl .fill { fill: currentColor; stroke: none; }
  </style>`);

  const ICONS = {
    reset: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v4h4"/></svg>',
    prev:  '<svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    play:  '<svg viewBox="0 0 24 24"><path class="fill" d="M7 4.5v15l12.5-7.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="3"/></svg>',
    next:  '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  };

  // count: número de estados (0..count-1)
  // render(n, animate): desenha o estado n (animate = true quando avançando)
  function attach(root, { count, render, delay = 1500 }) {
    const host = root.closest('section') || root;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

    const bar = document.createElement('div');
    bar.className = 'ap-ctrl';
    bar.innerHTML = `
      <button data-a="reset" title="Reiniciar">${ICONS.reset}</button>
      <button data-a="prev"  title="Voltar">${ICONS.prev}</button>
      <button data-a="play"  title="Play">${ICONS.play}</button>
      <button data-a="next"  title="Avançar">${ICONS.next}</button>`;
    host.appendChild(bar);
    const playBtn = bar.querySelector('[data-a=play]');
    let n = 0, timer = null;

    function go(d) {
      const m = Math.max(0, Math.min(count - 1, n + d));
      if (m === n) return false;
      n = m; render(n, d > 0); return true;
    }
    function stop() { clearInterval(timer); timer = null; playBtn.innerHTML = ICONS.play; }
    function play() {
      if (n === count - 1) { n = 0; render(0, false); }
      playBtn.innerHTML = ICONS.pause;
      timer = setInterval(() => { if (!go(1)) stop(); }, delay);
    }
    function reset() { stop(); n = 0; render(0, false); }

    bar.addEventListener('click', ev => {
      const btn = ev.target.closest('button');
      if (!btn) return;
      btn.blur(); // devolve o teclado para a navegação do Marp
      const a = btn.dataset.a;
      if (a === 'play') return timer ? stop() : play();
      stop();
      if (a === 'next') go(1);
      if (a === 'prev') go(-1);
      if (a === 'reset') reset();
    });

    // Reseta ao sair do slide; dá play ao entrar (se tiver data-autoplay)
    const slide = root.closest('svg[data-marpit-svg]');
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

    return { play, stop, reset };
  }

  window.AnimPlayer = { attach };
})();
