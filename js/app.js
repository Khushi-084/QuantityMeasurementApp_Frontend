// ─── App State ─────────────────────────────────────────────────────────────
var convCategory       = 'LENGTH';
var opsCategory        = 'LENGTH';
var currentOp          = 'compare';
var sessionConversions = 0;
var sessionOperations  = 0;
var activityLog        = [];
var _pendingPage       = null;

var PAGE_TITLES = {
  overview:   { h: 'Overview',        sub: 'Your measurement hub' },
  converter:  { h: 'Unit Converter',  sub: 'Convert between any units' },
  operations: { h: 'Qty Operations',  sub: 'Compare, add, subtract, divide' },
  records:    { h: 'Records',         sub: 'Your operation history' },
  profile:    { h: 'Profile',         sub: 'Your account details' },
};

// ─── Init ──────────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', function() {
  refreshNavbar();
  updateLoginHints();
  setConvCat('LENGTH');
  setOpsCat('LENGTH');
  setOp('compare');
  updateOverviewStats();
});

// ─── Login hints (shown when not logged in) ────────────────────────────────
function updateLoginHints() {
  var show = !isLoggedIn();
  var ch = document.getElementById('convLoginHint');
  var oh = document.getElementById('opsLoginHint');
  if (ch) ch.classList.toggle('hidden', !show);
  if (oh) oh.classList.toggle('hidden', !show);
}

// ─── Navigation ────────────────────────────────────────────────────────────
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(function(p) { p.classList.add('hidden'); });
  document.querySelectorAll('.nav-item').forEach(function(n) { n.classList.remove('active'); });

  var page = document.getElementById('page-' + pageId);
  if (page) page.classList.remove('hidden');

  var navItem = document.querySelector('.nav-item[data-page="' + pageId + '"]');
  if (navItem) navItem.classList.add('active');

  var t = PAGE_TITLES[pageId] || { h: pageId, sub: '' };
  document.getElementById('pageTitle').innerHTML = '<h1>' + t.h + '</h1><p>' + t.sub + '</p>';

  if (pageId === 'profile') refreshProfile();
}

function requireAuth(target) {
  if (isLoggedIn()) {
    if (target === 'records') { showPage('records'); loadRecords(); }
    else showPage(target);
  } else {
    _pendingPage = target;
    openAuthModal('login');
  }
}

// ─── Navbar ────────────────────────────────────────────────────────────────
function refreshNavbar() {
  var label = document.getElementById('sidebarAuthLabel');
  if (label) label.textContent = isLoggedIn() ? 'Log Out' : 'Log In';
  updateLoginHints();
}

function handleLogout() {
  if (isLoggedIn()) { logout(); showPage('overview'); }
  else openAuthModal('login');
}

function searchRecords() {
  var q = document.getElementById('searchInput').value.trim();
  if (!q) return;
  requireAuth('records');
}

// ─── Unit Converter ────────────────────────────────────────────────────────
function setConvCat(cat) {
  convCategory = cat;
  setPillActive('convCatPills', cat);
  populateUnitSelect('convUnit', cat, null);
  populateUnitSelect('convTarget', cat, UNITS[cat][1] ? UNITS[cat][1].name : null);
  hideEl('convResult'); hideEl('convError');
}

async function doConvert() {
  var val  = parseFloat(document.getElementById('convVal').value);
  var from = document.getElementById('convUnit').value;
  var to   = document.getElementById('convTarget').value;
  var btn  = document.getElementById('convBtn');

  hideEl('convResult'); hideEl('convError');

  if (isNaN(val)) { showErr('convError', 'Please enter a number.'); return; }
  if (from === to) { showErr('convError', 'Select two different units.'); return; }

  setBtnLoading(btn, true, 'Converting...');
  try {
    var resp = await apiConvert(val, from, convCategory, to);
    var d = resp.data;
    showResult('convResult',
      fmtNum(d.resultValue) + ' ' + (d.resultUnit || to),
      fmtNum(val) + ' ' + from + ' to ' + (d.resultUnit || to)
    );
    sessionConversions++;
    addActivity('Converted ' + fmtNum(val) + ' ' + from + ' to ' + fmtNum(d.resultValue) + ' ' + (d.resultUnit || to), convCategory);
    updateOverviewStats();
  } catch (e) {
    showErr('convError', e.message);
  } finally {
    setBtnLoading(btn, false, '<i class="fas fa-exchange-alt"></i> Convert');
  }
}

// ─── Quantity Operations ───────────────────────────────────────────────────
function setOpsCat(cat) {
  opsCategory = cat;
  setPillActive('opsCatPills', cat);
  populateUnitSelect('opsUnit1', cat, null);
  populateUnitSelect('opsUnit2', cat, null);
  hideEl('opsResult'); hideEl('opsError');
}

function setOp(op) {
  currentOp = op;
  document.querySelectorAll('.op-tab').forEach(function(t) {
    t.classList.toggle('active', t.dataset.op === op);
  });
  var syms = { compare: '=', add: '+', subtract: '-', divide: '/' };
  document.getElementById('opsSymbol').textContent = syms[op] || '=';
  hideEl('opsResult'); hideEl('opsError');
}

