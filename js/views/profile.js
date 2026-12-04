/* FitPlan — профиль пользователя и настройки */
(function () {
  const U = FP.u, DB = FP.db, PR = FP.prog, ST = FP.stats;
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });

  const toggle = (name, checked, label, sub = '') =>
    `<label class="setting"><div><b>${label}</b>${sub ? `<small class="muted">${sub}</small>` : ''}</div><input type="checkbox" data-setting="${name}" ${checked ? 'checked' : ''}><span class="switch"></span></label>`;

  FP.views.profile = {
    title: 'Профиль',
    render() {
      const d = DB.data(), p = d.profile, s = d.settings, u = DB.user();
      const t = FP.food.targets(p, ST.currentWeight(d));
      const bmi = U.round(ST.currentWeight(d) / Math.pow(p.height / 100, 2), 1);
      const bmiTxt = bmi < 18.5 ? 'недостаток веса' : bmi < 25 ? 'норма' : bmi < 30 ? 'избыточный вес' : 'ожирение';
      return `
        <header class="page-head"><div><div class="muted">Аккаунт и настройки</div><h1>Профиль</h1></div></header>
        <div class="card profile-card">
          <label class="avatar-upload">
            ${FP.avatar(p, 96)}
            <span class="avatar-cam">${U.icon('camera', 16)}</span>
            <input type="file" accept="image/*" data-photo hidden>
          </label>
          <div class="grow">
            <h2>${U.esc(p.name)}</h2>
            <div class="muted">${U.esc(u.email)}</div>
            <div class="chips-static mt">
              <span class="tag tag-accent">${U.icon(PR.GOALS[p.goal].icon, 14)} ${PR.GOALS[p.goal].name}</span>
              <span class="tag">${PR.LEVELS[p.level]}</span>
              <span class="tag">${p.daysPerWeek} трен./нед.</span>
            </div>
            ${p.photo ? `<button class="link-btn small mt" data-delphoto>Удалить фото</button>` : ''}
          </div>
        </div>
        <div class="stats-grid four">
          <div class="card stat"><div class="stat-label">Возраст</div><div class="stat-val">${p.age} <small>${U.plural(p.age, ['год', 'года', 'лет'])}</small></div></div>
          <div class="card stat"><div class="stat-label">Рост</div><div class="stat-val">${p.height} <small>см</small></div></div>
          <div class="card stat"><div class="stat-label">Вес</div><div class="stat-val">${U.fmtNum(ST.currentWeight(d), 1)} <small>кг</small></div></div>
          <div class="card stat"><div class="stat-label">ИМТ</div><div class="stat-val">${U.fmtNum(bmi, 1)}</div><div class="stat-sub">${bmiTxt}</div></div>
        </div>

        <div class="profile-grid">
          <form class="card form" data-profile>
            <h3>Личные данные</h3>
            <label class="field"><span>Имя</span><input name="name" value="${U.esc(p.name)}" required></label>
            <div class="field"><span>Пол</span>${U.segmented('sex', [['m', 'Мужской'], ['f', 'Женский']], p.sex)}</div>
            <div class="grid2">
              <label class="field"><span>Возраст</span><input name="age" type="number" inputmode="numeric" min="12" max="99" value="${p.age}"></label>
              <label class="field"><span>Рост, см</span><input name="height" type="number" inputmode="numeric" min="100" max="250" value="${p.height}"></label>
              <label class="field"><span>Текущий вес, кг</span><input name="weight" type="number" inputmode="decimal" step="0.1" value="${ST.currentWeight(d)}"></label>
              <label class="field"><span>Желаемый вес, кг</span><input name="targetWeight" type="number" inputmode="decimal" step="0.1" value="${p.targetWeight}"></label>
            </div>
            <label class="field"><span>Цель тренировок</span><select name="goal">${Object.entries(PR.GOALS).map(([k, g]) => `<option value="${k}" ${p.goal === k ? 'selected' : ''}>${g.name}</option>`).join('')}</select></label>
            <div class="grid2">
              <label class="field"><span>Уровень подготовки</span><select name="level">${Object.entries(PR.LEVELS).map(([k, l]) => `<option value="${k}" ${p.level === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
              <label class="field"><span>Тренировок в неделю</span><select name="daysPerWeek">${[2, 3, 4, 5, 6].map((n) => `<option ${+p.daysPerWeek === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            </div>
            <label class="field"><span>Активность</span><select name="activity">${FP.food.ACTIVITY.map(([v, l]) => `<option value="${v}" ${+p.activity === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
            <div class="calc-mini">${U.icon('flame', 16)} Норма: <b>${t.kcal} ккал</b> · Б ${t.p} · Ж ${t.f} · У ${t.c}</div>
            <button class="btn btn-primary btn-block" type="submit">${U.icon('check', 16)} Сохранить</button>
          </form>

          <div>
            <div class="card">
              <h3 class="mb">${U.icon('settings', 18)} Настройки приложения</h3>
              <label class="setting"><div><b>Отдых по умолчанию</b><small class="muted">для своих тренировок и упражнений</small></div>
                <select class="select sm" data-rest>${[30, 45, 60, 75, 90, 120, 150, 180, 240, 300].map((v) => `<option value="${v}" ${+s.restDefault === v ? 'selected' : ''}>${FP.restLabel(v)}</option>`).join('')}</select></label>
              ${toggle('autoRest', s.autoRest, 'Автотаймер отдыха', 'запускать после каждого подхода')}
              ${toggle('sound', s.sound, 'Звуковой сигнал', 'по окончании отдыха')}
              ${toggle('vibration', s.vibration, 'Вибрация', 'на поддерживаемых телефонах')}
              <button class="btn btn-ghost btn-sm mt" data-testtimer>${U.icon('timer', 14)} Проверить таймер (5 сек)</button>
            </div>
            <div class="card">
              <h3 class="mb">${U.icon('user', 18)} Аккаунт и данные</h3>
              <div class="menu">
                <a class="menu-item" href="#/nutrition">${U.icon('food', 18)}<span>Питание и норма калорий</span>${U.icon('right', 16, 'muted')}</a>
                <button class="menu-item" data-password>${U.icon('settings', 18)}<span>Сменить пароль</span>${U.icon('right', 16, 'muted')}</button>
                <button class="menu-item" data-export>${U.icon('download', 18)}<span>Экспорт данных (JSON)</span>${U.icon('right', 16, 'muted')}</button>
                <label class="menu-item">${U.icon('upload', 18)}<span>Импорт из резервной копии</span>${U.icon('right', 16, 'muted')}<input type="file" accept="application/json,.json" data-import hidden></label>
                ${installEvt ? `<button class="menu-item" data-install>${U.icon('download', 18)}<span>Установить приложение</span>${U.icon('right', 16, 'muted')}</button>` : ''}
                <button class="menu-item" data-reset>${U.icon('refresh', 18)}<span>Сбросить все данные</span>${U.icon('right', 16, 'muted')}</button>
                <button class="menu-item" data-logout>${U.icon('logout', 18)}<span>Выйти</span>${U.icon('right', 16, 'muted')}</button>
                <button class="menu-item danger-text" data-delacc>${U.icon('trash', 18)}<span>Удалить аккаунт</span></button>
              </div>
            </div>
            <p class="tiny muted center">FitPlan 1.0 · данные хранятся локально в браузере</p>
          </div>
        </div>`;
    },
    mount(root) {
      U.$('[data-profile]', root).addEventListener('submit', (e) => {
        e.preventDefault();
        const f = U.formData(e.target);
        if (!f.name.trim()) return U.toast('Введите имя', 'err');
        const nums = { age: [12, 99], height: [100, 250], weight: [20, 400], targetWeight: [20, 400] };
        for (const k in nums) { const v = U.num(f[k]); if (v < nums[k][0] || v > nums[k][1]) return U.toast('Проверьте введённые значения', 'err'); }
        const d0 = DB.data(), old = Object.assign({}, d0.profile);
        const newW = U.round(U.num(f.weight), 1);
        DB.update((d) => {
          Object.assign(d.profile, { name: f.name.trim(), sex: f.sex, age: +f.age, height: +f.height, targetWeight: U.round(U.num(f.targetWeight), 1), goal: f.goal, level: f.level, daysPerWeek: +f.daysPerWeek, activity: +f.activity });
          if (newW !== ST.currentWeight(d)) {
            const k = U.today(), i = d.weights.findIndex((x) => x.date === k);
            if (i >= 0) d.weights[i].value = newW; else d.weights.push({ date: k, value: newW });
            d.weights.sort((a, b) => (a.date < b.date ? -1 : 1));
            d.profile.weight = newW;
          }
        });
        U.toast('Профиль сохранён');
        if (old.goal !== f.goal || old.level !== f.level || +old.daysPerWeek !== +f.daysPerWeek) {
          U.confirm('Цель, уровень или количество тренировок изменились. Пересоздать план тренировок под новые параметры?', { ok: 'Пересоздать', title: 'Обновить план?' }).then((ok) => {
            if (!ok) return;
            DB.update((d) => { d.plan = PR.generate({ goal: f.goal, level: f.level, days: +f.daysPerWeek }); });
            U.toast('План обновлён');
          });
        }
      });

      U.$('[data-photo]', root).addEventListener('change', async (e) => {
        const file = e.target.files[0]; if (!file) return;
        try { const url = await U.resizeImage(file, 256); DB.update((d) => (d.profile.photo = url)); U.toast('Фото обновлено'); }
        catch (err) { U.toast('Не удалось загрузить фото', 'err'); }
      });
      U.$('[data-rest]', root).addEventListener('change', (e) => { DB.update((d) => (d.settings.restDefault = +e.target.value), true); U.toast('Сохранено', 'ok', 1000); });
      root.addEventListener('change', (e) => {
        const k = e.target.dataset.setting;
        if (k) { DB.update((d) => (d.settings[k] = e.target.checked), true); U.toast('Сохранено', 'ok', 1000); }
      });
      U.$('[data-import]', root).addEventListener('change', (e) => {
        const file = e.target.files[0]; if (!file) return;
        const r = new FileReader();
        r.onload = () => U.confirm('Текущие данные будут заменены данными из файла. Продолжить?', { ok: 'Импортировать' }).then((ok) => {
          if (!ok) return;
          try { DB.importData(r.result); U.toast('Данные импортированы'); } catch (err) { U.toast(err.message || 'Ошибка импорта', 'err'); }
        });
        r.readAsText(file);
      });

      root.addEventListener('click', async (e) => {
        if (e.target.closest('[data-delphoto]')) return DB.update((d) => (d.profile.photo = ''));
        if (e.target.closest('[data-testtimer]')) return FP.timer.start(5, 'Проверка таймера');
        if (e.target.closest('[data-export]')) { U.download(`fitplan-${U.today()}.json`, DB.exportData()); return U.toast('Файл сохранён'); }
        if (e.target.closest('[data-install]') && installEvt) { installEvt.prompt(); installEvt = null; return; }
        if (e.target.closest('[data-logout]')) {
          if (await U.confirm('Выйти из аккаунта?', { ok: 'Выйти' })) { FP.timer.stop(); DB.logout(); location.hash = '#/auth'; }
          return;
        }
        if (e.target.closest('[data-reset]')) {
          if (await U.confirm('Удалить все тренировки, план, вес и питание? Аккаунт останется.', { ok: 'Сбросить', danger: true })) { FP.timer.stop(); DB.resetData(); location.hash = '#/onboarding'; }
          return;
        }
        if (e.target.closest('[data-delacc]')) {
          if (await U.confirm('Аккаунт и все данные будут удалены без возможности восстановления.', { ok: 'Удалить навсегда', danger: true, title: 'Удаление аккаунта' })) { FP.timer.stop(); DB.deleteAccount(); location.hash = '#/auth'; }
          return;
        }
        if (e.target.closest('[data-password]')) {
          U.modal({
            title: 'Смена пароля',
            body: `<form class="form" onsubmit="return false"><label class="field"><span>Текущий пароль</span><input type="password" name="old" autocomplete="current-password"></label>
              <label class="field"><span>Новый пароль</span><input type="password" name="new1" autocomplete="new-password"></label>
              <label class="field"><span>Повторите пароль</span><input type="password" name="new2" autocomplete="new-password"></label><div class="form-err" data-err></div></form>`,
            actions: [{ label: 'Отмена' }, {
              label: 'Сменить', cls: 'btn-primary', onClick: (el, close) => {
                const f = U.formData(el), err = U.$('[data-err]', el);
                if (f.new1 !== f.new2) { err.textContent = 'Пароли не совпадают'; return false; }
                DB.changePassword(f.old, f.new1).then(() => { close(); U.toast('Пароль изменён'); }).catch((x) => (err.textContent = x.message));
                return false;
              }
            }]
          });
        }
      });
    }
  };
})();
