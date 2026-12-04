// Company updates: the "Coming up" row on the home page and the full Updates page.
// Updates are saved in the hub (Cloudflare KV) and added with "+ Add update" by the update editors
// (list in functions/api/dash/[fn].js → COMPANY_EDITORS).
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function viewAs() { try { return sessionStorage.getItem('hub-view-as') || ''; } catch (e) { return ''; } }
  function api(arg) {
    arg = arg || {}; arg.viewAs = viewAs();
    return fetch('/api/dash/companyUpdates', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify([arg]) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || j.error) throw new Error(j.error || 'Something went wrong'); return j; }); });
  }
  var DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function d(iso) { var p = String(iso).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function nice(iso) { var x = d(iso); return DAY[x.getDay()] + ' ' + x.getDate() + ' ' + MON[x.getMonth()]; }
  function todayIso() { var t = new Date(); return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }
  var ICON = {
    clock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>'
  };
  function meta(u) {
    return (u.time ? '<span class="u-meta">' + ICON.clock + esc(u.time) + '</span>' : '') + (u.place ? '<span class="u-meta">' + ICON.pin + esc(u.place) + '</span>' : '');
  }
  function linkHtml(u) {
    if (!u.link) return '';
    var ext = /^https?:/.test(u.link);
    return '<a class="linkbtn" href="' + esc(u.link) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + esc(u.linkText || 'Open') + ' &rarr;</a>';
  }

  // ---- Home: Coming up (swipe sideways) ----
  function home(box) {
    api().then(function (r) {
      var from = todayIso();
      var past = new Date(); past.setDate(past.getDate() - 7);
      var keep = r.updates.filter(function (u) { return d(u.date) >= past; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
      box.innerHTML = keep.length ? keep.map(function (u) {
        return '<a class="u-card" href="updates.html#u-' + esc(u.id) + '"><span class="pill">' + esc(nice(u.date)) + ' · ' + esc(u.team) + (u.date < from ? ' · Past' : '') + '</span><b>' + esc(u.title) + '</b>' + meta(u) + '<span class="u-text">' + esc(u.text) + '</span></a>';
      }).join('') : '<p class="muted">Nothing coming up. Check back soon.</p>';
      var add = $('homeAdd'); if (add) add.hidden = !r.canEdit;
    }).catch(function () { box.innerHTML = '<p class="muted">Updates couldn\'t load. Try reloading the page.</p>'; });
  }

  // ---- Updates page: every update, with add and remove for editors ----
  function page(box) {
    var form = $('uForm'), editing = '';
    function draw(r) {
      var from = todayIso();
      var up = r.updates.filter(function (u) { return u.date >= from; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
      var past = r.updates.filter(function (u) { return u.date < from; }).sort(function (a, b) { return b.date.localeCompare(a.date); });
      function art(u) {
        return '<article class="u-art" id="u-' + esc(u.id) + '"><div class="u-date"><b>' + d(u.date).getDate() + '</b><span>' + MON[d(u.date).getMonth()] + '</span></div><div class="u-body">' +
          '<span class="pill">' + esc(nice(u.date)) + ' · ' + esc(u.team) + '</span><h3>' + esc(u.title) + '</h3><div class="u-metas">' + meta(u) + '</div>' +
          (u.text ? '<p>' + esc(u.text) + '</p>' : '') + linkHtml(u) +
          (r.canEdit ? '<span class="u-edit"><button class="rm" type="button" data-ed="' + esc(u.id) + '">Edit</button><button class="rm" type="button" data-rm="' + esc(u.id) + '">Remove</button></span>' : '') + '</div></article>';
      }
      box.innerHTML = '<h2 class="u-h">Coming up</h2>' + (up.length ? up.map(art).join('') : '<p class="muted">Nothing coming up yet.</p>') +
        (past.length ? '<h2 class="u-h">Earlier</h2>' + past.map(art).join('') : '');
      $('uAddBtn').hidden = !r.canEdit;
      box.querySelectorAll('[data-ed]').forEach(function (b) {
        b.addEventListener('click', function () {
          var u = r.updates.filter(function (x) { return x.id === b.getAttribute('data-ed'); })[0]; if (!u) return;
          ['title', 'date', 'time', 'place', 'team', 'text', 'link', 'linkText'].forEach(function (k) { form[k].value = u[k] || (k === 'team' ? 'All staff' : ''); });
          editing = u.id; form.querySelector('button[type=submit]').textContent = 'Save changes';
          form.hidden = false; form.scrollIntoView({ block: 'center' }); form.title.focus();
        });
      });
      box.querySelectorAll('[data-rm]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!confirm('Remove this update for everyone?')) return;
          api({ action: 'remove', id: b.getAttribute('data-rm') }).then(draw).catch(function (e) { alert(e.message); });
        });
      });
      if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) { t.classList.add('flash'); t.scrollIntoView({ block: 'center' }); } }
    }
    api().then(draw).catch(function () { box.innerHTML = '<p class="muted">Updates couldn\'t load. Try reloading the page.</p>'; });
    function resetForm() { form.reset(); editing = ''; form.querySelector('button[type=submit]').textContent = 'Post update'; }
    $('uAddBtn').addEventListener('click', function () { if (editing) resetForm(); form.hidden = !form.hidden; if (!form.hidden) form.title.focus(); });
    if (location.hash === '#add') setTimeout(function () { if (!$('uAddBtn').hidden) { form.hidden = false; form.title.focus(); } }, 800);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('button[type=submit]'); btn.disabled = true;
      api({ action: editing ? 'edit' : 'add', id: editing, title: form.title.value, date: form.date.value, time: form.time.value, place: form.place.value, team: form.team.value,
            text: form.text.value, link: form.link.value, linkText: form.linkText.value })
        .then(function (r) { resetForm(); form.hidden = true; draw(r); })
        .catch(function (err) { alert(err.message); })
        .then(function () { btn.disabled = false; });
    });
  }

  function init() {
    var h = $('comingUp'); if (h) home(h);
    var p = $('allUpdates'); if (p) page(p);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
