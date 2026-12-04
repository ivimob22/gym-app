/* FitPlan — общие утилиты, иконки, модальные окна, уведомления */
window.FP = window.FP || {};
(function () {
  const U = {};

  U.$ = (s, r = document) => r.querySelector(s);
  U.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  U.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  U.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  U.round = (v, d = 1) => { const k = Math.pow(10, d); return Math.round((+v || 0) * k) / k; };
  U.num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
  U.fmtNum = (v, d = 0) => (+v || 0).toLocaleString('ru-RU', { maximumFractionDigits: d });

  /* ---------- Даты (ключ YYYY-MM-DD в локальном времени) ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  U.dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  U.today = () => U.dateKey(new Date());
  U.parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  U.addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  U.weekday = (d) => (d.getDay() + 6) % 7; // 0 = понедельник
  U.startOfWeek = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return U.addDays(x, -U.weekday(x)); };
  U.startOfMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1);
  U.daysBetween = (a, b) => Math.round((U.parseKey(U.dateKey(b)) - U.parseKey(U.dateKey(a))) / 86400000);
  U.WD_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  U.WD_FULL = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
  U.MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  U.fmtDate = (key, opts = { day: 'numeric', month: 'long' }) => U.parseKey(key).toLocaleDateString('ru-RU', opts);
  U.cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
  U.relDay = (key) => {
    const diff = U.daysBetween(new Date(), U.parseKey(key));
    if (diff === 0) return 'Сегодня';
    if (diff === 1) return 'Завтра';
    if (diff === -1) return 'Вчера';
    return U.fmtDate(key, { weekday: 'short', day: 'numeric', month: 'short' });
  };
  U.fmtDuration = (sec) => {
    sec = Math.max(0, Math.round(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  };
  U.fmtMinutes = (sec) => {
    const m = Math.round(sec / 60);
    return m >= 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин` : `${m} мин`;
  };
  U.plural = (n, forms) => {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  };

  /* ---------- Иконки (stroke-SVG) ---------- */
  const P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    dumbbell: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    book: '<path d="M4 4h10a4 4 0 014 4v12H8a4 4 0 01-4-4z"/><path d="M4 16a4 4 0 014-4h10"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-7"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    flame: '<path d="M12 21c-4 0-7-3-7-7 0-3 2-5 3-7 1 2 2 3 3 3 0-3 1-5 3-7 1 3 5 6 5 11 0 4-3 7-7 7z"/>',
    drop: '<path d="M12 3s7 7.5 7 12a7 7 0 01-14 0c0-4.5 7-12 7-12z"/>',
    scale: '<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M8 9a5 5 0 018 0l-3 3"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    up: '<path d="M6 15l6-6 6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 6H4v1a4 4 0 004 4M16 6h4v1a4 4 0 01-4 4M12 13v4M8 20h8M10 17h4v3h-4z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    logout: '<path d="M15 4h4v16h-4M10 17l5-5-5-5M15 12H3"/>',
    swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    food: '<path d="M7 3v8a2 2 0 002 2v8M5 3v6M9 3v6M17 21V3c-2 0-3 3-3 7s1 4 3 4"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>',
    upload: '<path d="M12 20V9M7 13l5-5 5 5M4 4h16"/>',
    muscle: '<path d="M5 18c2-6 5-9 8-9 2 0 3 1 3 3s-2 3-4 3"/><path d="M5 18h12c2 0 3-2 2-4"/><path d="M13 9c0-3-1-5-3-5-1 0-2 1-2 2"/>',
    sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    refresh: '<path d="M20 11a8 8 0 10-2 6M20 4v7h-7"/>'
  };
  U.icon = (name, size = 20, cls = '') =>
    `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

  /* ---------- Уведомления ---------- */
  U.toast = (msg, type = 'ok', ms = 2600) => {
    let wrap = U.$('#toasts');
    if (!wrap) { wrap = document.createElement('div'); wrap.id = 'toasts'; document.body.appendChild(wrap); }
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.innerHTML = `${U.icon(type === 'err' ? 'x' : type === 'pr' ? 'trophy' : 'check', 18)}<span>${U.esc(msg)}</span>`;
    wrap.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, ms);
  };

  /* ---------- Модальные окна (bottom sheet на телефоне) ---------- */
  U.modal = ({ title = '', body = '', actions = [], onOpen, wide = false, onClose } = {}) => {
    const el = document.createElement('div');
    el.className = 'modal-backdrop';
    el.innerHTML = `
      <div class="modal ${wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true">
        <div class="modal-handle"></div>
        <div class="modal-head"><h3>${U.esc(title)}</h3><button class="icon-btn" data-close aria-label="Закрыть">${U.icon('x')}</button></div>
        <div class="modal-body">${body}</div>
        ${actions.length ? `<div class="modal-actions">${actions.map((a, i) => `<button class="btn ${a.cls || 'btn-ghost'}" data-act="${i}">${a.label}</button>`).join('')}</div>` : ''}
      </div>`;
    document.body.appendChild(el);
    document.body.classList.add('no-scroll');
    requestAnimationFrame(() => el.classList.add('open'));
    let closed = false;
    const close = () => {
      if (closed) return; closed = true;
      el.classList.remove('open');
      setTimeout(() => { el.remove(); if (!U.$('.modal-backdrop')) document.body.classList.remove('no-scroll'); }, 250);
      onClose && onClose();
    };
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-close]')) close();
      const b = e.target.closest('[data-act]');
      if (b) {
        const a = actions[+b.dataset.act];
        const r = a.onClick ? a.onClick(el, close) : undefined;
        if (r !== false) close();
      }
    });
    const onKey = (e) => { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); } };
    document.addEventListener('keydown', onKey);
    onOpen && onOpen(el, close);
    const first = el.querySelector('input:not([type=hidden]):not([type=file]),select,textarea');
    if (first && window.innerWidth > 700) setTimeout(() => first.focus(), 260);
    return { el, close };
  };

  U.confirm = (text, { ok = 'Да', danger = false, title = 'Подтверждение' } = {}) =>
    new Promise((res) => {
      let answered = false;
      U.modal({
        title, body: `<p class="muted">${U.esc(text)}</p>`,
        actions: [
          { label: 'Отмена', cls: 'btn-ghost', onClick: () => { answered = true; res(false); } },
          { label: ok, cls: danger ? 'btn-danger' : 'btn-primary', onClick: () => { answered = true; res(true); } }
        ],
        onClose: () => { if (!answered) res(false); }
      });
    });

  /* форма → объект */
  U.formData = (root) => {
    const o = {};
    U.$$('[name]', root).forEach((el) => {
      if (el.type === 'checkbox') o[el.name] = el.checked;
      else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
      else o[el.name] = el.value;
    });
    return o;
  };

  U.segmented = (name, options, value) =>
    `<div class="seg" data-seg="${name}">${options.map(([v, l]) => `<button type="button" class="seg-btn ${String(v) === String(value) ? 'active' : ''}" data-val="${v}">${l}</button>`).join('')}<input type="hidden" name="${name}" value="${U.esc(value)}"></div>`;
  U.bindSegments = (root, onChange) => {
    U.$$('[data-seg]', root).forEach((seg) => {
      seg.addEventListener('click', (e) => {
        const b = e.target.closest('.seg-btn'); if (!b) return;
        U.$$('.seg-btn', seg).forEach((x) => x.classList.toggle('active', x === b));
        seg.querySelector('input').value = b.dataset.val;
        onChange && onChange(seg.dataset.seg, b.dataset.val);
      });
    });
  };

  /* кольцевой прогресс */
  U.ring = (pct, size = 120, stroke = 10, inner = '', color = 'var(--accent)') => {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = U.clamp(pct, 0, 1);
    return `<div class="ring" style="width:${size}px;height:${size}px">
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="var(--line)" stroke-width="${stroke}" fill="none"/>
        <circle class="ring-val" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="${stroke}" fill="none"
          stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
      </svg><div class="ring-inner">${inner}</div></div>`;
  };

  /* уменьшение фото до квадрата */
  U.resizeImage = (file, size = 256) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onerror = rej;
    r.onload = () => {
      const img = new Image();
      img.onerror = rej;
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = size;
        const s = Math.min(img.width, img.height);
        c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
        res(c.toDataURL('image/jpeg', 0.85));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });

  U.download = (name, text) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  FP.u = U;
})();
