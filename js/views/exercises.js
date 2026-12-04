/* FitPlan — библиотека упражнений и карточка упражнения */
(function () {
  const U = FP.u, DB = FP.db, EX = FP.ex, ST = FP.stats, PR = FP.prog;
  let query = '', group = '', onlyPlan = false;

  function planEntry(d, exId) {
    if (!d.plan) return null;
    for (const day of d.plan.days) {
      const pe = day.exercises.find((x) => x.exId === exId);
      if (pe) return { day, pe };
    }
    return null;
  }

  function listHtml() {
    const d = DB.data();
    const inPlan = new Set((d.plan ? d.plan.days.flatMap((x) => x.exercises.map((e) => e.exId)) : []));
    const items = EX.list().filter((e) =>
      (!group || e.group === group) && (!onlyPlan || inPlan.has(e.id)) &&
      (!query || (e.name + ' ' + e.muscles.join(' ') + ' ' + e.secondary.join(' ') + ' ' + e.equip).toLowerCase().includes(query)));
    if (!items.length) return `<div class="card empty-sm">Ничего не найдено. Попробуйте другой запрос или <button class="link-btn" data-newex>создайте своё упражнение</button>.</div>`;
    return items.map((e) => `
      <a class="card ex-card" href="#/exercise/${encodeURIComponent(e.id)}">
        <div class="ex-card-fig">${FP.fig.svg(e.anim)}</div>
        <div class="ex-card-body">
          <div class="ex-card-tags"><span class="tag">${EX.groupName(e.group)}</span>${inPlan.has(e.id) ? '<span class="tag tag-accent">В плане</span>' : ''}${e.custom ? '<span class="tag">Моё</span>' : ''}</div>
          <h3>${U.esc(e.name)}</h3>
          <div class="muted small">${U.esc(e.muscles.join(', '))}</div>
        </div>
      </a>`).join('');
  }

  FP.views.exercises = {
    title: 'Упражнения',
    render() {
      return `
        <header class="page-head">
          <div><div class="muted">${EX.list().length} упражнений с техникой</div><h1>Упражнения</h1></div>
          <button class="btn btn-ghost" data-newex>${U.icon('plus', 16)} <span class="hide-xs">Своё</span></button>
        </header>
        <div class="sticky-tools">
          <div class="search">${U.icon('search', 18)}<input type="search" placeholder="Поиск: название, мышца, инвентарь" value="${U.esc(query)}" data-q></div>
          ${FP.ui.groupChips(group)}
          <label class="toggle-line"><input type="checkbox" data-onlyplan ${onlyPlan ? 'checked' : ''}><span class="switch"></span> Только из моего плана</label>
        </div>
        <div class="ex-grid" data-list>${listHtml()}</div>`;
    },
    mount(root) {
      const list = U.$('[data-list]', root);
      const repaint = () => { list.innerHTML = listHtml(); };
      U.$('[data-q]', root).addEventListener('input', (e) => { query = e.target.value.trim().toLowerCase(); repaint(); });
      U.$('[data-onlyplan]', root).addEventListener('change', (e) => { onlyPlan = e.target.checked; repaint(); });
      root.addEventListener('click', (e) => {
        const g = e.target.closest('[data-group]');
        if (g) { group = g.dataset.group; U.$$('[data-group]', root).forEach((x) => x.classList.toggle('active', x === g)); repaint(); return; }
        if (e.target.closest('[data-newex]')) FP.ui.editCustomExercise(null, (id) => FP.app.go('exercise/' + id));
      });
    }
  };

  FP.views.exercise = {
    title: 'Упражнение',
    render(id) {
      const d = DB.data(), e = EX.get(id);
      const entry = planEntry(d, id);
      const role = e.group === 'cardio' ? 'cardio' : e.group === 'abs' ? 'core' : e.type === 'compound' ? 'main' : 'iso';
      const sc = entry ? entry.pe : PR.schemeFor(d.profile.goal, role, d.profile.level, id);
      const hist = ST.exerciseHistory(d, id);
      const rec = ST.records(d)[id];
      const weighted = e.kind === 'weight';
      const chartData = hist.slice(-20).map((h) => ({ label: U.fmtDate(h.date, { day: 'numeric', month: 'short' }), y: weighted ? U.round(h.best1rm, 1) : h.maxR }));
      return `
        <header class="page-head">
          <a class="icon-btn" href="#/exercises" onclick="if(history.length>1){history.back();return false}" aria-label="Назад">${U.icon('left', 22)}</a>
          <div class="grow"><div class="muted">${EX.groupName(e.group)} · ${U.esc(e.equip || '—')}</div><h1>${U.esc(e.name)}</h1></div>
          ${e.custom ? `<button class="icon-btn" data-editex aria-label="Редактировать">${U.icon('edit', 20)}</button>` : ''}
        </header>
        <div class="ex-detail">
          <div class="card tech-card">
            <div class="tech-fig">${FP.fig.svg(e.anim, { play: true })}</div>
            <div class="tech-caption">${U.icon('play', 12)} Анимация техники</div>
          </div>
          <div class="ex-detail-side">
            <div class="card">
              <h3 class="mb">Работающие мышцы</h3>
              <div class="muscle-list">
                ${e.muscles.map((m) => `<div class="muscle main"><i></i>${U.esc(m)}<span>основная</span></div>`).join('')}
                ${e.secondary.map((m) => `<div class="muscle"><i></i>${U.esc(m)}<span>вспомогательная</span></div>`).join('')}
              </div>
            </div>
            <div class="card">
              <h3 class="mb">${entry ? `В вашем плане · ${U.esc(entry.day.name)}` : 'Рекомендация для вашей цели'}</h3>
              <div class="stat-row">
                <div class="mini-stat"><b>${sc.sets}</b><span>подходов</span></div>
                <div class="mini-stat"><b>${U.esc(sc.reps)}</b><span>повторений</span></div>
                <div class="mini-stat"><b>${FP.restLabel(sc.rest)}</b><span>отдых</span></div>
              </div>
              <button class="btn btn-ghost btn-block mt" data-addplan>${U.icon('plus', 16)} Добавить в план</button>
            </div>
          </div>
        </div>
        <div class="card">
          <h3 class="mb">${U.icon('info', 18)} Техника выполнения</h3>
          <ol class="tips">${e.tips.map((t) => `<li>${U.esc(t)}</li>`).join('') || '<li class="muted">Советы не добавлены</li>'}</ol>
        </div>
        <div class="card">
          <div class="card-head"><h3>${U.icon('chart', 18)} Ваш прогресс</h3><span class="muted small">${weighted ? 'расчётный 1ПМ, кг' : 'макс. повторений'}</span></div>
          ${rec ? `<div class="stat-row mb">
            ${weighted ? `<div class="mini-stat"><b>${U.fmtNum(rec.maxW, 2)} кг</b><span>макс. вес ×${rec.maxWReps}</span></div><div class="mini-stat"><b>${U.fmtNum(rec.best1rm, 1)} кг</b><span>расч. 1ПМ</span></div>` : ''}
            <div class="mini-stat"><b>${rec.maxReps}</b><span>макс. повторений</span></div>
            <div class="mini-stat"><b>${hist.length}</b><span>тренировок</span></div>
          </div>` : ''}
          ${FP.chart.line({ data: chartData, unit: weighted ? 'кг' : 'повт.', height: 200, empty: 'Выполните упражнение в тренировке — здесь появится график' })}
          ${hist.length ? `<div class="hist-mini">${hist.slice(-5).reverse().map((h) => `<div class="row-between"><span class="muted">${U.fmtDate(h.date, { day: 'numeric', month: 'short' })}</span><span>${h.sets.map((s) => FP.ui.fmtSet(e, s)).join(' · ')}</span></div>`).join('')}</div>` : ''}
        </div>`;
    },
    mount(root, id) {
      root.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-editex]')) return FP.ui.editCustomExercise(id);
        if (ev.target.closest('[data-addplan]')) {
          const d = DB.data();
          if (!d.plan || !d.plan.days.length) { U.toast('Сначала создайте план', 'err'); return FP.app.go('workouts'); }
          U.modal({
            title: 'В какой день добавить?',
            body: `<div class="prog-list">${d.plan.days.map((day) => `<button class="prog" data-dayid="${day.id}"><b>${U.esc(day.name)}</b><small>${day.exercises.length} упражнений · ${U.esc(day.focus || '')}</small></button>`).join('')}</div>`,
            onOpen: (el, close) => el.addEventListener('click', (e2) => {
              const b = e2.target.closest('[data-dayid]'); if (!b) return;
              const e = EX.get(id);
              const role = e.group === 'cardio' ? 'cardio' : e.group === 'abs' ? 'core' : e.type === 'compound' ? 'acc' : 'iso';
              DB.update((dd) => {
                const day = dd.plan.days.find((x) => x.id === b.dataset.dayid);
                day.exercises.push(Object.assign({ id: U.uid(), exId: id, role }, PR.schemeFor(dd.plan.goal, role, dd.plan.level, id)));
              });
              close();
              U.toast('Добавлено в план');
            })
          });
        }
      });
    }
  };
})();
