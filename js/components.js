/* FitPlan — общие компоненты интерфейса */
(function () {
  const U = FP.u, DB = FP.db, EX = FP.ex, ST = FP.stats;
  const C = {};

  C.groupChips = (active, all = true) =>
    `<div class="chips" data-chips>${all ? `<button class="chip ${!active ? 'active' : ''}" data-group="">Все</button>` : ''}${Object.entries(EX.GROUPS).map(([k, v]) => `<button class="chip ${active === k ? 'active' : ''}" data-group="${k}">${v}</button>`).join('')}</div>`;

  C.exRow = (ex, right = '') => `
    <div class="ex-row">
      <div class="ex-thumb">${FP.fig.svg(ex.anim)}</div>
      <div class="ex-row-main"><div class="ex-row-name">${U.esc(ex.name)}</div><div class="ex-row-sub">${U.esc(EX.groupName(ex.group))} · ${U.esc(ex.muscles.join(', '))}</div></div>
      ${right}
    </div>`;

  /* Выбор упражнения из библиотеки */
  C.pickExercise = ({ title = 'Выберите упражнение', onPick, group = '' } = {}) => {
    let q = '', g = group;
    const list = () => EX.list().filter((e) => (!g || e.group === g) && (!q || (e.name + ' ' + e.muscles.join(' ')).toLowerCase().includes(q)));
    const paint = (el) => {
      const items = list();
      U.$('.pick-list', el).innerHTML = items.length
        ? items.map((e) => `<button class="pick-item" data-pick="${e.id}">${C.exRow(e, `<span class="pick-plus">${U.icon('plus', 18)}</span>`)}</button>`).join('')
        : `<div class="empty-sm">Ничего не найдено</div>`;
    };
    U.modal({
      title, wide: true,
      body: `<div class="search">${U.icon('search', 18)}<input type="search" placeholder="Поиск упражнения" data-q></div>${C.groupChips(g)}<div class="pick-list"></div>
        <button class="btn btn-ghost btn-block" data-newex>${U.icon('plus', 18)} Создать своё упражнение</button>`,
      onOpen: (el, close) => {
        paint(el);
        U.$('[data-q]', el).addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); paint(el); });
        U.$('[data-chips]', el).addEventListener('click', (e) => {
          const b = e.target.closest('[data-group]'); if (!b) return;
          g = b.dataset.group;
          U.$$('[data-group]', el).forEach((x) => x.classList.toggle('active', x === b));
          paint(el);
        });
        el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-pick]');
          if (b) { close(); onPick && onPick(b.dataset.pick); }
          if (e.target.closest('[data-newex]')) { close(); C.editCustomExercise(null, (id) => onPick && onPick(id)); }
        });
      }
    });
  };

  /* Создание / редактирование собственного упражнения */
  C.editCustomExercise = (exId, onSaved) => {
    const d = DB.data();
    const ex = exId ? d.customExercises.find((x) => x.id === exId) : null;
    const v = ex || { name: '', group: 'chest', muscles: [], secondary: [], equip: '', type: 'isolation', kind: 'weight', anim: 'curl', tips: [] };
    U.modal({
      title: ex ? 'Редактировать упражнение' : 'Новое упражнение',
      body: `<form class="form" onsubmit="return false">
        <label class="field"><span>Название</span><input name="name" required value="${U.esc(v.name)}" placeholder="Например: Жим в Смите"></label>
        <div class="grid2">
          <label class="field"><span>Группа мышц</span><select name="group">${Object.entries(EX.GROUPS).map(([k, l]) => `<option value="${k}" ${v.group === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="field"><span>Тип</span><select name="kind"><option value="weight" ${v.kind === 'weight' ? 'selected' : ''}>С весом</option><option value="body" ${v.kind === 'body' ? 'selected' : ''}>Свой вес</option><option value="time" ${v.kind === 'time' ? 'selected' : ''}>На время</option></select></label>
        </div>
        <label class="field"><span>Работающие мышцы (через запятую)</span><input name="muscles" value="${U.esc(v.muscles.join(', '))}" placeholder="Грудь, Трицепс"></label>
        <label class="field"><span>Инвентарь</span><input name="equip" value="${U.esc(v.equip)}" placeholder="Тренажёр Смита"></label>
        <label class="field"><span>Схема анимации</span><select name="anim">${EX.ANIMS.map(([k, l]) => `<option value="${k}" ${v.anim === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <div class="anim-preview">${FP.fig.svg(v.anim, { play: true })}</div>
        <label class="field"><span>Советы по технике (каждый с новой строки)</span><textarea name="tips" rows="3">${U.esc(v.tips.join('\n'))}</textarea></label>
      </form>`,
      actions: [
        { label: 'Отмена' },
        {
          label: 'Сохранить', cls: 'btn-primary', onClick: (el) => {
            const f = U.formData(el);
            if (!f.name.trim()) { U.toast('Введите название', 'err'); return false; }
            const obj = {
              id: ex ? ex.id : 'c_' + U.uid(), custom: true, name: f.name.trim(), group: f.group, kind: f.kind, anim: f.anim,
              muscles: f.muscles.split(',').map((s) => s.trim()).filter(Boolean), secondary: [], equip: f.equip.trim(),
              type: 'isolation', tips: f.tips.split('\n').map((s) => s.trim()).filter(Boolean)
            };
            if (!obj.muscles.length) obj.muscles = [EX.groupName(obj.group)];
            DB.update((dd) => {
              const i = dd.customExercises.findIndex((x) => x.id === obj.id);
              if (i >= 0) dd.customExercises[i] = obj; else dd.customExercises.push(obj);
            });
            U.toast(ex ? 'Упражнение обновлено' : 'Упражнение создано');
            onSaved && onSaved(obj.id);
          }
        }
      ],
      onOpen: (el) => {
        U.$('[name=anim]', el).addEventListener('change', (e) => {
          U.$('.anim-preview', el).innerHTML = FP.fig.svg(e.target.value, { play: true });
          FP.fig.mount(el);
        });
        FP.fig.mount(el);
      }
    });
  };

  /* Запись веса тела */
  C.logWeight = () => {
    const d = DB.data();
    const cur = ST.currentWeight(d);
    U.modal({
      title: 'Вес тела',
      body: `<form class="form" onsubmit="return false">
        <div class="grid2">
          <label class="field"><span>Вес, кг</span><input name="value" type="number" inputmode="decimal" step="0.1" min="20" max="400" value="${cur}"></label>
          <label class="field"><span>Дата</span><input name="date" type="date" value="${U.today()}" max="${U.today()}"></label>
        </div></form>`,
      actions: [
        { label: 'Отмена' },
        {
          label: 'Сохранить', cls: 'btn-primary', onClick: (el) => {
            const f = U.formData(el), v = U.round(U.num(f.value), 1);
            if (v < 20 || v > 400) { U.toast('Введите корректный вес', 'err'); return false; }
            DB.update((dd) => {
              const i = dd.weights.findIndex((w) => w.date === f.date);
              if (i >= 0) dd.weights[i].value = v; else dd.weights.push({ date: f.date, value: v });
              dd.weights.sort((a, b) => (a.date < b.date ? -1 : 1));
              dd.profile.weight = dd.weights[dd.weights.length - 1].value;
            });
            U.toast('Вес записан');
          }
        }
      ]
    });
  };

  /* Детали тренировки из истории */
  C.workoutDetail = (id) => {
    const d = DB.data();
    const w = d.workouts.find((x) => x.id === id);
    if (!w) return;
    const prs = w.prs || [];
    U.modal({
      title: w.dayName || 'Тренировка', wide: true,
      body: `<div class="muted mb">${U.cap(U.fmtDate(w.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</div>
        <div class="stat-row">
          <div class="mini-stat"><b>${U.fmtMinutes(w.duration || 0)}</b><span>время</span></div>
          <div class="mini-stat"><b>${U.fmtNum(ST.volume(w))} кг</b><span>объём</span></div>
          <div class="mini-stat"><b>${ST.setCount(w)}</b><span>подходов</span></div>
        </div>
        ${prs.length ? `<div class="pr-box">${U.icon('trophy', 18)} Новые рекорды: ${prs.map((p) => `${U.esc(EX.get(p.exId).name)} — ${p.value} кг${p.type === '1rm' ? ' (1ПМ)' : ''}`).join('; ')}</div>` : ''}
        ${w.exercises.map((ex) => {
          const e = EX.get(ex.exId), sets = ST.setsOf(ex);
          return `<div class="hist-ex"><div class="hist-ex-name"><a href="#/exercise/${encodeURIComponent(ex.exId)}" data-close>${U.esc(e.name)}</a></div>
            <div class="set-pills">${sets.length ? sets.map((s, i) => `<span class="set-pill"><i>${i + 1}</i>${fmtSet(e, s)}</span>`).join('') : '<span class="muted">не выполнено</span>'}</div></div>`;
        }).join('')}
        ${w.note ? `<div class="note">${U.esc(w.note)}</div>` : ''}`,
      actions: [
        {
          label: `${U.icon('trash', 16)} Удалить`, cls: 'btn-ghost danger-text', onClick: () => {
            U.confirm('Удалить тренировку из истории?', { ok: 'Удалить', danger: true }).then((ok) => {
              if (!ok) return;
              DB.update((dd) => { dd.workouts = dd.workouts.filter((x) => x.id !== id); });
              U.toast('Тренировка удалена');
            });
          }
        },
        { label: 'Закрыть', cls: 'btn-primary' }
      ]
    });
  };

  function fmtSet(e, s) {
    if (e.kind === 'time') return `${s.r} ${C.timeUnit(e)}`;
    if (!+s.w) return `${s.r} повт.`;
    return `${U.fmtNum(s.w, 2)} × ${s.r}`;
  }
  C.fmtSet = fmtSet;
  C.timeUnit = (e) => (e.group === 'cardio' ? 'мин' : 'сек');

  /* ---------- Демо-данные ---------- */
  C.fillDemo = (d) => {
    const today = new Date();
    Object.assign(d.profile, { sex: 'm', age: 27, height: 180, weight: 78.4, startWeight: 82, targetWeight: 76, goal: 'fat', level: 'intermediate', daysPerWeek: 4, activity: 1.55 });
    d.plan = FP.prog.generate({ goal: 'fat', level: 'intermediate', days: 4, program: 'ul4', weekdays: [0, 1, 3, 4] });
    d.onboarded = true;
    const base = { bench_press: 60, barbell_row: 50, ohp: 37.5, lat_pulldown: 50, db_curl: 12, pushdown: 25, squat: 80, rdl: 70, leg_press: 140, leg_curl: 35, calf_raise: 60, incline_db_press: 22, seated_row: 50, db_shoulder_press: 18, lateral_raise: 8, hammer_curl: 14, overhead_ext: 16, deadlift: 100, bulgarian: 14, hip_thrust: 80, leg_extension: 40, seated_calf: 40 };
    const workouts = [];
    let dayIdx = 0;
    for (let i = 56; i >= 1; i--) {
      const date = U.addDays(today, -i);
      if (!d.plan.weekdays.includes(U.weekday(date))) continue;
      if (Math.random() < 0.1) continue; // иногда пропуски
      const day = d.plan.days[dayIdx % d.plan.days.length];
      dayIdx++;
      const week = Math.floor((56 - i) / 7);
      const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 18, 30).getTime();
      const exercises = day.exercises.map((pe) => {
        const e = EX.get(pe.exId);
        const sets = [];
        for (let s = 0; s < pe.sets; s++) {
          if (e.kind === 'time') sets.push({ w: 0, r: e.group === 'cardio' ? 20 : 45 + week * 5 });
          else if (e.kind === 'body') sets.push({ w: 0, r: 8 + Math.floor(week / 2) + (s === 0 ? 2 : 0) });
          else {
            const b = base[pe.exId] || 20;
            const w = Math.round((b + b * 0.025 * week) / 2.5) * 2.5;
            sets.push({ w, r: 12 - Math.min(s, 2) - (Math.random() < 0.3 ? 1 : 0) });
          }
        }
        return { exId: pe.exId, sets };
      });
      const duration = 3000 + Math.round(Math.random() * 1500);
      workouts.push({ id: U.uid(), date: U.dateKey(date), start, end: start + duration * 1000, duration, planDayId: day.id, dayName: day.name, exercises, prs: [] });
    }
    d.workouts = workouts;
    d.workouts.forEach((w) => (w.prs = ST.detectPRs(d, w)));
    d.weights = [];
    for (let i = 56; i >= 0; i -= 4) {
      const v = 82 - (56 - i) * 0.065 + (Math.random() - 0.5) * 0.6;
      d.weights.push({ date: U.dateKey(U.addDays(today, -i)), value: U.round(v, 1) });
    }
    d.profile.weight = d.weights[d.weights.length - 1].value;
    const k = U.today();
    const F = FP.food.FOODS;
    const add = (meal, idx, g) => { const f = F[idx]; return { id: U.uid(), meal, name: f.name, grams: g, kcal: Math.round(f.kcal * g / 100), p: U.round(f.p * g / 100), f: U.round(f.f * g / 100), c: U.round(f.c * g / 100) }; };
    d.nutrition[k] = { items: [add('breakfast', 23, 70), add('breakfast', 10, 120), add('breakfast', 33, 120), add('lunch', 0, 200), add('lunch', 20, 200), add('lunch', 42, 150)], water: 1250 };
  };

  FP.ui = C;
})();
