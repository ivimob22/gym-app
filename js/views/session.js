/* FitPlan — выполнение тренировки: подходы, веса, таймер отдыха, завершение */
(function () {
  const U = FP.u, DB = FP.db, EX = FP.ex, ST = FP.stats;

  const firstNum = (reps) => parseInt(String(reps).match(/\d+/)?.[0] || '10', 10);

  function makeEx(d, exId, target) {
    const e = EX.get(exId);
    const last = ST.lastPerformance(d, exId);
    const n = (target && +target.sets) || 3;
    const repsT = target ? target.reps : (e.kind === 'time' ? (e.group === 'cardio' ? '15' : '45') : '10');
    return {
      uid: U.uid(), exId,
      rest: target && target.rest !== undefined ? +target.rest : d.settings.restDefault,
      target: { sets: n, reps: repsT },
      sets: Array.from({ length: n }, (_, i) => {
        const ls = last && last.sets[Math.min(i, last.sets.length - 1)];
        return { w: ls ? ls.w : '', r: '', pw: ls ? ls.w : '', pr: ls ? ls.r : '', done: false };
      })
    };
  }

  FP.session = {
    start(day) {
      DB.update((d) => {
        d.active = {
          id: U.uid(), planDayId: day.id, dayName: day.name, start: Date.now(), note: '',
          exercises: day.exercises.map((pe) => makeEx(d, pe.exId, pe))
        };
      }, true);
      FP.app.go('session');
    },
    startEmpty() {
      DB.update((d) => { d.active = { id: U.uid(), planDayId: null, dayName: 'Свободная тренировка', start: Date.now(), note: '', exercises: [] }; }, true);
      FP.app.go('session');
    }
  };

  function counts(a) {
    let done = 0, total = 0;
    a.exercises.forEach((e) => e.sets.forEach((s) => { total++; if (s.done) done++; }));
    return { done, total };
  }

  function setRow(e, ex, s, i) {
    const time = e.kind === 'time';
    const prev = s.pr !== '' && s.pr !== undefined ? (time ? `${s.pr}` : +s.pw ? `${U.fmtNum(s.pw, 2)}×${s.pr}` : `${s.pr}`) : '—';
    return `<div class="set-row ${s.done ? 'done' : ''}" data-set="${i}">
      <span class="set-n">${i + 1}</span>
      <span class="set-prev">${prev}</span>
      ${time ? '<span></span>' : `<input class="set-in" type="number" inputmode="decimal" step="0.5" min="0" data-k="w" value="${s.w === '' ? '' : s.w}" placeholder="${e.kind === 'body' ? '0' : s.pw || '0'}" aria-label="Вес">`}
      <input class="set-in" type="number" inputmode="numeric" min="0" data-k="r" value="${s.r}" placeholder="${firstNum(ex.target.reps)}" aria-label="Повторения">
      <button class="set-check" data-done aria-label="Подход выполнен">${U.icon('check', 18)}</button>
    </div>`;
  }

  function exCard(ex, idx) {
    const e = EX.get(ex.exId);
    const time = e.kind === 'time';
    const doneN = ex.sets.filter((s) => s.done).length;
    return `<div class="card sx ${doneN && doneN === ex.sets.length ? 'complete' : ''}" data-ex="${ex.uid}">
      <div class="sx-head">
        <button class="ex-thumb sm" data-tech aria-label="Техника">${FP.fig.svg(e.anim)}</button>
        <div class="grow">
          <a class="sx-name" href="#/exercise/${encodeURIComponent(ex.exId)}">${idx + 1}. ${U.esc(e.name)}</a>
          <div class="sx-sub"><span>Цель: ${ex.target.sets} × ${U.esc(ex.target.reps)}</span><button class="link-btn" data-rest>${U.icon('timer', 13)} ${FP.restLabel(ex.rest)}</button></div>
        </div>
        <span class="sx-count">${doneN}/${ex.sets.length}</span>
      </div>
      <div class="set-head"><span>№</span><span>Прошлый</span>${time ? '<span></span>' : `<span>${e.kind === 'body' ? '+кг' : 'кг'}</span>`}<span>${time ? FP.ui.timeUnit(e) : 'повт.'}</span><span></span></div>
      ${ex.sets.map((s, i) => setRow(e, ex, s, i)).join('')}
      <div class="sx-tools">
        <button class="btn btn-ghost btn-sm" data-addset>${U.icon('plus', 15)} Подход</button>
        <button class="btn btn-ghost btn-sm" data-delset ${ex.sets.length <= 1 ? 'disabled' : ''}>${U.icon('minus', 15)}</button>
        <span class="grow"></span>
        <button class="icon-btn" data-swap aria-label="Заменить">${U.icon('swap', 18)}</button>
        <button class="icon-btn danger-text" data-delex aria-label="Удалить">${U.icon('trash', 18)}</button>
      </div>
    </div>`;
  }

  function showTech(exId) {
    const e = EX.get(exId);
    U.modal({
      title: e.name,
      body: `<div class="tech-fig">${FP.fig.svg(e.anim, { play: true })}</div>
        <div class="chips-static mb">${e.muscles.map((m) => `<span class="tag tag-accent">${U.esc(m)}</span>`).join('')}${e.secondary.map((m) => `<span class="tag">${U.esc(m)}</span>`).join('')}</div>
        <ul class="tips">${e.tips.map((t) => `<li>${U.esc(t)}</li>`).join('')}</ul>`,
      onOpen: (el) => FP.fig.mount(el)
    });
  }

  function finish() {
    const d = DB.data(), a = d.active;
    const c = counts(a);
    const save = () => {
      const end = Date.now();
      const w = {
        id: a.id, date: U.dateKey(new Date(a.start)), start: a.start, end, duration: Math.round((end - a.start) / 1000),
        planDayId: a.planDayId, dayName: a.dayName, note: a.note || '',
        exercises: a.exercises.map((ex) => {
          const e = EX.get(ex.exId);
          return { exId: ex.exId, sets: ex.sets.filter((s) => s.done).map((s) => ({ w: U.num(s.w), r: Math.round(U.num(s.r)) || (e.kind === 'time' ? 0 : 0) })).filter((s) => s.r > 0) };
        }).filter((ex) => ex.sets.length)
      };
      DB.update((dd) => {
        w.prs = ST.detectPRs(dd, w);
        dd.workouts.push(w);
        dd.workouts.sort((x, y) => x.start - y.start);
        // отмечаем упражнения плана как выполненные сегодня
        const day = dd.plan && dd.plan.days.find((x) => x.id === a.planDayId);
        if (day) {
          const ck = dd.checks[w.date] || (dd.checks[w.date] = {});
          day.exercises.forEach((pe) => { if (w.exercises.some((x) => x.exId === pe.exId)) ck[pe.id] = true; });
        }
        dd.active = null;
      }, true);
      FP.timer.stop();
      FP.app.go('home');
      summary(w);
    };
    if (!c.done) {
      U.confirm('Не отмечено ни одного подхода. Завершить тренировку без сохранения?', { ok: 'Завершить', danger: true }).then((ok) => {
        if (!ok) return;
        DB.update((dd) => (dd.active = null), true);
        FP.timer.stop();
        FP.app.go('home');
      });
      return;
    }
    U.confirm(`Выполнено ${c.done} из ${c.total} подходов. Завершить и сохранить тренировку?`, { ok: 'Сохранить', title: 'Завершить тренировку' }).then((ok) => ok && save());
  }

  function summary(w) {
    U.modal({
      title: 'Тренировка завершена! 🎉',
      body: `<div class="summary">
        <div class="summary-badge">${U.icon('trophy', 40)}</div>
        <h3>${U.esc(w.dayName)}</h3>
        <div class="stat-row">
          <div class="mini-stat"><b>${U.fmtMinutes(w.duration)}</b><span>время</span></div>
          <div class="mini-stat"><b>${U.fmtNum(ST.volume(w))} кг</b><span>объём</span></div>
          <div class="mini-stat"><b>${ST.setCount(w)}</b><span>подходов</span></div>
        </div>
        ${w.prs.length ? `<div class="pr-box">${U.icon('trophy', 18)} <div><b>Новые личные рекорды!</b><br>${w.prs.map((p) => `${U.esc(EX.get(p.exId).name)} — ${p.value} кг${p.type === '1rm' ? ' (расч. 1ПМ)' : ''}`).join('<br>')}</div></div>` : '<p class="muted center">Отличная работа! Продолжайте в том же духе.</p>'}
      </div>`,
      actions: [{ label: 'К прогрессу', cls: 'btn-ghost', onClick: () => FP.app.go('progress') }, { label: 'Отлично', cls: 'btn-primary' }]
    });
    if (w.prs.length) setTimeout(() => U.toast(`Новых рекордов: ${w.prs.length}`, 'pr'), 400);
  }

  FP.views.session = {
    title: 'Тренировка',
    render() {
      const d = DB.data(), a = d.active;
      if (!a) {
        return `<div class="card empty">${U.icon('dumbbell', 40)}<h3>Нет активной тренировки</h3><p class="muted">Начните следующую тренировку из плана или свободную.</p>
          <div class="row-gap center-row"><button class="btn btn-primary" data-start>${U.icon('play', 16)} Начать тренировку</button><button class="btn btn-ghost" data-empty>Свободная тренировка</button></div></div>`;
      }
      const c = counts(a);
      return `
        <header class="page-head session-head">
          <a class="icon-btn" href="#/workouts" aria-label="Назад">${U.icon('left', 22)}</a>
          <div class="grow"><div class="muted"><span class="pulse"></span> Идёт тренировка · <b data-elapsed>${U.fmtDuration((Date.now() - a.start) / 1000)}</b></div><h1>${U.esc(a.dayName)}</h1></div>
          <button class="btn btn-primary" data-finish>${U.icon('check', 16)} <span class="hide-xs">Завершить</span></button>
        </header>
        <div class="session-progress card">
          <div class="row-between"><span>Прогресс</span><b data-count>${c.done} / ${c.total} подходов</b></div>
          <div class="progress"><i data-bar style="width:${c.total ? (c.done / c.total) * 100 : 0}%"></i></div>
        </div>
        <div class="sx-list">${a.exercises.map(exCard).join('') || '<div class="card empty-sm">Добавьте первое упражнение</div>'}</div>
        <button class="btn btn-ghost btn-block btn-lg" data-addex>${U.icon('plus', 18)} Добавить упражнение</button>
        <div class="card mt">
          <label class="field"><span>Заметка к тренировке</span><textarea rows="2" data-note placeholder="Самочувствие, наблюдения…">${U.esc(a.note || '')}</textarea></label>
        </div>
        <div class="row-gap mt2 session-bottom">
          <button class="btn btn-ghost danger-text" data-cancel>${U.icon('x', 16)} Отменить</button>
          <button class="btn btn-primary btn-lg grow" data-finish>${U.icon('check', 18)} Завершить тренировку</button>
        </div>`;
    },
    mount(root) {
      const a0 = DB.data().active;
      if (!a0) {
        root.addEventListener('click', (e) => { if (e.target.closest('[data-empty]')) FP.session.startEmpty(); });
        return;
      }
      const el = U.$('[data-elapsed]', root);
      const iv = setInterval(() => {
        const a = DB.data().active;
        if (!el.isConnected || !a) return clearInterval(iv);
        el.textContent = U.fmtDuration((Date.now() - a.start) / 1000);
      }, 1000);

      const exOf = (node) => { const a = DB.data().active; const card = node.closest('[data-ex]'); return card && a.exercises.find((x) => x.uid === card.dataset.ex); };
      const mut = (fn, silent = true) => DB.update((d) => fn(d.active, d), silent);
      const updateProgress = () => {
        const c = counts(DB.data().active);
        U.$('[data-count]', root).textContent = `${c.done} / ${c.total} подходов`;
        U.$('[data-bar]', root).style.width = `${c.total ? (c.done / c.total) * 100 : 0}%`;
      };

      root.addEventListener('input', (e) => {
        if (e.target.matches('[data-note]')) return mut((a) => (a.note = e.target.value));
        const k = e.target.dataset.k;
        if (!k) return;
        const ex = exOf(e.target), i = +e.target.closest('[data-set]').dataset.set;
        mut((a) => { a.exercises.find((x) => x.uid === ex.uid).sets[i][k] = e.target.value; });
        // подсказка для следующих подходов
        U.$$('[data-set]', e.target.closest('[data-ex]')).slice(i + 1).forEach((row) => {
          const inp = row.querySelector(`[data-k=${k}]`);
          if (inp && !inp.value && e.target.value) inp.placeholder = e.target.value;
        });
      });

      root.addEventListener('click', (e) => {
        if (e.target.closest('[data-finish]')) return finish();
        if (e.target.closest('[data-cancel]')) {
          return U.confirm('Отменить тренировку? Введённые данные не сохранятся.', { ok: 'Отменить тренировку', danger: true }).then((ok) => {
            if (!ok) return;
            DB.update((d) => (d.active = null), true);
            FP.timer.stop();
            FP.app.go('workouts');
          });
        }
        if (e.target.closest('[data-addex]')) {
          return FP.ui.pickExercise({ onPick: (exId) => { mut((a, d) => a.exercises.push(makeEx(d, exId, null))); FP.app.render(); } });
        }
        const ex = exOf(e.target);
        if (!ex) return;
        const e2 = EX.get(ex.exId);
        if (e.target.closest('[data-tech]')) return showTech(ex.exId);
        if (e.target.closest('[data-rest]')) return FP.timer.start(ex.rest || DB.data().settings.restDefault, e2.name);
        if (e.target.closest('[data-done]')) {
          const row = e.target.closest('[data-set]'), i = +row.dataset.set;
          let nowDone = false;
          mut((a) => {
            const s = a.exercises.find((x) => x.uid === ex.uid).sets[i];
            s.done = !s.done; nowDone = s.done;
            if (s.done) {
              const sets = a.exercises.find((x) => x.uid === ex.uid).sets;
              const prevSet = sets.slice(0, i).reverse().find((x) => x.w !== '' || x.r !== '');
              if (s.r === '' || s.r === undefined) s.r = prevSet && prevSet.r !== '' ? String(prevSet.r) : String(firstNum(ex.target.reps));
              if ((s.w === '' || s.w === undefined) && e2.kind !== 'time') {
                s.w = prevSet && prevSet.w !== '' ? String(prevSet.w) : s.pw !== '' && s.pw !== undefined ? String(s.pw) : '0';
              }
            }
          });
          const s = DB.data().active.exercises.find((x) => x.uid === ex.uid).sets[i];
          row.classList.toggle('done', s.done);
          const wIn = row.querySelector('[data-k=w]'), rIn = row.querySelector('[data-k=r]');
          if (wIn) wIn.value = s.w; rIn.value = s.r;
          const card = row.closest('[data-ex]');
          const exNow = DB.data().active.exercises.find((x) => x.uid === ex.uid);
          const dn = exNow.sets.filter((x) => x.done).length;
          card.querySelector('.sx-count').textContent = `${dn}/${exNow.sets.length}`;
          card.classList.toggle('complete', dn === exNow.sets.length);
          updateProgress();
          if (nowDone) {
            if (navigator.vibrate && DB.data().settings.vibration) navigator.vibrate(30);
            const c = counts(DB.data().active);
            if (c.done === c.total) { U.toast('Все подходы выполнены! Завершите тренировку 💪'); FP.timer.stop(); }
            else if (DB.data().settings.autoRest && ex.rest > 0) FP.timer.start(ex.rest, `${e2.name} · подход ${i + 1}`);
          }
          return;
        }
        if (e.target.closest('[data-addset]')) {
          mut((a) => { const x = a.exercises.find((y) => y.uid === ex.uid); const l = x.sets[x.sets.length - 1] || {}; x.sets.push({ w: l.w ?? '', r: '', pw: l.pw ?? '', pr: l.pr ?? '', done: false }); });
          return FP.app.render();
        }
        if (e.target.closest('[data-delset]')) { mut((a) => { const x = a.exercises.find((y) => y.uid === ex.uid); if (x.sets.length > 1) x.sets.pop(); }); return FP.app.render(); }
        if (e.target.closest('[data-delex]')) {
          return U.confirm(`Убрать «${e2.name}» из этой тренировки?`, { ok: 'Убрать', danger: true }).then((ok) => { if (ok) { mut((a) => (a.exercises = a.exercises.filter((x) => x.uid !== ex.uid))); FP.app.render(); } });
        }
        if (e.target.closest('[data-swap]')) {
          return FP.ui.pickExercise({
            title: 'Заменить на…', group: e2.group, onPick: (exId) => {
              mut((a, d) => { const i = a.exercises.findIndex((x) => x.uid === ex.uid); const n = makeEx(d, exId, Object.assign({}, ex.target, { rest: ex.rest })); a.exercises[i] = n; });
              FP.app.render();
            }
          });
        }
      });
    }
  };
})();
