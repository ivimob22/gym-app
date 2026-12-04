/* FitPlan — маршрутизация, оболочка приложения, навигация */
(function () {
  const U = FP.u, DB = FP.db;
  FP.views = FP.views || {};

  const NAV = [
    ['home', 'Главная', 'home'],
    ['workouts', 'Тренировки', 'dumbbell'],
    ['exercises', 'Упражнения', 'book'],
    ['progress', 'Прогресс', 'chart'],
    ['profile', 'Профиль', 'user']
  ];
  // к какому пункту меню относится маршрут
  const SECTION = { home: 'home', nutrition: 'home', workouts: 'workouts', day: 'workouts', session: 'workouts', exercises: 'exercises', exercise: 'exercises', progress: 'progress', profile: 'profile' };

  function parse() {
    const h = location.hash.replace(/^#\/?/, '');
    const [name, ...rest] = h.split('/');
    return { name: name || 'home', params: rest.map(decodeURIComponent) };
  }

  function go(path) {
    const target = '#/' + path.replace(/^#?\/?/, '');
    if (location.hash === target) render(); else location.hash = target;
  }

  function shell() {
    const app = U.$('#app');
    if (U.$('.tabbar', app)) return;
    app.innerHTML = `
      <aside class="sidebar">
        <div class="brand">${U.icon('bolt', 22)}<span>Fit<b>Plan</b></span></div>
        <nav class="side-nav">${NAV.map(([k, l, i]) => `<a href="#/${k}" data-nav="${k}">${U.icon(i, 20)}<span>${l}</span></a>`).join('')}
          <div class="side-sep"></div>
          <a href="#/nutrition" data-nav="nutrition-side">${U.icon('food', 20)}<span>Питание</span></a>
        </nav>
        <button class="btn btn-primary side-start" data-start>${U.icon('play', 16)} Начать тренировку</button>
      </aside>
      <main id="view" class="view"></main>
      <nav class="tabbar">${NAV.map(([k, l, i]) => `<a href="#/${k}" data-nav="${k}">${U.icon(i, 22)}<span>${l}</span></a>`).join('')}</nav>`;
    if (!app.dataset.bound) {
      app.dataset.bound = '1';
      app.addEventListener('click', (e) => {
        if (e.target.closest('[data-start]')) FP.startWorkout();
      });
    }
  }

  let lastRoute = '';
  function render() {
    const { name, params } = parse();
    const user = DB.user();
    const app = U.$('#app');

    if (!user) {
      if (name !== 'auth') { location.replace('#/auth'); return; }
      app.innerHTML = `<main id="view" class="view view-auth"></main>`;
      paint('auth', params);
      return;
    }
    const data = DB.data();
    if (!data.onboarded && name !== 'onboarding') { location.replace('#/onboarding'); return; }
    if (name === 'onboarding') {
      app.innerHTML = `<main id="view" class="view view-auth"></main>`;
      paint('onboarding', params);
      return;
    }
    if (name === 'auth') { location.replace('#/home'); return; }

    shell();
    const section = SECTION[name] || 'home';
    U.$$('[data-nav]', app).forEach((a) => a.classList.toggle('active', a.dataset.nav === section || (a.dataset.nav === 'nutrition-side' && name === 'nutrition')));
    U.$$('.side-nav [data-nav="home"]').forEach((a) => name === 'nutrition' && a.classList.remove('active'));
    const sb = U.$('.side-start');
    if (sb) sb.innerHTML = data.active ? `${U.icon('play', 16)} Продолжить тренировку` : `${U.icon('play', 16)} Начать тренировку`;
    paint(FP.views[name] ? name : 'home', params);
  }

  function paint(name, params) {
    const view = U.$('#view');
    const routeKey = name + '/' + params.join('/');
    const same = routeKey === lastRoute;
    const scroll = same ? window.scrollY : 0;
    FP.chart.clear();
    view.innerHTML = `<div class="page ${same ? '' : 'enter'}">${FP.views[name].render(...params)}</div>`;
    view.dataset.view = name;
    const page = view.firstElementChild;
    U.bindSegments(page);
    FP.views[name].mount && FP.views[name].mount(page, ...params);
    FP.chart.mount(page);
    FP.fig.mount(page);
    window.scrollTo(0, scroll);
    lastRoute = routeKey;
    document.title = (FP.views[name].title || 'FitPlan') + (FP.views[name].title ? ' · FitPlan' : '');
  }

  /* Начать / продолжить тренировку (следующий день плана) */
  FP.startWorkout = (dayId) => {
    const d = DB.data();
    if (d.active) { go('session'); return; }
    const plan = d.plan;
    if (!plan || !plan.days.length) {
      FP.session.startEmpty();
      return;
    }
    const day = dayId ? plan.days.find((x) => x.id === dayId) : plan.days[FP.prog.nextDayIndex(d)];
    FP.session.start(day);
  };

  FP.app = { go, render, refresh: render };

  window.addEventListener('hashchange', render);
  DB.on(() => render());

  document.addEventListener('DOMContentLoaded', () => {
    render();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  });
})();
