/* FitPlan — хранилище данных, регистрация и авторизация.
 *
 * Все данные лежат в localStorage под ключом fitplan.v1:
 * {
 *   version: 1,
 *   users:   { [userId]: { id, email, name, salt, hash, createdAt } },   // пароль хранится только как PBKDF2-хэш
 *   session: userId | null,
 *   data:    { [userId]: UserData }                                     // см. defaultUserData()
 * }
 */
(function () {
  const U = FP.u;
  const KEY = 'fitplan.v1';
  const listeners = new Set();

  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch (e) { state = null; }
  if (!state || typeof state !== 'object') state = { version: 1, users: {}, session: null, data: {} };

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { U.toast('Не удалось сохранить: память браузера заполнена', 'err'); }
  }

  function defaultUserData(name) {
    return {
      profile: {
        name, photo: '', sex: 'm', age: 25, height: 175, weight: 75, startWeight: 75, targetWeight: 72,
        goal: 'mass', level: 'beginner', daysPerWeek: 3, activity: 1.55
      },
      settings: { restDefault: 90, sound: true, vibration: true, autoRest: true },
      onboarded: false,
      plan: null,            // { id, name, programKey, goal, level, weekdays:[0..6], days:[{ id, name, focus, exercises:[{ id, exId, sets, reps, rest }] }] }
      customExercises: [],   // упражнения пользователя (та же структура, что и в библиотеке)
      workouts: [],          // история: { id, date, start, end, duration, planDayId, dayName, exercises:[{ exId, sets:[{ w, r }] }], volume, prs:[] }
      active: null,          // текущая (незавершённая) тренировка
      checks: {},            // { 'YYYY-MM-DD': { planExerciseId: true } } — отметки в плане
      weights: [],           // вес тела: { date, value }
      nutrition: {},         // { 'YYYY-MM-DD': { items:[{ id, meal, name, grams, kcal, p, f, c }], water: мл } }
      customFoods: []        // свои продукты (на 100 г)
    };
  }

  const enc = new TextEncoder();
  const toHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  async function hashPassword(password, salt) {
    if (window.crypto && crypto.subtle) {
      const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256);
      return 'pbkdf2$' + toHex(bits);
    }
    // запасной вариант для небезопасного контекста
    let h = 2166136261;
    const s = salt + ':' + password;
    for (let k = 0; k < 5000; k++) for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i) + k; h = Math.imul(h, 16777619) >>> 0; }
    return 'fnv$' + h.toString(16);
  }
  const randomSalt = () => {
    const a = new Uint8Array(16);
    (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => (a[i] = Math.random() * 256));
    return toHex(a);
  };

  const DB = {
    get state() { return state; },

    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    emit() { listeners.forEach((fn) => fn()); },

    /* ---- аутентификация ---- */
    async register({ name, email, password }) {
      email = String(email || '').trim().toLowerCase();
      name = String(name || '').trim();
      if (!name) throw new Error('Введите имя');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Некорректный e-mail');
      if (String(password || '').length < 6) throw new Error('Пароль должен быть не короче 6 символов');
      if (Object.values(state.users).some((u) => u.email === email)) throw new Error('Пользователь с таким e-mail уже существует');
      const id = U.uid();
      const salt = randomSalt();
      const hash = await hashPassword(password, salt);
      state.users[id] = { id, email, name, salt, hash, createdAt: Date.now() };
      state.data[id] = defaultUserData(name);
      state.session = id;
      persist();
      return state.users[id];
    },

    async login(email, password) {
      email = String(email || '').trim().toLowerCase();
      const u = Object.values(state.users).find((x) => x.email === email);
      if (!u) throw new Error('Пользователь не найден');
      const hash = await hashPassword(password, u.salt);
      if (hash !== u.hash) throw new Error('Неверный пароль');
      state.session = u.id;
      if (!state.data[u.id]) state.data[u.id] = defaultUserData(u.name);
      persist();
      return u;
    },

    async changePassword(oldPass, newPass) {
      const u = DB.user();
      if ((await hashPassword(oldPass, u.salt)) !== u.hash) throw new Error('Текущий пароль неверен');
      if (String(newPass).length < 6) throw new Error('Новый пароль должен быть не короче 6 символов');
      u.salt = randomSalt();
      u.hash = await hashPassword(newPass, u.salt);
      persist();
    },

    logout() { state.session = null; persist(); },

    deleteAccount() {
      const id = state.session;
      delete state.users[id];
      delete state.data[id];
      state.session = null;
      persist();
    },

    user() { return state.session ? state.users[state.session] : null; },
    data() {
      const id = state.session;
      if (!id) return null;
      if (!state.data[id]) state.data[id] = defaultUserData(state.users[id]?.name || '');
      const d = state.data[id];
      // миграция: добавляем недостающие поля
      const def = defaultUserData(d.profile?.name || '');
      for (const k in def) if (d[k] === undefined) d[k] = def[k];
      for (const k in def.settings) if (d.settings[k] === undefined) d.settings[k] = def.settings[k];
      return d;
    },

    /* изменение данных текущего пользователя + сохранение */
    update(fn, silent = false) {
      const d = DB.data();
      if (!d) return;
      fn(d);
      if (d.profile.name && state.users[state.session]) state.users[state.session].name = d.profile.name;
      persist();
      if (!silent) DB.emit();
    },

    save() { persist(); },

    exportData() { return JSON.stringify({ app: 'FitPlan', exportedAt: new Date().toISOString(), user: { email: DB.user().email }, data: DB.data() }, null, 2); },
    importData(json) {
      const obj = JSON.parse(json);
      if (!obj || !obj.data || !obj.data.profile) throw new Error('Файл не похож на резервную копию FitPlan');
      state.data[state.session] = obj.data;
      persist();
      DB.emit();
    },
    resetData() {
      const name = DB.data().profile.name;
      state.data[state.session] = defaultUserData(name);
      persist();
      DB.emit();
    },

    defaultUserData
  };

  FP.db = DB;
})();
