(function () {
  var tabs = Array.from(document.querySelectorAll('.contact-tabs [role="tab"]'));
  var collator = new Intl.Collator('en-AU', { sensitivity: 'base', numeric: true });
  var query = document.getElementById('directoryQuery');
  var department = document.getElementById('directoryDepartment');
  var sort = document.getElementById('directorySort');
  var status = document.getElementById('directoryStatus');
  var results = document.getElementById('directoryResults');
  var employees = [];
  var loadStarted = false;

  function selectTab(tab) {
    tabs.forEach(function (item) {
      var selected = item === tab;
      item.setAttribute('aria-selected', selected);
      item.tabIndex = selected ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
    });
    if (tab === tabs[0]) loadDirectory();
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () {
      history.replaceState(null, '', tab === tabs[1] ? '#trades' : '#employees');
      selectTab(tab);
    });
    tab.addEventListener('keydown', function (event) {
      var next;
      if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else return;
      event.preventDefault();
      tabs[next].click();
      tabs[next].focus();
    });
  });
  function readTab() { selectTab(location.hash === '#trades' ? tabs[1] : tabs[0]); }
  window.addEventListener('hashchange', readTab);

  function loadDirectory() {
    if (loadStarted) return;
    loadStarted = true;
    fetch('/api/dash/employeeDirectory', { method: 'POST', credentials: 'same-origin' })
      .then(function (response) {
        if (!response.ok || response.redirected) throw new Error('Directory unavailable');
        return response.json();
      })
      .then(function (body) {
        employees = body.employees;
        Array.from(new Set(employees.map(function (person) { return person.department; })))
          .sort(collator.compare).forEach(function (name) {
            department.add(new Option(name, name));
          });
        document.getElementById('directoryControls').hidden = false;
        render();
      })
      .catch(function () { status.textContent = 'The directory couldn’t load. Open the company phone listing above.'; });
  }

  function searchText(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function render() {
    var words = searchText(query.value).trim().split(/\s+/).filter(Boolean);
    var selected = employees.filter(function (person) {
      if (department.value && person.department !== department.value) return false;
      var fields = [person.name, person.department, person.role, person.email, person.extension,
        person.phone, (person.phone || '').replace(/\D/g, '')].map(searchText).join(' ');
      return words.every(function (word) { return fields.includes(word); });
    }).sort(function (a, b) {
      var byName = collator.compare(a.name, b.name);
      if (sort.value === 'name-desc') return -byName;
      if (sort.value === 'department') return collator.compare(a.department, b.department) || byName;
      return byName;
    });
    var grouped = sort.value === 'department' && !department.value;
    status.textContent = selected.length
      ? selected.length + (selected.length === 1 ? ' employee' : ' employees')
      : 'No employees match your search.';
    results.replaceChildren();
    var group = '';
    var list;
    selected.forEach(function (person) {
      if (!list || (grouped && person.department !== group)) {
        group = person.department;
        if (grouped) results.append(element('h3', 'employee-group', group));
        list = element('ul', 'employee-list');
        results.append(list);
      }
      list.append(employeeRow(person, grouped));
    });
  }

  function element(tag, className, label) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (label) el.textContent = label;
    return el;
  }
  function employeeRow(person, grouped) {
    var row = element('li', 'employee');
    var profile = element('div', 'employee-person');
    var initials = person.name.split(/\s+/).slice(0, 2).map(function (word) { return word.charAt(0); }).join('').toUpperCase();
    var avatar = element('span', 'employee-initials', initials);
    avatar.setAttribute('aria-hidden', 'true');
    var identity = element('span');
    identity.append(element('b', '', person.name), element('span', 'employee-role', person.role));
    profile.append(avatar, identity);
    row.append(profile, element('span', grouped ? '' : 'employee-department', grouped ? '' : person.department));
    var contact = element('div', 'employee-contact');
    if (person.email) appendContact(contact, 'mailto:' + person.email, person.email);
    if (person.phone) appendContact(contact, 'tel:' + person.phone.replace(/\D/g, ''), person.phone);
    if (person.extension) contact.append(element('small', '', 'Ext. ' + person.extension));
    row.append(contact);
    return row;
  }
  function appendContact(parent, href, label) {
    var link = element('a', '', label);
    link.href = href;
    parent.append(link);
  }

  query.addEventListener('input', render);
  department.addEventListener('change', render);
  sort.addEventListener('change', render);
  readTab();
})();
