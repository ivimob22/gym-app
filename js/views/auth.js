/* FitPlan — вход, регистрация и первичная настройка */
(function () {
  const U = FP.u, DB = FP.db, PR = FP.prog;

  let mode = 'login';

  FP.views.auth = {
    title: 'Вход',
    render() {
      step = 0; ob = null;
      return `
      <div class="auth">
        <div class="auth-hero">
          <div class="brand brand-lg">${U.icon('bolt', 30)}<span>Fit<b>Plan</b></span></div>
          <h1>Тренируйся по плану.<br><span class="accent">Расти каждую неделю.</span></h1>
          <p class="muted">Персональный план тренировок, дневник подходов, таймер отдыха, питание и наглядный прогресс — в одном приложении.</p>
          <div class="auth-figs">${FP.fig.svg('squat', { play: true })}${FP.fig.svg('bench', { play: true })}${FP.fig.svg('pullup', { play: true })}</div>
        </div>
        <div class="auth-card card">
          ${U.segmented('mode', [['login', 'Вход'], ['register', 'Регистрация']], mode)}
          <form class="form" id="auth-form" novalidate>
            ${mode === 'register' ? `<label class="field"><span>Имя</span><input name="name" autocomplete="name" placeholder="Как к вам обращаться?" required></label>` : ''}
            <label class="field"><span>E-mail</span><input name="email" type="email" autocomplete="email" placeholder="you@example.com" required></label>
            <label class="field"><span>Пароль</span><input name="password" type="password" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" placeholder="${mode === 'login' ? 'Ваш пароль' : 'Не короче 6 символов'}" required></label>
            <div class="form-err" id="auth-err"></div>
            <button class="btn btn-primary btn-lg btn-block" type="submit">${mode === 'login' ? 'Войти' : 'Создать аккаунт'}</button>
          </form>
          <div class="or"><span>или</span></div>
          <button class="btn btn-ghost btn-block" data-demo>${U.icon('sparkle', 18)} Попробовать с демо-данными</button>
          <p class="tiny muted center mt">Данные хранятся на этом устройстве и защищены паролем (хэш PBKDF2).</p>
        </div>
      </div>`;
    },
    mount(root) {
      U.bindSegments(root, (_, v) => { mode = v; FP.app.render(); });
      const err = U.$('#auth-err', root);
      U.$('#auth-form', root).addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = U.formData(e.target);
        const btn = e.target.querySelector('button[type=submit]');
        btn.disabled = true; err.textContent = '';
        try {
          if (mode === 'register') await DB.register(f);
          else await DB.login(f.email, f.password);
          location.hash = '#/home';
          FP.app.render();
        } catch (ex) { err.textContent = ex.message; btn.disabled = false; }
      });
      U.$('[data-demo]', root).addEventListener('click', async () => {
        const email = 'demo@fitplan.app', pass = 'demo1234';
        try {
          if (Object.values(DB.state.users).some((u) => u.email === email)) await DB.login(email, pass);
          else {
            await DB.register({ name: 'Алекс', email, password: pass });
            DB.update((d) => FP.ui.fillDemo(d), true);
          }
          location.hash = '#/home';
          FP.app.render();
          U.toast('Демо-аккаунт: demo@fitplan.app / demo1234');
        } catch (ex) { err.textContent = ex.message; }
      });
    }
  };

  /* ---------- Онбординг ---------- */
  let step = 0;
  let ob = null;

  function initOb() {
    const p = DB.data().profile;
    ob = { sex: p.sex, age: p.age, height: p.height, weight: p.weight, targetWeight: p.targetWeight, goal: p.goal, level: p.level, days: p.daysPerWeek, activity: p.activity, weekdays: PR.DEFAULT_WEEKDAYS[p.daysPerWeek].slice(), program: 'auto' };
  }

  const STEPS = ['О вас', 'Цель', 'Опыт', 'Расписание'];

  FP.views.onboarding = {
    title: 'Настройка',
    render() {
      if (!ob) initOb();
      const name = DB.data().profile.name;
      let body = '';
      if (step === 0) body = `
        <h2>Привет, ${U.esc(name)}! 👋</h2><p class="muted">Расскажите о себе — мы рассчитаем план тренировок и норму питания.</p>
        <div class="form">
          <div class="field"><span>Пол</span>${U.segmented('sex', [['m', 'Мужской'], ['f', 'Женский']], ob.sex)}</div>
          <div class="grid2">
            <label class="field"><span>Возраст</span><input name="age" type="number" inputmode="numeric" min="12" max="99" value="${ob.age}"></label>
            <label class="field"><span>Рост, см</span><input name="height" type="number" inputmode="numeric" min="100" max="250" value="${ob.height}"></label>
            <label class="field"><span>Вес, кг</span><input name="weight" type="number" inputmode="decimal" step="0.1" min="30" max="300" value="${ob.weight}"></label>
            <label class="field"><span>Желаемый вес, кг</span><input name="targetWeight" type="number" inputmode="decimal" step="0.1" min="30" max="300" value="${ob.targetWeight}"></label>
          </div>
          <label class="field"><span>Активность в течение дня</span><select name="activity">${FP.food.ACTIVITY.map(([v, l]) => `<option value="${v}" ${+ob.activity === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        </div>`;
      if (step === 1) body = `
        <h2>Ваша цель</h2><p class="muted">От цели зависят подходы, повторения, отдых и калорийность.</p>
        <div class="option-grid">${Object.entries(PR.GOALS).map(([k, g]) => `
          <button class="option ${ob.goal === k ? 'active' : ''}" data-opt="goal" data-val="${k}">
            <span class="option-ic">${U.icon(g.icon, 26)}</span><b>${g.name}</b>
            <small>${{ mass: '8–12 повторений, профицит калорий', fat: 'Высокий темп, кардио, дефицит калорий', maintain: 'Сбалансированная нагрузка', strength: '3–5 повторений, длинный отдых' }[k]}</small>
          </button>`).join('')}</div>`;
      if (step === 2) body = `
        <h2>Уровень подготовки</h2><p class="muted">Подберём объём и сложность.</p>
        <div class="option-grid">${Object.entries(PR.LEVELS).map(([k, l]) => `
          <button class="option ${ob.level === k ? 'active' : ''}" data-opt="level" data-val="${k}">
            <b>${l}</b><small>${{ beginner: 'Тренируюсь меньше 6 месяцев', intermediate: 'Стаж от 6 месяцев до 2 лет', advanced: 'Регулярно тренируюсь более 2 лет' }[k]}</small>
          </button>`).join('')}</div>
        <h3 class="mt2">Тренировок в неделю</h3>
        <div class="day-count">${[2, 3, 4, 5, 6].map((n) => `<button class="dc ${+ob.days === n ? 'active' : ''}" data-days="${n}">${n}</button>`).join('')}</div>`;
      if (step === 3) {
        const rec = PR.autoProgram(+ob.days, ob.level);
        body = `
        <h2>Расписание и программа</h2><p class="muted">Выберите дни недели (${ob.days}) и программу.</p>
        <div class="weekdays">${U.WD_SHORT.map((w, i) => `<button class="wd ${ob.weekdays.includes(i) ? 'active' : ''}" data-wd="${i}">${w}</button>`).join('')}</div>
        <div class="prog-list">
          <button class="prog ${ob.program === 'auto' ? 'active' : ''}" data-prog="auto"><b>${U.icon('sparkle', 16)} Подобрать автоматически</b><small>Рекомендуем: ${PR.TEMPLATES[rec].name}</small></button>
          ${Object.entries(PR.TEMPLATES).filter(([, t]) => t.days === +ob.days).map(([k, t]) => `<button class="prog ${ob.program === k ? 'active' : ''}" data-prog="${k}"><b>${t.name}</b><small>${t.desc}</small></button>`).join('')}
        </div>`;
      }
      return `
      <div class="onb">
        <div class="onb-top">
          <div class="brand">${U.icon('bolt', 22)}<span>Fit<b>Plan</b></span></div>
          <div class="steps">${STEPS.map((s, i) => `<div class="step ${i <= step ? 'done' : ''}"><i></i><span>${s}</span></div>`).join('')}</div>
        </div>
        <div class="card onb-card">${body}</div>
        <div class="onb-actions">
          ${step > 0 ? `<button class="btn btn-ghost" data-back>${U.icon('left', 18)} Назад</button>` : '<span></span>'}
          <button class="btn btn-primary btn-lg" data-next>${step === STEPS.length - 1 ? `${U.icon('sparkle', 18)} Создать мой план` : `Далее ${U.icon('right', 18)}`}</button>
        </div>
      </div>`;
    },
    mount(root) {
      U.bindSegments(root, (k, v) => (ob[k] = v));
      const save = () => U.$$('input[name],select[name]', root).forEach((el) => { if (el.type !== 'hidden') ob[el.name] = el.value; });
      root.addEventListener('click', (e) => {
        const o = e.target.closest('[data-opt]');
        if (o) { ob[o.dataset.opt] = o.dataset.val; FP.app.render(); return; }
        const dc = e.target.closest('[data-days]');
        if (dc) { ob.days = +dc.dataset.days; ob.weekdays = PR.DEFAULT_WEEKDAYS[ob.days].slice(); ob.program = 'auto'; FP.app.render(); return; }
        const wd = e.target.closest('[data-wd]');
        if (wd) {
          const i = +wd.dataset.wd;
          if (ob.weekdays.includes(i)) ob.weekdays = ob.weekdays.filter((x) => x !== i);
          else if (ob.weekdays.length < ob.days) ob.weekdays.push(i);
          else { ob.weekdays.shift(); ob.weekdays.push(i); }
          FP.app.render(); return;
        }
        const pg = e.target.closest('[data-prog]');
        if (pg) { ob.program = pg.dataset.prog; FP.app.render(); return; }
        if (e.target.closest('[data-back]')) { save(); step--; FP.app.render(); return; }
        if (e.target.closest('[data-next]')) {
          save();
          if (step === 0) {
            const bad = [['age', 12, 99], ['height', 100, 250], ['weight', 30, 300], ['targetWeight', 30, 300]].find(([k, a, b]) => !(U.num(ob[k]) >= a && U.num(ob[k]) <= b));
            if (bad) { U.toast('Проверьте введённые данные', 'err'); return; }
          }
          if (step < STEPS.length - 1) { step++; FP.app.render(); return; }
          if (ob.weekdays.length !== +ob.days) { U.toast(`Выберите ${ob.days} ${U.plural(+ob.days, ['день', 'дня', 'дней'])} недели`, 'err'); return; }
          finish();
        }
      });
    }
  };

  function finish() {
    DB.update((d) => {
      Object.assign(d.profile, {
        sex: ob.sex, age: +ob.age, height: +ob.height, weight: U.round(U.num(ob.weight), 1), startWeight: U.round(U.num(ob.weight), 1),
        targetWeight: U.round(U.num(ob.targetWeight), 1), goal: ob.goal, level: ob.level, daysPerWeek: +ob.days, activity: +ob.activity
      });
      d.weights = [{ date: U.today(), value: U.round(U.num(ob.weight), 1) }];
      d.plan = PR.generate({ goal: ob.goal, level: ob.level, days: +ob.days, program: ob.program, weekdays: ob.weekdays });
      d.onboarded = true;
    }, true);
    step = 0; ob = null;
    location.hash = '#/home';
    U.toast('Ваш персональный план готов!');
  }
})();
