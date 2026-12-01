function calibrate(rebuild, tries) {
  tries = tries || 0;
  setTimeout(function () {
    var svg = document.querySelector('.view[data-active="true"] .chart');
    if (!svg) return;
    var real = Math.round(svg.getBoundingClientRect().width);
    if (!real) { if (tries < 6) calibrate(rebuild, tries + 1); return; }   /* not laid out yet */
    if (Math.abs(real - svg.viewBox.baseVal.width) <= 2) return;
    _pw = Math.max(240, Math.min(860, real));
    rebuild();
  }, tries ? 120 : 0);
}

(function () {
'use strict';

var PAYLOAD = JSON.parse(document.getElementById('ish-data').textContent);
var COHORT = PAYLOAD.cohort, STATS = PAYLOAD.stats;
var active = 0;
var D, DAYS, TODAY, PAST, INS, T, P;

function setActive(i) {
  active = i;
  P = COHORT[i];
  D = P;
  DAYS = P.days;
  TODAY = DAYS[DAYS.length - 1];
  PAST = DAYS.slice(0, -1);
  INS = P.insights;
  T = INS.totals;
  D.cgmToday = cgmTrace(TODAY);
  D.labDate = PAYLOAD.generated;
}

/* The 288-point trace is deterministic from the day's meals and its overnight
   floor, so it is derived here rather than shipped for all 30 people. */
function cgmTrace(day) {
  var pts = [], base = day.glucoseOvernight;
  var meals = (day.meals || []).map(function (m) {
    return [parseInt(m.time.slice(0, 2), 10) + parseInt(m.time.slice(3), 10) / 60, m.carbs];
  });
  for (var i = 0; i < 288; i++) {
    var t = i * 5 / 60, v = base + 4.5 * Math.sin(2 * Math.PI * (t - 4) / 24);
    for (var k = 0; k < meals.length; k++) {
      var dt = t - meals[k][0];
      if (dt >= 0 && dt < 4) {
        var amp = 26 + meals[k][1] * 0.42;
        v += amp * Math.exp(-Math.pow(dt - 0.72, 2) / 0.42)
           - amp * 0.10 * Math.exp(-Math.pow(dt - 2.4, 2) / 0.9);
      }
    }
    v += (Math.sin(i * 12.9898) * 43758.5453 % 1) * 3.4 - 1.7;   /* deterministic jitter */
    pts.push(Math.round(Math.max(62, Math.min(205, v)) * 10) / 10);
  }
  return pts;
}

/* ------------------------------------------------------------- helpers -- */

function el(tag, attrs, kids) {
  var n = document.createElement(tag);
  if (attrs) for (var k in attrs) {
    if (k === 'class') n.className = attrs[k];
    else if (k === 'html') n.innerHTML = attrs[k];
    else if (k === 'text') n.textContent = attrs[k];
    else n.setAttribute(k, attrs[k]);
  }
  (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
  return n;
}
function svgEl(tag, attrs) {
  var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (var k in attrs) n.setAttribute(k, attrs[k]);
  return n;
}
function mean(xs) { return xs.length ? xs.reduce(function (a, b) { return a + b; }, 0) / xs.length : 0; }
function avg(key, arr) { return mean((arr || PAST).map(function (d) { return d[key]; })); }
function r1(v) { return Math.round(v * 10) / 10; }
function sign(v, digits) { var s = (digits ? r1(v) : Math.round(v)); return (s > 0 ? '+' : s < 0 ? '−' : '') + Math.abs(s); }
function hm(min) { return Math.floor(min / 60) + 'h ' + String(Math.round(min % 60)).padStart(2, '0') + 'm'; }
var _pw = null;
function plotWidth() {
  if (_pw !== null) return _pw;
  var wrap = document.querySelector('.wrap');
  _pw = wrap ? Math.max(240, Math.min(860, wrap.clientWidth - 48)) : 720;
  return _pw;
}

/* The card's padding varies with the breakpoint, so the first render can be a
   few px off. Measure what actually landed and redraw once at the true width. */
function calibrate(rebuild) {
  requestAnimationFrame(function () {
    var svg = document.querySelector('.view[data-active="true"] .chart');
    if (!svg) return;
    var real = Math.round(svg.getBoundingClientRect().width);
    if (!real || Math.abs(real - svg.viewBox.baseVal.width) <= 2) return;
    _pw = Math.max(240, Math.min(860, real));
    rebuild();
  });
}

function fmtDate(iso, style) {
  var d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('en-GB', style || { weekday: 'long', day: 'numeric', month: 'long' });
}

var ICON = {
  cohort: '<circle cx="6.2" cy="6.6" r="2.4"/><circle cx="13.8" cy="6.6" r="2.4"/><circle cx="10" cy="13.4" r="2.4"/><path d="M8.6 6.6h2.8"/><path d="M7.3 8.7l1.4 2.6"/><path d="M12.7 8.7l-1.4 2.6"/>',
  today: '<path d="M10 3.4v1.8M10 14.8v1.8M3.4 10h1.8M14.8 10h1.8M5.3 5.3l1.3 1.3M13.4 13.4l1.3 1.3M14.7 5.3l-1.3 1.3M6.6 13.4l-1.3 1.3"/><circle cx="10" cy="10" r="3.3"/>',
  chat: '<path d="M16.5 9.6c0 3.3-2.9 6-6.5 6-.9 0-1.7-.1-2.5-.4l-4 1.3 1.3-3.4A5.8 5.8 0 0 1 3.5 9.6c0-3.3 2.9-6 6.5-6s6.5 2.7 6.5 6z"/>',
  trends: '<path d="M3.2 13.6l4-4.6 3.2 2.6 6.4-6.4"/><path d="M13.2 5.2h3.6v3.6"/>',
  meals: '<path d="M2.8 15.4V6.7h3.1l1.2-2h5.8l1.2 2h3.1v8.7z"/><circle cx="10" cy="10.9" r="3"/>',
  labs: '<path d="M6.4 3.2h7.2"/><path d="M7.6 3.2v10.1a2.4 2.4 0 0 0 4.8 0V3.2"/><path d="M7.6 9.6h4.8"/>',
  sources: '<path d="M8.4 11.6a2.9 2.9 0 0 0 4.3.3l2.1-2.1a2.9 2.9 0 0 0-4.1-4.1l-1.2 1.2"/><path d="M11.6 8.4a2.9 2.9 0 0 0-4.3-.3l-2.1 2.1a2.9 2.9 0 0 0 4.1 4.1l1.2-1.2"/>'
};
function icon(name, size) {
  var s = svgEl('svg', { width: size || 17, height: size || 17, viewBox: '0 0 20 20', fill: 'none',
    stroke: 'currentColor', 'stroke-width': '1.4', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  s.innerHTML = ICON[name];
  return s;
}

/* ------------------------------------------------------------- tooltip -- */

var tip = document.getElementById('tip');
function showTip(x, y, html) {
  tip.innerHTML = html;
  tip.dataset.on = 'true';
  var r = tip.getBoundingClientRect();
  var left = Math.min(Math.max(8, x - r.width / 2), window.innerWidth - r.width - 8);
  var top = y - r.height - 14;
  if (top < 8) top = y + 18;
  tip.style.left = left + 'px';
  tip.style.top = top + 'px';
}
function hideTip() { tip.dataset.on = 'false'; }
var touching = false;
function holdTouch() { touching = true; }
function releaseTouch() { setTimeout(function () { touching = false; }, 1500); }

/* Charts use preserveAspectRatio="none" to fill their card, which distorts
   text whenever the viewBox width differs from the rendered width. Deriving
   the viewBox from the container keeps that ratio at ~1:1 on any screen. */
function chartW() { return plotWidth(); }

/* -------------------------------------------------------------- charts -- */

/* Single-series line chart with a nearest-point hover layer. One hue; the
   heading names the series, so no legend box (dataviz: a single series needs
   none). Gridlines are solid hairlines, one step off the surface. */
function spacedLabels(labels, X, minGap) {
  var last = -1e9, out = [];
  labels.forEach(function (t) {
    var x = X(t.i);
    if (x - last < (minGap || 44)) return;
    last = x;
    out.push(t);
  });
  return out;
}

function lineChart(opts) {
  var W = chartW(), H = opts.height || 210;
  var padL = 36, padR = opts.padR == null ? 52 : opts.padR, padT = 14, padB = 26;
  var pw = W - padL - padR, ph = H - padT - padB;
  var vals = opts.values, n = vals.length;
  var lo = opts.min, hi = opts.max;
  var X = function (i) { return padL + (n === 1 ? pw / 2 : (i / (n - 1)) * pw); };
  var Y = function (v) { return padT + ph - ((v - lo) / (hi - lo)) * ph; };

  var svg = svgEl('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H,
    preserveAspectRatio: 'none', role: 'img', 'aria-label': opts.label });
  svg.style.height = H + 'px';

  (opts.bands || []).forEach(function (b) {
    svg.appendChild(svgEl('rect', { class: 'mk-band', x: X(b.from), y: padT,
      width: Math.max(1, X(b.to) - X(b.from)), height: ph }));
  });
  if (opts.hband) {
    svg.appendChild(svgEl('rect', { class: 'mk-hband', x: padL, y: Y(opts.hband[1]), width: pw,
      height: Math.max(1, Y(opts.hband[0]) - Y(opts.hband[1])) }));
  }

  (opts.ticks || []).forEach(function (t) {
    svg.appendChild(svgEl('line', { class: 'gridline', x1: padL, x2: padL + pw, y1: Y(t), y2: Y(t) }));
    var lb = svgEl('text', { class: 'axis', x: padL - 9, y: Y(t) + 3.5, 'text-anchor': 'end' });
    lb.textContent = t;
    svg.appendChild(lb);
  });
  if (opts.refLine != null) {
    svg.appendChild(svgEl('line', { class: 'mk-ref', x1: padL, x2: padL + pw,
      y1: Y(opts.refLine), y2: Y(opts.refLine) }));
  }

  var d = vals.map(function (v, i) { return (i ? 'L' : 'M') + r1(X(i)) + ' ' + r1(Y(v)); }).join(' ');
  if (opts.area) {
    svg.appendChild(svgEl('path', { class: 'mk-area',
      d: d + ' L' + r1(X(n - 1)) + ' ' + (padT + ph) + ' L' + r1(X(0)) + ' ' + (padT + ph) + ' Z' }));
  }
  svg.appendChild(svgEl('path', { class: 'mk-line', d: d }));

  spacedLabels(opts.xLabels || [], X).forEach(function (t) {
    var lb = svgEl('text', { class: 'axis', x: X(t.i), y: H - 7, 'text-anchor': t.anchor || 'middle' });
    lb.textContent = t.text;
    svg.appendChild(lb);
  });

  /* Endpoint marker: 2px surface ring so it stays legible over the line. */
  if (opts.endLabel !== false) {
    svg.appendChild(svgEl('circle', { class: 'mk-dot', cx: X(n - 1), cy: Y(vals[n - 1]), r: 4.5 }));
    var lab = svgEl('text', { class: 'mk-label', x: X(n - 1) + 10, y: Y(vals[n - 1]) + 4 });
    lab.textContent = opts.endText || vals[n - 1];
    svg.appendChild(lab);
  }

  /* Nearest-point hover: one full-plot target rather than 90 pinpoint ones. */
  var cross = svgEl('line', { class: 'mk-cross', x1: 0, x2: 0, y1: padT, y2: padT + ph, opacity: '0' });
  var cdot = svgEl('circle', { class: 'mk-dot', r: 4, opacity: '0' });
  svg.appendChild(cross); svg.appendChild(cdot);

  var hit = svgEl('rect', { class: 'hoverbar', x: padL, y: padT, width: pw, height: ph });
  svg.appendChild(hit);
  function at(clientX) {
    var box = svg.getBoundingClientRect();
    var px = (clientX - box.left) / box.width * W;
    var i = Math.round((px - padL) / pw * (n - 1));
    i = Math.max(0, Math.min(n - 1, i));
    var sx = box.left + X(i) / W * box.width;
    var sy = box.top + Y(vals[i]) / H * box.height;
    cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.setAttribute('opacity', '0.4');
    cdot.setAttribute('cx', X(i)); cdot.setAttribute('cy', Y(vals[i])); cdot.setAttribute('opacity', '1');
    showTip(sx, sy, opts.tip(i));
  }
  function clear() {
    hideTip(); cross.setAttribute('opacity', '0'); cdot.setAttribute('opacity', '0');
  }
  hit.addEventListener('mousemove', function (ev) { at(ev.clientX); });
  hit.addEventListener('mouseleave', clear);
  /* touch-action: pan-y lets a horizontal drag scrub the series while a
     vertical one still scrolls the page. */
  hit.addEventListener('touchstart', function (ev) { at(ev.touches[0].clientX); }, { passive: true });
  hit.addEventListener('touchmove', function (ev) {
    ev.preventDefault();
    at(ev.touches[0].clientX);
  }, { passive: false });
  hit.addEventListener('touchend', function () { setTimeout(clear, 1800); }, { passive: true });
  return svg;
}

/* Thin columns from a single baseline; 4px-capped rounded data-end. */
function columnChart(opts) {
  var W = chartW(), H = opts.height || 180;
  var padL = 36, padR = 14, padT = 14, padB = 26;
  var pw = W - padL - padR, ph = H - padT - padB;
  var vals = opts.values, n = vals.length;
  var lo = 0, hi = opts.max;
  var slot = pw / n, bw = Math.min(24, Math.max(3, slot - 2));
  var Y = function (v) { return padT + ph - (v / hi) * ph; };

  var svg = svgEl('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H,
    preserveAspectRatio: 'none', role: 'img', 'aria-label': opts.label });
  svg.style.height = H + 'px';

  (opts.ticks || []).forEach(function (t) {
    svg.appendChild(svgEl('line', { class: 'gridline', x1: padL, x2: padL + pw, y1: Y(t), y2: Y(t) }));
    var lb = svgEl('text', { class: 'axis', x: padL - 9, y: Y(t) + 3.5, 'text-anchor': 'end' });
    lb.textContent = opts.tickText ? opts.tickText(t) : t;
    svg.appendChild(lb);
  });
  if (opts.refLine != null) {
    svg.appendChild(svgEl('line', { class: 'mk-ref', x1: padL, x2: padL + pw,
      y1: Y(opts.refLine), y2: Y(opts.refLine) }));
  }

  vals.forEach(function (v, i) {
    var x = padL + i * slot + (slot - bw) / 2;
    var h = Math.max(1.5, ph - (Y(v) - padT));
    svg.appendChild(svgEl('rect', { class: opts.classAt ? opts.classAt(i) : 'mk-bar',
      x: r1(x), y: r1(Y(v)), width: r1(bw), height: r1(h), rx: Math.min(4, bw / 2) }));
  });

  spacedLabels(opts.xLabels || [], function (i) { return padL + i * slot + slot / 2; })
    .forEach(function (t) {
      var lb = svgEl('text', { class: 'axis', x: padL + t.i * slot + slot / 2, y: H - 7,
        'text-anchor': 'middle' });
      lb.textContent = t.text;
      svg.appendChild(lb);
    });

  var hit = svgEl('rect', { class: 'hoverbar', x: padL, y: padT, width: pw, height: ph });
  svg.appendChild(hit);
  function at(clientX) {
    var box = svg.getBoundingClientRect();
    var px = (clientX - box.left) / box.width * W;
    var i = Math.max(0, Math.min(n - 1, Math.floor((px - padL) / slot)));
    showTip(box.left + (padL + i * slot + slot / 2) / W * box.width,
            box.top + Y(vals[i]) / H * box.height, opts.tip(i));
  }
  hit.addEventListener('mousemove', function (ev) { at(ev.clientX); });
  hit.addEventListener('mouseleave', hideTip);
  hit.addEventListener('touchstart', function (ev) { at(ev.touches[0].clientX); }, { passive: true });
  hit.addEventListener('touchmove', function (ev) {
    ev.preventDefault();
    at(ev.touches[0].clientX);
  }, { passive: false });
  hit.addEventListener('touchend', function () { setTimeout(hideTip, 1800); }, { passive: true });
  return svg;
}

/* Lollipop rows — honest on a 0-anchored axis where close values would make
   columns unreadable, and it keeps the category labels horizontal. */
function lollipop(rows, max, unit, thr) {
  var W = chartW(), narrow = W < 520;
  var rowH = narrow ? 64 : 40, H = rows.length * rowH + 22;
  var padL = narrow ? 0 : 112, padR = narrow ? 46 : 62;
  var pw = W - padL - padR;
  var X = function (v) { return padL + (v / max) * pw; };
  var svg = svgEl('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H,
    preserveAspectRatio: 'none', role: 'img', 'aria-label': 'Readiness by cycle phase' });
  svg.style.height = H + 'px';

  [0, max / 2, max].forEach(function (t) {
    svg.appendChild(svgEl('line', { class: 'gridline', x1: X(t), x2: X(t),
      y1: narrow ? 18 : 6, y2: rows.length * rowH }));
    var lb = svgEl('text', { class: 'axis', x: X(t), y: H - 5, 'text-anchor': 'middle' });
    lb.textContent = t;
    svg.appendChild(lb);
  });

  if (thr != null) {
    svg.appendChild(svgEl('line', { class: 'mk-thr', x1: X(thr), x2: X(thr),
      y1: narrow ? 18 : 2, y2: rows.length * rowH }));
    var tl = svgEl('text', { class: 'mk-thr-lab', x: X(thr), y: H - 5, 'text-anchor': 'middle' });
    tl.textContent = thr;
    svg.appendChild(tl);
  }

  rows.forEach(function (r, i) {
    var y = i * rowH + (narrow ? rowH - 14 : rowH / 2 + 2);
    var nm = svgEl('text', { class: 'mk-name', x: 0, y: narrow ? y - 30 : y + 4.5 });
    nm.textContent = r.name;
    svg.appendChild(nm);
    svg.appendChild(svgEl('line', { class: r.low ? 'mk-pop-b' : 'mk-pop',
      x1: X(0), x2: X(r.value), y1: y, y2: y }));
    svg.appendChild(svgEl('circle', { class: r.low ? 'mk-pd-b' : 'mk-pd',
      cx: X(r.value), cy: y, r: 5 }));
    var vl = svgEl('text', { class: 'mk-value', x: X(r.value) + 13, y: y + 4.5 });
    vl.textContent = r.value + (unit || '');
    svg.appendChild(vl);
    var sb = svgEl('text', { class: 'mk-sub', x: 0, y: narrow ? y - 14 : y + 18 });
    sb.textContent = r.sub;
    svg.appendChild(sb);
  });
  return svg;
}

function chartCard(title, note, node, extra) {
  var head = el('div', { class: 'chart-head' }, [el('h2', { text: title })]);
  if (extra) head.appendChild(extra);
  return el('div', { class: 'card stack g16' },
    [head, note ? el('div', { class: 'chart-note', text: note }) : null, node]);
}

/* ------------------------------------------------------------- Today ----- */

function rowEl(name, sub, value, delta, tone) {
  return el('div', { class: 'row' }, [
    el('div', { class: 'row-l' }, [
      el('div', { text: name }),
      sub ? el('div', { class: 'row-sub', text: sub }) : null
    ]),
    el('div', { class: 'row-r' }, [
      el('div', { class: 'row-v', text: value }),
      delta ? el('div', { class: 'row-d', text: delta, style: 'color:' + (tone === 'bad' ? 'var(--bronze)' : tone === 'good' ? 'var(--jade)' : 'var(--ink-3)') }) : null
    ])
  ]);
}

function viewToday() {
  var v = document.querySelector('[data-view="today"]');
  var baseR = avg('readiness'), baseHrv = avg('hrv'), baseRhr = avg('rhr'),
      baseSleep = avg('sleepMin'), baseGl = avg('glucoseOvernight');
  var yest = DAYS[DAYS.length - 2];

  var hero = el('div', { class: 'stack g24' }, [
    el('div', { class: 'eyebrow', text: fmtDate(TODAY.date).toUpperCase() }),
    el('div', { class: 'hero' }, [
      el('div', { class: 'hero-num', text: TODAY.readiness }),
      el('div', { class: 'hero-side' }, [
        el('div', { class: 'eyebrow', text: 'READINESS' }),
        el('div', { class: 'delta down', text: '↓ ' + Math.abs(Math.round(TODAY.readiness - baseR)) + ' below your 90-day average' })
      ])
    ])
  ]);

  var meter = el('div', { class: 'meter-wrap' }, [
    el('div', { class: 'meter' }, [
      el('i', { style: 'width:' + TODAY.readiness + '%' }),
      el('b', { style: 'left:' + Math.round(baseR) + '%' })
    ]),
    el('div', { class: 'meter-lab', style: 'left:' + Math.round(baseR) + '%',
      text: 'YOUR AVERAGE ' + Math.round(baseR) })
  ]);

  var changed = el('div', { class: 'card stack g8' }, [
    el('div', { class: 'eyebrow', text: 'WHAT CHANGED' }),
    el('div', { class: 'rows' }, [
      rowEl('Sleep', TODAY.bedtime + ' → ' + TODAY.wake, hm(TODAY.sleepMin),
        (TODAY.sleepMin < baseSleep ? '−' : '+') + hm(Math.abs(TODAY.sleepMin - baseSleep)), 'bad'),
      rowEl('Heart-rate variability', 'RMSSD, overnight', TODAY.hrv + ' ms',
        sign(TODAY.hrv - baseHrv) + ' ms', 'bad'),
      rowEl('Resting heart rate', null, TODAY.rhr + ' bpm', sign(TODAY.rhr - baseRhr), 'bad'),
      rowEl('Overnight glucose', 'Mean, 00:00–06:00', TODAY.glucoseOvernight + ' mg/dL',
        sign(TODAY.glucoseOvernight - baseGl), 'bad'),
      rowEl('Skin temperature', 'Deviation from baseline', '+' + TODAY.skinTemp.toFixed(2) + ' °C',
        'luteal', 'flat')
    ])
  ]);

  var lateDinner = yest.meals.filter(function (m) { return m.slot === 'Dinner'; })[0];
  var why = el('div', { class: 'card stack g12' }, [
    el('div', { class: 'eyebrow', text: 'WHY' }),
    el('div', { style: 'font-size:15px;line-height:1.6;text-wrap:pretty',
      html: 'Three things stacked up, and none of them are a mystery. You ate at <strong>' +
        lateDinner.time + '</strong> (' + lateDinner.name.toLowerCase() + '), you were in bed for <strong>' +
        hm(TODAY.sleepMin) + '</strong>, and you are on <strong>day ' + TODAY.cycleDay +
        '</strong> — late luteal, where your readiness runs ' +
        Math.round(INS.phases.Follicular.readiness - INS.phases.Luteal.readiness) +
        ' points under your follicular weeks anyway.' }),
    el('div', { class: 'chart-note',
      text: 'Across ' + T.days + ' days, mornings after a dinner past 21:30 average ' +
        INS.lateMeal.delta + ' ms lower HRV than mornings after an earlier one (' +
        INS.lateMeal.nLate + ' late vs ' + INS.lateMeal.nEarly + ' early nights). ' +
        'Overnight glucose runs ' + INS.lateMealGlucose.delta + ' mg/dL higher on those nights.' })
  ]);

  var recent = DAYS.slice(-21);
  var spark = lineChart({
    values: recent.map(function (d) { return d.readiness; }),
    min: 20, max: 100, ticks: [40, 70, 100], height: 168, label: 'Readiness, last 21 days',
    endText: TODAY.readiness,
    xLabels: [{ i: 0, text: fmtDate(recent[0].date, { day: 'numeric', month: 'short' }), anchor: 'start' },
              { i: recent.length - 1, text: 'today', anchor: 'end' }],
    tip: function (i) {
      var d = recent[i];
      return '<b>' + fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' }) + '</b><br>' +
        'Readiness ' + d.readiness + ' · HRV ' + d.hrv + ' ms<br>' +
        'Sleep ' + hm(d.sleepMin) + ' · ' + d.phase.toLowerCase() + ' (day ' + d.cycleDay + ')';
    }
  });

  var phase = el('div', { class: 'chips' }, [
    el('div', { class: 'chip' }, [el('span', { class: 'dot bronze' }), el('span', { text: TODAY.phase + ' · day ' + TODAY.cycleDay })]),
    el('div', { class: 'chip', text: 'Steps ' + TODAY.steps.toLocaleString() }),
    el('div', { class: 'chip', text: 'Glucose in range ' + TODAY.tir + '%' }),
    el('div', { class: 'chip', text: 'No workout logged' })
  ]);

  v.appendChild(el('div', { class: 'stack g32' }, [
    el('div', { class: 'stack g16' }, [hero, meter]),
    phase,
    changed,
    why,
    chartCard('Readiness, last 21 days',
      'Your own rolling baseline, not a population average — the score is centred on how you actually run.', spark)
  ]));
}

/* -------------------------------------------------------------- Chat ----- */

var ASKS = [
  'Why am I so wiped today?',
  'Should I train today?',
  'How is eating late affecting me?',
  'What does my cycle do to my recovery?',
  'Am I getting enough iron?',
  'How is my vitamin D?',
  'What should I know about my cholesterol?',
  'How is my glucose doing?',
  'What about my liver?',
  'What does drinking do to me?',
  'How is my sleep?'
];

function answer(q) {
  var s = q.toLowerCase();
  var has = function () {
    for (var i = 0; i < arguments.length; i++) {
      var w = arguments[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp('(^|[^a-z])' + w).test(s)) return true;
    }
    return false;
  };
  var baseHrv = avg('hrv'), baseRhr = avg('rhr'), baseR = avg('readiness');
  var yest = DAYS[DAYS.length - 2];
  var dinner = yest.meals.filter(function (m) { return m.slot === 'Dinner'; })[0];

  if (has('wiped', 'tired', 'exhaust', 'why am i', 'drained', 'flat', 'groggy'))
    return {
      p: ['Three things, all measurable. Your HRV came in at <strong>' + TODAY.hrv +
          ' ms</strong>, ' + Math.abs(Math.round(TODAY.hrv - baseHrv)) + ' under your ' + Math.round(baseHrv) +
          ' ms average. Resting heart rate is up ' + Math.round(TODAY.rhr - baseRhr) +
          ' to ' + TODAY.rhr + '. And you slept ' + hm(TODAY.sleepMin) + '.',
          'The trigger was last night: dinner at ' + dinner.time + ', which pushed your overnight glucose to ' +
          TODAY.glucoseOvernight + ' mg/dL against a ' + Math.round(avg('glucoseOvernight')) +
          ' average. You are also on cycle day ' + TODAY.cycleDay +
          ', so you were starting from a lower floor before any of that.'],
      strip: [{ k: 'HRV', v: TODAY.hrv, u: 'ms' }, { k: 'RHR', v: TODAY.rhr, u: 'bpm' },
              { k: 'SLEEP', v: hm(TODAY.sleepMin) }],
      cite: 'From ' + T.days + ' days of your data'
    };

  if (has('train', 'workout', 'lift', 'run today', 'exercise', 'session'))
    return {
      p: ['Not hard. At a readiness of ' + TODAY.readiness + ' you are in the bottom quarter of your own ' +
          T.days + '-day range, and your last ' + INS.runHr.n +
          ' runs already average ' + INS.runHr.mean + ' bpm — higher than it should be for the pace, ' +
          'which fits a ferritin of ' + labVal('Ferritin') + ' ng/mL.',
          'Zone 2 for 30–40 minutes, or mobility. Keep it under 150 bpm. You have trained ' +
          T.workouts + ' times in ' + T.days + ' days; one easy day will not undo that.'],
      strip: [{ k: 'READINESS', v: TODAY.readiness }, { k: 'YOUR AVG', v: Math.round(baseR) },
              { k: 'RUN HR', v: INS.runHr.mean, u: 'bpm' }],
      cite: 'Ferritin from your 12 August panel'
    };

  if (has('late', 'eating late', 'dinner', 'night eating'))
    return {
      p: ['It is the clearest single lever in your data. Mornings after a dinner past 21:30 average <strong>' +
          INS.lateMeal.afterLate + ' ms</strong> HRV; mornings after an earlier dinner average <strong>' +
          INS.lateMeal.afterEarly + ' ms</strong>. That is a ' + INS.lateMeal.delta + ' ms gap, or ' +
          INS.lateMeal.pct + '%.',
          'Overnight glucose tells the same story — ' + INS.lateMealGlucose.afterLate +
          ' mg/dL after late nights against ' + INS.lateMealGlucose.afterEarly +
          ' after early ones. You ate late on ' + INS.lateMeal.nLate + ' of ' + T.days +
          ' nights, so this is not a rare event for you; it is roughly every other day.'],
      strip: [{ k: 'AFTER LATE', v: INS.lateMeal.afterLate, u: 'ms' },
              { k: 'AFTER EARLY', v: INS.lateMeal.afterEarly, u: 'ms' },
              { k: 'NIGHTS', v: INS.lateMeal.nLate }],
      cite: INS.lateMeal.nLate + ' late vs ' + INS.lateMeal.nEarly + ' early nights'
    };

  if (has('cycle', 'period', 'luteal', 'follicular', 'menstrual', 'pms', 'hormone'))
    return {
      p: ['Your cycle moves your numbers more than almost anything else you do. Averaged across ' +
          T.days + ' days: follicular readiness <strong>' + INS.phases.Follicular.readiness +
          '</strong>, luteal <strong>' + INS.phases.Luteal.readiness + '</strong>. HRV drops from ' +
          INS.phases.Follicular.hrv + ' ms to ' + INS.phases.Luteal.hrv + ' ms, a ' +
          r1((INS.phases.Follicular.hrv - INS.phases.Luteal.hrv) / INS.phases.Follicular.hrv * 100) +
          '% fall, and resting heart rate climbs ' +
          r1(INS.phases.Luteal.rhr - INS.phases.Menstrual.rhr) + ' bpm from your menstrual days.',
          'That matches the published pattern almost exactly — wearable studies find HRV 3–9% lower ' +
          'in the second half of the cycle and sleeping pulse about 3.8 bpm higher mid-luteal. ' +
          'It is physiology, not a training failure. Your skin temperature confirms the phase: ' +
          INS.phases.Luteal.temp + ' °C in luteal against ' + INS.phases.Follicular.temp + ' in follicular.'],
      strip: [{ k: 'FOLLICULAR', v: INS.phases.Follicular.readiness },
              { k: 'LUTEAL', v: INS.phases.Luteal.readiness },
              { k: 'TODAY', v: 'Day ' + TODAY.cycleDay }],
      cite: 'Three full cycles observed'
    };

  if (has('iron', 'ferritin', 'anemi', 'anaemi', 'haemoglobin', 'hemoglobin'))
    return {
      p: ['Ferritin is <strong>' + labVal('Ferritin') + ' ng/mL</strong> against a floor of 15, with ' +
          'transferrin saturation at ' + D.labExtras['Transferrin saturation'] + '%. Haemoglobin is ' +
          labVal('Haemoglobin') + '.' +
          (labVal('Ferritin') < 15 && labVal('Haemoglobin') >= 12
            ? ' So this is iron deficiency <em>without</em> anaemia \u2014 the stage that gets missed ' +
              'because the CBC looks fine.' : ''),
          labNote('Ferritin'),
          'Your diet averages <strong>' + INS.iron.mean + ' mg</strong> of iron a day against an RDA of ' +
          INS.iron.rda + ' mg' + (P.vegetarian ? ', and vegetarians are advised closer to ' +
          INS.iron.vegRda + ' mg because non-haem iron absorbs poorly' : '') + '. Under on ' +
          INS.iron.daysUnder + ' of ' + T.days + ' days.' +
          (carriesGene('HBB') ? ' Important caveat: you carry beta-thalassaemia trait, which also ' +
           'lowers MCV. Do not assume every low index here is iron.' : '')],
      strip: [{ k: 'FERRITIN', v: labVal('Ferritin'), u: 'ng/mL' },
              { k: 'IRON/DAY', v: INS.iron.mean, u: 'mg' },
              { k: 'DAYS UNDER', v: INS.iron.daysUnder }],
      cite: 'Panel of ' + fmtDate(D.labDate) + ' \u00b7 ' + T.days + ' days of meal logs'
    };

  if (has('vitamin d', 'vit d', 'sun', '25-oh', '25 oh'))
    return {
      p: ['<strong>' + labVal('Vitamin D (25-OH)') + ' ng/mL</strong>, against a sufficiency ' +
          'threshold of 30.' + (labVal('Vitamin D (25-OH)') < 20 ? ' That is deficient, not merely low.' : ''),
          labNote('Vitamin D (25-OH)'),
          'Across the whole cohort, ' + STATS.groups[P.ancestry].markers['Vitamin D (25-OH)'].flagged +
          ' of 10 women in your group fall below the line, at a group median of ' +
          STATS.groups[P.ancestry].markers['Vitamin D (25-OH)'].median + ' ng/mL.'],
      strip: [{ k: 'YOURS', v: labVal('Vitamin D (25-OH)'), u: 'ng/mL' },
              { k: 'GROUP MEDIAN', v: STATS.groups[P.ancestry].markers['Vitamin D (25-OH)'].median },
              { k: 'SUFFICIENT', v: '\u2265 30' }],
      cite: 'Panel of ' + fmtDate(D.labDate) + ' \u00b7 population data from published cohorts'
    };

  if (has('cholesterol', 'lipid', 'ldl', 'hdl', 'lp(a)', 'lpa', 'cardio', 'triglyc'))
    return {
      p: ['LDL is ' + labVal('LDL-C') + ' mg/dL. The pattern underneath it matters more: HDL <strong>' +
          labVal('HDL-C') + '</strong> (the female threshold is 50), triglycerides <strong>' +
          labVal('Triglycerides') + '</strong>, ApoB ' + D.labExtras.ApoB + '.',
          labNote('HDL-C') || labNote('Triglycerides'),
          'Lp(a) is <strong>' + labVal('Lipoprotein(a)') + ' nmol/L</strong> against a threshold of 75. ' +
          labNote('Lipoprotein(a)') +
          (carriesGene('LPA') ? ' You carry the LPA risk variant, so this one is fixed for life.' : '')],
      strip: [{ k: 'HDL', v: labVal('HDL-C'), u: 'mg/dL' },
              { k: 'TRIGLYCERIDES', v: labVal('Triglycerides'), u: 'mg/dL' },
              { k: 'LP(a)', v: labVal('Lipoprotein(a)'), u: 'nmol/L' }],
      cite: 'Panel of ' + fmtDate(D.labDate) + ' \u00b7 genome upload'
    };

  if (has('glucose', 'sugar', 'cgm', 'a1c', 'diabet', 'insulin'))
    return {
      p: ['Mean glucose <strong>' + T.avgGlucose + ' mg/dL</strong>, time in range <strong>' +
          T.avgTir + '%</strong>, HbA1c ' + labVal('HbA1c') + '%, fasting insulin ' +
          labVal('Fasting insulin') + '.',
          labNote('HbA1c'),
          'Two things visible in your own traces rather than the panel: overnight glucose runs ' +
          INS.lateMealGlucose.delta + ' mg/dL higher after a late dinner, and it drifts up in your ' +
          'luteal phase.' +
          (carriesGene('SLC16A11') ? ' You also carry SLC16A11, a risk haplotype largely confined to ' +
           'populations with Indigenous American ancestry.' :
           carriesGene('TCF7L2') ? ' You also carry TCF7L2 rs7903146.' : '')],
      strip: [{ k: 'MEAN', v: T.avgGlucose, u: 'mg/dL' }, { k: 'IN RANGE', v: T.avgTir, u: '%' },
              { k: 'HbA1c', v: labVal('HbA1c'), u: '%' }],
      cite: T.cgmReadings.toLocaleString() + ' CGM readings'
    };

  if (has('drink', 'alcohol', 'wine', 'beer', 'hangover'))
    return {
      p: ['On the ' + INS.alcohol.n + ' nights you logged a drink, the next morning averaged <strong>' +
          INS.alcohol.after + ' ms</strong> HRV against <strong>' + INS.alcohol.without +
          ' ms</strong> otherwise — a ' + INS.alcohol.delta + ' ms drop.',
          'That is more than double the hit from a late dinner, though it happens far less often. ' +
          'Small sample, so treat it as a direction rather than a precise number.'],
      strip: [{ k: 'AFTER', v: INS.alcohol.after, u: 'ms' }, { k: 'OTHERWISE', v: INS.alcohol.without, u: 'ms' },
              { k: 'NIGHTS', v: INS.alcohol.n }],
      cite: 'Only ' + INS.alcohol.n + ' nights — low confidence'
    };

  if (has('sleep', 'bed', 'rest', 'insomnia', 'tired at night'))
    return {
      p: ['You average <strong>' + hm(T.avgSleep) + '</strong> a night. Sleep and next-morning HRV ' +
          'correlate at r = ' + INS.sleepHrvCorr + ' across ' + T.days + ' days — real, but weaker ' +
          'than the late-dinner effect, which is the more useful thing to know.',
          'The sharper signal is resting heart rate: nights under 6.5 hours average <strong>' +
          INS.sleepRhr.short + ' bpm</strong> against ' + INS.sleepRhr.long +
          ' after a full night. That happened ' + INS.sleepRhr.nShort + ' times.'],
      strip: [{ k: 'AVERAGE', v: hm(T.avgSleep) }, { k: 'SHORT-NIGHT RHR', v: INS.sleepRhr.short, u: 'bpm' },
              { k: 'r (SLEEP→HRV)', v: INS.sleepHrvCorr }],
      cite: T.days + ' nights'
    };

  if (has('hrv', 'variability', 'rmssd'))
    return {
      p: ['Your 90-day average RMSSD is <strong>' + T.avgHrv + ' ms</strong>, today ' + TODAY.hrv +
          '. Normative data for women aged 18–25 centres around 75 ms with a wide typical band of ' +
          '55–105, so you sit at the lower end of normal — unremarkable on its own, and the ' +
          'day-to-day movement is far more informative than the absolute number.',
          'What actually moves it, in order: alcohol (' + INS.alcohol.delta + ' ms), cycle phase (' +
          r1(INS.phases.Follicular.hrv - INS.phases.Luteal.hrv) + ' ms), a late dinner (' +
          INS.lateMeal.delta + ' ms).'],
      strip: [{ k: '90-DAY AVG', v: T.avgHrv, u: 'ms' }, { k: 'TODAY', v: TODAY.hrv, u: 'ms' },
              { k: 'RANGE', v: Math.min.apply(null, DAYS.map(function (d) { return d.hrv; })) + '–' +
                Math.max.apply(null, DAYS.map(function (d) { return d.hrv; })) }],
      cite: T.days + ' nights'
    };

  if (has('b12', 'homocyst', 'vegetarian', 'vegan'))
    return {
      p: ['B12 is <strong>' + labVal('Vitamin B12') + ' pg/mL</strong> and homocysteine <strong>' +
          labVal('Homocysteine') + ' \u00b5mol/L</strong>.' +
          (labVal('Homocysteine') > 10 && labVal('Vitamin B12') < 300
            ? ' That combination is the functional-deficiency pattern: serum B12 looks acceptable ' +
              'while the body behaves as though it is short.' : ''),
          labNote('Vitamin B12'),
          carriesGene('MTHFR')
            ? 'You carry MTHFR C677T, which adds a modest drag on the folate side of the same pathway.'
            : ''],
      strip: [{ k: 'B12', v: labVal('Vitamin B12'), u: 'pg/mL' },
              { k: 'HOMOCYSTEINE', v: labVal('Homocysteine'), u: '\u00b5mol/L' },
              { k: 'DIET', v: P.vegetarian ? 'Vegetarian' : 'Omnivore' }],
      cite: 'Panel of ' + fmtDate(D.labDate) + ' \u00b7 genome upload'
    };

  if (has('liver', 'alt', 'fatty liver', 'nafld', 'pnpla3'))
    return {
      p: ['ALT is <strong>' + labVal('ALT') + ' U/L</strong> against an upper limit of 25 for women ' +
          '(many labs still print 40, which is too generous).',
          labNote('ALT'),
          carriesGene('PNPLA3')
            ? 'You carry PNPLA3 I148M \u2014 ' + geneRow('PNPLA3').genotype.toLowerCase() +
              '. It is the strongest common genetic driver of hepatic fat, and it does not need a ' +
              'high BMI to act. Yours is ' + P.bmi + '.'
            : 'You do not carry the PNPLA3 risk allele, which removes the largest single genetic ' +
              'contributor to fatty liver.'],
      strip: [{ k: 'ALT', v: labVal('ALT'), u: 'U/L' }, { k: 'CEILING', v: 25, u: 'U/L' },
              { k: 'BMI', v: P.bmi }],
      cite: 'Panel of ' + fmtDate(D.labDate) + ' \u00b7 genome upload'
    };

  if (has('protein', 'calorie', 'macro', 'eat', 'food', 'diet', 'nutrition'))
    return {
      p: ['You average <strong>' + Math.round(avg('kcal', DAYS)) + ' kcal</strong> a day: ' +
          Math.round(avg('protein', DAYS)) + ' g protein, ' + Math.round(avg('carbs', DAYS)) +
          ' g carbs, ' + Math.round(avg('fat', DAYS)) + ' g fat, from ' + T.meals +
          ' logged meals (' + T.photos + ' of them from a photo).',
          'Protein is the one worth nudging. At ' + P.weightKg + ' kg and training ' +
          T.workouts + ' times in ' + T.days + ' days, 1.4–1.6 g/kg puts you around ' +
          Math.round(P.weightKg * 1.5) + ' g — you are averaging ' +
          Math.round(avg('protein', DAYS)) + '. Closing that gap also tends to close the iron gap, ' +
          'since the same foods carry both.'],
      strip: [{ k: 'CALORIES', v: Math.round(avg('kcal', DAYS)) },
              { k: 'PROTEIN', v: Math.round(avg('protein', DAYS)), u: 'g' },
              { k: 'IRON', v: INS.iron.mean, u: 'mg' }],
      cite: T.meals + ' meals logged'
    };

  return {
    p: ['I can only answer from what is connected — ' + T.days + ' days of wearable data, ' +
        T.meals + ' meals, ' + T.cgmReadings.toLocaleString() + ' glucose readings, one blood panel ' +
        'and a genome upload. Try one of these:'],
    asks: true
  };
}

function labVal(marker) {
  var l = D.labs.filter(function (x) { return x.marker === marker; })[0];
  return l ? l.value : '—';
}
function labRow(marker) {
  return D.labs.filter(function (x) { return x.marker === marker; })[0] || {};
}
function labNote(marker) { return labRow(marker).note || ''; }
function carriesGene(name) {
  return D.genome.some(function (g) { return g.gene === name && g.carrier; });
}
function geneRow(name) {
  return D.genome.filter(function (g) { return g.gene === name; })[0];
}

function bubble(a) {
  var b = el('div', { class: 'bubble' });
  a.p.forEach(function (t) { b.appendChild(el('p', { html: t })); });
  if (a.strip) {
    var st = el('div', { class: 'strip' });
    a.strip.forEach(function (c, i) {
      if (i) st.appendChild(el('div', { class: 'sep' }));
      st.appendChild(el('div', {}, [
        el('div', { class: 'k', text: c.k }),
        el('div', { class: 'v', html: c.v + (c.u ? '<span class="u">' + c.u + '</span>' : '') })
      ]));
    });
    b.appendChild(st);
  }
  if (a.cite) b.appendChild(el('span', { class: 'cite', text: a.cite }));
  return el('div', { class: 'msg them' }, [b]);
}

function viewChat() {
  var v = document.querySelector('[data-view="chat"]');
  var thread = el('div', { class: 'thread' });
  var asks = el('div', { class: 'asks' });

  function ask(q) {
    thread.appendChild(el('div', { class: 'msg me' }, [el('div', { class: 'bubble', text: q })]));
    var a = answer(q);
    thread.appendChild(bubble(a));
    thread.lastChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  ASKS.forEach(function (q) {
    var b = el('button', { class: 'ask', type: 'button', text: q });
    b.addEventListener('click', function () { ask(q); });
    asks.appendChild(b);
  });

  var input = el('input', { type: 'text', placeholder: 'Ask about your data…',
    'aria-label': 'Ask about your data' });
  var send = el('button', { class: 'send', type: 'submit', 'aria-label': 'Send' });
  send.innerHTML = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" ' +
    'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M10 15.6V4.9"/><path d="M5.2 9.7L10 4.9l4.8 4.8"/></svg>';
  var form = el('form', { class: 'composer' }, [input, send]);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var q = input.value.trim();
    if (!q) return;
    input.value = '';
    ask(q);
  });

  thread.appendChild(bubble({
    p: ['Morning. Readiness is <strong>' + TODAY.readiness + '</strong> — your lowest in ' +
        (function () {
          var n = 0;
          for (var i = DAYS.length - 2; i >= 0 && DAYS[i].readiness > TODAY.readiness; i--) n++;
          return n + 1;
        })() + ' days. Ask me why, or anything else about the ' + T.days +
        ' days I have on you.'],
    strip: [{ k: 'HRV', v: TODAY.hrv, u: 'ms' }, { k: 'SLEEP', v: hm(TODAY.sleepMin) },
            { k: 'GLUCOSE', v: TODAY.glucoseOvernight, u: 'mg/dL' }]
  }));

  v.appendChild(el('div', { class: 'stack g24' }, [
    el('div', { class: 'stack g8' }, [
      el('h1', { text: 'Ask' }),
      el('p', { class: 'lede', text: 'Every answer below is computed from the dataset in this page — ' +
        'nothing is pre-written. Type a question or pick one.' })
    ]),
    el('div', { class: 'chat' }, [thread, asks, form])
  ]));
}

/* ------------------------------------------------------------ Trends ----- */

function lutealBands() {
  var bands = [], start = null;
  DAYS.forEach(function (d, i) {
    if (d.phase === 'Luteal' && start === null) start = i;
    if (d.phase !== 'Luteal' && start !== null) { bands.push({ from: start, to: i }); start = null; }
  });
  if (start !== null) bands.push({ from: start, to: DAYS.length - 1 });
  return bands;
}

function monthLabels() {
  var out = [], seen = {};
  DAYS.forEach(function (d, i) {
    var m = d.date.slice(0, 7);
    if (!seen[m] && i < DAYS.length - 4) {
      seen[m] = true;
      out.push({ i: i, text: new Date(d.date + 'T12:00:00').toLocaleDateString('en-GB', { month: 'short' }) });
    }
  });
  return out;
}

function viewTrends() {
  var v = document.querySelector('[data-view="trends"]');
  var bands = lutealBands(), months = monthLabels();

  var hrv = lineChart({
    values: DAYS.map(function (d) { return d.hrv; }),
    min: 30, max: 95, ticks: [40, 60, 80], bands: bands, xLabels: months,
    label: 'Overnight HRV across 90 days', endText: TODAY.hrv + ' ms',
    tip: function (i) {
      var d = DAYS[i];
      return '<b>' + fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' }) + '</b><br>' +
        'HRV ' + d.hrv + ' ms · RHR ' + d.rhr + ' bpm<br>' +
        d.phase.toLowerCase() + ' (day ' + d.cycleDay + ')' + (d.lateMeal ? ' · late dinner' : '') +
        (d.alcohol ? ' · alcohol' : '');
    }
  });

  var sleep = columnChart({
    values: DAYS.map(function (d) { return d.sleepMin; }),
    max: 560, ticks: [240, 360, 480], tickText: function (t) { return (t / 60) + 'h'; },
    refLine: 420, height: 170, xLabels: months, label: 'Sleep duration across 90 nights',
    classAt: function (i) { return DAYS[i].sleepMin < 390 ? 'mk-bar-b' : 'mk-bar'; },
    tip: function (i) {
      var d = DAYS[i];
      return '<b>' + fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' }) + '</b><br>' +
        hm(d.sleepMin) + ' · ' + d.bedtime + ' → ' + d.wake + '<br>' +
        'Efficiency ' + d.sleepEff + '% · next-day HRV ' +
        (DAYS[i] === TODAY ? TODAY.hrv : DAYS[Math.min(i + 1, DAYS.length - 1)].hrv) + ' ms';
    }
  });

  var phaseRows = ['Menstrual', 'Follicular', 'Ovulatory', 'Luteal'].map(function (p) {
    var x = INS.phases[p];
    return { name: p, value: x.readiness, sub: x.hrv + ' ms HRV · ' + x.rhr + ' bpm · ' + x.n + ' days',
      low: p === 'Luteal' || p === 'Ovulatory' };
  });

  var cgm = lineChart({
    values: D.cgmToday, min: 60, max: 190, ticks: [70, 100, 140, 180],
    hband: [70, 140], height: 200, endLabel: false, padR: 18,
    label: 'Continuous glucose, today',
    xLabels: [0, 6, 12, 18].map(function (h) { return { i: h * 12, text: String(h).padStart(2, '0') + ':00' }; }),
    tip: function (i) {
      var mins = i * 5;
      return '<b>' + String(Math.floor(mins / 60)).padStart(2, '0') + ':' +
        String(mins % 60).padStart(2, '0') + '</b><br>' + D.cgmToday[i] + ' mg/dL';
    }
  });

  var lateCard = el('div', { class: 'card stack g16' }, [
    el('h2', { text: 'The late-dinner effect' }),
    el('div', { class: 'hero' }, [
      el('div', { class: 'hero-num', style: 'color:var(--bronze)', text: INS.lateMeal.delta }),
      el('div', { class: 'hero-side' }, [
        el('div', { class: 'eyebrow', text: 'MS OF HRV LOST' }),
        el('div', { class: 'chart-note', text: 'the morning after a dinner past 21:30' })
      ])
    ]),
    el('div', { class: 'rows' }, [
      rowEl('After a late dinner', INS.lateMeal.nLate + ' nights', INS.lateMeal.afterLate + ' ms', null, 'flat'),
      rowEl('After an early dinner', INS.lateMeal.nEarly + ' nights', INS.lateMeal.afterEarly + ' ms', null, 'flat'),
      rowEl('Overnight glucose penalty', 'mean difference', '+' + INS.lateMealGlucose.delta + ' mg/dL', null, 'flat')
    ]),
    el('div', { class: 'chart-note', text: 'Two means and their gap — a two-bar chart of numbers this ' +
      'close would read as identical, so the difference is the figure.' })
  ]);

  var tableBtn = el('button', { class: 'toggle', type: 'button', text: 'Show data table',
    'aria-expanded': 'false' });
  var tableBox = el('div', { class: 'tablewrap', style: 'display:none' });
  tableBtn.addEventListener('click', function () {
    var open = tableBox.style.display !== 'none';
    tableBox.style.display = open ? 'none' : 'block';
    tableBtn.textContent = open ? 'Show data table' : 'Hide data table';
    tableBtn.setAttribute('aria-expanded', String(!open));
    if (!open && !tableBox.firstChild) tableBox.appendChild(buildTable());
  });

  v.appendChild(el('div', { class: 'stack g32' }, [
    el('div', { class: 'stack g8' }, [
      el('h1', { text: 'Trends' }),
      el('p', { class: 'lede', text: T.days + ' days, ' + T.cgmReadings.toLocaleString() +
        ' glucose readings, ' + T.meals + ' meals. Shaded stretches are luteal-phase days.' })
    ]),
    chartCard('Overnight HRV', 'Shaded bands mark luteal-phase days — the dips line up with them ' +
      'more reliably than with anything in her training.', hrv),
    chartCard('Readiness by cycle phase',
      'Bronze marks the two phases where readiness runs below her own average.',
      lollipop(phaseRows, 100)),
    lateCard,
    chartCard('Sleep', 'The hairline sits at 7 hours. Bronze nights fell under 6.5.', sleep),
    chartCard('Glucose, today', 'The band is 70–140 mg/dL. Peaks follow logged meals; ' +
      'the overnight floor is raised by last night’s 22:10 dinner.', cgm),
    el('div', { class: 'stack g12' }, [tableBtn, tableBox])
  ]));
}

function buildTable() {
  var cols = [['date', 'Date'], ['dow', 'Day'], ['cycleDay', 'Cycle'], ['phase', 'Phase'],
    ['readiness', 'Ready'], ['hrv', 'HRV'], ['rhr', 'RHR'], ['sleepMin', 'Sleep'],
    ['sleepEff', 'Eff %'], ['glucoseMean', 'Gluc'], ['glucoseOvernight', 'O/night'],
    ['tir', 'TIR %'], ['kcal', 'kcal'], ['protein', 'Prot'], ['iron', 'Iron'], ['steps', 'Steps']];
  var t = el('table');
  var hr = el('tr');
  cols.forEach(function (c) { hr.appendChild(el('th', { text: c[1] })); });
  hr.appendChild(el('th', { text: 'Flags' }));
  t.appendChild(el('thead', {}, [hr]));
  var tb = el('tbody');
  DAYS.slice().reverse().forEach(function (d) {
    var tr = el('tr');
    cols.forEach(function (c) {
      var val = d[c[0]];
      if (c[0] === 'sleepMin') val = hm(val);
      if (c[0] === 'date') val = d.date.slice(5);
      if (c[0] === 'steps') val = val.toLocaleString();
      tr.appendChild(el('td', { text: String(val) }));
    });
    var flags = [];
    if (d.lateMeal) flags.push('late dinner');
    if (d.alcohol) flags.push('alcohol');
    if (d.workout) flags.push(d.workout.type.toLowerCase());
    tr.appendChild(el('td', { text: flags.join(', ') || '—', style: 'text-align:left' }));
    tb.appendChild(tr);
  });
  t.appendChild(tb);
  return t;
}

/* ------------------------------------------------------------- Meals ----- */

function viewMeals() {
  var v = document.querySelector('[data-view="meals"]');
  var recent = DAYS.slice(-7).reverse();

  var ironDays = DAYS.slice(-30);
  var ironChart = columnChart({
    values: ironDays.map(function (d) { return d.iron; }),
    max: 24, ticks: [8, 16, 24], refLine: INS.iron.rda, height: 160,
    label: 'Dietary iron, last 30 days',
    classAt: function (i) { return ironDays[i].iron < INS.iron.rda ? 'mk-bar-b' : 'mk-bar-j'; },
    xLabels: [{ i: 0, text: fmtDate(ironDays[0].date, { day: 'numeric', month: 'short' }) },
              { i: ironDays.length - 1, text: 'today' }],
    tip: function (i) {
      var d = ironDays[i];
      return '<b>' + fmtDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' }) + '</b><br>' +
        d.iron + ' mg iron · ' + d.protein + ' g protein<br>' + d.kcal + ' kcal';
    }
  });

  var dayCards = recent.map(function (d) {
    return el('div', { class: 'card stack g8' }, [
      el('div', { class: 'chart-head' }, [
        el('div', { class: 'eyebrow', text: fmtDate(d.date, { weekday: 'long', day: 'numeric', month: 'short' }).toUpperCase() }),
        el('div', { class: 'chart-note', text: d.kcal + ' kcal · ' + d.protein + ' g protein · ' + d.iron + ' mg iron' })
      ]),
      el('div', { class: 'rows' }, d.meals.map(function (m) {
        return el('div', { class: 'row' }, [
          el('div', { class: 'row-l' }, [
            el('div', { text: m.name }),
            el('div', { class: 'row-sub', text: m.slot + ' · ' + m.time + (m.photo ? ' · from a photo' : ' · typed') })
          ]),
          el('div', { class: 'row-r' }, [
            el('div', { class: 'row-v', text: m.kcal }),
            el('div', { class: 'row-d', style: 'color:var(--ink-3)', text: 'kcal' })
          ])
        ]);
      }))
    ]);
  });

  v.appendChild(el('div', { class: 'stack g32' }, [
    el('div', { class: 'stack g8' }, [
      el('h1', { text: 'Meals' }),
      el('p', { class: 'lede', text: T.meals + ' meals logged over ' + T.days + ' days, ' + T.photos +
        ' of them recognised from a texted photo. Averaging ' + Math.round(avg('kcal', DAYS)) +
        ' kcal, ' + Math.round(avg('protein', DAYS)) + ' g protein and ' + INS.iron.mean + ' mg iron a day.' })
    ]),
    chartCard('Dietary iron, last 30 days',
      'The hairline is the ' + INS.iron.rda + ' mg RDA for a menstruating woman; vegetarian diets need ' +
      'closer to ' + INS.iron.vegRda + ' mg because non-haem iron absorbs poorly. Under on ' +
      INS.iron.daysUnder + ' of ' + T.days + ' days.', ironChart),
    el('div', { class: 'stack g16' }, [el('h2', { text: 'Last seven days' })].concat(dayCards))
  ]));
}

/* -------------------------------------------------------------- Labs ----- */

function viewLabs() {
  var v = document.querySelector('[data-view="labs"]');
  var panels = {};
  D.labs.forEach(function (l) { (panels[l.panel] = panels[l.panel] || []).push(l); });

  var flagged = D.labs.filter(function (l) { return l.flag !== 'ok'; }).length;

  var cards = Object.keys(panels).map(function (name) {
    return el('div', { class: 'card stack g8' }, [
      el('div', { class: 'eyebrow', text: name.toUpperCase() }),
      el('div', {}, panels[name].map(function (l) {
        var lo = l.low, hi = l.high;
        var span = hi - lo || 1;
        var axisLo = Math.min(lo - span * 0.35, l.value - span * 0.15);
        var axisHi = Math.max(hi + span * 0.35, l.value + span * 0.15);
        var pct = function (x) { return ((x - axisLo) / (axisHi - axisLo)) * 100; };
        return el('div', { class: 'lab' }, [
          el('div', { class: 'lab-top' }, [
            el('div', { class: 'lab-name', text: l.marker }),
            el('div', { class: 'lab-val' }, [
              el('div', { class: 'lab-num', text: l.value }),
              el('div', { class: 'lab-unit', text: l.unit }),
              el('div', { class: 'flag ' + l.flag }, [
                el('span', { class: 'dot ' + (l.flag === 'ok' ? 'jade' : l.flag === 'watch' ? 'grey' : 'bronze') }),
                el('span', { text: l.flag === 'ok' ? 'IN RANGE' : l.flag === 'watch' ? 'WATCH' :
                  l.flag === 'low' ? 'LOW' : 'HIGH' })
              ])
            ])
          ]),
          el('div', { class: 'range' }, [
            el('i', { style: 'left:' + pct(lo) + '%;width:' + (pct(hi) - pct(lo)) + '%' }),
            el('b', { style: 'left:' + pct(l.value) + '%' })
          ]),
          l.note ? el('div', { class: 'lab-note', text: l.note }) : null
        ]);
      }))
    ]);
  });

  var genome = el('div', { class: 'card stack g8' }, [
    el('div', { class: 'eyebrow', text: 'GENOME' }),
    el('div', { class: 'rows' }, D.genome.map(function (g) {
      return el('div', { class: 'lab' }, [
        el('div', { class: 'lab-top' }, [
          el('div', { class: 'lab-name', text: g.gene + ' · ' + g.variant }),
          el('div', { class: 'lab-val' }, [el('div', { class: 'lab-unit', text: g.genotype })])
        ]),
        el('div', { class: 'lab-note', text: g.note })
      ]);
    }))
  ]);

  v.appendChild(el('div', { class: 'stack g32' }, [
    el('div', { class: 'stack g8' }, [
      el('h1', { text: 'Labs' }),
      el('p', { class: 'lede', html: 'Panel drawn <strong>' + fmtDate(D.labDate) + '</strong>. ' +
        flagged + ' of ' + D.labs.length + ' markers are outside range or worth watching. Reference ' +
        'ranges are the standard ones. The notes are set for a ' + P.age + '-year-old woman of ' +
        P.ancestryShort + ' ancestry, which changes what several of them mean.' })
    ])
  ].concat(cards).concat([genome, el('div', { class: 'chart-note',
    text: 'Not a medical device, and not a diagnosis. Anything flagged here is a conversation to have ' +
      'with a clinician, not a conclusion.' })])));
}

/* ------------------------------------------------------------ Sources ---- */

function viewSources() {
  var v = document.querySelector('[data-view="sources"]');
  var srcs = [
    ['Apple Health', 'Sleep, workouts, resting heart rate, steps', 'jade', 'Synced 6m ago',
     T.days + ' days · ' + T.workouts + ' workouts'],
    ['Dexcom G7', 'Glucose, relayed through Apple Health', 'jade', 'Synced 3m ago',
     T.cgmReadings.toLocaleString() + ' readings'],
    ['Meals', 'Photos texted in, recognised and costed', 'jade', T.photos + ' from photos',
     T.meals + ' meals logged'],
    ['Blood panel', 'Lipids, iron studies, vitamins, thyroid', 'jade', 'Uploaded 12 Aug',
     D.labs.length + ' markers'],
    ['Genome', 'Raw export, uploaded once', 'jade', 'Uploaded 4 Jun', D.genome.length + ' variants read']
  ];

  v.appendChild(el('div', { class: 'stack g32' }, [
    el('div', { class: 'stack g8' }, [
      el('h1', { text: 'Sources' }),
      el('p', { class: 'lede', text: 'Five streams, one baseline. Nothing here is inferred from a ' +
        'population average — every number in this app comes from one of these.' })
    ]),
    el('div', { class: 'card' }, [
      el('div', { class: 'rows' }, srcs.map(function (s) {
        return el('div', { class: 'row' }, [
          el('div', { class: 'row-l' }, [
            el('div', { style: 'font-weight:500', text: s[0] }),
            el('div', { class: 'row-sub', text: s[1] })
          ]),
          el('div', { class: 'row-r' }, [
            el('div', { class: 'row-d', style: 'color:var(--ink-3)', text: s[4] }),
            el('div', { class: 'chip' }, [el('span', { class: 'dot ' + s[2] }), el('span', { text: s[3] })])
          ])
        ]);
      }))
    ]),
    el('div', { class: 'chart-note', style: 'line-height:1.6',
      text: 'Synthetic demo data. Every reading in this app is generated for a fictional ' +
        'persona. The distributions are drawn from published research on South Asian women ' +
        'in this age band — no real person’s health record is involved.' }),
    el('div', { class: 'card stack g12' }, [
      el('div', { class: 'eyebrow', text: 'WHAT THIS WOULD TAKE TO BUILD' }),
      el('div', { class: 'rows' }, [
        rowEl('Apple Health', 'On-device only — needs a real iOS app with the HealthKit entitlement, ' +
          'syncing up to your backend', 'HealthKit', null, 'flat'),
        rowEl('Dexcom', 'Sandbox is instant; real user data needs Limited Access approval and caps at ' +
          '5 users. G7 already writes glucose into Apple Health, which is the shortcut used here.',
          'OAuth 2.0', null, 'flat'),
        rowEl('Meal photos', 'Vision model identifies the food and portion, then Nutritionix’s natural-' +
          'language endpoint returns the macros', 'Vision + API', null, 'flat'),
        rowEl('Genome', 'No live API exists — 23andMe closed third-party access in 2018. Manual file ' +
          'upload and parse is the only route.', 'File upload', null, 'flat'),
        rowEl('Blood panels', 'No consumer API. PDF upload plus OCR.', 'File upload', null, 'flat')
      ])
    ])
  ]));
}


/* ------------------------------------------------------------ Cohort ----- */

var HEADLINE = [
  { marker: 'Vitamin D (25-OH)', unit: ' ng/mL', max: 40, dir: 'low', thr: 30,
    why: 'The sufficiency line flags almost everyone in all three groups. That tells you about the threshold, not the women \u2014 but the group medians are three very different numbers.' },
  { marker: 'Vitamin B12', unit: ' pg/mL', max: 500, dir: 'low', thr: 200,
    why: 'Separates cleanly by diet, not by continent: the South Asian group is largely vegetarian, and its median sits where published cohorts put it.' },
  { marker: 'Lipoprotein(a)', unit: ' nmol/L', max: 120, dir: 'high', thr: 75,
    why: 'Genetically set, never modifiable, and almost never ordered. The gradient across these three groups is the clearest argument in the whole cohort.' },
  { marker: 'ALT', unit: ' U/L', max: 40, dir: 'high', thr: 25,
    why: 'PNPLA3 I148M peaks in Hispanic populations and drives liver fat at a normal BMI. A single ALT ceiling misses it.' },
  { marker: 'HDL-C', unit: ' mg/dL', max: 70, dir: 'low', thr: 50,
    why: 'The most commonly failed metabolic-syndrome component in Latina women, and it shows up young.' }
];

var GROUP_ORDER = ['South Asian', 'Middle Eastern', 'Hispanic'];

function compareChart(h) {
  var rows = GROUP_ORDER.map(function (g) {
    var m = STATS.groups[g].markers[h.marker];
    var bad = h.dir === 'low' ? m.median < h.thr : m.median > h.thr;
    return { name: STATS.groups[g].short, value: m.median, low: bad,
             sub: m.flagged + ' of 10 flagged \u00b7 range ' + m.min + '\u2013' + m.max };
  });
  return lollipop(rows, h.max, h.unit, h.thr);
}

function flagTable() {
  var t = el('table');
  var hr = el('tr');
  hr.appendChild(el('th', { text: 'Marker' }));
  GROUP_ORDER.forEach(function (g) { hr.appendChild(el('th', { text: STATS.groups[g].short })); });
  t.appendChild(el('thead', {}, [hr]));
  var tb = el('tbody');
  PAYLOAD.markers.forEach(function (mk) {
    var tr = el('tr');
    tr.appendChild(el('td', { text: mk.marker }));
    GROUP_ORDER.forEach(function (g) {
      var m = STATS.groups[g].markers[mk.marker];
      var td = el('td');
      td.appendChild(el('span', { text: m.flagged + '/10',
        style: m.flagged >= 5 ? 'color:var(--bronze);font-weight:600' : '' }));
      td.appendChild(el('span', { style: 'color:var(--ink-3);margin-left:8px', text: 'med ' + m.median }));
      tr.appendChild(td);
    });
    tb.appendChild(tr);
  });
  t.appendChild(tb);
  return t;
}

function carrierTable() {
  var wrap = el('div', { class: 'stack g16' });
  GROUP_ORDER.forEach(function (g) {
    var grp = STATS.groups[g];
    var rows = Object.keys(grp.carriers).map(function (gene) {
      var ex = COHORT.filter(function (p) { return p.ancestry === g; })[0].genome
                 .filter(function (x) { return x.gene === gene; })[0];
      return el('div', { class: 'row' }, [
        el('div', { class: 'row-l' }, [
          el('div', { text: gene + ' \u00b7 ' + ex.variant }),
          el('div', { class: 'row-sub', style: 'max-width:56ch;line-height:1.5',
            text: ex.note.replace(/^(Carrier|Heterozygous carrier)\.\s*/, '') })
        ]),
        el('div', { class: 'row-r' }, [
          el('div', { class: 'row-v', text: grp.carriers[gene] + '/10' })
        ])
      ]);
    });
    wrap.appendChild(el('div', { class: 'card stack g8' }, [
      el('div', { class: 'eyebrow', text: grp.short.toUpperCase() }),
      el('div', { class: 'rows' }, rows)
    ]));
  });
  return wrap;
}

function patientPicker() {
  var grid = el('div', { class: 'picker' });
  GROUP_ORDER.forEach(function (g) {
    var col = el('div', { class: 'stack g8' }, [
      el('div', { class: 'eyebrow', text: STATS.groups[g].short.toUpperCase() })
    ]);
    COHORT.forEach(function (p, i) {
      if (p.ancestry !== g) return;
      var flags = p.labs.filter(function (l) { return l.flag === 'low' || l.flag === 'high'; }).length;
      var b = el('button', { class: 'pcard', type: 'button' }, [
        el('div', { class: 'pcard-top' }, [
          el('div', { class: 'pcard-name', text: p.name }),
          el('div', { class: 'pcard-age', text: p.age })
        ]),
        el('div', { class: 'pcard-sub', text: flags + ' flagged \u00b7 BMI ' + p.bmi +
          (p.pcos ? ' \u00b7 PCOS' : '') + (p.vegetarian ? ' \u00b7 veg' : '') })
      ]);
      if (i === active) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', function () { openPatient(i); });
      col.appendChild(b);
    });
    grid.appendChild(col);
  });
  return grid;
}

function viewCohort() {
  var v = document.querySelector('[data-view="cohort"]');
  var charts = HEADLINE.map(function (h) {
    return chartCard(h.marker, h.why, compareChart(h));
  });

  var tableBtn = el('button', { class: 'toggle', type: 'button', text: 'Show all 12 markers',
    'aria-expanded': 'false' });
  var tableBox = el('div', { class: 'tablewrap', style: 'display:none' });
  tableBtn.addEventListener('click', function () {
    var open = tableBox.style.display !== 'none';
    tableBox.style.display = open ? 'none' : 'block';
    tableBtn.textContent = open ? 'Show all 12 markers' : 'Hide table';
    tableBtn.setAttribute('aria-expanded', String(!open));
    if (!open && !tableBox.firstChild) tableBox.appendChild(flagTable());
  });

  v.appendChild(el('div', { class: 'stack g32' }, [
    el('div', { class: 'stack g8' }, [
      el('h1', { text: 'One panel, three populations' }),
      el('p', { class: 'lede', text: STATS.n + ' women aged 20\u201330, ten in each ancestry group, ' +
        PAYLOAD.windowDays + ' days of wearable and glucose data each, and one identical blood panel. ' +
        'The reference ranges never change. What changes is who they flag \u2014 and whether the flag ' +
        'means anything.' })
    ]),
    el('div', { class: 'hero' }, [
      el('div', { class: 'hero-num', text: STATS.flagsPerPerson }),
      el('div', { class: 'hero-side' }, [
        el('div', { class: 'eyebrow', text: 'MARKERS FLAGGED PER WOMAN' }),
        el('div', { class: 'chart-note', text: 'Against standard reference ranges, ' + STATS.clean +
          ' of ' + STATS.n + ' read as fully normal. A panel that flags everyone has stopped ' +
          'being a panel \u2014 the useful question is which flags actually mean something ' +
          'for which population.' })
      ])
    ])
  ].concat(charts).concat([
    el('div', { class: 'stack g12' }, [tableBtn, tableBox]),
    el('div', { class: 'stack g16' }, [
      el('h2', { text: 'Carriers' }),
      el('p', { class: 'lede', text: 'Variant panels differ by ancestry because the variants worth ' +
        'testing for differ by ancestry. None of these would appear on a panel designed for a ' +
        'European reference population.' }),
      carrierTable()
    ]),
    el('div', { class: 'stack g16' }, [
      el('h2', { text: 'Open a patient' }),
      patientPicker()
    ])
  ])));
}

function openPatient(i) {
  setActive(i);
  refreshWho();
  VIEWS.forEach(function (o) {
    var node = document.querySelector('[data-view="' + o[0] + '"]');
    if (o[0] !== 'cohort') { node.innerHTML = ''; built[o[0]] = false; }
  });
  showView('today');
}

/* --------------------------------------------------------------- boot ---- */

/* Added at runtime because the page is served inside a wrapper whose <head>
   this file does not control. Safari reads these when the user taps
   "Add to Home Screen", so injecting them on load is early enough. */
(function homeScreenMeta() {
  function meta(name, content) {
    var m = document.querySelector('meta[name="' + name + '"]');
    if (!m) { m = document.createElement('meta'); m.setAttribute('name', name); document.head.appendChild(m); }
    m.setAttribute('content', content);
  }
  var vp = document.querySelector('meta[name="viewport"]');
  if (!vp) { vp = document.createElement('meta'); vp.setAttribute('name', 'viewport'); document.head.appendChild(vp); }
  /* viewport-fit=cover is what makes env(safe-area-inset-*) resolve. */
  vp.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover');

  meta('apple-mobile-web-app-capable', 'yes');
  meta('mobile-web-app-capable', 'yes');
  meta('apple-mobile-web-app-title', 'Baseline');
  meta('apple-mobile-web-app-status-bar-style', 'default');

  function paintChrome() {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark' ||
      (document.documentElement.getAttribute('data-theme') !== 'light' &&
       window.matchMedia('(prefers-color-scheme: dark)').matches);
    meta('theme-color', dark ? '#15140F' : '#FAF9F6');
  }
  paintChrome();
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  if (mq.addEventListener) mq.addEventListener('change', paintChrome);
})();

var VIEWS = [
  ['cohort', 'Cohort', viewCohort],
  ['today', 'Today', viewToday],
  ['chat', 'Ask', viewChat],
  ['trends', 'Trends', viewTrends],
  ['meals', 'Meals', viewMeals],
  ['labs', 'Labs', viewLabs],
  ['sources', 'Sources', viewSources]
];

/* Home-screen install hints. The artifact wrapper owns <head>, so these are
   injected at runtime — Safari reads them when "Add to Home Screen" is tapped. */
(function () {
  function meta(attrs) {
    var m = document.createElement('meta');
    for (var k in attrs) m.setAttribute(k, attrs[k]);
    document.head.appendChild(m);
    return m;
  }
  var vp = document.querySelector('meta[name="viewport"]');
  if (!vp) vp = meta({ name: 'viewport' });
  vp.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover');
  meta({ name: 'apple-mobile-web-app-capable', content: 'yes' });
  meta({ name: 'mobile-web-app-capable', content: 'yes' });
  meta({ name: 'apple-mobile-web-app-title', content: 'Baseline' });
  meta({ name: 'apple-mobile-web-app-status-bar-style', content: 'default' });
  meta({ name: 'theme-color', media: '(prefers-color-scheme: light)', content: '#FAF9F6' });
  meta({ name: 'theme-color', media: '(prefers-color-scheme: dark)', content: '#15140F' });
})();

function refreshWho() {
  document.getElementById('who-name').textContent = P.name;
  document.getElementById('who-meta').innerHTML =
    P.age + ' \u00b7 ' + P.ancestryShort +
    '<span class="who-loc"><br>' + P.city + '</span>';
}

var nav = document.getElementById('nav');
var built = {};
var current = 'cohort';

function showView(key) {
  hideTip();
  current = key;
  VIEWS.forEach(function (o) {
    document.querySelector('[data-view="' + o[0] + '"]').dataset.active = String(o[0] === key);
  });
  Array.prototype.forEach.call(nav.children, function (c) {
    c.setAttribute('aria-current', String(c.dataset.key === key));
  });
  if (!built[key]) {
    VIEWS.filter(function (o) { return o[0] === key; })[0][2]();
    built[key] = true;
    calibrate(function () { redraw(key); });
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function redraw(key) {
  var node = document.querySelector('[data-view="' + key + '"]');
  node.innerHTML = '';
  VIEWS.filter(function (o) { return o[0] === key; })[0][2]();
}

VIEWS.forEach(function (vw) {
  var b = el('button', { type: 'button', 'data-key': vw[0],
    'aria-current': String(vw[0] === current) }, [icon(vw[0]), el('span', { text: vw[1] })]);
  b.addEventListener('click', function () { showView(vw[0]); });
  nav.appendChild(b);
});

document.getElementById('switch-patient').addEventListener('click', function () {
  showView('cohort');
});

setActive(0);
refreshWho();
viewCohort();
built.cohort = true;
calibrate(function () { redraw('cohort'); });

window.addEventListener('scroll', function () { if (!touching) hideTip(); }, { passive: true });

/* Charts are sized in real pixels at build time, so a rotate or a window
   resize needs them redrawn rather than stretched. */
var lastW = window.innerWidth, rt;
window.addEventListener('resize', function () {
  if (Math.abs(window.innerWidth - lastW) < 40) return;
  lastW = window.innerWidth;
  clearTimeout(rt);
  rt = setTimeout(function () {
    hideTip();
    _pw = null;
    VIEWS.forEach(function (o) {
      document.querySelector('[data-view="' + o[0] + '"]').innerHTML = '';
      built[o[0]] = false;
    });
    VIEWS.filter(function (o) { return o[0] === current; })[0][2]();
    built[current] = true;
  }, 180);
});
})();
