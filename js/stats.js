/* FitPlan — расчёты статистики: объём, 1ПМ, рекорды, периоды */
(function () {
  const U = FP.u;

  const e1rm = (w, r) => (!w || !r ? 0 : r === 1 ? w : w * (1 + Math.min(r, 15) / 30));
  const setsOf = (ex) => (ex.sets || []).filter((s) => (+s.r || 0) > 0);
  const volume = (w) => w.exercises.reduce((a, ex) => a + setsOf(ex).reduce((b, s) => b + (+s.w || 0) * (+s.r || 0), 0), 0);
  const setCount = (w) => w.exercises.reduce((a, ex) => a + setsOf(ex).length, 0);

  function exerciseHistory(data, exId) {
    const out = [];
    data.workouts.slice().sort((a, b) => a.start - b.start).forEach((w) => {
      w.exercises.filter((e) => e.exId === exId).forEach((ex) => {
        const sets = setsOf(ex);
        if (!sets.length) return;
        out.push({
          date: w.date, workoutId: w.id,
          maxW: Math.max(...sets.map((s) => +s.w || 0)),
          maxR: Math.max(...sets.map((s) => +s.r || 0)),
          best1rm: Math.max(...sets.map((s) => e1rm(+s.w, +s.r))),
          volume: sets.reduce((a, s) => a + (+s.w || 0) * (+s.r || 0), 0),
          sets
        });
      });
    });
    return out;
  }

  function lastPerformance(data, exId, excludeId) {
    for (let i = data.workouts.length - 1; i >= 0; i--) {
      const w = data.workouts[i];
      if (w.id === excludeId) continue;
      const ex = w.exercises.find((e) => e.exId === exId && setsOf(e).length);
      if (ex) return { date: w.date, sets: setsOf(ex) };
    }
    return null;
  }

  function records(data) {
    const r = {};
    data.workouts.forEach((w) => w.exercises.forEach((ex) => setsOf(ex).forEach((s) => {
      const id = ex.exId, wv = +s.w || 0, rv = +s.r || 0;
      const rec = r[id] || (r[id] = { exId: id, maxW: 0, maxWReps: 0, maxWDate: '', best1rm: 0, best1rmDate: '', maxReps: 0, maxRepsDate: '', count: 0 });
      rec.count++;
      if (wv > rec.maxW || (wv === rec.maxW && rv > rec.maxWReps)) { rec.maxW = wv; rec.maxWReps = rv; rec.maxWDate = w.date; }
      const one = e1rm(wv, rv);
      if (one > rec.best1rm) { rec.best1rm = one; rec.best1rmDate = w.date; }
      if (rv > rec.maxReps) { rec.maxReps = rv; rec.maxRepsDate = w.date; }
    })));
    return r;
  }

  /* Новые рекорды в тренировке относительно предыдущей истории */
  function detectPRs(data, workout) {
    const prev = { workouts: data.workouts.filter((w) => w.id !== workout.id && w.start < workout.start) };
    const before = records(prev);
    const prs = [];
    workout.exercises.forEach((ex) => {
      const sets = setsOf(ex);
      if (!sets.length) return;
      const b = before[ex.exId];
      const maxW = Math.max(...sets.map((s) => +s.w || 0));
      const one = Math.max(...sets.map((s) => e1rm(+s.w, +s.r)));
      if (!b) return; // первое выполнение — не рекорд
      if (maxW > b.maxW && maxW > 0) prs.push({ exId: ex.exId, type: 'weight', value: maxW });
      else if (one > b.best1rm + 0.01 && one > 0) prs.push({ exId: ex.exId, type: '1rm', value: U.round(one, 1) });
    });
    return prs;
  }

  function inRange(data, from, to) {
    const a = U.dateKey(from), b = U.dateKey(to);
    return data.workouts.filter((w) => w.date >= a && w.date <= b);
  }

  function periodStats(data, from, to) {
    const ws = inRange(data, from, to);
    const dur = ws.reduce((a, w) => a + (w.duration || 0), 0);
    const weights = data.weights.filter((x) => x.date >= U.dateKey(from) && x.date <= U.dateKey(to)).sort((x, y) => (x.date < y.date ? -1 : 1));
    return {
      count: ws.length,
      volume: ws.reduce((a, w) => a + volume(w), 0),
      sets: ws.reduce((a, w) => a + setCount(w), 0),
      minutes: Math.round(dur / 60),
      avgMinutes: ws.length ? Math.round(dur / 60 / ws.length) : 0,
      weightChange: weights.length > 1 ? U.round(weights[weights.length - 1].value - weights[0].value, 1) : null
    };
  }

  function weeklyCounts(data, weeks = 8) {
    const out = [];
    const start = U.startOfWeek(new Date());
    for (let i = weeks - 1; i >= 0; i--) {
      const from = U.addDays(start, -7 * i), to = U.addDays(from, 6);
      const ws = inRange(data, from, to);
      out.push({ label: `${from.getDate()}.${String(from.getMonth() + 1).padStart(2, '0')}`, count: ws.length, volume: ws.reduce((a, w) => a + volume(w), 0) });
    }
    return out;
  }

  function weekStreak(data) {
    let streak = 0;
    let start = U.startOfWeek(new Date());
    // текущая неделя засчитывается, если уже была тренировка
    if (inRange(data, start, U.addDays(start, 6)).length) streak++;
    for (let i = 1; i < 104; i++) {
      const from = U.addDays(start, -7 * i);
      if (inRange(data, from, U.addDays(from, 6)).length) streak++;
      else break;
    }
    return streak;
  }

  function currentWeight(data) {
    if (data.weights.length) {
      return data.weights.slice().sort((a, b) => (a.date < b.date ? -1 : 1))[data.weights.length - 1].value;
    }
    return data.profile.weight;
  }

  /* Прогресс к цели по весу тела (0..1) */
  function goalProgress(data) {
    const p = data.profile;
    const start = +p.startWeight || +p.weight, target = +p.targetWeight, cur = currentWeight(data);
    if (!target || Math.abs(target - start) < 0.1) return null;
    return U.clamp((cur - start) / (target - start), 0, 1);
  }

  FP.stats = { e1rm, volume, setCount, setsOf, exerciseHistory, lastPerformance, records, detectPRs, inRange, periodStats, weeklyCounts, weekStreak, currentWeight, goalProgress };
})();
