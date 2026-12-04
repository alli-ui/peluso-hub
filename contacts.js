// Company phone listing: everyone, grouped by team, with one search box.
// The list comes from the hub (/api/dash/employeeDirectory), loaded from the company phone listing sheet.
(function () {
  var ORDER = ['Leadership', 'Operations', 'Insurance', 'Preconstruction', 'Construction', 'Finance'];
  var people = [];
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tel(n) { return String(n).replace(/[^\d+]/g, ''); }
  function row(p) {
    return '<div class="pl-row"><div class="pl-who"><b>' + esc(p.name) + '</b><small>' + esc(p.role) + '</small></div>' +
      '<div class="pl-ext">' + (p.extension ? 'Ext. <b>' + esc(p.extension) + '</b>' : '') + '</div>' +
      '<div class="pl-phone">' + (p.phone ? '<a href="tel:' + tel(p.phone) + '">' + esc(p.phone) + '</a>' : '') + '</div>' +
      '<div class="pl-mail">' + (p.email ? '<a href="mailto:' + esc(p.email) + '">' + esc(p.email) + '</a>' : '') + '</div></div>';
  }
  function draw() {
    var q = $('plQuery').value.trim().toLowerCase();
    var list = people.filter(function (p) { return !q || [p.name, p.role, p.department, p.extension, p.email].join(' ').toLowerCase().indexOf(q) !== -1; });
    var groups = {};
    list.forEach(function (p) { (groups[p.department || 'Other'] = groups[p.department || 'Other'] || []).push(p); });
    var names = Object.keys(groups).sort(function (a, b) { var x = ORDER.indexOf(a), y = ORDER.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) || a.localeCompare(b); });
    $('plList').innerHTML = names.map(function (g) {
      return '<section class="pl-grp"><h2>' + esc(g) + '<span>' + groups[g].length + '</span></h2>' +
        groups[g].sort(function (a, b) { return a.name.localeCompare(b.name); }).map(row).join('') + '</section>';
    }).join('');
    $('plStatus').textContent = q ? (list.length ? list.length + ' found' : 'Nobody matches that. Try a first name or a job title.') : '';
  }
  fetch('/api/dash/employeeDirectory', { method: 'POST', credentials: 'same-origin' })
    .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
    .then(function (b) { people = b.employees || []; draw(); })
    .catch(function () { $('plStatus').innerHTML = 'The listing couldn\'t load. <a data-link="companyPhoneList" href="' + ((window.HUB_CONFIG || {}).links || {}).companyPhoneList + '" target="_blank" rel="noopener">Open the phone listing sheet</a>.'; });
  $('plQuery').addEventListener('input', draw);
})();
