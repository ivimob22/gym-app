/* FitPlan — прогресс: графики, сравнение периодов, история, рекорды */
(function () {
  const U = FP.u, DB = FP.db, ST = FP.stats, EX = FP.ex;
  let selEx = null, cmp = 'week', metric = '1rm';

  const TABS = [['overview', 'Обзор'], ['compare', 'Сравнение'], ['history', 'История'], ['records', 'Рекорды']];

  function overview(d) {
    const total = d.workouts.length;
    const mStart = U.startOfMonth();
    const monthCount = ST.inRange(d, mStart, new Date()).length;
    const vol = d.workouts.reduce((a, w) => a + ST.volume(w), 0);
    const minutes = Math.round(d.workouts.reduce((a, w) => a + (w.duration || 0), 0) / 60);
    const weights = d.weights.slice().sort((a, b) => (a.date < b.date ? -1 : 1));
    const wData = weights.map((w) => ({ label: U.fmtDate(w.date, { day: 'numeric', month: 'short' }), y: w.value }));
    const weekly = ST.weeklyCounts(d, 8);

    const logged = Array.from(new Set(d.workouts.flatMap((w) => w.exercises.filter((e) => ST.setsOf(e).length).map((e) => e.exId))));
    const loggedW = logged.filter((id) => EX.get(id).kind === 'weight');
    const options = loggedW.length ? loggedW : logged;
    if (!selEx || !options.includes(selEx)) {
      // самое частое упражнение
      const cnt = {};
      d.workouts.forEach((w) => w.exercises.forEach((e) => { if (options.includes(e.exId)) cnt[e.exId] = (cnt[e.exId] || 0) + 1; }));
      selEx = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || null;
    }
    const ex = selEx ? EX.get(selEx) : null;
    const hist = selEx ? ST.exerciseHistory(d, selEx) : [];
    const exData = hist.map((h) => ({
      label: U.fmtDate(h.date, { day: 'numeric', month: 'short' }),
      y: ex.kind !== 'weight' ? h.maxR : metric === '1rm' ? U.round(h.best1rm, 1) : metric === 'max' ? h.maxW : Math.round(h.volume)
    }));
    const gain = exData.length > 1 ? U.round(exData[exData.length - 1].y - exData[0].y, 1) : 0;
    const wDiff = weights.length > 1 ? U.round(weights[weights.length - 1].value - weights[0].value, 1) : 0;

    return `
      <div class="stats-grid four">
        <div class="card stat"><div class="stat-ic">${U.icon('dumbbell', 18)}</div><div class="stat-label">Всего тренировок</div><div class="stat-val">${total}</div><div class="stat-sub">${monthCount} в этом месяце</div></div>
        <div class="card stat"><div class="stat-ic">${U.icon('bolt', 18)}</div><div class="stat-label">Поднятый объём</div><div class="stat-val">${U.fmtNum(vol / 1000, 1)} <small>т</small></div><div class="stat-sub">за всё время</div></div>
        <div class="card stat"><div class="stat-ic">${U.icon('clock', 18)}</div><div class="stat-label">Время в зале</div><div class="stat-val">${U.fmtNum(minutes / 60, 1)} <small>ч</small></div><div class="stat-sub">в среднем ${total ? Math.round(minutes / total) : 0} мин</div></div>
        <div class="card stat"><div class="stat-ic">${U.icon('flame', 18)}</div><div class="stat-label">Серия</div><div class="stat-val">${ST.weekStreak(d)} <small>нед.</small></div><div class="stat-sub">без пропусков</div></div>
      </div>
      <div class="progress-grid">
        <div class="card">
          <div class="card-head"><h3>${U.icon('scale', 18)} Вес тела</h3><button class="btn btn-ghost btn-sm" data-logw>${U.icon('plus', 14)} Записать</button></div>
          <div class="chart-meta"><b>${U.fmtNum(ST.currentWeight(d), 1)} кг</b>${weights.length > 1 ? `<span class="${wDiff < 0 ? 'down' : wDiff > 0 ? 'up' : ''}">${wDiff > 0 ? '+' : ''}${wDiff} кг</span>` : ''}<span class="muted">цель: ${d.profile.targetWeight} кг</span></div>
          ${FP.chart.line({ data: wData, unit: 'кг', height: 200, empty: 'Записывайте вес, чтобы видеть динамику' })}
        </div>
        <div class="card">
          <div class="card-head"><h3>${U.icon('chart', 18)} Рабочие веса</h3></div>
          ${options.length ? `
            <select class="select" data-selex>${options.map((id) => `<option value="${U.esc(id)}" ${id === selEx ? 'selected' : ''}>${U.esc(EX.get(id).name)}</option>`).join('')}</select>
            ${ex.kind === 'weight' ? U.segmented('metric', [['1rm', '1ПМ'], ['max', 'Макс. вес'], ['vol', 'Объём']], metric) : ''}
            <div class="chart-meta"><b>${exData.length ? U.fmtNum(exData[exData.length - 1].y, 1) : 0} ${ex.kind === 'weight' ? 'кг' : 'повт.'}</b>${exData.length > 1 ? `<span class="${gain >= 0 ? 'up-good' : 'down'}">${gain > 0 ? '+' : ''}${U.fmtNum(gain, 1)} с начала</span>` : ''}</div>
            ${FP.chart.line({ data: exData, unit: ex.kind === 'weight' ? 'кг' : 'повт.', height: 200 })}`
            : '<div class="chart-empty">Завершите первую тренировку — здесь появится рост рабочих весов</div>'}
        </div>
        <div class="card">
          <div class="card-head"><h3>${U.icon('calendar', 18)} Тренировки по неделям</h3></div>
          ${FP.chart.bar({ data: weekly.map((w) => ({ label: w.label, y: w.count })), height: 180, highlightLast: true })}
        </div>
        <div class="card">
          <div class="card-head"><h3>${U.icon('bolt', 18)} Объём по неделям, т</h3></div>
          ${FP.chart.bar({ data: weekly.map((w) => ({ label: w.label, y: U.round(w.volume / 1000, 1) })), height: 180, highlightLast: true, fmt: (v) => U.fmtNum(v, 1) })}
        </div>
      </div>`;
  }

  function compare(d) {
    let curFrom, curTo, prevFrom, prevTo, curL, prevL;
    const now = new Date();
    if (cmp === 'week') {
      curFrom = U.startOfWeek(now); curTo = U.addDays(curFrom, 6);
      prevFrom = U.addDays(curFrom, -7); prevTo = U.addDays(curFrom, -1);
      curL = 'Эта неделя'; prevL = 'Прошлая неделя';
    } else {
      curFrom = U.startOfMonth(now); curTo = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      prevFrom = new Date(now.getFullYear(), now.getMonth() - 1, 1); prevTo = new Date(now.getFullYear(), now.getMonth(), 0);
      curL = U.MONTHS[now.getMonth()]; prevL = U.MONTHS[prevFrom.getMonth()];
    }
    const a = ST.periodStats(d, curFrom, curTo), b = ST.periodStats(d, prevFrom, prevTo);
    const row = (label, va, vb, fmt = (v) => U.fmtNum(v), goodUp = true) => {
      const diff = vb ? ((va - vb) / vb) * 100 : va ? 100 : 0;
      const cls = !diff ? '' : (diff > 0) === goodUp ? 'up-good' : 'down';
      return `<div class="cmp-row"><span class="cmp-l">${label}</span><b>${fmt(va)}</b><span class="muted">${fmt(vb)}</span><span class="cmp-d ${cls}">${diff ? `${diff > 0 ? '▲' : '▼'} ${Math.abs(Math.round(diff))}%` : '—'}</span></div>`;
    };
    // лучшие веса по упражнениям в двух периодах
    const best = (from, to) => {
      const r = {};
      ST.inRange(d, from, to).forEach((w) => w.exercises.forEach((e) => ST.setsOf(e).forEach((s) => { if (+s.w > (r[e.exId] || 0)) r[e.exId] = +s.w; })));
      return r;
    };
    const ba = best(curFrom, curTo), bb = best(prevFrom, prevTo);
    const common = Object.keys(ba).filter((k) => bb[k]);
    const goal = d.profile.goal;
    return `
      ${U.segmented('cmp', [['week', 'Неделя к неделе'], ['month', 'Месяц к месяцу']], cmp)}
      <div class="card">
        <div class="cmp-row cmp-head"><span></span><b>${curL}</b><span>${prevL}</span><span>Изм.</span></div>
        ${row('Тренировки', a.count, b.count)}
        ${row('Объём, кг', a.volume, b.volume)}
        ${row('Подходы', a.sets, b.sets)}
        ${row('Время, мин', a.minutes, b.minutes)}
        ${row('Ср. длительность', a.avgMinutes, b.avgMinutes, (v) => `${v} мин`)}
        <div class="cmp-row"><span class="cmp-l">Изменение веса</span><b>${a.weightChange === null ? '—' : `${a.weightChange > 0 ? '+' : ''}${a.weightChange} кг`}</b><span class="muted">${b.weightChange === null ? '—' : `${b.weightChange > 0 ? '+' : ''}${b.weightChange} кг`}</span><span></span></div>
      </div>
      <h2 class="section-title">Рабочие веса: ${cmp === 'week' ? 'неделя' : 'месяц'} к ${cmp === 'week' ? 'неделе' : 'месяцу'}</h2>
      <div class="card">
        ${common.length ? common.map((k) => {
          const diff = U.round(ba[k] - bb[k], 2);
          return `<div class="cmp-row"><span class="cmp-l">${U.esc(EX.get(k).name)}</span><b>${U.fmtNum(ba[k], 2)} кг</b><span class="muted">${U.fmtNum(bb[k], 2)} кг</span><span class="cmp-d ${diff > 0 ? 'up-good' : diff < 0 ? 'down' : ''}">${diff ? `${diff > 0 ? '+' : ''}${U.fmtNum(diff, 2)}` : '='}</span></div>`;
        }).join('') : '<div class="empty-sm">Нет упражнений, выполненных в обоих периодах</div>'}
      </div>
      <p class="tiny muted">${goal === 'fat' ? 'Цель — похудение: снижение веса тела отмечается как успех, рабочие веса желательно сохранять.' : 'Сравнивайте объём и рабочие веса — их рост означает прогресс.'}</p>`;
  }

  function history(d) {
    if (!d.workouts.length) return `<div class="card empty">${U.icon('calendar', 40)}<h3>История пуста</h3><p class="muted">Завершённые тренировки появятся здесь.</p><button class="btn btn-primary" data-start>${U.icon('play', 16)} Начать тренировку</button></div>`;
    const groups = {};
    d.workouts.slice().reverse().forEach((w) => { const k = w.date.slice(0, 7); (groups[k] = groups[k] || []).push(w); });
    return Object.entries(groups).map(([k, ws]) => {
      const [y, m] = k.split('-');
      return `<h2 class="section-title">${U.MONTHS[+m - 1]} ${y} <span class="muted">· ${ws.length}</span></h2>
        <div class="card list-card">${ws.map((w) => `
          <button class="list-item" data-workout="${w.id}">
            <div class="li-date"><b>${U.parseKey(w.date).getDate()}</b><span>${U.WD_SHORT[U.weekday(U.parseKey(w.date))]}</span></div>
            <div class="li-main"><b>${U.esc(w.dayName)}</b><span>${w.exercises.length} упр. · ${ST.setCount(w)} подх. · ${U.fmtMinutes(w.duration || 0)} · ${U.fmtNum(ST.volume(w))} кг</span></div>
            ${(w.prs || []).length ? `<span class="badge-pr">${U.icon('trophy', 14)} ${w.prs.length}</span>` : ''}
            ${U.icon('right', 18, 'muted')}
          </button>`).join('')}</div>`;
    }).join('');
  }

  function records(d) {
    const recs = Object.values(ST.records(d));
    if (!recs.length) return `<div class="card empty">${U.icon('trophy', 40)}<h3>Пока нет рекордов</h3><p class="muted">Тренируйтесь — и здесь появятся ваши лучшие результаты.</p></div>`;
    const w = recs.filter((r) => EX.get(r.exId).kind === 'weight' && r.maxW > 0).sort((a, b) => b.best1rm - a.best1rm);
    const b = recs.filter((r) => EX.get(r.exId).kind !== 'weight' || !r.maxW).sort((a, b2) => b2.maxReps - a.maxReps);
    const top = w.slice(0, 3);
    return `
      ${top.length ? `<div class="podium">${top.map((r, i) => `<a class="card podium-item p${i + 1}" href="#/exercise/${encodeURIComponent(r.exId)}"><div class="medal">${U.icon('trophy', 22)}</div><b>${U.fmtNum(r.best1rm, 1)} кг</b><span>${U.esc(EX.get(r.exId).name)}</span><small class="muted">расчётный 1ПМ</small></a>`).join('')}</div>` : ''}
      <h2 class="section-title">Силовые рекорды</h2>
      <div class="card list-card">${w.map((r) => `
        <a class="list-item" href="#/exercise/${encodeURIComponent(r.exId)}">
          <div class="li-ic">${U.icon('trophy', 18)}</div>
          <div class="li-main"><b>${U.esc(EX.get(r.exId).name)}</b><span>${U.fmtNum(r.maxW, 2)} кг × ${r.maxWReps} · ${U.fmtDate(r.maxWDate, { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
          <div class="li-right"><b>${U.fmtNum(r.best1rm, 1)}</b><small>1ПМ, кг</small></div>
        </a>`).join('') || '<div class="empty-sm">Нет данных</div>'}</div>
      ${b.length ? `<h2 class="section-title">Собственный вес и время</h2>
      <div class="card list-card">${b.map((r) => { const e = EX.get(r.exId); return `
        <a class="list-item" href="#/exercise/${encodeURIComponent(r.exId)}">
          <div class="li-ic">${U.icon('bolt', 18)}</div>
          <div class="li-main"><b>${U.esc(e.name)}</b><span>${U.fmtDate(r.maxRepsDate, { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
          <div class="li-right"><b>${r.maxReps}</b><small>${e.kind === 'time' ? FP.ui.timeUnit(e) : 'повт.'}</small></div>
        </a>`; }).join('')}</div>` : ''}
      <p class="tiny muted">1ПМ — расчётный максимум на одно повторение по формуле Эпли: вес × (1 + повторения / 30).</p>`;
  }

  FP.views.progress = {
    title: 'Прогресс',
    render(tab = 'overview') {
      const d = DB.data();
      const body = { overview, compare, history, records }[tab] || overview;
      return `
        <header class="page-head"><div><div class="muted">Статистика и результаты</div><h1>Прогресс</h1></div></header>
        <div class="tabs">${TABS.map(([k, l]) => `<a href="#/progress/${k}" class="tab ${k === tab ? 'active' : ''}">${l}</a>`).join('')}</div>
        ${body(d)}`;
    },
    mount(root) {
      U.bindSegments(root, (k, v) => { if (k === 'cmp') cmp = v; if (k === 'metric') metric = v; FP.app.render(); });
      root.addEventListener('change', (e) => { if (e.target.matches('[data-selex]')) { selEx = e.target.value; FP.app.render(); } });
      root.addEventListener('click', (e) => {
        if (e.target.closest('[data-logw]')) return FP.ui.logWeight();
        const w = e.target.closest('[data-workout]');
        if (w) FP.ui.workoutDetail(w.dataset.workout);
      });
    }
  };
})();
