// Builds the standalone dashboard page published as the GitHub Pages homepage.
// All data is embedded as JSON and rendered client-side, so the page has no dependencies.

const BROWSERS = ['chromium', 'firefox', 'webkit'];

// Public Pages URL (trailing slash), used for absolute og:image / og:url link-preview tags.
const SITE_URL = 'https://mindaugslibietis.github.io/Saucedemo_playwright_autotests/';
const SITE_DESCRIPTION =
  'Live CI dashboard for a Playwright + TypeScript end-to-end test suite of SauceDemo: ' +
  'pass-rate history across Chromium, Firefox and WebKit, plus the full HTML report.';

function buildDashboardHtml({ run, history, tests, failures, reportHref }) {
  // Escape '<' so test titles or error text can never close the <script> tag.
  const payload = JSON.stringify({ run, history, tests, failures, reportHref, browsers: BROWSERS })
    .replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SauceDemo Playwright – Test Dashboard</title>
<meta name="description" content="${SITE_DESCRIPTION}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<!-- Link previews (LinkedIn, Slack, X). og:image must be an absolute URL. -->
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE_URL}">
<meta property="og:title" content="SauceDemo – End-to-End Test Suite (Playwright + TypeScript)">
<meta property="og:description" content="${SITE_DESCRIPTION}">
<meta property="og:image" content="${SITE_URL}og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="627">
<meta property="og:image:alt" content="SauceDemo end-to-end test suite: Playwright, TypeScript, GitHub Actions CI across Chromium, Firefox and WebKit">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE_URL}og-image.png">
<style>
  :root {
    color-scheme: light;
    --bg: #f6f6f6; --surface: #ffffff; --text: #191919; --text-2: #666666;
    --grid: #e7e7e7; --axis: #c2c2c2; --border: rgba(11,11,11,0.10);
    --good: #0aac23; --warn: #fbb315; --bad: #dc3c3d; --skip: #9c9c9c;
    --good-text: #006c10; --bad-text: #b3261e; --link: #1f6fd1;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      color-scheme: dark;
      --bg: #111111; --surface: #191919; --text: #efefef; --text-2: #9c9c9c;
      --grid: #303030; --axis: #474747; --border: rgba(255,255,255,0.10);
      --skip: #6f6f6f; --good-text: #53c556; --bad-text: #ff8a80; --link: #6aa8f7;
    }
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--text);
         font: 14px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  main { max-width: 1120px; margin: 0 auto; padding: 24px 16px 48px; }
  a { color: var(--link); }
  h1 { font-size: 22px; margin: 0; }
  h2 { font-size: 15px; margin: 0 0 12px; }
  .muted { color: var(--text-2); }
  header { display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; justify-content: space-between; margin-bottom: 20px; }
  .meta { font-size: 13px; color: var(--text-2); margin-top: 4px; }
  .badge { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; font-size: 13px;
           padding: 3px 10px; border-radius: 999px; border: 1px solid var(--border); margin-left: 8px; vertical-align: 3px; }
  .badge .dot { width: 8px; height: 8px; border-radius: 50%; }
  .btn { display: inline-block; padding: 8px 14px; border-radius: 8px; background: var(--link); color: #fff;
         text-decoration: none; font-weight: 600; }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 16px; }
  .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 16px; }
  .tile .label { font-size: 12px; color: var(--text-2); display: flex; align-items: center; gap: 6px; }
  .tile .value { font-size: 28px; font-weight: 650; font-variant-numeric: tabular-nums; margin: 2px 0; }
  .tile .delta { font-size: 12px; color: var(--text-2); }
  .delta.good { color: var(--good-text); } .delta.bad { color: var(--bad-text); }
  .sw { width: 10px; height: 10px; border-radius: 3px; display: inline-block; flex: none; }
  .row { display: grid; grid-template-columns: minmax(280px, 1fr) minmax(0, 2fr); gap: 16px; margin-bottom: 16px; }
  @media (max-width: 760px) { .row { grid-template-columns: 1fr; } }
  .donut-wrap { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; }
  .legend { list-style: none; margin: 0; padding: 0; font-size: 13px; }
  .legend li { display: flex; align-items: center; gap: 8px; padding: 2px 0; }
  .legend .n { margin-left: auto; padding-left: 12px; font-variant-numeric: tabular-nums; color: var(--text-2); }
  .browsers { margin-top: 16px; border-top: 1px solid var(--grid); padding-top: 12px; }
  .bline { display: grid; grid-template-columns: 72px 1fr 48px; gap: 8px; align-items: center; font-size: 13px; margin: 6px 0; }
  .bbar { display: flex; gap: 2px; height: 10px; }
  .bbar span { border-radius: 3px; }
  .chart { position: relative; }
  .chart svg { display: block; width: 100%; height: auto; overflow: visible; }
  .tip { position: absolute; pointer-events: none; background: var(--surface); color: var(--text);
         border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; font-size: 12px;
         box-shadow: 0 4px 16px rgba(0,0,0,.15); white-space: nowrap; display: none; z-index: 2; }
  .tip b { display: block; margin-bottom: 4px; }
  .tip div { display: flex; align-items: center; gap: 6px; }
  details.alt { margin-top: 8px; font-size: 13px; }
  table { border-collapse: collapse; width: 100%; font-size: 13px; }
  th, td { padding: 7px 8px; border-bottom: 1px solid var(--grid); text-align: left; }
  th { font-size: 12px; color: var(--text-2); font-weight: 600; }
  td.c, th.c { text-align: center; }
  tr.group td { background: var(--bg); font-weight: 600; font-size: 12px; color: var(--text-2); }
  .cell { display: inline-flex; align-items: center; gap: 5px; text-decoration: none; color: var(--text);
          padding: 2px 8px; border-radius: 6px; border: 1px solid transparent; }
  .cell:hover { border-color: var(--border); background: var(--bg); }
  .ic { font-weight: 700; width: 1em; text-align: center; }
  .ic.passed { color: var(--good-text); } .ic.failed { color: var(--bad-text); }
  .ic.flaky { color: #b7790a; } .ic.skipped { color: var(--text-2); }
  .tools { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 10px; }
  .tools input[type=search] { flex: 1; min-width: 200px; padding: 7px 10px; border-radius: 8px;
          border: 1px solid var(--axis); background: var(--surface); color: var(--text); font: inherit; }
  .fail { border-top: 1px solid var(--grid); padding: 8px 0; }
  .fail summary { cursor: pointer; font-weight: 600; }
  .fail pre { white-space: pre-wrap; word-break: break-word; font-size: 12px; background: var(--bg);
              padding: 10px; border-radius: 8px; max-height: 320px; overflow: auto; }
  .empty { color: var(--text-2); padding: 12px 0; }
  /* The matrix scrolls inside its card instead of widening the whole page. */
  .table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
  @media (max-width: 600px) {
    main { padding: 16px 10px 32px; }
    h1 { font-size: 19px; }
    .badge { margin-left: 4px; }
    header .btn { width: 100%; text-align: center; }
    .card { padding: 12px; }
    .tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .tile .value { font-size: 22px; }
    .donut-wrap { justify-content: center; }
    th, td { padding: 6px 4px; }
    /* Icons only in the matrix; the status stays in the cell's title/aria-label. */
    .cell { padding: 4px 6px; }
    .cell .lbl { display: none; }
    .tools input[type=search] { min-width: 0; width: 100%; }
    .fail summary { font-size: 13px; overflow-wrap: anywhere; }
  }
</style>
</head>
<body>
<main>
  <header>
    <div>
      <h1>SauceDemo Playwright tests <span id="badge" class="badge"></span></h1>
      <div class="meta" id="meta"></div>
    </div>
    <a class="btn" id="reportLink" href="#">Open full Playwright report →</a>
  </header>

  <section class="tiles" id="tiles" aria-label="Run totals"></section>

  <section class="row">
    <div class="card">
      <h2>This run</h2>
      <div class="donut-wrap">
        <svg id="donut" viewBox="0 0 120 120" width="140" height="140" role="img"></svg>
        <ul class="legend" id="donutLegend"></ul>
      </div>
      <div class="browsers" id="browsers"></div>
    </div>
    <div class="card">
      <h2>Failed &amp; flaky tests – last <span id="histCount"></span> runs on main</h2>
      <ul class="legend" style="display:flex;gap:16px;margin-bottom:8px"><li><span class="sw" style="background:var(--bad)"></span>Failed</li><li><span class="sw" style="background:var(--warn)"></span>Flaky</li><li class="muted" id="trendHint">Hover a bar for full counts</li></ul>
      <div class="chart" id="trend"><div class="tip" id="tip"></div></div>
      <details class="alt"><summary>Show as table</summary><div id="trendTable"></div></details>
    </div>
  </section>

  <section class="card" style="margin-bottom:16px">
    <h2>Tests by action <span class="muted" style="font-weight:400">– click a result to open it in the full report</span></h2>
    <div class="tools">
      <input type="search" id="q" placeholder="Search tests…" aria-label="Search tests">
      <label><input type="checkbox" id="onlyProblems"> Only failed / flaky</label>
    </div>
    <div class="table-wrap"><table id="matrix"></table></div>
  </section>

  <section class="card" id="failCard">
    <h2>Failed tests</h2>
    <div id="failures"></div>
  </section>
</main>

<script>
const D = ${payload};
const STATUS = {
  passed:  { label: 'Passed',  icon: '✓', color: 'var(--good)' },
  failed:  { label: 'Failed',  icon: '✕', color: 'var(--bad)' },
  flaky:   { label: 'Flaky',   icon: '!', color: 'var(--warn)' },
  skipped: { label: 'Skipped', icon: '–', color: 'var(--skip)' },
};
const ORDER = ['passed', 'flaky', 'failed', 'skipped'];
const BNAME = { chromium: 'Chromium', firefox: 'Firefox', webkit: 'WebKit' };
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const fmtDate = iso => new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const r = D.run;
const prev = D.history.length > 1 ? D.history[D.history.length - 2] : null;

// Header
const runFailed = r.failed > 0;
$('badge').innerHTML = '<span class="dot" style="background:' + (runFailed ? 'var(--bad)' : 'var(--good)') + '"></span>' + (runFailed ? 'Failed' : 'Passed');
$('reportLink').href = D.reportHref;
$('meta').innerHTML = [
  'Run ' + esc(fmtDate(r.timestamp)),
  r.branch ? 'branch <b>' + esc(r.branch) + '</b>' : '',
  r.sha ? 'commit <code>' + esc(r.sha.slice(0, 7)) + '</code>' : '',
  r.runUrl ? '<a href="' + esc(r.runUrl) + '">GitHub Actions run</a>' : '',
].filter(Boolean).join(' · ');

// Stat tiles with change vs previous run
function tile(label, value, key, lowerIsBetter, swatch, suffix = '') {
  let delta = '<span class="delta">no previous run</span>';
  if (prev && prev[key] !== undefined) {
    const d = +(Number(value) - Number(prev[key])).toFixed(2);
    if (d === 0) delta = '<span class="delta">same as last run</span>';
    else {
      const better = lowerIsBetter ? d < 0 : d > 0;
      delta = '<span class="delta ' + (better ? 'good' : 'bad') + '">' + (d > 0 ? '▲ +' : '▼ ') + d + suffix + ' vs last run</span>';
    }
  }
  const sw = swatch ? '<span class="sw" style="background:' + swatch + '"></span>' : '';
  return '<div class="card tile"><div class="label">' + sw + label + '</div><div class="value">' + value + suffix + '</div>' + delta + '</div>';
}
$('tiles').innerHTML =
  tile('Total tests', r.total, 'total', false) +
  tile('Passed', r.passed, 'passed', false, STATUS.passed.color) +
  tile('Failed', r.failed, 'failed', true, STATUS.failed.color) +
  tile('Flaky', r.flaky, 'flaky', true, STATUS.flaky.color) +
  tile('Duration', Number(r.durationSec).toFixed(1), 'durationSec', true, null, 's');

// Donut ("pizza") for this run
(function donut() {
  const svg = $('donut');
  const parts = ORDER.map(k => ({ k, n: r[k] || 0 })).filter(p => p.n > 0);
  const total = parts.reduce((a, p) => a + p.n, 0) || 1;
  const R = 50, C = 2 * Math.PI * R, gap = parts.length > 1 ? 2 : 0;
  let off = 0;
  svg.appendChild(el('circle', { cx: 60, cy: 60, r: R, fill: 'none', stroke: 'var(--grid)', 'stroke-width': 16 }));
  for (const p of parts) {
    const len = (p.n / total) * C;
    const seg = el('circle', { cx: 60, cy: 60, r: R, fill: 'none', stroke: STATUS[p.k].color, 'stroke-width': 16,
      'stroke-dasharray': Math.max(len - gap, 0.5) + ' ' + C, 'stroke-dashoffset': -off, transform: 'rotate(-90 60 60)' });
    const t = el('title'); t.textContent = STATUS[p.k].label + ': ' + p.n; seg.appendChild(t);
    svg.appendChild(seg);
    off += len;
  }
  const pct = Math.round(((r.passed + r.flaky) / total) * 100);
  const big = el('text', { x: 60, y: 60, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 650, fill: 'var(--text)' }); big.textContent = pct + '%';
  const small = el('text', { x: 60, y: 77, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-2)' }); small.textContent = 'passed';
  svg.append(big, small);
  svg.setAttribute('aria-label', parts.map(p => STATUS[p.k].label + ' ' + p.n).join(', '));
  $('donutLegend').innerHTML = ORDER.map(k =>
    '<li><span class="sw" style="background:' + STATUS[k].color + '"></span>' + STATUS[k].label + '<span class="n">' + (r[k] || 0) + '</span></li>').join('');

  // Per-browser split
  let html = '<div class="muted" style="font-size:12px;margin-bottom:4px">By browser</div>';
  for (const b of D.browsers) {
    const c = { passed: 0, flaky: 0, failed: 0, skipped: 0 };
    D.tests.forEach(t => { const s = t.results[b]; if (s) c[s]++; });
    const n = ORDER.reduce((a, k) => a + c[k], 0);
    if (!n) continue;
    const bar = ORDER.filter(k => c[k]).map(k =>
      '<span title="' + STATUS[k].label + ': ' + c[k] + '" style="flex:' + c[k] + ';background:' + STATUS[k].color + '"></span>').join('');
    html += '<div class="bline"><span>' + BNAME[b] + '</span><div class="bbar">' + bar + '</div><span class="muted" style="text-align:right">' + (c.passed + c.flaky) + '/' + n + '</span></div>';
  }
  $('browsers').innerHTML = html;
})();

// Trend: stacked bars, one per run (oldest left)
(function trend() {
  const H = D.history;
  $('histCount').textContent = H.length;
  // Only problems are stacked: passed bars would dwarf a single failure.
  const PROBLEMS = ['failed', 'flaky'];
  const max = Math.max(4, ...H.map(h => (h.failed || 0) + (h.flaky || 0)));
  const tip = $('tip'), box = $('trend');
  // Touch screens have no hover: a tap shows the counts, a second tap on the same bar opens the run.
  const touchOnly = window.matchMedia('(hover: none)').matches;
  $('trendHint').textContent = touchOnly ? 'Tap a bar for full counts' : 'Hover a bar for full counts';
  let active = -1;

  function showTip(h, clientX, clientY) {
    const rows = ORDER.map(k => '<div><span class="sw" style="background:' + STATUS[k].color + '"></span>' + STATUS[k].label + ': ' + (h[k] || 0) + '</div>').join('');
    tip.innerHTML = '<b>' + esc(fmtDate(h.timestamp)) + (h.sha ? ' · ' + esc(h.sha.slice(0, 7)) : '') + '</b>' + rows +
      '<div class="muted">Duration: ' + Number(h.durationSec).toFixed(1) + 's</div>' +
      (touchOnly && h.runUrl ? '<div class="muted">Tap again to open the run</div>' : '');
    tip.style.display = 'block';
    const bb = box.getBoundingClientRect();
    let left = clientX - bb.left + 12;
    if (left + tip.offsetWidth > bb.width) left = clientX - bb.left - tip.offsetWidth - 12;
    left = Math.max(0, Math.min(left, bb.width - tip.offsetWidth));
    tip.style.left = left + 'px';
    tip.style.top = Math.max(0, clientY - bb.top - 20) + 'px';
  }
  function hideTip() { tip.style.display = 'none'; active = -1; }

  // Draw at the container's real pixel width so 11px labels stay 11px on a phone.
  function draw() {
    const old = box.querySelector('svg'); if (old) old.remove();
    hideTip();
    const W = Math.max(box.clientWidth, 240), Ht = W < 480 ? 180 : 220, m = { t: 10, r: 8, b: 28, l: 34 };
    const iw = W - m.l - m.r, ih = Ht - m.t - m.b;
    const svg = el('svg', { viewBox: '0 0 ' + W + ' ' + Ht, role: 'img', 'aria-label': 'Failed and flaky tests for the last ' + H.length + ' runs' });
    const y = v => m.t + ih - (v / max) * ih;
    for (let i = 0; i <= 4; i++) {
      const v = Math.round((max / 4) * i), yy = y(v);
      svg.appendChild(el('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: i ? 'var(--grid)' : 'var(--axis)', 'stroke-width': 1 }));
      const tx = el('text', { x: m.l - 6, y: yy + 4, 'text-anchor': 'end', 'font-size': 11, fill: 'var(--text-2)' }); tx.textContent = v; svg.appendChild(tx);
    }
    const slot = iw / Math.max(H.length, 1), bw = Math.min(28, slot * 0.7);
    // Date labels are ~44px wide: label every bar only when they fit, else just the first and last.
    const labelAll = H.length <= 8 && slot >= 44;
    H.forEach((h, i) => {
      const x = m.l + slot * i + (slot - bw) / 2;
      let acc = 0;
      const g = el('g');
      PROBLEMS.forEach(k => {
        const n = h[k] || 0; if (!n) return;
        const y1 = y(acc + n), y0 = y(acc);
        g.appendChild(el('rect', { x, y: y1, width: bw, height: Math.max(y0 - y1 - 2, 1), rx: 3, fill: STATUS[k].color }));
        acc += n;
      });
      const hit = el('rect', { x: m.l + slot * i, y: m.t, width: slot, height: ih, fill: 'transparent' });
      hit.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') showTip(h, ev.clientX, ev.clientY); });
      hit.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') hideTip(); });
      hit.addEventListener('click', ev => {
        ev.stopPropagation();
        if (touchOnly && active !== i) { active = i; showTip(h, ev.clientX, ev.clientY); return; }
        if (h.runUrl) window.open(h.runUrl, '_blank');
      });
      if (h.runUrl) hit.style.cursor = 'pointer';
      g.appendChild(hit);
      svg.appendChild(g);
      if (i === 0 || i === H.length - 1 || labelAll) {
        const anchor = labelAll ? 'middle' : i === 0 ? 'start' : 'end';
        const lx = el('text', { x: anchor === 'start' ? x : anchor === 'end' ? x + bw : x + bw / 2, y: Ht - 8,
          'text-anchor': anchor, 'font-size': 11, fill: 'var(--text-2)' });
        lx.textContent = new Date(h.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        svg.appendChild(lx);
      }
    });
    box.prepend(svg);
  }
  draw();
  let lastW = box.clientWidth, timer;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (box.clientWidth !== lastW) { lastW = box.clientWidth; draw(); } }, 150);
  });
  document.addEventListener('click', hideTip);

  $('trendTable').innerHTML = '<table><tr><th>Run</th><th class="c">Total</th><th class="c">Passed</th><th class="c">Flaky</th><th class="c">Failed</th><th class="c">Duration</th></tr>' +
    H.slice().reverse().map(h => '<tr><td>' + (h.runUrl ? '<a href="' + esc(h.runUrl) + '">' + esc(fmtDate(h.timestamp)) + '</a>' : esc(fmtDate(h.timestamp))) +
      '</td><td class="c">' + h.total + '</td><td class="c">' + h.passed + '</td><td class="c">' + (h.flaky || 0) + '</td><td class="c">' + h.failed + '</td><td class="c">' + Number(h.durationSec).toFixed(1) + 's</td></tr>').join('') + '</table>';
})();

// Matrix: one row per test action, one column per browser, in test-file order
function renderMatrix() {
  const q = $('q').value.trim().toLowerCase();
  const only = $('onlyProblems').checked;
  const rows = D.tests.filter(t => {
    if (q && !(t.title + ' ' + t.group + ' ' + t.file).toLowerCase().includes(q)) return false;
    if (only && !Object.values(t.results).some(s => s === 'failed' || s === 'flaky')) return false;
    return true;
  });
  let html = '<tr><th>Test action</th>' + D.browsers.map(b => '<th class="c">' + BNAME[b] + '</th>').join('') + '</tr>';
  let lastGroup = null;
  for (const t of rows) {
    const g = t.file + (t.group ? ' › ' + t.group : '');
    if (g !== lastGroup) { html += '<tr class="group"><td colspan="' + (D.browsers.length + 1) + '">' + esc(g) + '</td></tr>'; lastGroup = g; }
    html += '<tr><td>' + esc(t.title) + '</td>' + D.browsers.map(b => {
      const s = t.results[b];
      if (!s) return '<td class="c muted">–</td>';
      const href = D.reportHref + '#?q=' + encodeURIComponent('p:' + b + ' ' + t.title);
      const name = BNAME[b] + ': ' + STATUS[s].label;
      return '<td class="c"><a class="cell" href="' + href + '" title="' + name + '" aria-label="' + name + '"><span class="ic ' + s + '" aria-hidden="true">' + STATUS[s].icon + '</span><span class="lbl">' + STATUS[s].label + '</span></a></td>';
    }).join('') + '</tr>';
  }
  if (!rows.length) html += '<tr><td colspan="' + (D.browsers.length + 1) + '" class="empty">No tests match.</td></tr>';
  $('matrix').innerHTML = html;
}
$('q').addEventListener('input', renderMatrix);
$('onlyProblems').addEventListener('change', renderMatrix);
renderMatrix();

// Failures
if (!D.failures.length) $('failures').innerHTML = '<div class="empty">🎉 No failed tests in this run.</div>';
else $('failures').innerHTML = D.failures.map(f =>
  '<details class="fail"><summary><span class="ic failed">✕</span> ' + esc(f.title) + '</summary><pre>' + esc(f.error) + '</pre></details>').join('');
</script>
</body>
</html>
`;
}

module.exports = { buildDashboardHtml, BROWSERS };
