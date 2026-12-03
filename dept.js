// Department pages (Insurance, Construction): your-jobs card, team updates, link folders.
// The links themselves live in the page (data-folder blocks) so they're easy to edit.
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function api(fn, arg) {
    return fetch('/api/dash/' + fn, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify([arg || {}]) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong'); return j; }); });
  }
  var preview = '', summaryRequest = 0, meName = '', showMe = false;
  var CAT_NAMES = { status: 'update the status', open60: 'open 60+ days', dates: 'repair dates', details: 'fix details' };

  // ---- Your jobs card ----
  function mine() {
    var box = $('mine'); if (!box) return;
    var request = ++summaryRequest;
    var details = $('mineDetails'), prompt = $('minePrompt'), link = $('teamDashboard');
    details.hidden = true;
    link.hidden = true;
    prompt.hidden = false;
    prompt.textContent = 'Loading your dashboard…';
    api('mySummary', { viewAs: preview }).then(function (s) {
      if (request !== summaryRequest) return;
      var first = String(s.name || '').split(' ')[0];
      meName = s.name || ''; markMe(false);
      var ownTeam = s.team && s.team === box.dataset.team;
      details.hidden = !ownTeam;
      prompt.hidden = Boolean(ownTeam);
      prompt.textContent = s.team ? 'Looking for your team’s dashboard?' : 'Open the dashboard to see your jobs.';
      link.href = s.team ? 'dashboard.html?team=' + encodeURIComponent(s.team) + '&mine=1' : 'dashboard.html?mine=1';
      link.textContent = s.team ? 'Open ' + s.team + ' dashboard' : 'Open dashboard';
      link.hidden = false;
      $('mineCount').textContent = s.jobs;
      $('mineText').textContent = s.jobs === 1 ? 'WorkGuru job to look at' : 'WorkGuru jobs to look at';
      $('mineHi').textContent = first ? 'Hi ' + first + ',' : '';
      $('mineChips').innerHTML = Object.keys(CAT_NAMES).filter(function (c) { return s.cats[c]; })
        .map(function (c) { return '<span class="chip">' + s.cats[c] + ' ' + CAT_NAMES[c] + '</span>'; }).join('') ||
        (s.jobs ? '' : '<span class="chip ok">All clear. Nice work.</span>');
      box.classList.remove('loading');
    }).catch(function () {
      if (request !== summaryRequest) return;
      prompt.textContent = 'Open the dashboard to see your jobs.';
      link.href = 'dashboard.html?mine=1';
      link.textContent = 'Open dashboard';
      link.hidden = false;
      box.classList.remove('loading');
    });
  }

  // ---- Team updates (editable by the team's update editors) ----
  function fmt(at) { return new Date(at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }); }
  function updates() {
    var box = $('tupdates'); if (!box) return;
    var team = box.getAttribute('data-team');
    function draw(r) {
      var cfg = [];   // company announcements stay on the home page; team updates are the team's own tips
      var html = (r.updates || []).map(function (u) {
        return '<article class="update"><span class="pill">' + esc(fmt(u.at)) + ' · ' + esc(team) + '</span><b>' + esc(u.title) + '</b>' +
          (u.text ? '<span>' + esc(u.text) + '</span>' : '') +
          (u.link ? '<a class="ulink" href="' + esc(u.link) + '" target="_blank" rel="noopener">' + esc(u.linkText || 'Open') + ' &rarr;</a>' : '') +
          (r.canEdit && !preview ? '<button class="link rm" type="button" data-rm="' + esc(u.id) + '">Remove</button>' : '') + '</article>';
      }).join('') + cfg.map(function (u) {
        return '<article class="update"><span class="pill">' + esc(u.date) + ' · ' + esc(u.team) + '</span><b>' + esc(u.title) + '</b><span>' + esc(u.text) + '</span>' +
          (u.link ? '<a class="ulink" href="' + esc(u.link) + '" target="_blank" rel="noopener">' + esc(u.linkText || 'Open') + ' &rarr;</a>' : '') + '</article>';
      }).join('');
      box.innerHTML = html || '<p class="muted">No team updates yet. Tips shared in the team chat go here.</p>';
      $('tuEdit').hidden = !r.canEdit || Boolean(preview);
      box.querySelectorAll('[data-rm]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!confirm('Remove this update?')) return;
          api('teamUpdates', { team: team, action: 'remove', id: b.getAttribute('data-rm') }).then(draw).catch(function (e) { alert(e.message); });
        });
      });
    }
    api('teamUpdates', { team: team }).then(draw).catch(function () { draw({ updates: [] }); });
    var form = $('tuForm');
    document.addEventListener('hub-view-as', function () {
      form.hidden = true;
      $('tuEdit').hidden = true;
      box.querySelectorAll('[data-rm]').forEach(function (button) { button.hidden = true; });
      var target = preview;
      api('teamUpdates', { team: team, viewAs: target }).then(function (result) {
        if (target === preview) draw(result);
      }).catch(function () {});
    });
    $('tuEdit').addEventListener('click', function () { form.hidden = !form.hidden; if (!form.hidden) form.querySelector('input').focus(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (preview) return;
      var btn = form.querySelector('button[type=submit]'); btn.disabled = true;
      api('teamUpdates', { team: team, action: 'add', title: form.title.value, text: form.text.value, link: form.link.value, linkText: form.linkText.value })
        .then(function (r) { form.reset(); form.hidden = true; draw(r); })
        .catch(function (err) { alert(err.message); })
        .then(function () { btn.disabled = false; });
    });
  }


  // ---- Your team (from org-data.js, the same list as the Org chart) ----
  function team() {
    var box = $('myteam'); if (!box || !window.DEPTS) return;
    var d = DEPTS.filter(function (x) { return x.id === box.getAttribute('data-dept'); })[0]; if (!d) return;
    function av(p) { var light = p[3] === '#fff'; return '<span class="tm-av" style="background:' + p[3] + (light ? ';color:#000;box-shadow:inset 0 0 0 1.5px #000' : '') + '">' + esc(p[0]) + '</span>'; }
    function person(p) { return '<a class="tm-p" data-key="' + esc(nameKey(p[1])) + '" href="org-chart.html?person=' + encodeURIComponent(p[1]) + '">' + av(p) + '<span><b>' + esc(p[1]) + '</b><small>' + esc(p[2]) + '</small></span></a>'; }
    var L = d.lead, lead = L.vacant ? '<div class="tm-p tm-lead vacant"><span class="tm-av" style="background:transparent;box-shadow:inset 0 0 0 2px var(--muted)"></span><span><b>' + esc(L.t) + '</b><small>Position open</small></span></div>'
      : '<a class="tm-p tm-lead" href="org-chart.html?person=' + encodeURIComponent(L.n) + '">' + av([L.i, L.n, L.t, L.c]) + '<span><b>' + esc(L.n) + '</b><small>' + esc(L.t) + '</small></span></a>';
    $('myteamBody').innerHTML = '<div class="tm-top">' + lead + '</div><div class="tm-groups">' + d.groups.map(function (g) {
      return '<div class="tm-g"><h4>' + esc(g[0]) + '</h4>' + g[1].map(person).join('') + '</div>';
    }).join('') + '</div>';
    var btn = $('teamMine');
    if (btn) btn.addEventListener('click', function () { showMe = !showMe; markMe(true); });
  }
  // "Joanne Rodwell" (WorkGuru) and "Joanne R" (org chart) both become "joanne r"
  function nameKey(n) {
    var w = String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().split(/\s+/);
    return w[0] + (w.length > 1 ? ' ' + w[w.length - 1].charAt(0) : '');
  }
  function markMe(scroll) {
    var btn = $('teamMine'), msg = $('teamMsg'); if (!btn) return;
    btn.setAttribute('aria-pressed', showMe);
    document.querySelectorAll('#myteam .tm-p.me').forEach(function (x) { x.classList.remove('me'); });
    msg.hidden = true;
    if (!showMe) return;
    var key = meName ? nameKey(meName) : '';
    var hit = key && document.querySelector('#myteam .tm-p[data-key="' + key + '"]');
    if (hit) { hit.classList.add('me'); if (scroll) hit.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    msg.hidden = false;
    msg.innerHTML = meName ? 'You\'re not in this team. <a href="org-chart.html">Find yourself on the org chart &rarr;</a>' : 'Still loading who you are. Try again in a second.';
  }

  // ---- Link folders (tap to open, like phone folders) ----
  function folders() {
    function closeFolders() {
      document.querySelectorAll('.folder.open').forEach(function (folder) {
        folder.classList.remove('open');
        folder.querySelector('button').setAttribute('aria-expanded', 'false');
      });
    }
    document.querySelectorAll('.folder > button').forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.parentNode, open = f.classList.contains('open');
        closeFolders();
        if (open) return;
        var popup = f.querySelector('.pop');
        popup.style.removeProperty('--popup-shift');
        f.classList.add('open');
        b.setAttribute('aria-expanded', 'true');
        var bounds = popup.getBoundingClientRect();
        var shift = Math.max(0, 12 - bounds.left) - Math.max(0, bounds.right - (window.innerWidth - 12));
        popup.style.setProperty('--popup-shift', shift + 'px');
      });
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.folder')) closeFolders(); });
    document.addEventListener('keydown', function (e) {
      var open = document.querySelector('.folder.open > button');
      if (e.key === 'Escape' && open) { closeFolders(); open.focus(); }
    });
    window.addEventListener('resize', closeFolders);
  }

  document.addEventListener('hub-view-as', function (event) {
    preview = event.detail ? event.detail.email : '';
    mine();
  });
  document.addEventListener('DOMContentLoaded', function () { mine(); updates(); folders(); team(); });
})();