async function doOperation() {
  var v1  = parseFloat(document.getElementById('opsVal1').value);
  var u1  = document.getElementById('opsUnit1').value;
  var v2  = parseFloat(document.getElementById('opsVal2').value);
  var u2  = document.getElementById('opsUnit2').value;
  var btn = document.getElementById('opsBtn');

  hideEl('opsResult'); hideEl('opsError');

  if (isNaN(v1)) { showErr('opsError', 'Please enter Value 1.'); return; }
  if (isNaN(v2)) { showErr('opsError', 'Please enter Value 2.'); return; }
  if (currentOp === 'divide' && v2 === 0) { showErr('opsError', 'Cannot divide by zero.'); return; }

  setBtnLoading(btn, true, 'Calculating...');
  try {
    var resp;
    if      (currentOp === 'compare')  resp = await apiCompare(v1, u1, v2, u2, opsCategory);
    else if (currentOp === 'add')      resp = await apiAdd(v1, u1, v2, u2, opsCategory);
    else if (currentOp === 'subtract') resp = await apiSubtract(v1, u1, v2, u2, opsCategory);
    else if (currentOp === 'divide')   resp = await apiDivide(v1, u1, v2, u2, opsCategory);

    var d = resp.data;
    var label = '', meta = '';

    if (currentOp === 'compare') {
      label = d.resultValue === 1 ? 'EQUAL' : 'NOT EQUAL';
      meta  = fmtNum(v1) + ' ' + u1 + '  vs  ' + fmtNum(v2) + ' ' + u2;
    } else if (currentOp === 'divide') {
      label = fmtNum(d.resultValue) + ' (dimensionless ratio)';
      meta  = fmtNum(v1) + ' ' + u1 + ' / ' + fmtNum(v2) + ' ' + u2;
    } else {
      var sign = currentOp === 'add' ? '+' : '-';
      label = fmtNum(d.resultValue) + ' ' + (d.resultUnit || u1);
      meta  = fmtNum(v1) + ' ' + u1 + ' ' + sign + ' ' + fmtNum(v2) + ' ' + u2;
    }

    showResult('opsResult', label, meta);
    sessionOperations++;
    addActivity(
      currentOp.charAt(0).toUpperCase() + currentOp.slice(1) + ': ' + meta,
      opsCategory
    );
    updateOverviewStats();
  } catch (e) {
    showErr('opsError', e.message);
  } finally {
    setBtnLoading(btn, false, '<i class="fas fa-calculator"></i> Calculate');
  }
}

// ─── Overview stats ────────────────────────────────────────────────────────
function updateOverviewStats() {
  document.getElementById('statConversions').textContent = sessionConversions;
  document.getElementById('statOperations').textContent  = sessionOperations;
  document.getElementById('statRecords').textContent     = isLoggedIn() ? allHistoryRecords.length : 0;
}

function addActivity(text, cat) {
  activityLog.unshift({ text: text, cat: cat, time: new Date() });
  if (activityLog.length > 6) activityLog.pop();
  renderActivity();
}

function renderActivity() {
  var el = document.getElementById('activityList');
  if (!activityLog.length) {
    el.innerHTML = '<div class="no-activity">No activity yet. Start converting!</div>';
    return;
  }
  el.innerHTML = activityLog.map(function(a) {
    return '<div class="activity-item">' +
      '<div class="activity-dot"></div>' +
      '<div><div class="activity-text">' + escHtml(a.text) + '</div>' +
      '<div class="activity-time">' + a.cat + ' - ' + a.time.toLocaleTimeString() + '</div></div>' +
      '</div>';
  }).join('');
}

// ─── Profile ───────────────────────────────────────────────────────────────
function refreshProfile() {
  var name  = getUsername() || 'Guest';
  var email = localStorage.getItem('qm_email') || '';
  var init  = name.charAt(0).toUpperCase();

  document.getElementById('profileAvatarBig').textContent = init;
  document.getElementById('profileName').textContent      = name;
  document.getElementById('profileEmail').textContent     = email;
  document.getElementById('profileRole').textContent      = isLoggedIn() ? 'Registered User' : '';

  var btn   = document.getElementById('profileAuthBtn');
  var stats = document.getElementById('profileStats');

  if (isLoggedIn()) {
    btn.textContent = 'Logout';
    btn.parentElement.onclick = function() { logout(); refreshProfile(); };
    stats.classList.remove('hidden');
    document.getElementById('psTotal').textContent       = allHistoryRecords.length;
    document.getElementById('psConversions').textContent = allHistoryRecords.filter(function(r) { return r.operationType === 'CONVERT'; }).length;
    document.getElementById('psErrors').textContent      = allHistoryRecords.filter(function(r) { return r.hasError; }).length;
  } else {
    btn.textContent = 'Login / Sign Up';
    btn.parentElement.onclick = function() { requireAuth('profile-login'); };
    stats.classList.add('hidden');
  }
}

// ─── Helpers ───────────────────────────────────────────────────────────────
function setPillActive(containerId, value) {
  var el = document.getElementById(containerId);
  if (!el) return;
  el.querySelectorAll('.pill').forEach(function(p) {
    p.classList.toggle('active', p.dataset.cat === value);
  });
}

function showResult(id, label, meta) {
  var el = document.getElementById(id);
  if (!el) return;
  el.innerHTML =
    '<div class="res-label">Result</div>' +
    '<div class="res-value">' + escHtml(label) + '</div>' +
    '<div class="res-meta">' + escHtml(meta) + '</div>';
  el.classList.remove('hidden');
}

function showErr(id, msg) {
  var el = document.getElementById(id);
  if (!el) return;
  el.innerHTML = '<i class="fas fa-exclamation-circle"></i> ' + escHtml(msg);
  el.classList.remove('hidden');
}

function hideEl(id) {
  var el = document.getElementById(id);
  if (el) el.classList.add('hidden');
}

function fmtNum(n) {
  if (n == null) return '-';
  return parseFloat(Number(n).toFixed(8)).toString();
}

function escHtml(str) {
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

function setBtnLoading(btn, loading, html) {
  if (!btn) return;
  btn.disabled = loading;
  if (!loading) btn.innerHTML = html;
  else btn.textContent = html;
}
