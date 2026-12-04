/* FitPlan — SVG-графики (линейный и столбчатый) с подсказками по касанию */
(function () {
  const U = FP.u;
  const registry = new Map();
  let seq = 0;

  /* Возвращает placeholder; рисуется в mount() по фактической ширине контейнера */
  function chart(cfg) {
    const id = 'ch' + (++seq);
    registry.set(id, cfg);
    return `<div class="chart" data-chart="${id}" style="height:${cfg.height || 200}px"></div>`;
  }

  function niceScale(min, max, ticks = 4) {
    if (min === max) { min -= 1; max += 1; }
    const span = max - min;
    const step0 = span / ticks;
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) || step0;
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    const out = [];
    for (let v = lo; v <= hi + step / 2; v += step) out.push(+v.toFixed(6));
    return out;
  }

  function drawLine(el, cfg) {
    const W = el.clientWidth || 320, H = cfg.height || 200;
    const pts = cfg.data;
    if (!pts.length) { el.innerHTML = `<div class="chart-empty">${cfg.empty || 'Нет данных'}</div>`; return; }
    const padL = 40, padR = 14, padT = 18, padB = 26;
    const ys = pts.map((p) => p.y);
    let min = Math.min(...ys), max = Math.max(...ys);
    const pad = (max - min) * 0.15 || Math.max(1, max * 0.05);
    const ticks = niceScale(min - pad, max + pad);
    min = ticks[0]; max = ticks[ticks.length - 1];
    const x = (i) => padL + (pts.length === 1 ? (W - padL - padR) / 2 : (i * (W - padL - padR)) / (pts.length - 1));
    const y = (v) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB);
    const color = cfg.color || 'var(--accent)';
    const gid = 'g' + Math.random().toString(36).slice(2, 7);
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
    const area = `${line} L${x(pts.length - 1).toFixed(1)},${H - padB} L${x(0).toFixed(1)},${H - padB} Z`;
    const xl = pts.length <= 6 ? pts.map((_, i) => i) : [0, Math.floor((pts.length - 1) / 2), pts.length - 1];
    el.innerHTML = `<svg width="${W}" height="${H}" class="chart-svg">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
      ${ticks.map((t) => `<line x1="${padL}" x2="${W - padR}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${padL - 8}" y="${y(t) + 4}" class="axis" text-anchor="end">${U.fmtNum(t, 1)}</text>`).join('')}
      <path d="${area}" fill="url(#${gid})" class="chart-area"/>
      <path d="${line}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" class="chart-line"/>
      ${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.y)}" r="${pts.length > 30 ? 0 : 3.5}" fill="var(--bg)" stroke="${color}" stroke-width="2"/>`).join('')}
      ${xl.map((i) => `<text x="${x(i)}" y="${H - 6}" class="axis" text-anchor="${i === 0 && pts.length > 1 ? 'start' : i === pts.length - 1 && pts.length > 1 ? 'end' : 'middle'}">${U.esc(pts[i].label)}</text>`).join('')}
      <g class="tip" style="display:none"><line class="tip-line" y1="${padT}" y2="${H - padB}"/><circle r="5" fill="${color}"/><rect rx="6" height="34" class="tip-bg"/><text class="tip-t1"></text><text class="tip-t2"></text></g>
    </svg>`;
    const svg = el.querySelector('svg'), tip = svg.querySelector('.tip');
    const move = (ev) => {
      const r = svg.getBoundingClientRect();
      const cx = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
      let best = 0, bd = 1e9;
      pts.forEach((_, i) => { const d = Math.abs(x(i) - cx); if (d < bd) { bd = d; best = i; } });
      const p = pts[best], px = x(best), py = y(p.y);
      tip.style.display = '';
      tip.querySelector('line').setAttribute('x1', px); tip.querySelector('line').setAttribute('x2', px);
      tip.querySelector('circle').setAttribute('cx', px); tip.querySelector('circle').setAttribute('cy', py);
      const t1 = `${U.fmtNum(p.y, 1)} ${cfg.unit || ''}`, t2 = p.label;
      const bw = Math.max(t1.length, t2.length) * 7 + 16;
      const bx = U.clamp(px - bw / 2, 2, W - bw - 2), by = Math.max(2, py - 46);
      const rect = tip.querySelector('rect'); rect.setAttribute('x', bx); rect.setAttribute('y', by); rect.setAttribute('width', bw);
      const a = tip.querySelector('.tip-t1'); a.setAttribute('x', bx + 8); a.setAttribute('y', by + 14); a.textContent = t1;
      const b = tip.querySelector('.tip-t2'); b.setAttribute('x', bx + 8); b.setAttribute('y', by + 28); b.textContent = t2;
    };
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', () => (tip.style.display = 'none'));
  }

  function drawBars(el, cfg) {
    const W = el.clientWidth || 320, H = cfg.height || 180;
    const pts = cfg.data;
    if (!pts.length) { el.innerHTML = `<div class="chart-empty">${cfg.empty || 'Нет данных'}</div>`; return; }
    const padL = 8, padR = 8, padT = 22, padB = 24;
    const max = Math.max(1, ...pts.map((p) => p.y));
    const bw = (W - padL - padR) / pts.length;
    const color = cfg.color || 'var(--accent)';
    el.innerHTML = `<svg width="${W}" height="${H}" class="chart-svg">
      ${pts.map((p, i) => {
        const h = (p.y / max) * (H - padT - padB);
        const x = padL + i * bw + bw * 0.18, w = bw * 0.64, y = H - padB - h;
        const hl = cfg.highlightLast && i === pts.length - 1;
        return `<rect x="${x}" y="${H - padB - (H - padT - padB)}" width="${w}" height="${H - padT - padB}" rx="6" class="bar-bg"/>
          <rect x="${x}" y="${y}" width="${w}" height="${Math.max(h, p.y ? 3 : 0)}" rx="6" fill="${hl ? color : cfg.dim || color}" opacity="${hl || !cfg.highlightLast ? 1 : 0.55}" class="bar"/>
          ${p.y ? `<text x="${x + w / 2}" y="${y - 6}" class="axis bar-val" text-anchor="middle">${cfg.fmt ? cfg.fmt(p.y) : U.fmtNum(p.y)}</text>` : ''}
          <text x="${x + w / 2}" y="${H - 7}" class="axis" text-anchor="middle">${U.esc(p.label)}</text>`;
      }).join('')}
    </svg>`;
  }

  function mount(root = document) {
    root.querySelectorAll('[data-chart]').forEach((el) => {
      const cfg = registry.get(el.dataset.chart);
      if (!cfg) return;
      (cfg.type === 'bar' ? drawBars : drawLine)(el, cfg);
    });
  }

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => mount(document), 150); });

  FP.chart = { line: (cfg) => chart(Object.assign({ type: 'line' }, cfg)), bar: (cfg) => chart(Object.assign({ type: 'bar' }, cfg)), mount, clear: () => registry.clear() };
})();
