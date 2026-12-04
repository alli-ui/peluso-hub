// Peluso Group Hub — shared page script (header, Day/Night, links, sign-in name)
(function () {
  var C = window.HUB_CONFIG || { links: {}, management: [], updates: [] };

  // ---- Day / Night (remembered on this device) ----
  function getTheme() {
    try { var t = localStorage.getItem('hub-theme'); if (t) return t; } catch (e) {}
    return (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'night' : 'day';
  }
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('hub-theme', t); } catch (e) {}
    var logo = document.querySelectorAll('[data-logo]');
    logo.forEach(function (img) { img.src = 'assets/' + (img.getAttribute('data-logo') === 'p' ? 'p-' : 'pg-') + (t === 'night' ? 'white' : 'black') + '.png'; });
    var btn = document.getElementById('themeBtn');
    if (btn) {
      btn.innerHTML = (t === 'night' ? ICON.sun : ICON.moon) + '<span>' + (t === 'night' ? 'Day' : 'Night') + '</span>';
      btn.setAttribute('aria-label', t === 'night' ? 'Switch to day mode' : 'Switch to night mode');
    }
  }
  document.documentElement.setAttribute('data-theme', getTheme());

  var ICON = {
    sun: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    lock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    arrow: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 5l7 7-7 7"/></svg>'
  };

  var identity = null;
  var preview = null;
  function setPreview(person) {
    preview = person;
    try {
      if (person) sessionStorage.setItem('hub-view-as', person.email);
      else sessionStorage.removeItem('hub-view-as');
    } catch (e) {}
    var picker = document.getElementById('hubViewAs');
    var exit = document.getElementById('hubViewAsExit');
    picker.hidden = Boolean(person);
    picker.value = person ? person.email : '';
    exit.hidden = !person;
    if (person) exit.textContent = 'Viewing as ' + person.name + ' ✕';
    document.getElementById('feedback').disabled = Boolean(person);
    whoAmI(identity);
    document.dispatchEvent(new CustomEvent('hub-view-as', { detail: person }));
  }
  function setupPreview(me) {
    if (!me || !['alli@pelusogroup.com.au', 'dante@pelusogroup.com.au'].includes(String(me.email).toLowerCase())) return;
    return fetch('/api/dash/viewAsStaff', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '[]' })
      .then(function (res) { if (res.ok) return res.json(); })
      .then(function (data) {
        if (!data || !data.staff.length) return;
        var picker = document.getElementById('hubViewAs');
        var exit = document.getElementById('hubViewAsExit');
        var staff = data.staff.filter(function (person) { return person.email !== String(me.email).toLowerCase(); });
        staff.forEach(function (person) { picker.add(new Option(person.name, person.email)); });
        if (!staff.length) return;
        picker.hidden = false;
        picker.addEventListener('change', function () {
          setPreview(staff.find(function (person) { return person.email === picker.value; }) || null);
          exit.focus();
        });
        exit.addEventListener('click', function () { setPreview(null); picker.focus(); });
        var saved;
        try { saved = sessionStorage.getItem('hub-view-as'); } catch (e) {}
        if (saved) setPreview(staff.find(function (person) { return person.email === saved; }) || null);
      }).catch(function () {});
  }

  var PAGES = [
    ['index.html', 'Home', 'home'],
    ['construction.html', 'Construction', 'construction'],
    ['insurance.html', 'Insurance', 'insurance'],
    ['org-chart.html', 'Org chart', 'org'],
    ['management.html', ICON.lock + 'Management', 'management']
  ];

  function header(current) {
    var tabs = PAGES.map(function (p) {
      var cur = p[2] === current || (p[2] === 'home' && current === 'updates');
      if (p[2] === 'home') {   // Home has a small menu: Home and Company updates
        return '<div class="tabdd"><a href="index.html"' + (cur ? ' aria-current="page"' : '') + '>Home</a>' +
          '<button class="ddbtn" type="button" aria-label="More under Home" aria-expanded="false"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' +
          '<div class="ddmenu" hidden><a href="index.html">Home</a><a href="updates.html"' + (current === 'updates' ? ' aria-current="page"' : '') + '>Company updates</a></div></div>' +
          '<a class="mob-only" href="updates.html"' + (current === 'updates' ? ' aria-current="page"' : '') + '>Updates</a>';
      }
      return '<a href="' + p[0] + '"' + (cur ? ' aria-current="page"' : '') + (p[2] === 'management' ? ' data-mgmt hidden' : '') + '>' + p[1] + '</a>';
    }).join('');
    return '<header class="topbar"><div class="wrap">' +
      '<div class="brand"><a href="index.html"><img data-logo="p" src="assets/p-black.png" alt="Peluso Group Hub home" class="pdash"></a>' +
      '<nav class="tabs" aria-label="Main">' + tabs + '</nav></div>' +
      '<div class="me"><button type="button" class="toggle" id="feedback" hidden>Feedback</button>' +
      '<button type="button" class="toggle" id="themeBtn"></button>' +
      '<select class="toggle" id="hubViewAs" aria-label="View the hub as a staff member" hidden><option value="">View as…</option></select>' +
      '<button class="toggle" id="hubViewAsExit" type="button" title="Return to your own view" hidden></button>' +
      '<span class="avatar" id="avatar" title="">·</span></div>' +
      '</div></header>';
  }
  function footer() {
    return '<footer class="foot"><div class="wrap"><span><img data-logo="p" src="assets/p-black.png" alt="">Peluso Group staff only</span>' +
      '<span>Peluso Group · Master Menders · Peluso Build</span></div></footer>';
  }

  function setupFeedback() {
    document.body.insertAdjacentHTML('beforeend', '<dialog class="hub-feedback" id="fbDlg" aria-labelledby="fbHeading">' +
      '<form id="fbForm"><h2 id="fbHeading">Send feedback</h2><p>Share an idea, question or issue with Alli and Dante.</p>' +
      '<fieldset><legend>Type of feedback</legend>' +
      '<label><input type="radio" name="type" value="Something&#39;s wrong" checked> Something’s wrong</label>' +
      '<label><input type="radio" name="type" value="Idea"> Idea</label>' +
      '<label><input type="radio" name="type" value="Question"> Question</label></fieldset>' +
      '<label for="fbMsg">Message</label><textarea id="fbMsg" name="message" maxlength="5000" required></textarea>' +
      '<p id="fbError" role="alert" hidden></p><div class="fb-actions">' +
      '<button type="button" class="btn ghost2" id="fbCancel">Cancel</button><button class="btn" type="submit">Send</button>' +
      '</div></form></dialog><div id="fbStatus" class="hub-feedback-status" role="status"></div>');
    var button = document.getElementById('feedback'), dialog = document.getElementById('fbDlg');
    var form = document.getElementById('fbForm'), error = document.getElementById('fbError');
    var status = document.getElementById('fbStatus'), send = form.querySelector('[type="submit"]');
    button.addEventListener('click', function () {
      form.reset(); error.hidden = true; status.textContent = '';
      dialog.showModal(); document.getElementById('fbMsg').focus();
    });
    document.getElementById('fbCancel').addEventListener('click', function () { dialog.close(); });
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (preview || send.disabled) return;
      var fields = new FormData(form), message = String(fields.get('message') || '').trim();
      if (!message) { error.textContent = 'Enter a message before sending.'; error.hidden = false; return; }
      var context = { where: document.title };
      document.dispatchEvent(new CustomEvent('hub-feedback-context', { detail: context }));
      send.disabled = true; error.hidden = true;
      fetch('/api/dash/claimsFeedback', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify([{ type: fields.get('type'), message: message, where: context.where }])
      }).then(function (res) {
        if (!res.ok || res.redirected) throw new Error('Feedback couldn’t be sent. Try again or reload the page.');
        dialog.close(); status.textContent = 'Feedback sent to Alli and Dante.';
        setTimeout(function () { status.textContent = ''; }, 6000);
      }).catch(function () {
        error.textContent = 'Feedback couldn’t be sent. Try again or reload the page.'; error.hidden = false;
      }).finally(function () { send.disabled = false; });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var current = document.body.getAttribute('data-page');
    document.body.insertAdjacentHTML('afterbegin', header(current));
    document.body.insertAdjacentHTML('beforeend', footer());
    setupFeedback();
    // Home menu in the top bar
    var dd = document.querySelector('.tabdd');
    if (dd) {
      var btn = dd.querySelector('.ddbtn'), menu = dd.querySelector('.ddmenu');
      function show(on) { menu.hidden = !on; btn.setAttribute('aria-expanded', on); }
      btn.addEventListener('click', function (e) { e.stopPropagation(); show(menu.hidden); });
      dd.addEventListener('mouseenter', function () { show(true); });
      dd.addEventListener('mouseleave', function () { show(false); });
      document.addEventListener('click', function () { show(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') show(false); });
    }
    setTheme(document.documentElement.getAttribute('data-theme'));
    document.getElementById('themeBtn').addEventListener('click', function () {
      setTheme(document.documentElement.getAttribute('data-theme') === 'night' ? 'day' : 'night');
    });

    // fill in links from hub-config.js
    document.querySelectorAll('[data-link]').forEach(function (a) {
      var url = (C.links || {})[a.getAttribute('data-link')];
      if (url) {
        a.href = url;
        if (/^https?:/.test(url)) { a.target = '_blank'; a.rel = 'noopener'; }
      } else {
        a.classList.add('soon'); a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true');
        var b = a.querySelector('.btn'); if (b) { b.classList.add('soon'); b.innerHTML = 'Coming soon'; }
        if (a.classList.contains('btn')) a.innerHTML = 'Coming soon';
        var s = a.querySelector('small'); if (s) s.textContent = 'Coming soon';
      }
    });
    document.querySelectorAll('[data-arrow]').forEach(function (el) { if (!el.classList.contains('soon')) el.insertAdjacentHTML('beforeend', ICON.arrow); });

    // company updates
    var box = document.getElementById('updates');
    if (box) {
      var only = box.getAttribute('data-team');
      box.innerHTML = (C.updates || []).filter(function (u) { return !only || u.team === only || u.team === 'All staff'; }).map(function (u) {
        return '<article class="update"><span class="pill">' + esc(u.date) + ' · ' + esc(u.team) + '</span><b>' + esc(u.title) + '</b><span>' + esc(u.text) + '</span>' + (u.link ? '<a class="ulink" href="' + esc(u.link) + '" target="_blank" rel="noopener">' + esc(u.linkText || 'Open') + ' &rarr;</a>' : '') + '</article>';
      }).join('');
    }

    // greeting date
    var d = document.getElementById('today');
    if (d) d.textContent = new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });

    // who is signed in (Cloudflare Access adds this address once the lock is on)
    fetch('/cdn-cgi/access/get-identity', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (me) {
        identity = me; whoAmI(me);
        document.getElementById('feedback').hidden = !(me && me.email);
        return setupPreview(me);
      })
      .catch(function () { whoAmI(null); });
  });

  function whoAmI(me) {
    var email = me && me.email ? String(me.email).toLowerCase() : '';
    var name = (preview && preview.name) || (me && me.name) || (email ? email.split('@')[0] : '');
    var first = name ? name.split(/[ .]/)[0] : '';
    first = first ? first.charAt(0).toUpperCase() + first.slice(1) : '';
    var av = document.getElementById('avatar');
    if (av) { av.textContent = first ? first.charAt(0) : '·'; av.title = email || 'Signed in'; av.setAttribute('aria-label', email ? 'Signed in as ' + email : 'Signed in'); }
    var hi = document.getElementById('hello');
    if (hi) {
      var h = new Date().getHours();
      var part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
      hi.textContent = part + (first ? ', ' + first + '.' : '.');
    }
    var roleEmail = preview ? preview.email : email;
    var isMgmt = roleEmail && (C.management || []).some(function (e) { return e.toLowerCase() === roleEmail; });
    // Before the lock is switched on there is no email, so show the tab while testing.
    document.querySelectorAll('[data-mgmt]').forEach(function (t) { t.hidden = !isMgmt && Boolean(email); });
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
})();
