/* FitPlan — питание: норма калорий, БЖУ, дневник, вода */
(function () {
  const U = FP.u, DB = FP.db, FD = FP.food, ST = FP.stats;
  let dateKey = null;

  function addFood(meal) {
    const k = dateKey;
    let tab = 'base', q = '', sel = null;
    const body = () => {
      if (tab === 'custom') {
        return `${U.segmented('tab', [['base', 'Из базы'], ['custom', 'Своё блюдо']], tab)}
          <form class="form mt" onsubmit="return false">
            <label class="field"><span>Название</span><input name="name" placeholder="Например: Омлет с овощами"></label>
            <div class="grid2">
              <label class="field"><span>Порция, г</span><input name="grams" type="number" inputmode="decimal" value="100"></label>
              <label class="field"><span>Калории на порцию</span><input name="kcal" type="number" inputmode="decimal" placeholder="ккал"></label>
            </div>
            <div class="grid3">
              <label class="field"><span>Белки, г</span><input name="p" type="number" inputmode="decimal" value="0"></label>
              <label class="field"><span>Жиры, г</span><input name="f" type="number" inputmode="decimal" value="0"></label>
              <label class="field"><span>Углеводы, г</span><input name="c" type="number" inputmode="decimal" value="0"></label>
            </div>
            <label class="toggle-line"><input type="checkbox" name="save"><span class="switch"></span> Сохранить в «Мои продукты»</label>
          </form>`;
      }
      const list = FD.foods().filter((f) => !q || f.name.toLowerCase().includes(q)).slice(0, 60);
      return `${U.segmented('tab', [['base', 'Из базы'], ['custom', 'Своё блюдо']], tab)}
        <div class="search mt">${U.icon('search', 18)}<input type="search" placeholder="Поиск продукта" value="${U.esc(q)}" data-fq></div>
        ${sel ? `<div class="card food-sel">
            <div class="row-between"><b>${U.esc(sel.name)}</b><button class="icon-btn" data-unsel>${U.icon('x', 16)}</button></div>
            <div class="muted small">на 100 г: ${sel.kcal} ккал · Б ${sel.p} · Ж ${sel.f} · У ${sel.c}</div>
            <div class="grams-row">
              ${[50, 100, 150, 200, 250].map((g) => `<button class="chip" data-g="${g}">${g} г</button>`).join('')}
              <input type="number" inputmode="decimal" data-grams value="100" min="1" aria-label="Граммы"> г
            </div>
            <div class="food-calc" data-calc></div>
          </div>` : ''}
        <div class="food-list" ${sel ? 'hidden' : ''}>${list.map((f) => `<button class="food-item" data-food="${f.id}"><span>${U.esc(f.name)}${f.custom ? ' <span class="tag">моё</span>' : ''}</span><small>${f.kcal} ккал · Б${f.p} Ж${f.f} У${f.c}</small></button>`).join('') || '<div class="empty-sm">Не найдено — добавьте во вкладке «Своё блюдо»</div>'}</div>`;
    };
    const calc = (el) => {
      if (!sel) return null;
      const g = U.num(U.$('[data-grams]', el).value);
      const r = { grams: g, kcal: Math.round((sel.kcal * g) / 100), p: U.round((sel.p * g) / 100), f: U.round((sel.f * g) / 100), c: U.round((sel.c * g) / 100) };
      U.$('[data-calc]', el).innerHTML = `<b>${r.kcal} ккал</b><span>Б ${r.p} г</span><span>Ж ${r.f} г</span><span>У ${r.c} г</span>`;
      return r;
    };
    const mealName = FD.MEALS.find((m) => m[0] === meal)[1];
    U.modal({
      title: `Добавить: ${mealName}`, wide: true, body: body(),
      actions: [{ label: 'Отмена' }, {
        label: 'Добавить', cls: 'btn-primary', onClick: (el) => {
          let item;
          if (tab === 'custom') {
            const f = U.formData(el);
            if (!f.name.trim() || !U.num(f.kcal)) { U.toast('Укажите название и калории', 'err'); return false; }
            const g = U.num(f.grams) || 100;
            item = { name: f.name.trim(), grams: g, kcal: Math.round(U.num(f.kcal)), p: U.round(U.num(f.p)), f: U.round(U.num(f.f)), c: U.round(U.num(f.c)) };
            if (f.save) {
              DB.update((d) => d.customFoods.push({ id: 'cf_' + U.uid(), custom: true, name: item.name, kcal: Math.round((item.kcal / g) * 100), p: U.round((item.p / g) * 100), f: U.round((item.f / g) * 100), c: U.round((item.c / g) * 100) }), true);
            }
          } else {
            if (!sel) { U.toast('Выберите продукт из списка', 'err'); return false; }
            const r = calc(el);
            if (!r.grams) { U.toast('Укажите вес порции', 'err'); return false; }
            item = Object.assign({ name: sel.name }, r);
          }
          DB.update((d) => {
            const day = d.nutrition[k] || (d.nutrition[k] = { items: [], water: 0 });
            day.items.push(Object.assign({ id: U.uid(), meal }, item));
          });
          U.toast(`${item.name}: +${item.kcal} ккал`);
        }
      }],
      onOpen: (el) => {
        const mb = U.$('.modal-body', el);
        const repaint = () => {
          mb.innerHTML = body();
          U.bindSegments(mb, (_, v) => { tab = v; repaint(); });
          const fq = U.$('[data-fq]', mb);
          if (fq) fq.addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); const pos = e.target.selectionStart; repaint(); const n = U.$('[data-fq]', mb); n.focus(); n.setSelectionRange(pos, pos); });
          const gi = U.$('[data-grams]', mb);
          if (gi) { gi.addEventListener('input', () => calc(mb)); calc(mb); }
        };
        repaint();
        mb.addEventListener('click', (e) => {
          const f = e.target.closest('[data-food]');
          if (f) { sel = FD.foods().find((x) => x.id === f.dataset.food); repaint(); return; }
          if (e.target.closest('[data-unsel]')) { sel = null; repaint(); return; }
          const g = e.target.closest('[data-g]');
          if (g) { U.$('[data-grams]', mb).value = g.dataset.g; calc(mb); }
        });
      }
    });
  }

  FP.views.nutrition = {
    title: 'Питание',
    render() {
      if (!dateKey) dateKey = U.today();
      const d = DB.data(), p = d.profile;
      const t = FD.targets(p, ST.currentWeight(d));
      const day = FD.day(d, dateKey), tot = FD.totals(day);
      const left = t.kcal - tot.kcal;
      const glasses = Math.ceil(t.water / 250);
      const macro = (l, v, max, cls) => `<div class="macro big"><div class="macro-top"><span>${l}</span><b>${Math.round(v)}<small> / ${max} г</small></b></div><div class="progress ${cls}"><i style="width:${U.clamp(v / max, 0, 1) * 100}%"></i></div><small class="muted">${v > max ? `перебор ${Math.round(v - max)} г` : `осталось ${Math.round(max - v)} г`}</small></div>`;
      const goalTxt = { mass: 'профицит +12% для набора массы', fat: 'дефицит −18% для похудения', maintain: 'поддержание веса', strength: 'небольшой профицит +5% для силы' }[p.goal];
      return `
        <header class="page-head">
          <a class="icon-btn" href="#/home" aria-label="Назад">${U.icon('left', 22)}</a>
          <div class="grow"><div class="muted">Дневник питания</div><h1>Питание</h1></div>
        </header>
        <div class="date-nav card">
          <button class="icon-btn" data-day="-1" aria-label="Предыдущий день">${U.icon('left', 20)}</button>
          <div class="center"><b>${U.relDay(dateKey)}</b><div class="muted small">${U.cap(U.fmtDate(dateKey, { weekday: 'long', day: 'numeric', month: 'long' }))}</div></div>
          <button class="icon-btn" data-day="1" ${dateKey >= U.today() ? 'disabled' : ''} aria-label="Следующий день">${U.icon('right', 20)}</button>
        </div>
        <div class="nutri-grid">
          <div class="card nutri-summary">
            ${U.ring(tot.kcal / t.kcal, 168, 14, `<b class="big-num">${Math.round(tot.kcal)}</b><small>из ${t.kcal} ккал</small>`, left < -t.kcal * 0.05 ? 'var(--warn)' : 'var(--accent)')}
            <div class="nutri-left ${left < 0 ? 'over' : ''}">${left >= 0 ? `Осталось <b>${Math.round(left)} ккал</b>` : `Превышение на <b>${Math.round(-left)} ккал</b>`}</div>
            <div class="macros">${macro('Белки', tot.p, t.p, 'p')}${macro('Жиры', tot.f, t.f, 'f')}${macro('Углеводы', tot.c, t.c, 'c')}</div>
          </div>
          <div class="card water-card">
            <div class="card-head"><h3>${U.icon('drop', 18)} Вода</h3><span class="muted">${(day.water / 1000).toFixed(2).replace('.', ',')} / ${(t.water / 1000).toFixed(2).replace('.', ',')} л</span></div>
            <div class="glasses">${Array.from({ length: glasses }, (_, i) => `<button class="glass ${i < day.water / 250 ? 'full' : ''}" data-glass="${i}" aria-label="Стакан ${i + 1}">${U.icon('drop', 22)}</button>`).join('')}</div>
            <div class="row-gap mt">
              <button class="btn btn-ghost btn-sm" data-water="-250">${U.icon('minus', 14)} 250 мл</button>
              <button class="btn btn-primary btn-sm grow" data-water="250">${U.icon('plus', 14)} Стакан 250 мл</button>
              <button class="btn btn-ghost btn-sm" data-water="500">+500</button>
            </div>
            <div class="calc-box mt">
              <h3 class="mb">${U.icon('target', 18)} Ваша норма</h3>
              <div class="calc-line"><span>Базовый обмен (BMR)</span><b>${t.bmr} ккал</b></div>
              <div class="calc-line"><span>С учётом активности ×${p.activity}</span><b>${t.tdee} ккал</b></div>
              <div class="calc-line"><span>Цель: ${goalTxt}</span><b class="accent">${t.kcal} ккал</b></div>
              <div class="calc-line"><span>Белки ${t.pPerKg} г/кг · Жиры · Углеводы</span><b>${t.p} / ${t.f} / ${t.c} г</b></div>
              <p class="tiny muted">Формула Миффлина — Сан Жеора. Параметры меняются в <a href="#/profile" class="link">профиле</a>.</p>
            </div>
          </div>
        </div>
        <div class="meals">
          ${FD.MEALS.map(([mk, ml]) => {
            const items = day.items.filter((x) => x.meal === mk);
            const kc = items.reduce((a, x) => a + x.kcal, 0);
            return `<div class="card meal">
              <div class="card-head"><h3>${ml}</h3><span class="muted">${Math.round(kc)} ккал</span></div>
              ${items.map((x) => `<div class="food-row"><div class="grow"><b>${U.esc(x.name)}</b><small class="muted">${x.grams} г · Б ${x.p} · Ж ${x.f} · У ${x.c}</small></div><span class="food-kcal">${x.kcal}</span><button class="icon-btn danger-text" data-delfood="${x.id}" aria-label="Удалить">${U.icon('x', 16)}</button></div>`).join('')}
              <button class="btn btn-ghost btn-sm btn-block" data-add="${mk}">${U.icon('plus', 14)} Добавить продукт</button>
            </div>`;
          }).join('')}
        </div>`;
    },
    mount(root) {
      root.addEventListener('click', (e) => {
        const dd = e.target.closest('[data-day]');
        if (dd) { dateKey = U.dateKey(U.addDays(U.parseKey(dateKey), +dd.dataset.day)); if (dateKey > U.today()) dateKey = U.today(); FP.app.render(); return; }
        const a = e.target.closest('[data-add]');
        if (a) return addFood(a.dataset.add);
        const df = e.target.closest('[data-delfood]');
        if (df) return DB.update((d) => { const day = d.nutrition[dateKey]; day.items = day.items.filter((x) => x.id !== df.dataset.delfood); });
        const w = e.target.closest('[data-water]');
        const gl = e.target.closest('[data-glass]');
        if (w || gl) {
          DB.update((d) => {
            const day = d.nutrition[dateKey] || (d.nutrition[dateKey] = { items: [], water: 0 });
            if (w) day.water = Math.max(0, day.water + +w.dataset.water);
            else { const target = (+gl.dataset.glass + 1) * 250; day.water = day.water >= target ? target - 250 : target; }
          });
        }
      });
    }
  };
})();
