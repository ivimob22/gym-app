/* FitPlan — таймер отдыха между подходами (плавающая плашка + полноэкранный режим) */
(function () {
  const U = FP.u;
  let endAt = 0, total = 0, label = '', tick = null, el = null, paused = 0, expanded = false;

  function settings() { return FP.db.data()?.settings || { sound: true, vibration: true }; }

  function beep() {
    if (!settings().sound) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.22, 0.44].forEach((d, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = i === 2 ? 1320 : 880; o.type = 'sine';
        g.gain.setValueAtTime(0.0001, ctx.currentTime + d);
        g.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + d + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d + 0.18);
        o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + 0.2);
      });
      setTimeout(() => ctx.close(), 1200);
    } catch (e) { /* без звука */ }
  }

  function ensure() {
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rest-timer';
    el.innerHTML = `
      <div class="rt-bar" data-rt="expand">
        <div class="rt-mini-ring"></div>
        <div class="rt-info"><div class="rt-label"></div><div class="rt-time"></div></div>
        <button class="icon-btn" data-rt="minus" aria-label="-15 сек">-15</button>
        <button class="icon-btn" data-rt="plus" aria-label="+15 сек">+15</button>
        <button class="icon-btn" data-rt="skip" aria-label="Пропустить">${U.icon('x')}</button>
      </div>
      <div class="rt-full">
        <button class="icon-btn rt-close" data-rt="collapse">${U.icon('down')}</button>
        <div class="rt-full-label"></div>
        <div class="rt-full-ring"></div>
        <div class="rt-controls">
          <button class="btn btn-ghost" data-rt="minus">−15 с</button>
          <button class="btn btn-ghost" data-rt="pause">${U.icon('pause', 18)} Пауза</button>
          <button class="btn btn-ghost" data-rt="plus">+15 с</button>
        </div>
        <button class="btn btn-primary btn-lg" data-rt="skip">Пропустить отдых</button>
      </div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rt]'); if (!b) return;
      const a = b.dataset.rt;
      if (a === 'expand' && e.target.closest('button')) return;
      if (a === 'expand') { expanded = true; render(); }
      if (a === 'collapse') { expanded = false; render(); }
      if (a === 'plus') add(15);
      if (a === 'minus') add(-15);
      if (a === 'skip') stop();
      if (a === 'pause') togglePause();
      e.stopPropagation();
    });
    return el;
  }

  function remaining() { return paused ? paused : Math.max(0, (endAt - Date.now()) / 1000); }

  function render() {
    if (!el) return;
    const rem = remaining();
    const pct = total ? rem / total : 0;
    el.classList.toggle('show', !!total);
    el.classList.toggle('expanded', expanded);
    el.querySelector('.rt-label').textContent = label || 'Отдых';
    el.querySelector('.rt-time').textContent = U.fmtDuration(Math.ceil(rem));
    el.querySelector('.rt-mini-ring').innerHTML = U.ring(pct, 40, 4, '');
    el.querySelector('.rt-full-label').textContent = label || 'Отдых';
    el.querySelector('.rt-full-ring').innerHTML = U.ring(pct, 240, 14, `<div class="rt-big">${U.fmtDuration(Math.ceil(rem))}</div><div class="muted">${paused ? 'пауза' : 'отдых'}</div>`);
    const pb = el.querySelector('[data-rt=pause]');
    pb.innerHTML = paused ? `${U.icon('play', 16)} Продолжить` : `${U.icon('pause', 18)} Пауза`;
    document.body.classList.toggle('has-timer', !!total);
  }

  function loop() {
    const rem = remaining();
    render();
    if (rem <= 0 && !paused) {
      done();
    }
  }

  function done() {
    clearInterval(tick); tick = null;
    beep();
    if (settings().vibration && navigator.vibrate) navigator.vibrate([200, 100, 200]);
    U.toast('Отдых окончен — следующий подход!', 'ok');
    total = 0; expanded = false;
    render();
  }

  function start(seconds, lbl = 'Отдых') {
    seconds = Math.round(+seconds || 0);
    if (seconds <= 0) return;
    ensure();
    total = seconds; label = lbl; paused = 0;
    endAt = Date.now() + seconds * 1000;
    clearInterval(tick);
    tick = setInterval(loop, 250);
    render();
  }
  function add(s) {
    if (!total) return;
    if (paused) paused = Math.max(1, paused + s);
    else endAt += s * 1000;
    total = Math.max(total + (s > 0 ? s : 0), remaining());
    render();
  }
  function togglePause() {
    if (paused) { endAt = Date.now() + paused * 1000; paused = 0; }
    else paused = remaining();
    render();
  }
  function stop() { clearInterval(tick); tick = null; total = 0; paused = 0; expanded = false; render(); }

  FP.timer = { start, stop, add, get running() { return !!total; } };
})();
