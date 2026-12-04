/* FitPlan — готовые программы и генератор персонального плана */
(function () {
  const U = FP.u;

  const GOALS = {
    mass: { name: 'Набор мышечной массы', short: 'Масса', icon: 'muscle' },
    fat: { name: 'Похудение', short: 'Похудение', icon: 'flame' },
    maintain: { name: 'Поддержание формы', short: 'Форма', icon: 'target' },
    strength: { name: 'Увеличение силы', short: 'Сила', icon: 'bolt' }
  };
  const LEVELS = { beginner: 'Новичок', intermediate: 'Средний', advanced: 'Продвинутый' };

  /* Схемы подходов/повторений/отдыха по цели и роли упражнения */
  const SCHEMES = {
    mass: { main: [4, '6-10', 120], acc: [4, '8-12', 90], iso: [3, '10-15', 60], core: [3, '15-20', 45], cardio: [1, '10 мин', 0] },
    fat: { main: [3, '10-12', 75], acc: [3, '12-15', 60], iso: [3, '15-20', 45], core: [3, '20', 30], cardio: [1, '20 мин', 0] },
    maintain: { main: [3, '8-10', 90], acc: [3, '10-12', 75], iso: [3, '12-15', 60], core: [3, '15', 45], cardio: [1, '15 мин', 0] },
    strength: { main: [5, '3-5', 180], acc: [4, '5-8', 120], iso: [3, '8-10', 90], core: [3, '10-12', 60], cardio: [1, '10 мин', 0] }
  };
  const TIME_REPS = { plank: { fat: '45 сек', mass: '60 сек', maintain: '45 сек', strength: '60 сек' } };

  /* День: [название, фокус, [[exId, роль], ...]] */
  const D = (name, focus, items) => ({ name, focus, items });
  const TEMPLATES = {
    fb2: {
      name: 'Full Body · 2 дня', short: 'Full Body', days: 2,
      desc: 'Всё тело за тренировку. Идеально при плотном графике.',
      list: [
        D('Всё тело A', 'Ноги · Грудь · Спина', [['squat', 'main'], ['bench_press', 'main'], ['barbell_row', 'acc'], ['ohp', 'acc'], ['db_curl', 'iso'], ['pushdown', 'iso'], ['plank', 'core']]),
        D('Всё тело B', 'Спина · Ноги · Плечи', [['deadlift', 'main'], ['incline_db_press', 'acc'], ['lat_pulldown', 'acc'], ['lunges', 'acc'], ['lateral_raise', 'iso'], ['hammer_curl', 'iso'], ['crunch', 'core']])
      ]
    },
    fb3: {
      name: 'Full Body · 3 дня', short: 'Full Body', days: 3,
      desc: 'Классика для новичков: каждая мышца 3 раза в неделю.',
      list: [
        D('Всё тело A', 'Ноги · Грудь · Спина', [['squat', 'main'], ['bench_press', 'main'], ['barbell_row', 'acc'], ['lateral_raise', 'iso'], ['db_curl', 'iso'], ['plank', 'core']]),
        D('Всё тело B', 'Спина · Плечи · Ноги', [['deadlift', 'main'], ['ohp', 'main'], ['lat_pulldown', 'acc'], ['lunges', 'acc'], ['pushdown', 'iso'], ['crunch', 'core']]),
        D('Всё тело C', 'Ноги · Грудь · Спина', [['leg_press', 'main'], ['incline_db_press', 'main'], ['seated_row', 'acc'], ['rdl', 'acc'], ['face_pull', 'iso'], ['hanging_leg_raise', 'core']])
      ]
    },
    ppl3: {
      name: 'Push / Pull / Legs · 3 дня', short: 'PPL', days: 3,
      desc: 'Жимы, тяги и ноги в отдельные дни. Универсальный сплит.',
      list: [
        D('Push — Жимы', 'Грудь · Плечи · Трицепс', [['bench_press', 'main'], ['incline_db_press', 'acc'], ['ohp', 'acc'], ['lateral_raise', 'iso'], ['pushdown', 'iso'], ['overhead_ext', 'iso']]),
        D('Pull — Тяги', 'Спина · Бицепс · Задняя дельта', [['pullup', 'main'], ['barbell_row', 'main'], ['seated_row', 'acc'], ['face_pull', 'iso'], ['barbell_curl', 'iso'], ['hammer_curl', 'iso']]),
        D('Legs — Ноги', 'Квадрицепс · Бицепс бедра · Икры', [['squat', 'main'], ['rdl', 'main'], ['leg_press', 'acc'], ['leg_curl', 'iso'], ['calf_raise', 'iso'], ['crunch', 'core']])
      ]
    },
    ppl6: {
      name: 'Push / Pull / Legs · 6 дней', short: 'PPL ×2', days: 6,
      desc: 'Два круга PPL за неделю с разными вариациями. Для опытных.',
      list: [
        D('Push A', 'Грудь · Плечи · Трицепс', [['bench_press', 'main'], ['incline_db_press', 'acc'], ['ohp', 'acc'], ['lateral_raise', 'iso'], ['pushdown', 'iso'], ['overhead_ext', 'iso']]),
        D('Pull A', 'Спина · Бицепс', [['deadlift', 'main'], ['pullup', 'acc'], ['seated_row', 'acc'], ['face_pull', 'iso'], ['barbell_curl', 'iso'], ['hammer_curl', 'iso']]),
        D('Legs A', 'Квадрицепс · Икры', [['squat', 'main'], ['leg_press', 'acc'], ['lunges', 'acc'], ['leg_extension', 'iso'], ['calf_raise', 'iso'], ['crunch', 'core']]),
        D('Push B', 'Плечи · Грудь · Трицепс', [['ohp', 'main'], ['db_press', 'acc'], ['chest_fly', 'iso'], ['lateral_raise', 'iso'], ['skullcrusher', 'iso'], ['dips', 'acc']]),
        D('Pull B', 'Спина · Бицепс', [['barbell_row', 'main'], ['lat_pulldown', 'acc'], ['db_row', 'acc'], ['rear_delt_fly', 'iso'], ['preacher_curl', 'iso'], ['cable_curl', 'iso']]),
        D('Legs B', 'Бицепс бедра · Ягодицы', [['front_squat', 'main'], ['rdl', 'main'], ['hip_thrust', 'acc'], ['leg_curl', 'iso'], ['seated_calf', 'iso'], ['hanging_leg_raise', 'core']])
      ]
    },
    ul4: {
      name: 'Upper / Lower · 4 дня', short: 'Верх / Низ', days: 4,
      desc: 'Верх и низ тела по очереди: оптимальный баланс объёма и восстановления.',
      list: [
        D('Верх A', 'Грудь · Спина · Плечи · Руки', [['bench_press', 'main'], ['barbell_row', 'main'], ['ohp', 'acc'], ['lat_pulldown', 'acc'], ['db_curl', 'iso'], ['pushdown', 'iso']]),
        D('Низ A', 'Квадрицепс · Бицепс бедра', [['squat', 'main'], ['rdl', 'acc'], ['leg_press', 'acc'], ['leg_curl', 'iso'], ['calf_raise', 'iso'], ['plank', 'core']]),
        D('Верх B', 'Спина · Грудь · Плечи · Руки', [['pullup', 'main'], ['incline_db_press', 'main'], ['seated_row', 'acc'], ['db_shoulder_press', 'acc'], ['lateral_raise', 'iso'], ['hammer_curl', 'iso'], ['overhead_ext', 'iso']]),
        D('Низ B', 'Ягодицы · Бицепс бедра', [['deadlift', 'main'], ['bulgarian', 'acc'], ['hip_thrust', 'acc'], ['leg_extension', 'iso'], ['seated_calf', 'iso'], ['hanging_leg_raise', 'core']])
      ]
    },
    split3: {
      name: 'Сплит · 3 дня', short: 'Сплит 3', days: 3,
      desc: 'Грудь+трицепс, спина+бицепс, ноги+плечи.',
      list: [
        D('Грудь + Трицепс', 'Грудь · Трицепс', [['bench_press', 'main'], ['incline_db_press', 'acc'], ['chest_fly', 'iso'], ['dips', 'acc'], ['pushdown', 'iso'], ['skullcrusher', 'iso']]),
        D('Спина + Бицепс', 'Спина · Бицепс', [['deadlift', 'main'], ['pullup', 'acc'], ['barbell_row', 'acc'], ['seated_row', 'acc'], ['barbell_curl', 'iso'], ['hammer_curl', 'iso']]),
        D('Ноги + Плечи', 'Ноги · Плечи', [['squat', 'main'], ['leg_press', 'acc'], ['leg_curl', 'iso'], ['ohp', 'acc'], ['lateral_raise', 'iso'], ['calf_raise', 'iso']])
      ]
    },
    split4: {
      name: 'Сплит · 4 дня', short: 'Сплит 4', days: 4,
      desc: 'Отдельные дни для груди, спины, ног и плеч с прессом.',
      list: [
        D('Грудь + Трицепс', 'Грудь · Трицепс', [['bench_press', 'main'], ['incline_db_press', 'acc'], ['cable_crossover', 'iso'], ['close_grip_bench', 'acc'], ['pushdown', 'iso']]),
        D('Спина + Бицепс', 'Спина · Бицепс', [['deadlift', 'main'], ['pullup', 'acc'], ['tbar_row', 'acc'], ['lat_pulldown', 'acc'], ['barbell_curl', 'iso'], ['hammer_curl', 'iso']]),
        D('Ноги', 'Квадрицепс · Бицепс бедра · Ягодицы', [['squat', 'main'], ['rdl', 'acc'], ['leg_press', 'acc'], ['lunges', 'acc'], ['leg_curl', 'iso'], ['calf_raise', 'iso']]),
        D('Плечи + Пресс', 'Дельты · Трапеции · Пресс', [['ohp', 'main'], ['arnold_press', 'acc'], ['lateral_raise', 'iso'], ['rear_delt_fly', 'iso'], ['shrugs', 'iso'], ['hanging_leg_raise', 'core'], ['plank', 'core']])
      ]
    },
    split5: {
      name: 'Сплит · 5 дней', short: 'Сплит 5', days: 5,
      desc: 'Одна группа мышц в день — максимальный объём на каждую.',
      list: [
        D('Грудь', 'Грудные', [['bench_press', 'main'], ['incline_bench', 'acc'], ['db_press', 'acc'], ['chest_fly', 'iso'], ['cable_crossover', 'iso'], ['pushup', 'iso']]),
        D('Спина', 'Широчайшие · Трапеции', [['deadlift', 'main'], ['pullup', 'acc'], ['barbell_row', 'acc'], ['lat_pulldown', 'acc'], ['db_row', 'acc'], ['shrugs', 'iso']]),
        D('Ноги', 'Квадрицепс · Бицепс бедра · Икры', [['squat', 'main'], ['leg_press', 'acc'], ['rdl', 'acc'], ['leg_extension', 'iso'], ['leg_curl', 'iso'], ['calf_raise', 'iso']]),
        D('Плечи', 'Дельты', [['ohp', 'main'], ['db_shoulder_press', 'acc'], ['lateral_raise', 'iso'], ['front_raise', 'iso'], ['rear_delt_fly', 'iso'], ['face_pull', 'iso']]),
        D('Руки + Пресс', 'Бицепс · Трицепс · Пресс', [['close_grip_bench', 'main'], ['barbell_curl', 'acc'], ['skullcrusher', 'iso'], ['hammer_curl', 'iso'], ['pushdown', 'iso'], ['cable_crunch', 'core']])
      ]
    },
    split6: {
      name: 'Сплит · 6 дней', short: 'Сплит 6', days: 6,
      desc: 'Шестидневный сплит с отдельными днями на квадрицепс и заднюю цепь.',
      list: [
        D('Грудь', 'Грудные', [['bench_press', 'main'], ['incline_db_press', 'acc'], ['machine_press', 'acc'], ['chest_fly', 'iso'], ['cable_crossover', 'iso']]),
        D('Спина', 'Широчайшие · Ромбовидные', [['pullup', 'main'], ['barbell_row', 'main'], ['lat_pulldown', 'acc'], ['seated_row', 'acc'], ['hyperextension', 'iso']]),
        D('Ноги: квадрицепс', 'Квадрицепс · Икры', [['squat', 'main'], ['hack_squat', 'acc'], ['leg_press', 'acc'], ['leg_extension', 'iso'], ['calf_raise', 'iso']]),
        D('Плечи', 'Дельты · Трапеции', [['ohp', 'main'], ['arnold_press', 'acc'], ['lateral_raise', 'iso'], ['rear_delt_fly', 'iso'], ['shrugs', 'iso']]),
        D('Руки', 'Бицепс · Трицепс', [['close_grip_bench', 'main'], ['barbell_curl', 'acc'], ['dips', 'acc'], ['hammer_curl', 'iso'], ['overhead_ext', 'iso'], ['cable_curl', 'iso']]),
        D('Ноги: задняя цепь + Пресс', 'Бицепс бедра · Ягодицы · Пресс', [['deadlift', 'main'], ['rdl', 'acc'], ['hip_thrust', 'acc'], ['leg_curl', 'iso'], ['seated_calf', 'iso'], ['hanging_leg_raise', 'core']])
      ]
    }
  };

  const DEFAULT_WEEKDAYS = { 1: [2], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };

  function autoProgram(days, level) {
    if (days <= 2) return 'fb2';
    if (days === 3) return level === 'beginner' ? 'fb3' : 'ppl3';
    if (days === 4) return 'ul4';
    if (days === 5) return level === 'beginner' ? 'split4' : 'split5';
    return 'ppl6';
  }

  function schemeFor(goal, role, level, exId) {
    const [sets0, reps0, rest0] = (SCHEMES[goal] || SCHEMES.mass)[role] || SCHEMES.mass.iso;
    let sets = sets0;
    if (role !== 'cardio') {
      if (level === 'beginner') sets = Math.max(2, sets - 1);
      if (level === 'advanced' && (role === 'main' || role === 'acc')) sets += 1;
    }
    let reps = reps0;
    if (TIME_REPS[exId]) reps = TIME_REPS[exId][goal] || reps;
    let rest = rest0;
    if (level === 'beginner' && rest) rest = Math.min(rest + 15, 180);
    return { sets, reps, rest };
  }

  /* Генерация плана */
  function generate({ goal = 'mass', level = 'beginner', days = 3, program = 'auto', weekdays } = {}) {
    days = U.clamp(+days || 3, 1, 7);
    const key = program === 'auto' ? autoProgram(days, level) : program;
    const tpl = TEMPLATES[key];
    let list = tpl.list.slice();
    // если дней больше, чем в шаблоне — повторяем по кругу; меньше — берём первые
    if (program === 'auto' || days !== tpl.days) {
      const out = [];
      for (let i = 0; i < days; i++) out.push(list[i % list.length]);
      list = out;
    }
    const planDays = list.map((d) => {
      let items = d.items.slice();
      if (level === 'beginner' && items.length > 5) {
        const i = items.map((x) => x[1]).lastIndexOf('iso');
        if (i >= 0) items.splice(i, 1);
      }
      if (goal === 'fat') items = items.concat([[days % 2 ? 'treadmill' : 'bike', 'cardio']]);
      return {
        id: U.uid(),
        name: d.name,
        focus: d.focus,
        exercises: items.map(([exId, role]) => Object.assign({ id: U.uid(), exId, role }, schemeFor(goal, role, level, exId)))
      };
    });
    const wd = (weekdays && weekdays.length ? weekdays.slice().sort((a, b) => a - b) : DEFAULT_WEEKDAYS[days]) || DEFAULT_WEEKDAYS[3];
    return {
      id: U.uid(),
      name: tpl.name,
      programKey: key,
      goal, level,
      weekdays: wd.slice(0, Math.max(days, 1)),
      days: planDays,
      createdAt: Date.now()
    };
  }

  /* Оценочная длительность дня (мин) */
  function estimateMinutes(day) {
    let sec = 0;
    day.exercises.forEach((e) => {
      const m = /(\d+)\s*мин/.exec(e.reps);
      if (m) sec += +m[1] * 60;
      else sec += e.sets * (45 + (+e.rest || 60));
    });
    return Math.max(10, Math.round(sec / 60 / 5) * 5);
  }

  /* Индекс следующего дня плана: следующий после последнего выполненного */
  function nextDayIndex(data) {
    const plan = data.plan;
    if (!plan || !plan.days.length) return 0;
    const last = data.workouts.slice().reverse().find((w) => plan.days.some((d) => d.id === w.planDayId));
    if (!last) return 0;
    const idx = plan.days.findIndex((d) => d.id === last.planDayId);
    return (idx + 1) % plan.days.length;
  }

  /* Дата следующей тренировки по расписанию */
  function nextWorkoutDate(data) {
    const plan = data.plan;
    if (!plan) return null;
    const wd = plan.weekdays && plan.weekdays.length ? plan.weekdays : DEFAULT_WEEKDAYS[plan.days.length] || [0, 2, 4];
    const today = U.today();
    const doneToday = data.workouts.some((w) => w.date === today);
    for (let i = 0; i < 14; i++) {
      const d = U.addDays(new Date(), i);
      if (i === 0 && doneToday) continue;
      if (wd.includes(U.weekday(d))) return U.dateKey(d);
    }
    return today;
  }

  FP.prog = { GOALS, LEVELS, TEMPLATES, SCHEMES, DEFAULT_WEEKDAYS, generate, autoProgram, schemeFor, estimateMinutes, nextDayIndex, nextWorkoutDate };
})();
