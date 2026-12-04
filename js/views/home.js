/* FitPlan — главная страница */
(function () {
  const U = FP.u, DB = FP.db, ST = FP.stats, PR = FP.prog, EX = FP.ex;
  let monthOffset = 0;

  function greeting() {
    const h = new Date().getHours();
    return h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
  }

  FP.avatar = (p, size = 44) => p.photo
    ? `<img class="avatar" src="${p.photo}" alt="" style="width:${size}px;height:${size}px">`
    : `<div class="avatar avatar-ph" style="width:${size}px;height:${size}px;font-size:${size * 0.42}px">${U.esc((p.name || '?').trim().charAt(0).toUpperCase())}</div>`;

  function calendar(d) {
    const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + monthOffset);
    const first = U.startOfMonth(base);
    const start = U.addDays(first, -U.weekday(first));
    const doneDates = {};
    d.workouts.forEach((w) => { (doneDates[w.date] = doneDates[w.date] || []).push(w); });
    const wd = d.plan ? d.plan.weekdays : [];
    const todayK = U.today();
    let cells = '';
    for (let i = 0; i < 42; i++) {
      const day = U.addDays(start, i);
      const k = U.dateKey(day);
      const inMonth = day.getMonth() === first.getMonth();
      if (i >= 35 && !inMonth && U.weekday(day) === 0) break;
      const done = doneDates[k];
      const planned = !done && k >= todayK && wd.includes(U.weekday(day));
      cells += `<button class="cal-day ${inMonth ? '' : 'out'} ${done ? 'done' : ''} ${planned ? 'planned' : ''} ${k === todayK ? 'today' : ''}" data-cal="${k}">${day.getDate()}</button>`;
    }
    const monthCount = d.workouts.filter((w) => w.date.startsWith(U.dateKey(first).slice(0, 7))).length;
    return `
      <div class="card">
        <div class="card-head">
          <h3>${U.icon('calendar', 18)} ${U.MONTHS[first.getMonth()]} ${first.getFullYear()}</h3>
          <div class="row-gap">
            <button class="icon-btn" data-month="-1" aria-label="Предыдущий месяц">${U.icon('left', 18)}</button>
            <button class="icon-btn" data-month="1" aria-label="Следующий месяц">${U.icon('right', 18)}</button>
          </div>
        </div>
        <div class="cal">${U.WD_SHORT.map((w) => `<div class="cal-wd">${w}</div>`).join('')}${cells}</div>
        <div class="cal-legend"><span><i class="lg-done"></i>Выполнено</span><span><i class="lg-plan"></i>Запланировано</span><span class="muted">${monthCount} ${U.plural(monthCount, ['тренировка', 'тренировки', 'тренировок'])} за месяц</span></div>
      </div>`;
  }

  FP.views.home = {
    title: 'Главная',
    render() {
      const d = DB.data(), p = d.profile;
      const weight = ST.currentWeight(d);
      const wStart = U.startOfWeek();
      const weekCount = ST.inRange(d, wStart, U.addDays(wStart, 6)).length;
      const weekTarget = d.plan ? d.plan.days.length : p.daysPerWeek;
      const prog = ST.goalProgress(d);
      const left = U.round(Math.abs((+p.targetWeight || weight) - weight), 1);
      const diff = U.round(weight - (+p.startWeight || weight), 1);
      const streak = ST.weekStreak(d);

      // следующая тренировка
      let next = '';
      if (d.active) {
        const done = d.active.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);
        const total = d.active.exercises.reduce((a, e) => a + e.sets.length, 0);
        next = `
          <div class="card hero-card live">
            <div class="hero-tag"><span class="pulse"></span> Тренировка идёт</div>
            <h2>${U.esc(d.active.dayName)}</h2>
            <div class="muted">Выполнено подходов: ${done} из ${total}</div>
            <div class="progress mt"><i style="width:${total ? (done / total) * 100 : 0}%"></i></div>
            <button class="btn btn-primary btn-lg btn-block mt" data-start>${U.icon('play', 16)} Продолжить тренировку</button>
          </div>`;
      } else if (d.plan && d.plan.days.length) {
        const day = d.plan.days[PR.nextDayIndex(d)];
        const date = PR.nextWorkoutDate(d);
        const doneToday = d.workouts.some((w) => w.date === U.today());
        next = `
          <div class="card hero-card">
            <div class="hero-bg">${FP.fig.svg(EX.get(day.exercises[0]?.exId).anim || 'squat', { play: true })}</div>
            <div class="hero-tag">${U.icon('clock', 14)} Следующая тренировка · ${U.relDay(date)}</div>
            <h2>${U.esc(day.name)}</h2>
            <div class="muted">${U.esc(day.focus || '')}</div>
            <div class="chips-static mt">
              <span class="tag">${day.exercises.length} ${U.plural(day.exercises.length, ['упражнение', 'упражнения', 'упражнений'])}</span>
              <span class="tag">~${PR.estimateMinutes(day)} мин</span>
              <span class="tag">${day.exercises.reduce((a, e) => a + (+e.sets || 0), 0)} подходов</span>
            </div>
            <ol class="hero-list">${day.exercises.slice(0, 4).map((e) => `<li>${U.esc(EX.get(e.exId).name)} <span class="muted">${e.sets}×${U.esc(e.reps)}</span></li>`).join('')}${day.exercises.length > 4 ? `<li class="muted">и ещё ${day.exercises.length - 4}…</li>` : ''}</ol>
            ${doneToday ? `<div class="done-today">${U.icon('check', 16)} Сегодня тренировка уже выполнена — отличная работа!</div>` : ''}
            <button class="btn btn-primary btn-lg btn-block mt" data-start>${U.icon('play', 16)} Начать тренировку</button>
          </div>`;
      } else {
        next = `<div class="card hero-card"><h2>Плана пока нет</h2><p class="muted">Создайте персональный план тренировок за минуту.</p>
          <a class="btn btn-primary btn-lg btn-block mt" href="#/workouts">${U.icon('sparkle', 16)} Создать план</a>
          <button class="btn btn-ghost btn-block mt" data-start>${U.icon('play', 16)} Свободная тренировка</button></div>`;
      }

      // питание
      const t = FP.food.targets(p, weight);
      const nd = FP.food.day(d, U.today()), tot = FP.food.totals(nd);
      const macro = (l, v, max, cls) => `<div class="macro"><div class="macro-top"><span>${l}</span><b>${Math.round(v)}<small>/${max} г</small></b></div><div class="progress thin ${cls}"><i style="width:${U.clamp(v / max, 0, 1) * 100}%"></i></div></div>`;

      const recent = d.workouts.slice(-3).reverse();

      return `
      <header class="page-head home-head">
        <div>
          <div class="muted">${U.cap(U.fmtDate(U.today(), { weekday: 'long', day: 'numeric', month: 'long' }))}</div>
          <h1>${greeting()}, <span class="accent">${U.esc(p.name)}</span></h1>
        </div>
        <a href="#/profile" class="avatar-link">${FP.avatar(p, 46)}</a>
      </header>

      <div class="home-grid">
        <div class="home-main">
          ${next}
          <div class="stats-grid">
            <button class="card stat" data-weight>
              <div class="stat-ic">${U.icon('scale', 18)}</div>
              <div class="stat-label">Текущий вес</div>
              <div class="stat-val">${U.fmtNum(weight, 1)} <small>кг</small></div>
              <div class="stat-sub ${diff ? (diff < 0 ? 'down' : 'up') : ''}">${diff ? `${diff > 0 ? '+' : ''}${diff} кг со старта` : 'Нажмите, чтобы обновить'}</div>
            </button>
            <a class="card stat" href="#/progress">
              <div class="stat-ic">${U.icon('dumbbell', 18)}</div>
              <div class="stat-label">За неделю</div>
              <div class="stat-val">${weekCount}<small>/${weekTarget}</small></div>
              <div class="week-dots">${Array.from({ length: weekTarget }, (_, i) => `<i class="${i < weekCount ? 'on' : ''}"></i>`).join('')}</div>
            </a>
            <a class="card stat" href="#/profile">
              <div class="stat-ic">${U.icon('target', 18)}</div>
              <div class="stat-label">Цель: ${U.esc(PR.GOALS[p.goal].short)}</div>
              ${prog !== null ? `<div class="stat-ring">${U.ring(prog, 58, 7, `<b>${Math.round(prog * 100)}%</b>`)}<div class="stat-sub">${left ? `осталось ${left} кг до ${p.targetWeight} кг` : 'цель достигнута!'}</div></div>`
                : `<div class="stat-val">${Math.round(U.clamp(weekCount / Math.max(1, weekTarget), 0, 1) * 100)}<small>%</small></div><div class="stat-sub">плана недели выполнено</div>`}
            </a>
            <a class="card stat" href="#/progress">
              <div class="stat-ic">${U.icon('flame', 18)}</div>
              <div class="stat-label">Серия</div>
              <div class="stat-val">${streak} <small>${U.plural(streak, ['неделя', 'недели', 'недель'])}</small></div>
              <div class="stat-sub">всего тренировок: ${d.workouts.length}</div>
            </a>
          </div>
          ${recent.length ? `
          <div class="card">
            <div class="card-head"><h3>Последние тренировки</h3><a href="#/progress/history" class="link">Вся история</a></div>
            ${recent.map((w) => `
              <button class="list-item" data-workout="${w.id}">
                <div class="li-ic">${U.icon('dumbbell', 18)}</div>
                <div class="li-main"><b>${U.esc(w.dayName)}</b><span>${U.relDay(w.date)} · ${U.fmtMinutes(w.duration || 0)} · ${U.fmtNum(ST.volume(w))} кг</span></div>
                ${(w.prs || []).length ? `<span class="badge-pr">${U.icon('trophy', 14)} ${w.prs.length}</span>` : ''}
                ${U.icon('right', 18, 'muted')}
              </button>`).join('')}
          </div>` : ''}
        </div>
        <div class="home-side">
          ${calendar(d)}
          <a class="card nutri-card" href="#/nutrition">
            <div class="card-head"><h3>${U.icon('food', 18)} Питание сегодня</h3>${U.icon('right', 18, 'muted')}</div>
            <div class="nutri-row">
              ${U.ring(tot.kcal / t.kcal, 104, 10, `<b>${Math.round(tot.kcal)}</b><small>из ${t.kcal} ккал</small>`, tot.kcal > t.kcal * 1.05 ? 'var(--warn)' : 'var(--accent)')}
              <div class="macros">${macro('Белки', tot.p, t.p, 'p')}${macro('Жиры', tot.f, t.f, 'f')}${macro('Углеводы', tot.c, t.c, 'c')}</div>
            </div>
            <div class="water-mini">${U.icon('drop', 16)}<span>Вода: <b>${(nd.water / 1000).toFixed(2).replace('.', ',')} л</b> из ${(t.water / 1000).toFixed(1).replace('.', ',')} л</span>
              <div class="progress thin water"><i style="width:${U.clamp(nd.water / t.water, 0, 1) * 100}%"></i></div></div>
          </a>
        </div>
      </div>`;
    },
    mount(root) {
      root.addEventListener('click', (e) => {
        const m = e.target.closest('[data-month]');
        if (m) { monthOffset += +m.dataset.month; FP.app.render(); return; }
        if (e.target.closest('[data-weight]')) { FP.ui.logWeight(); return; }
        const w = e.target.closest('[data-workout]');
        if (w) { FP.ui.workoutDetail(w.dataset.workout); return; }
        const c = e.target.closest('[data-cal]');
        if (c) {
          const d = DB.data(), k = c.dataset.cal;
          const ws = d.workouts.filter((x) => x.date === k);
          if (ws.length) { FP.ui.workoutDetail(ws[ws.length - 1].id); return; }
          if (c.classList.contains('planned')) {
            U.toast(`${U.fmtDate(k, { weekday: 'long', day: 'numeric', month: 'long' })}: запланирована тренировка`);
          }
        }
      });
    }
  };
})();
