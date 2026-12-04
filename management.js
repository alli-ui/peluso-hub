// Management page: welcome, this morning's huddle numbers, workload, and links.
// Huddle numbers use the same rules as the old "Daily huddle numbers from WorkGuru" email,
// worked out from the WorkGuru data the Job Map script sends to the hub every 15 minutes.
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  // Victorian public holidays to skip (add next year's when they're announced).
  var HOLIDAYS = ['2026-12-25', '2026-12-28', '2027-01-01', '2027-01-26', '2027-03-08', '2027-03-26', '2027-03-29', '2027-06-14', '2027-11-02', '2027-12-27', '2027-12-28'];
  var BACKLOG_BEFORE = '2026-09-15';

  function iso(dt) { return dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function nice(s) { var d = parse(s); return DAYN[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }
  function short(s) { var d = parse(s); return d.getDate() + ' ' + MON[d.getMonth()]; }
  function melbToday() { return new Date(new Date().toLocaleString('en-US', { timeZone: 'Australia/Melbourne' })); }
  function working(d) { return d.getDay() !== 0 && d.getDay() !== 6 && HOLIDAYS.indexOf(iso(d)) === -1; }
  function prevWorkingDay(d) { var x = new Date(d); do { x.setDate(x.getDate() - 1); } while (!working(x)); return x; }

  // ---- what counts (same rules as the email) ----
  function no(j) { return String(j.no || '').replace(/\s+/g, '').toUpperCase(); }
  function isVariation(j) { return /variation/i.test(j.name) || /-V\d*$/.test(no(j)) || j.type === 'Variation'; }
  function isTimesheet(j) { return /timesheet/i.test(j.name) || j.type === 'Timesheets'; }
  function isMakeSafe(j) { return /make\s*safe/i.test(j.name) || /^MS/.test(no(j)); }
  function isTest(j) { return /\btest\b/i.test(j.name); }
  function isClaim(j) {
    if (isMakeSafe(j) || isVariation(j) || isTimesheet(j)) return false;
    if (/assessment|scoping|^SC -|^SGW -|^TS -|sedgwick/i.test(j.name)) return true;
    // An A number with no type in the name (e.g. "St Catherines Berwick") goes under Check, like the old email
    return /^(A|ML-?A)/.test(no(j)) && j.kind !== 'private';
  }
  function isJob(j) {
    if (isVariation(j) || isTimesheet(j) || /assessment/i.test(j.name)) return false;
    return /construction|repair/i.test(j.name) || /^R/.test(no(j));
  }
  function closed(j) { return /^(completed|cancelled)$/i.test(j.status || ''); }
  function inRange(d, a, b) { return d && d >= a && d <= b; }
  function onePerAddress(list, field) {   // jobs count once per address per day
    var seen = {};
    return list.filter(function (j) { var k = (j[field] || '') + '|' + String(j.address || '').toLowerCase().replace(/\W/g, ''); if (seen[k]) return false; seen[k] = 1; return true; });
  }
  function huddle(jobs) {
    var today = melbToday(), day = prevWorkingDay(today), dayIso = iso(day);
    var mon = new Date(day); mon.setDate(day.getDate() - ((day.getDay() + 6) % 7)); var monIso = iso(mon);
    var real = jobs.filter(function (j) { return !isTest(j); });
    var claims = real.filter(isClaim), work = real.filter(isJob);
    function pick(list, field, extra) {
      var wk = list.filter(function (j) { return inRange(j[field], monIso, dayIso) && (!extra || extra(j)); });
      if (list === work) wk = onePerAddress(wk, field);
      return { day: wk.filter(function (j) { return j[field] === dayIso; }), week: wk };
    }
    var m = {
      claimsIn: pick(claims, 'start'),
      claimsClosed: pick(claims, 'completed', closed),
      jobsOut: pick(work, 'start'),
      jobsClosed: pick(work, 'completed', closed)
    };
    var check = real.filter(function (j) { return !isClaim(j) && !isJob(j) && !isMakeSafe(j) && !isVariation(j) && !isTimesheet(j) && (inRange(j.start, monIso, dayIso) || inRange(j.completed, monIso, dayIso)); });
    return { day: dayIso, mon: monIso, m: m, check: check };
  }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function line(j, field) {
    var addr = String(j.address || j.name || '').replace(/\s+/g, ' ').trim();
    var back = j.start && j.start < BACKLOG_BEFORE && field === 'completed' ? ' <em>backlog, started ' + short(j.start) + '</em>' : '';
    var canc = /cancelled/i.test(j.status) && field === 'completed' ? ' <em>cancelled</em>' : '';
    return '<li><b>' + esc(j.no) + '</b> ' + esc(addr) + (j[field] ? ' <span class="h-d">' + short(j[field]) + '</span>' : '') + back + canc + '</li>';
  }
  function drawHuddle(H) {
    var m = H.m, d = nice(H.day), wk = short(H.mon) + ' – ' + short(H.day);
    var backlog = m.claimsClosed.week.filter(function (j) { return j.start && j.start < BACKLOG_BEFORE; }).length;
    $('hRead').innerHTML = 'On ' + esc(d) + ', we had ' + plural(m.claimsIn.day.length, 'claim') + ' in and ' + plural(m.claimsClosed.day.length, 'claim') + ' closed, with ' +
      plural(m.jobsOut.day.length, 'job') + ' handed out and ' + plural(m.jobsClosed.day.length, 'job') + ' closed. For the week (' + esc(wk) + '), we have ' +
      plural(m.claimsIn.week.length, 'claim') + ' in and ' + plural(m.claimsClosed.week.length, 'claim') + ' closed, with ' + plural(m.jobsOut.week.length, 'job') + ' handed out and ' +
      plural(m.jobsClosed.week.length, 'job') + ' closed.' + (backlog && backlog * 2 > m.claimsClosed.week.length ? ' Most of the closed claims are older claims cleared from the backlog.' : '');
    $('cHuddleDay').textContent = d; $('cIn').textContent = m.claimsIn.day.length; $('cClosed').textContent = m.claimsClosed.day.length;
    $('cOut').textContent = m.jobsOut.day.length; $('cJClosed').textContent = m.jobsClosed.day.length;
    var rows = [['Claims in', 'claimsIn', 'start'], ['Claims closed', 'claimsClosed', 'completed'], ['Jobs handed out', 'jobsOut', 'start'], ['Jobs closed', 'jobsClosed', 'completed']];
    $('hTable').innerHTML = '<thead><tr><th>Measure</th><th>' + esc(short(H.day)) + '</th><th>Week<small>' + esc(wk) + '</small></th></tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + m[r[1]].day.length + '</td><td>' + m[r[1]].week.length + '</td></tr>'; }).join('') + '</tbody>';
    var cancelled = m.claimsClosed.week.filter(function (j) { return /cancelled/i.test(j.status); }).length;
    $('hNote').textContent = (cancelled ? 'Claims closed this week includes ' + cancelled + ' cancelled. ' : '') + 'Day is the last working day; the week runs Monday to that day.';
    $('hDetail').innerHTML = rows.map(function (r) {
      var day = m[r[1]].day, rest = m[r[1]].week.filter(function (j) { return day.indexOf(j) === -1; });
      return '<div class="h-grp"><h4>' + r[0] + ' <span>(' + day.length + ' / week ' + m[r[1]].week.length + ')</span></h4>' +
        (day.length ? '<ul>' + day.map(function (j) { return line(j, r[2]); }).join('') + '</ul>' : '<p class="muted">None on ' + esc(short(H.day)) + '</p>') +
        (rest.length ? '<p class="h-also">Also this week:</p><ul>' + rest.map(function (j) { return line(j, r[2]); }).join('') + '</ul>' : '') + '</div>';
    }).join('') + (H.check.length ? '<div class="h-grp"><h4>Check <span>(not counted: no type in the name)</span></h4><ul>' + H.check.map(function (j) { return line(j, j.completed && inRange(j.completed, H.mon, H.day) ? 'completed' : 'start'); }).join('') + '</ul></div>' : '');
  }

  // ---- Workload (claim numbers match the dashboard's Overview) ----
  function drawWorkload(jobs) {
    var open = jobs.filter(function (j) { return j.open; });
    var claims = open.filter(function (j) { return j.kind === 'claim'; });
    var major = open.filter(function (j) { return j.majorLoss; });
    $('cClaims').textContent = claims.length; $('cPriv').textContent = open.length - claims.length;
    $('cOver').textContent = claims.filter(function (j) { return j.band === 'over'; }).length;
    $('wMajorN').textContent = major.length + ' open';
    var by = {};
    open.forEach(function (j) { var k = j.manager || '(no staff member)'; by[k] = by[k] || { n: 0, over: 0 }; by[k].n++; if (j.band === 'over') by[k].over++; });
    var rows = Object.keys(by).map(function (k) { return [k, by[k].n, by[k].over]; }).sort(function (a, b) { return b[1] - a[1]; });
    var max = rows.length ? rows[0][1] : 1;
    $('wStaff').innerHTML = rows.map(function (r) {
      return '<div class="w-row"><span class="w-name">' + esc(r[0]) + '</span><span class="w-bar"><i style="width:' + (r[1] / max * 100).toFixed(1) + '%"></i><i class="o" style="width:' + (r[2] / max * 100).toFixed(1) + '%"></i></span><span class="w-n">' + r[1] + (r[2] ? ' <em>' + r[2] + ' over 60</em>' : '') + '</span></div>';
    }).join('');
    var oldest = open.filter(function (j) { return j.days != null; }).sort(function (a, b) { return b.days - a.days; }).slice(0, 25);
    $('wOldest').innerHTML = '<thead><tr><th>Job no</th><th>Job</th><th>Staff member</th><th>Status</th><th class="n">Days open</th></tr></thead><tbody>' +
      oldest.map(function (j) { return '<tr><td class="no">' + esc(j.no) + '</td><td>' + esc(j.name) + '</td><td>' + esc(j.manager) + '</td><td>' + esc(j.status) + '</td><td class="n">' + j.days + '</td></tr>'; }).join('') + '</tbody>';
    $('wMajorList').innerHTML = major.length ? '<ul>' + major.map(function (j) { return '<li><b>' + esc(j.no) + '</b> ' + esc(j.name) + ' <span class="h-d">' + esc(j.manager) + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">No open major loss jobs.</p>';
  }

  function panel(id) {
    document.querySelectorAll('#md [data-p]').forEach(function (x) { x.hidden = x.getAttribute('data-p') !== id; });
    $('md').hidden = !id; $('mdScrim').hidden = !id;
    if (id) $('mdClose').focus();
  }

  /* ---------- financial snapshot ---------- */
  var FIN = null;
  function finApi(arg) {
    return fetch('/api/dash/financeSnapshot', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify([arg || {}]) })
      .then(function (r) { return r.json(); }).then(function (d) { if (d.error) throw new Error(d.error); return d; });
  }
  function rowsTable(rows) {
    return '<table class="m-table f-table"><tbody>' + rows.map(function (r) {
      return '<tr><td>' + esc(r.label) + (r.note ? '<small class="f-note">' + esc(r.note) + '</small>' : '') + '</td><td class="n">' + esc(r.value) + '</td></tr>'; }).join('') + '</tbody></table>';
  }
  function drawFin(d) {
    FIN = d; var c = d.current;
    $('fEditBtn').hidden = !d.canEdit; $('fEditBtn').textContent = c ? 'Update the numbers' : 'Add the first snapshot';
    if (!c) {
      $('fAsAt').textContent = 'Not added yet';
      $('fNums').innerHTML = '<span class="mc-text">' + (d.canEdit ? 'Add your numbers here.' : 'The Finance Manager will add the numbers here.') + '</span>';
      $('fMeta').textContent = ''; $('fView').innerHTML = '<p class="muted">No snapshot yet.</p>';
    } else {
      $('fAsAt').textContent = 'As at ' + nice(c.asAt);
      $('fNums').innerHTML = c.rows.slice(0, 3).map(function (r) { return '<span><b>' + esc(r.value) + '</b><small>' + esc(r.label) + '</small></span>'; }).join('');
      $('fMeta').textContent = 'As at ' + nice(c.asAt) + '. Updated by ' + c.by + ', ' + new Date(c.at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) + '.';
      $('fView').innerHTML = rowsTable(c.rows) + (c.text ? '<p class="f-text">' + esc(c.text).replace(/\n/g, '<br>') + '</p>' : '');
    }
    $('fHist').innerHTML = (d.history || []).length ? '<h3 class="m-sub">Earlier snapshots</h3>' + d.history.map(function (h) {
      return '<details class="f-old"><summary>As at ' + esc(nice(h.asAt)) + '</summary>' + rowsTable(h.rows) + (h.text ? '<p class="f-text">' + esc(h.text).replace(/\n/g, '<br>') + '</p>' : '') + '</details>'; }).join('') : '';
  }
  function finRow(r) {
    var d = document.createElement('div'); d.className = 'f-row';
    d.innerHTML = '<input class="fl" placeholder="What (e.g. Invoiced this month)" maxlength="80"><input class="fv" placeholder="Number (e.g. $412k)" maxlength="40"><input class="fn" placeholder="Note (optional)" maxlength="200"><button type="button" class="f-del" aria-label="Remove this number">&times;</button>';
    d.querySelector('.fl').value = (r && r.label) || ''; d.querySelector('.fv').value = (r && r.value) || ''; d.querySelector('.fn').value = (r && r.note) || '';
    d.querySelector('.f-del').onclick = function () { d.remove(); };
    $('fRows').appendChild(d);
  }
  function finEdit(open) {
    $('fForm').hidden = !open; $('fEditBtn').hidden = open || !(FIN && FIN.canEdit); $('fView').hidden = open; $('fMsg').textContent = '';
    if (!open) return;
    var c = FIN && FIN.current; $('fRows').innerHTML = '';
    $('fDate').value = iso(melbToday());
    (c ? c.rows : [{}, {}, {}]).forEach(finRow);
    $('fText').value = c ? c.text || '' : '';
  }
  function finInit() {
    $('fEditBtn').onclick = function () { finEdit(true); };
    $('fCancel').onclick = function () { finEdit(false); };
    $('fAdd').onclick = function () { finRow({}); };
    $('fForm').onsubmit = function (e) {
      e.preventDefault();
      var rows = [].map.call($('fRows').children, function (d) { return { label: d.querySelector('.fl').value, value: d.querySelector('.fv').value, note: d.querySelector('.fn').value }; });
      $('fMsg').textContent = 'Saving…';
      finApi({ action: 'save', asAt: $('fDate').value, rows: rows, text: $('fText').value })
        .then(function (d) { drawFin(d); finEdit(false); })
        .catch(function (err) { $('fMsg').textContent = err.message; });
    };
    finApi({}).then(drawFin).catch(function (err) { $('fNums').innerHTML = '<span class="mc-text">Couldn\'t load: ' + esc(err.message) + '</span>'; });
  }

  function init() {
    // welcome
    fetch('/cdn-cgi/access/get-identity', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (me) {
      var n = me && (me.name || String(me.email || '').split('@')[0]); n = n ? String(n).split(/[ .]/)[0] : '';
      $('mHello').textContent = 'Welcome' + (n ? ', ' + n.charAt(0).toUpperCase() + n.slice(1) : '') + '.';
    }).catch(function () {});
    $('mToday').textContent = melbToday().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
    document.querySelectorAll('.mc[data-panel]').forEach(function (c) { c.addEventListener('click', function () { panel(c.getAttribute('data-panel')); }); });
    finInit();
    $('mdClose').addEventListener('click', function () { panel(''); });
    $('mdScrim').addEventListener('click', function () { panel(''); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') panel(''); });
    fetch('/api/dash/getClaimsData', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: '[]' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.error) throw new Error(d.error);
        var jobs = d.jobs || [];
        $('hUpdated').textContent = d.refreshedAt ? 'From WorkGuru, updated ' + new Date(d.refreshedAt).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }) : '';
        drawHuddle(huddle(jobs)); drawWorkload(jobs);
      })
      .catch(function (e) { $('hRead').textContent = 'The numbers couldn\'t load: ' + e.message; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
