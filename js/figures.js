/* FitPlan — анимация техники упражнений.
 * Каждое движение описано двумя позами (A и B) скелета в системе координат 200×200,
 * кадры интерполируются с плавным ускорением/замедлением и паузами в крайних точках.
 */
(function () {
  const S = (head, neck, hip, knee, foot, elbow, hand, extra) =>
    Object.assign({ head, neck, hip, knee, foot, elbow, hand }, extra || {});

  const STAND_LEGS = { hip: [100, 102], knee: [101, 141], foot: [100, 180] };

  const A = {
    squat: {
      A: S([100, 38], [100, 52], [100, 102], [102, 141], [100, 180], [86, 66], [97, 52]),
      B: S([115, 88], [107, 99], [78, 140], [112, 145], [100, 180], [92, 110], [103, 98]),
      props: [{ t: 'bar', at: 'neck', r: 15 }]
    },
    deadlift: {
      A: S([100, 38], [100, 52], [100, 102], [102, 141], [100, 180], [101, 78], [102, 104]),
      B: S([131, 92], [119, 99], [76, 124], [110, 146], [100, 180], [118, 127], [117, 155]),
      props: [{ t: 'bar', at: 'hand', r: 15 }]
    },
    hinge: {
      A: S([100, 38], [100, 52], [100, 102], [104, 141], [100, 180], [101, 78], [102, 104]),
      B: S([141, 90], [128, 93], [80, 106], [96, 143], [100, 180], [128, 118], [128, 143]),
      props: [{ t: 'bar', at: 'hand', r: 11 }]
    },
    bench: {
      A: S([48, 116], [62, 121], [112, 122], [146, 140], [150, 180], [64, 96], [66, 71]),
      B: S([48, 116], [62, 121], [112, 122], [146, 140], [150, 180], [84, 126], [78, 102]),
      props: [{ t: 'bench', x: 36, y: 128, w: 110 }, { t: 'bar', at: 'hand', r: 12 }], still: 0
    },
    fly: {
      A: S([48, 116], [62, 121], [112, 122], [146, 140], [150, 180], [62, 96], [64, 72]),
      B: S([48, 116], [62, 121], [112, 122], [146, 140], [150, 180], [44, 132], [30, 150]),
      props: [{ t: 'bench', x: 36, y: 128, w: 110 }, { t: 'db', at: 'hand' }], still: 0
    },
    skull: {
      A: S([48, 116], [62, 121], [112, 122], [146, 140], [150, 180], [58, 96], [60, 71]),
      B: S([48, 116], [62, 121], [112, 122], [146, 140], [150, 180], [58, 96], [35, 106]),
      props: [{ t: 'bench', x: 36, y: 128, w: 110 }, { t: 'bar', at: 'hand', r: 7 }], still: 0.5
    },
    pushup: {
      A: S([46, 116], [60, 124], [110, 148], [140, 163], [172, 178], [60, 152], [60, 180]),
      B: S([44, 156], [58, 162], [110, 170], [140, 175], [172, 179], [76, 156], [60, 180]), still: 0
    },
    burpee: {
      A: S([100, 38], [100, 52], [100, 102], [101, 141], [100, 180], [104, 28], [106, 4]),
      B: S([46, 116], [60, 124], [110, 148], [140, 163], [172, 178], [60, 152], [60, 180])
    },
    pullup: {
      A: S([108, 58], [100, 70], [100, 120], [98, 155], [84, 172], [96, 45], [100, 20]),
      B: S([107, 27], [100, 40], [100, 90], [98, 125], [84, 142], [80, 40], [100, 20]),
      props: [{ t: 'pullbar', y: 20, x1: 55, x2: 145 }], floor: true
    },
    pulldown: {
      A: S([95, 76], [95, 90], [95, 140], [130, 140], [130, 180], [98, 65], [100, 40]),
      B: S([93, 76], [95, 90], [95, 140], [130, 140], [130, 180], [83, 108], [100, 92]),
      props: [{ t: 'seat', x: 78, y: 142, w: 40 }, { t: 'cable', from: [100, 0], at: 'hand' }, { t: 'handle', at: 'hand', w: 30 }]
    },
    row: {
      A: S([136, 74], [124, 82], [82, 106], [96, 143], [98, 180], [124, 107], [124, 132]),
      B: S([136, 74], [124, 82], [82, 106], [96, 143], [98, 180], [102, 92], [112, 114]),
      props: [{ t: 'bar', at: 'hand', r: 12 }]
    },
    row_seated: {
      A: S([88, 76], [86, 90], [80, 140], [115, 132], [140, 162], [108, 98], [130, 105]),
      B: S([86, 76], [84, 90], [80, 140], [115, 132], [140, 162], [62, 102], [84, 110]),
      props: [{ t: 'seat', x: 58, y: 142, w: 50 }, { t: 'cable', from: [198, 108], at: 'hand' }, { t: 'pole', x: 150, y1: 150, y2: 180 }]
    },
    reardelt: {
      A: S([141, 88], [128, 92], [80, 104], [96, 142], [98, 180], [129, 116], [130, 140]),
      B: S([141, 88], [128, 92], [80, 104], [96, 142], [98, 180], [116, 72], [108, 50]),
      props: [{ t: 'db', at: 'hand' }]
    },
    ohp: {
      A: S([100, 38], [100, 52], ...Object.values(STAND_LEGS), [110, 74], [108, 52]),
      B: S([100, 38], [100, 52], ...Object.values(STAND_LEGS), [104, 28], [103, 4]),
      props: [{ t: 'bar', at: 'hand', r: 12 }]
    },
    overhead: {
      A: S([100, 38], [100, 52], ...Object.values(STAND_LEGS), [98, 28], [98, 4]),
      B: S([100, 38], [100, 52], ...Object.values(STAND_LEGS), [98, 28], [82, 46]),
      props: [{ t: 'db', at: 'hand' }]
    },
    raise: {
      A: S([100, 36], [100, 52], [100, 102], [92, 141], [90, 180], [84, 79], [83, 103],
        { sh: [88, 56], sh2: [112, 56], knee2: [108, 141], foot2: [110, 180], elbow2: [116, 79], hand2: [117, 103] }),
      B: S([100, 36], [100, 52], [100, 102], [92, 141], [90, 180], [64, 58], [40, 60],
        { sh: [88, 56], sh2: [112, 56], knee2: [108, 141], foot2: [110, 180], elbow2: [136, 58], hand2: [160, 60] }),
      props: [{ t: 'db', at: 'hand' }, { t: 'db', at: 'hand2' }], front: true
    },
    frontraise: {
      A: S([100, 38], [100, 52], ...Object.values(STAND_LEGS), [101, 77], [102, 102]),
      B: S([100, 38], [100, 52], ...Object.values(STAND_LEGS), [124, 50], [149, 48]),
      props: [{ t: 'db', at: 'hand' }]
    },
    shrug: {
      A: S([100, 38], [100, 52], ...Object.values(STAND_LEGS), [100, 77], [101, 102]),
      B: S([100, 33], [100, 45], ...Object.values(STAND_LEGS), [100, 70], [101, 95]),
      props: [{ t: 'bar', at: 'hand', r: 12 }]
    },
    curl: {
      A: S([100, 38], [100, 52], ...Object.values(STAND_LEGS), [100, 77], [101, 102]),
      B: S([100, 38], [100, 52], ...Object.values(STAND_LEGS), [100, 77], [117, 59]),
      props: [{ t: 'db', at: 'hand' }]
    },
    pushdown: {
      A: S([106, 38], [104, 52], [100, 102], [101, 141], [100, 180], [102, 78], [122, 63]),
      B: S([106, 38], [104, 52], [100, 102], [101, 141], [100, 180], [102, 78], [110, 102]),
      props: [{ t: 'cable', from: [132, 0], at: 'hand' }, { t: 'handle', at: 'hand', w: 16 }]
    },
    cablecrunch: {
      A: S([100, 76], [100, 90], [100, 140], [100, 179], [62, 180], [110, 80], [104, 72]),
      B: S([150, 102], [140, 110], [100, 140], [100, 179], [62, 180], [146, 124], [150, 108]),
      props: [{ t: 'cable', from: [112, 0], at: 'hand' }]
    },
    dips: {
      A: S([102, 42], [102, 56], [100, 106], [100, 145], [80, 160], [105, 80], [108, 105]),
      B: S([102, 70], [100, 84], [98, 134], [96, 165], [76, 172], [84, 104], [108, 105]),
      props: [{ t: 'bars', y: 105, x1: 80, x2: 150 }]
    },
    lunge: {
      A: S([98, 36], [98, 50], [98, 100], [116, 138], [126, 178], [98, 75], [98, 100], { knee2: [80, 140], foot2: [54, 178] }),
      B: S([98, 64], [98, 78], [98, 128], [132, 136], [126, 178], [98, 103], [98, 128], { knee2: [88, 170], foot2: [54, 178] }),
      props: [{ t: 'db', at: 'hand' }]
    },
    legext: {
      A: S([82, 71], [80, 85], [80, 135], [118, 135], [120, 175], [86, 110], [92, 134]),
      B: S([82, 71], [80, 85], [80, 135], [118, 135], [155, 118], [86, 110], [92, 134]),
      props: [{ t: 'seat', x: 66, y: 140, w: 56, back: true }, { t: 'roller', at: 'foot' }]
    },
    legcurl: {
      A: S([32, 114], [46, 120], [96, 122], [136, 122], [176, 122], [48, 142], [62, 130]),
      B: S([32, 114], [46, 120], [96, 122], [136, 122], [150, 85], [48, 142], [62, 130]),
      props: [{ t: 'bench', x: 26, y: 128, w: 120 }, { t: 'roller', at: 'foot' }]
    },
    legpress: {
      A: S([44, 86], [52, 98], [78, 140], [102, 106], [138, 118], [66, 124], [80, 134]),
      B: S([44, 86], [52, 98], [78, 140], [116, 118], [152, 96], [66, 124], [80, 134]),
      props: [{ t: 'recline' }, { t: 'footplate', at: 'foot' }]
    },
    hipthrust: {
      A: S([46, 110], [58, 118], [96, 160], [122, 140], [130, 180], [74, 140], [94, 152]),
      B: S([46, 110], [58, 118], [100, 124], [136, 140], [130, 180], [76, 124], [98, 120]),
      props: [{ t: 'bench', x: 20, y: 124, w: 44 }, { t: 'bar', at: 'hip', r: 13 }]
    },
    kickback: {
      A: S([122, 45], [116, 58], [96, 104], [98, 142], [96, 180], [130, 72], [146, 80], { knee2: [98, 142], foot2: [100, 180] }),
      B: S([122, 45], [116, 58], [96, 104], [72, 128], [44, 140], [130, 72], [146, 80], { knee2: [98, 142], foot2: [100, 180] }),
      props: [{ t: 'pole', x: 150, y1: 20, y2: 180 }, { t: 'cable', from: [18, 178], at: 'foot' }]
    },
    calf: {
      A: S([100, 38], [100, 52], [100, 102], [101, 141], [100, 176], [100, 77], [101, 102]),
      B: S([100, 28], [100, 42], [100, 92], [101, 131], [102, 166], [100, 67], [101, 92]),
      props: [{ t: 'step' }, { t: 'db', at: 'hand' }]
    },
    crunch: {
      A: S([32, 170], [46, 172], [96, 174], [124, 146], [150, 178], [44, 154], [34, 160]),
      B: S([46, 134], [56, 144], [96, 174], [124, 146], [150, 178], [66, 128], [50, 134])
    },
    plank: {
      A: S([44, 146], [56, 152], [108, 158], [140, 166], [172, 176], [58, 178], [80, 178]),
      B: S([44, 145], [56, 151], [108, 154], [140, 164], [172, 176], [58, 178], [80, 178])
    },
    legraise: {
      A: S([110, 54], [100, 62], [100, 112], [100, 150], [100, 186], [100, 38], [100, 14]),
      B: S([110, 54], [100, 62], [100, 112], [138, 110], [176, 108], [100, 38], [100, 14]),
      props: [{ t: 'pullbar', y: 14, x1: 55, x2: 145 }], floor: false
    },
    run: {
      A: S([104, 38], [102, 52], [100, 102], [118, 128], [108, 162], [90, 74], [102, 92], { knee2: [88, 140], foot2: [66, 152], elbow2: [114, 72], hand2: [126, 60] }),
      B: S([104, 38], [102, 52], [100, 102], [88, 140], [66, 152], [114, 72], [126, 60], { knee2: [118, 128], foot2: [108, 162], elbow2: [90, 74], hand2: [102, 92] })
    },
    bike: {
      A: S([116, 50], [108, 62], [90, 110], [124, 120], [126, 160], [122, 82], [138, 92], { knee2: [112, 136], foot2: [94, 160] }),
      B: S([116, 50], [108, 62], [90, 110], [112, 136], [94, 160], [122, 82], [138, 92], { knee2: [124, 120], foot2: [126, 160] }),
      props: [{ t: 'bike' }]
    },
    jump: {
      A: S([100, 40], [100, 54], [100, 104], [104, 142], [100, 180], [90, 80], [84, 102]),
      B: S([100, 28], [100, 42], [100, 92], [101, 131], [100, 168], [90, 68], [84, 90]),
      props: [{ t: 'rope' }]
    }
  };

  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  // фаза 0..1 → t 0..1 с паузами в крайних точках
  const phaseT = (p) => (p < 0.08 ? 0 : p < 0.46 ? ease((p - 0.08) / 0.38) : p < 0.58 ? 1 : p < 0.96 ? 1 - ease((p - 0.58) / 0.38) : 0);

  function pose(an, t) {
    const o = {};
    for (const k in an.A) o[k] = lerp(an.A[k], an.B[k] || an.A[k], t);
    return o;
  }

  const ln = (pts, w, cls = 'fg-body') => `<polyline class="${cls}" points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" stroke-width="${w}"/>`;

  function drawProps(an, p, layer) {
    let s = '';
    (an.props || []).forEach((pr) => {
      const at = pr.at ? p[pr.at] : null;
      if (layer === 'back') {
        if (pr.t === 'bench') s += `<rect class="fg-eq" x="${pr.x}" y="${pr.y}" width="${pr.w}" height="7" rx="3"/><line class="fg-eq-l" x1="${pr.x + 10}" y1="${pr.y + 7}" x2="${pr.x + 10}" y2="182"/><line class="fg-eq-l" x1="${pr.x + pr.w - 10}" y1="${pr.y + 7}" x2="${pr.x + pr.w - 10}" y2="182"/>`;
        if (pr.t === 'seat') s += `<rect class="fg-eq" x="${pr.x}" y="${pr.y}" width="${pr.w}" height="7" rx="3"/><line class="fg-eq-l" x1="${pr.x + pr.w / 2}" y1="${pr.y + 7}" x2="${pr.x + pr.w / 2}" y2="182"/>${pr.back ? `<rect class="fg-eq" x="${pr.x}" y="${pr.y - 62}" width="7" height="62" rx="3"/>` : ''}`;
        if (pr.t === 'recline') s += `<line class="fg-eq-l" x1="36" y1="84" x2="72" y2="148" stroke-width="7"/><line class="fg-eq-l" x1="72" y1="148" x2="110" y2="148" stroke-width="7"/><line class="fg-eq-l" x1="90" y1="148" x2="90" y2="182"/>`;
        if (pr.t === 'pullbar') s += `<line class="fg-eq-l" x1="${pr.x1}" y1="${pr.y}" x2="${pr.x2}" y2="${pr.y}" stroke-width="5"/><line class="fg-eq-l" x1="${pr.x1}" y1="${pr.y}" x2="${pr.x1}" y2="182"/><line class="fg-eq-l" x1="${pr.x2}" y1="${pr.y}" x2="${pr.x2}" y2="182"/>`;
        if (pr.t === 'bars') s += `<line class="fg-eq-l" x1="${pr.x1}" y1="${pr.y}" x2="${pr.x2}" y2="${pr.y}" stroke-width="6"/><line class="fg-eq-l" x1="${pr.x2 - 6}" y1="${pr.y}" x2="${pr.x2 - 6}" y2="182"/>`;
        if (pr.t === 'pole') s += `<line class="fg-eq-l" x1="${pr.x}" y1="${pr.y1}" x2="${pr.x}" y2="${pr.y2}" stroke-width="6"/>`;
        if (pr.t === 'step') s += `<rect class="fg-eq" x="80" y="176" width="44" height="8" rx="2"/>`;
        if (pr.t === 'bike') s += `<circle class="fg-eq-l" cx="110" cy="160" r="18" fill="none"/><line class="fg-eq-l" x1="90" y1="114" x2="110" y2="160" stroke-width="5"/><line class="fg-eq-l" x1="110" y1="160" x2="142" y2="96" stroke-width="5"/><line class="fg-eq-l" x1="110" y1="160" x2="110" y2="182" stroke-width="5"/><rect class="fg-eq" x="78" y="108" width="24" height="6" rx="3"/>`;
        if (pr.t === 'rope') s += `<path class="fg-eq-l" d="M84 102 Q60 200 100 186 Q140 200 116 102" fill="none" stroke-width="2.5"/>`;
      } else {
        if (pr.t === 'bar' && at) s += `<circle class="fg-plate" cx="${at[0]}" cy="${at[1]}" r="${pr.r || 12}"/><circle class="fg-hub" cx="${at[0]}" cy="${at[1]}" r="3"/>`;
        if (pr.t === 'db' && at) s += `<rect class="fg-plate" x="${at[0] - 7}" y="${at[1] - 7}" width="14" height="14" rx="4"/>`;
        if (pr.t === 'cable' && at) s += `<line class="fg-cable" x1="${pr.from[0]}" y1="${pr.from[1]}" x2="${at[0]}" y2="${at[1]}"/>`;
        if (pr.t === 'handle' && at) s += `<line class="fg-eq-l" x1="${at[0] - pr.w / 2}" y1="${at[1]}" x2="${at[0] + pr.w / 2}" y2="${at[1]}" stroke-width="5"/>`;
        if (pr.t === 'roller' && at) s += `<circle class="fg-plate" cx="${at[0]}" cy="${at[1]}" r="7"/>`;
        if (pr.t === 'footplate' && at) s += `<line class="fg-eq-l" x1="${at[0] + 10}" y1="${at[1] - 26}" x2="${at[0] - 4}" y2="${at[1] + 24}" stroke-width="7"/>`;
      }
    });
    return s;
  }

  function frame(name, t) {
    const an = A[name] || A.curl;
    const p = pose(an, t);
    let s = '';
    if (an.floor !== false) s += '<line class="fg-floor" x1="8" y1="183" x2="192" y2="183"/>';
    s += drawProps(an, p, 'back');
    if (p.knee2) s += ln([p.hip, p.knee2, p.foot2], 8, 'fg-body fg-far');
    if (p.elbow2) s += ln([p.sh2 || p.neck, p.elbow2, p.hand2], 7, 'fg-body' + (an.front ? '' : ' fg-far'));
    s += ln([p.hip, p.knee, p.foot], 8);
    s += ln([p.neck, p.hip], 10);
    if (an.front) s += ln([p.sh, p.sh2], 8);
    s += `<circle class="fg-head" cx="${p.head[0].toFixed(1)}" cy="${p.head[1].toFixed(1)}" r="10"/>`;
    s += ln([p.sh || p.neck, p.elbow, p.hand], 7);
    s += drawProps(an, p, 'front');
    return s;
  }

  const active = new Set();
  let raf = null;
  function loop(ts) {
    active.forEach((f) => {
      if (!f.el.isConnected) { active.delete(f); return; }
      const ph = ((ts - f.t0) % f.period) / f.period;
      f.g.innerHTML = frame(f.name, phaseT(ph));
    });
    raf = active.size ? requestAnimationFrame(loop) : null;
  }

  FP.fig = {
    has: (n) => !!A[n],
    /* статичная или анимированная картинка */
    svg(name, { play = false, cls = '' } = {}) {
      return `<svg class="figure ${cls}" viewBox="0 0 200 200" ${play ? `data-fig="${name}"` : ''} aria-label="Схема выполнения"><g>${frame(name, play ? 0 : (A[name] && A[name].still !== undefined ? A[name].still : 1))}</g></svg>`;
    },
    /* запуск анимаций в контейнере */
    mount(root) {
      root.querySelectorAll('svg[data-fig]').forEach((el) => {
        active.add({ el, g: el.querySelector('g'), name: el.dataset.fig, t0: performance.now(), period: 2600 });
      });
      if (!raf && active.size) raf = requestAnimationFrame(loop);
    }
  };
})();
