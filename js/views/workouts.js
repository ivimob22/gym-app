/* FitPlan — план тренировок: генератор, готовые программы, редактирование дней */
(function () {
  const U = FP.u, DB = FP.db, PR = FP.prog, EX = FP.ex, ST = FP.stats;

  const restLabel = (s) => (!+s ? '—' : s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} мин` : `${s} сек`);
  FP.restLabel = restLabel;

  function weekdayOfDay(plan, idx) {
    const wd = plan.weekdays || [];
    return wd.length ? U.WD_SHORT[wd[idx % wd.length]] : '';
  }

  /* ---------- Мастер создания плана ---------- */
  function planWizard(preset = {}) {
    const p = DB.data().profile;
    const st = Object.assign({ goal: p.goal, level: p.level, days: +p.daysPerWeek || 3, program: 'auto', weekdays: null }, preset);
    st.weekdays = st.weekdays || PR.DEFAULT_WEEKDAYS[st.days].slice();
    const body = () => {
      const rec = PR.autoProgram(+st.days, st.level);
      return `
        <div class="form">
          <div class="field"><span>Цель</span>${U.segmented('goal', Object.entries(PR.GOALS).map(([k, g]) => [k, g.short]), st.goal)}</div>
          <div class="field"><span>Уровень подготовки</span>${U.segmented('level', Object.entries(PR.LEVELS), st.level)}</div>
          <div class="field"><span>Тренировок в неделю</span><div class="day-count">${[2, 3, 4, 5, 6].map((n) => `<button type="button" class="dc ${+st.days === n ? 'active' : ''}" data-days="${n}">${n}</button>`).join('')}</div></div>
          <div class="field"><span>Дни недели</span><div class="weekdays">${U.WD_SHORT.map((w, i) => `<button type="button" class="wd ${st.weekdays.includes(i) ? 'active' : ''}" data-wd="${i}">${w}</button>`).join('')}</div></div>
          <div class="field"><span>Программа</span>
            <div class="prog-list">
              <button type="button" class="prog ${st.program === 'auto' ? 'active' : ''}" data-prog="auto"><b>${U.icon('sparkle', 16)} Подобрать автоматически</b><small>Рекомендуем: ${PR.TEMPLATES[rec].name}</small></button>
              ${Object.entries(PR.TEMPLATES).filter(([, t]) => t.days === +st.days).map(([k, t]) => `<button type="button" class="prog ${st.program === k ? 'active' : ''}" data-prog="${k}"><b>${t.name}</b><small>${t.desc}</small></button>`).join('')}
            </div>
          </div>
        </div>`;
    };
    U.modal({
      title: 'Персональный план', wide: true, body: body(),
      actions: [
        { label: 'Отмена' },
        {
          label: `${U.icon('sparkle', 16)} Сгенерировать`, cls: 'btn-primary', onClick: () => {
            if (st.weekdays.length !== +st.days) { U.toast(`Выберите ${st.days} ${U.plural(+st.days, ['день', 'дня', 'дней'])} недели`, 'err'); return false; }
            const apply = () => {
              DB.update((d) => {
                d.plan = PR.generate(st);
                Object.assign(d.profile, { goal: st.goal, level: st.level, daysPerWeek: +st.days });
              });
              U.toast('Новый план создан');
            };
            if (DB.data().plan) U.confirm('Текущий план будет заменён новым. История тренировок сохранится.', { ok: 'Заменить' }).then((ok) => ok && apply());
            else apply();
          }
        }
      ],
      onOpen: (el) => {
        const mb = U.$('.modal-body', el);
        const rebind = () => U.bindSegments(mb, (k, v) => { st[k] = v; if (k === 'level') { mb.innerHTML = body(); rebind(); } });
        rebind();
        mb.addEventListener('click', (e) => {
          const dc = e.target.closest('[data-days]');
          if (dc) { st.days = +dc.dataset.days; st.weekdays = PR.DEFAULT_WEEKDAYS[st.days].slice(); st.program = 'auto'; }
          const wd = e.target.closest('[data-wd]');
          if (wd) {
            const i = +wd.dataset.wd;
            if (st.weekdays.includes(i)) st.weekdays = st.weekdays.filter((x) => x !== i);
            else { if (st.weekdays.length >= st.days) st.weekdays.shift(); st.weekdays.push(i); }
          }
          const pg = e.target.closest('[data-prog]');
          if (pg) st.program = pg.dataset.prog;
          if (dc || wd || pg) { mb.innerHTML = body(); rebind(); }
        });
      }
    });
  }
  FP.planWizard = planWizard;

  /* Изменение расписания */
  function editSchedule() {
    const plan = DB.data().plan;
    let wd = (plan.weekdays || []).slice();
    const body = () => `<p class="muted">Выберите дни недели для тренировок. Дни плана выполняются по очереди.</p>
      <div class="weekdays">${U.WD_SHORT.map((w, i) => `<button type="button" class="wd ${wd.includes(i) ? 'active' : ''}" data-wd="${i}">${w}</button>`).join('')}</div>
      <p class="tiny muted mt">Выбрано: ${wd.length}. В плане ${plan.days.length} ${U.plural(plan.days.length, ['день', 'дня', 'дней'])}.</p>`;
    U.modal({
      title: 'Расписание', body: body(),
      actions: [{ label: 'Отмена' }, {
        label: 'Сохранить', cls: 'btn-primary', onClick: () => {
          if (!wd.length) { U.toast('Выберите хотя бы один день', 'err'); return false; }
          DB.update((d) => { d.plan.weekdays = wd.sort((a, b) => a - b); d.profile.daysPerWeek = wd.length; });
          U.toast('Расписание обновлено');
        }
      }],
      onOpen: (el) => {
        const mb = U.$('.modal-body', el);
        mb.addEventListener('click', (e) => {
          const b = e.target.closest('[data-wd]'); if (!b) return;
          const i = +b.dataset.wd;
          wd = wd.includes(i) ? wd.filter((x) => x !== i) : wd.concat(i);
          mb.innerHTML = body();
        });
      }
    });
  }

  /* Быстрая запись выполненных отметок в историю */
  function quickLog(day) {
    const d = DB.data(), k = U.today(), checks = d.checks[k] || {};
    const done = day.exercises.filter((e) => checks[e.id]);
    if (!done.length) return;
    const now = Date.now();
    const w = {
      id: U.uid(), date: k, start: now - 3600 * 1000, end: now, duration: PR.estimateMinutes({ exercises: done }) * 60,
      planDayId: day.id, dayName: day.name, note: 'Записано по отметкам в плане',
      exercises: done.map((pe) => {
        const last = ST.lastPerformance(d, pe.exId);
        const reps = parseInt(pe.reps, 10) || 10;
        return { exId: pe.exId, sets: Array.from({ length: +pe.sets || 1 }, (_, i) => ({ w: last ? (last.sets[Math.min(i, last.sets.length - 1)].w || 0) : 0, r: reps })) };
      })
    };
    DB.update((dd) => {
      w.prs = ST.detectPRs(dd, w);
      dd.workouts.push(w);
      dd.workouts.sort((a, b) => a.start - b.start);
    });
    U.toast('Тренировка записана в историю');
  }

  FP.views.workouts = {
    title: 'Тренировки',
    render() {
      const d = DB.data(), plan = d.plan;
      const head = `
        <header class="page-head">
          <div><div class="muted">Персональный план</div><h1>Тренировки</h1></div>
          <button class="btn btn-primary" data-wizard>${U.icon('sparkle', 16)} <span class="hide-xs">Новый план</span></button>
        </header>`;
      const ready = `
        <h2 class="section-title">Готовые программы</h2>
        <div class="programs">${Object.entries(PR.TEMPLATES).map(([k, t]) => `
          <div class="card program ${plan && plan.programKey === k ? 'current' : ''}">
            <div class="program-top"><span class="tag">${t.days} ${U.plural(t.days, ['день', 'дня', 'дней'])}</span>${plan && plan.programKey === k ? '<span class="tag tag-accent">Текущая</span>' : ''}</div>
            <h3>${t.name}</h3>
            <p class="muted small">${t.desc}</p>
            <div class="program-days">${t.list.map((x) => `<span>${U.esc(x.name)}</span>`).join('')}</div>
            <button class="btn btn-ghost btn-sm" data-apply="${k}">Выбрать программу</button>
          </div>`).join('')}
        </div>`;
      if (!plan) {
        return `${head}<div class="card empty">${U.icon('dumbbell', 40)}<h3>У вас пока нет плана</h3><p class="muted">Ответьте на 3 вопроса — и мы составим индивидуальную программу.</p>
          <button class="btn btn-primary btn-lg" data-wizard>${U.icon('sparkle', 16)} Создать план</button></div>${ready}`;
      }
      const checks = d.checks[U.today()] || {};
      const nextIdx = PR.nextDayIndex(d);
      return `${head}
        <div class="card plan-summary">
          <div class="plan-summary-main">
            <h2>${U.esc(plan.name)}</h2>
            <div class="chips-static">
              <span class="tag tag-accent">${U.icon(PR.GOALS[plan.goal].icon, 14)} ${PR.GOALS[plan.goal].name}</span>
              <span class="tag">${PR.LEVELS[plan.level]}</span>
              <span class="tag">${plan.days.length} ${U.plural(plan.days.length, ['тренировка', 'тренировки', 'тренировок'])} в неделю</span>
            </div>
          </div>
          <button class="sched" data-schedule title="Изменить расписание">
            ${U.WD_SHORT.map((w, i) => `<span class="${plan.weekdays.includes(i) ? 'on' : ''}">${w}</span>`).join('')}
            ${U.icon('edit', 16, 'muted')}
          </button>
        </div>

        <div class="days">
          ${plan.days.map((day, idx) => {
            const doneN = day.exercises.filter((e) => checks[e.id]).length;
            return `
            <div class="card day-card ${idx === nextIdx && !d.active ? 'next' : ''}">
              <div class="day-head">
                <div class="day-num">${idx + 1}</div>
                <div class="day-title">
                  <h3>${U.esc(day.name)} ${idx === nextIdx ? '<span class="tag tag-accent">Следующая</span>' : ''}</h3>
                  <div class="muted small">${U.esc(day.focus || '')} · ~${PR.estimateMinutes(day)} мин</div>
                </div>
                <a class="icon-btn" href="#/day/${day.id}" aria-label="Редактировать день">${U.icon('edit', 18)}</a>
              </div>
              <div class="day-ex">
                ${day.exercises.map((pe) => {
                  const e = EX.get(pe.exId);
                  return `<div class="plan-ex ${checks[pe.id] ? 'checked' : ''}">
                    <button class="check" data-check="${pe.id}" aria-label="Отметить выполненным">${U.icon('check', 16)}</button>
                    <a class="plan-ex-main" href="#/exercise/${encodeURIComponent(pe.exId)}">
                      <div class="plan-ex-name">${U.esc(e.name)}</div>
                      <div class="plan-ex-sub"><span>${pe.sets} × ${U.esc(pe.reps)}</span><span>${U.icon('timer', 13)} ${restLabel(pe.rest)}</span><span class="muted">${U.esc(EX.groupName(e.group))}</span></div>
                    </a>
                  </div>`;
                }).join('') || '<div class="empty-sm">Нет упражнений — добавьте в редакторе дня</div>'}
              </div>
              <div class="day-actions">
                ${doneN ? `<button class="btn btn-ghost btn-sm" data-quicklog="${day.id}">${U.icon('check', 16)} Записать отмеченные (${doneN})</button>` : `<span class="muted small">${day.exercises.length} ${U.plural(day.exercises.length, ['упражнение', 'упражнения', 'упражнений'])}</span>`}
                <button class="btn btn-primary btn-sm" data-startday="${day.id}" ${!day.exercises.length ? 'disabled' : ''}>${U.icon('play', 14)} Начать</button>
              </div>
            </div>`;
          }).join('')}
          <button class="card add-day" data-addday>${U.icon('plus', 22)}<span>Добавить тренировочный день</span></button>
        </div>
        ${ready}`;
    },
    mount(root) {
      root.addEventListener('click', (e) => {
        if (e.target.closest('[data-wizard]')) return planWizard();
        if (e.target.closest('[data-schedule]')) return editSchedule();
        const ap = e.target.closest('[data-apply]');
        if (ap) {
          const t = PR.TEMPLATES[ap.dataset.apply];
          return planWizard({ days: t.days, program: ap.dataset.apply });
        }
        const ck = e.target.closest('[data-check]');
        if (ck) {
          const id = ck.dataset.check, k = U.today();
          DB.update((d) => {
            const c = d.checks[k] || (d.checks[k] = {});
            if (c[id]) delete c[id]; else c[id] = true;
            // чистим старые отметки
            Object.keys(d.checks).forEach((key) => { if (key < U.dateKey(U.addDays(new Date(), -7))) delete d.checks[key]; });
          });
          return;
        }
        const ql = e.target.closest('[data-quicklog]');
        if (ql) {
          const day = DB.data().plan.days.find((x) => x.id === ql.dataset.quicklog);
          return U.confirm('Записать отмеченные упражнения как выполненную тренировку? Веса возьмём из прошлого раза — их можно будет посмотреть в истории.', { ok: 'Записать' }).then((ok) => ok && quickLog(day));
        }
        const sd = e.target.closest('[data-startday]');
        if (sd) return FP.startWorkout(sd.dataset.startday);
        if (e.target.closest('[data-addday]')) {
          const id = U.uid();
          DB.update((d) => d.plan.days.push({ id, name: `День ${d.plan.days.length + 1}`, focus: '', exercises: [] }), true);
          FP.app.go('day/' + id);
        }
      });
    }
  };

  /* ---------- Редактор дня ---------- */
  FP.views.day = {
    title: 'Редактор дня',
    render(id) {
      const d = DB.data();
      const day = d.plan && d.plan.days.find((x) => x.id === id);
      if (!day) return `<div class="card empty"><h3>День не найден</h3><a class="btn btn-primary" href="#/workouts">К плану</a></div>`;
      return `
        <header class="page-head">
          <a class="icon-btn" href="#/workouts" aria-label="Назад">${U.icon('left', 22)}</a>
          <div class="grow"><div class="muted">Редактирование</div><h1>${U.esc(day.name)}</h1></div>
        </header>
        <div class="card form">
          <div class="grid2">
            <label class="field"><span>Название дня</span><input data-field="name" value="${U.esc(day.name)}"></label>
            <label class="field"><span>Мышечные группы</span><input data-field="focus" value="${U.esc(day.focus || '')}" placeholder="Например: Грудь · Трицепс"></label>
          </div>
        </div>
        <div class="edit-list">
          ${day.exercises.map((pe, i) => {
            const e = EX.get(pe.exId);
            return `<div class="card edit-ex" data-pe="${pe.id}">
              <div class="edit-ex-top">
                <div class="ex-thumb sm">${FP.fig.svg(e.anim)}</div>
                <div class="grow"><div class="plan-ex-name">${i + 1}. ${U.esc(e.name)}</div><div class="muted small">${U.esc(e.muscles.join(', '))}</div></div>
                <div class="edit-tools">
                  <button class="icon-btn" data-move="-1" ${i === 0 ? 'disabled' : ''} aria-label="Вверх">${U.icon('up', 18)}</button>
                  <button class="icon-btn" data-move="1" ${i === day.exercises.length - 1 ? 'disabled' : ''} aria-label="Вниз">${U.icon('down', 18)}</button>
                  <button class="icon-btn" data-replace aria-label="Заменить">${U.icon('swap', 18)}</button>
                  <button class="icon-btn danger-text" data-remove aria-label="Удалить">${U.icon('trash', 18)}</button>
                </div>
              </div>
              <div class="grid3">
                <label class="field sm"><span>Подходы</span><input type="number" inputmode="numeric" min="1" max="12" data-num="sets" value="${pe.sets}"></label>
                <label class="field sm"><span>Повторения</span><input data-num="reps" value="${U.esc(pe.reps)}" placeholder="8-12"></label>
                <label class="field sm"><span>Отдых, сек</span><input type="number" inputmode="numeric" min="0" max="600" step="15" data-num="rest" value="${pe.rest}"></label>
              </div>
            </div>`;
          }).join('') || '<div class="card empty-sm">В этом дне пока нет упражнений</div>'}
        </div>
        <button class="btn btn-primary btn-lg btn-block" data-add>${U.icon('plus', 18)} Добавить упражнение</button>
        <div class="row-between mt2">
          <button class="btn btn-ghost danger-text" data-delday>${U.icon('trash', 16)} Удалить день</button>
          <a class="btn btn-ghost" href="#/workouts">${U.icon('check', 16)} Готово</a>
        </div>`;
    },
    mount(root, id) {
      const mut = (fn, silent) => DB.update((d) => { const day = d.plan.days.find((x) => x.id === id); if (day) fn(day, d); }, silent);
      root.addEventListener('change', (e) => {
        const f = e.target.dataset.field;
        if (f) { mut((day) => (day[f] = e.target.value.trim() || day[f]), true); if (f === 'name') U.$('h1', root).textContent = e.target.value; return; }
        const n = e.target.dataset.num;
        if (n) {
          const peId = e.target.closest('[data-pe]').dataset.pe;
          mut((day) => {
            const pe = day.exercises.find((x) => x.id === peId);
            if (n === 'reps') pe.reps = e.target.value.trim() || pe.reps;
            else pe[n] = U.clamp(Math.round(U.num(e.target.value)), n === 'sets' ? 1 : 0, n === 'sets' ? 12 : 600);
          }, true);
          U.toast('Сохранено', 'ok', 1000);
        }
      });
      root.addEventListener('click', (e) => {
        const card = e.target.closest('[data-pe]');
        const peId = card && card.dataset.pe;
        const mv = e.target.closest('[data-move]');
        if (mv) return mut((day) => { const i = day.exercises.findIndex((x) => x.id === peId), j = i + +mv.dataset.move; [day.exercises[i], day.exercises[j]] = [day.exercises[j], day.exercises[i]]; });
        if (e.target.closest('[data-remove]')) return U.confirm('Удалить упражнение из дня?', { ok: 'Удалить', danger: true }).then((ok) => ok && mut((day) => (day.exercises = day.exercises.filter((x) => x.id !== peId))));
        if (e.target.closest('[data-replace]')) {
          const cur = EX.get(DB.data().plan.days.find((x) => x.id === id).exercises.find((x) => x.id === peId).exId);
          return FP.ui.pickExercise({ title: 'Заменить на…', group: cur.group, onPick: (exId) => { mut((day) => (day.exercises.find((x) => x.id === peId).exId = exId)); U.toast('Упражнение заменено'); } });
        }
        if (e.target.closest('[data-add]')) {
          return FP.ui.pickExercise({
            onPick: (exId) => {
              const d = DB.data(), e2 = EX.get(exId);
              const role = e2.group === 'cardio' ? 'cardio' : e2.group === 'abs' ? 'core' : e2.type === 'compound' ? 'acc' : 'iso';
              const sc = PR.schemeFor(d.plan.goal, role, d.plan.level, exId);
              mut((day) => day.exercises.push(Object.assign({ id: U.uid(), exId, role }, sc)));
              U.toast('Упражнение добавлено');
            }
          });
        }
        if (e.target.closest('[data-delday]')) {
          return U.confirm('Удалить этот тренировочный день из плана?', { ok: 'Удалить', danger: true }).then((ok) => {
            if (!ok) return;
            DB.update((d) => { d.plan.days = d.plan.days.filter((x) => x.id !== id); }, true);
            FP.app.go('workouts');
          });
        }
      });
    }
  };
})();
