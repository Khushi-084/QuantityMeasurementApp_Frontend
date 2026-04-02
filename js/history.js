// ─── Records / History Module ──────────────────────────────────────────────
// Records are always user-scoped. The backend filters by the userId extracted
// from the JWT token, so only the currently logged-in user's own operations appear.

var allHistoryRecords = [];
var currentRecFilter  = 'all';

async function loadRecords() {
  if (!isLoggedIn()) { requireAuth('records'); return; }

  var loading = document.getElementById('recLoading');
  var noData  = document.getElementById('recNoData');
  var table   = document.getElementById('recTable');
  var statsEl = document.getElementById('recStats');

  loading.classList.remove('hidden');
  noData.classList.add('hidden');
  if (table) table.style.display = 'none';
  if (statsEl) statsEl.innerHTML = '';

  try {
    var resp          = await apiGetAllHistory();
    allHistoryRecords = resp.data || [];
    renderRecords(currentRecFilter);
    renderRecStats();
    updateOverviewStats();
    if (typeof refreshProfile === 'function') refreshProfile();
  } catch (e) {
    if (e.message && (e.message.includes('401') || e.message.toLowerCase().includes('unauthorized'))) {
      clearSession();
      refreshNavbar();
      showPage('overview');
      openAuthModal('login');
      return;
    }
    noData.classList.remove('hidden');
    noData.querySelector('p').textContent = 'Failed to load: ' + e.message;
  } finally {
    loading.classList.add('hidden');
  }
}

function filterRec(filter) {
  currentRecFilter = filter;
  document.querySelectorAll('#page-records .pill').forEach(function(p) {
    p.classList.toggle('active', p.dataset.filter === filter);
  });
  renderRecords(filter);
}

function renderRecords(filter) {
  var tbody  = document.getElementById('recBody');
  var noData = document.getElementById('recNoData');
  var table  = document.getElementById('recTable');

  var rows = allHistoryRecords.slice();
  if      (filter === 'errors') rows = rows.filter(function(r) { return r.hasError; });
  else if (filter !== 'all')    rows = rows.filter(function(r) { return r.operationType === filter; });

  tbody.innerHTML = '';

  if (!rows.length) {
    if (table) table.style.display = 'none';
    noData.classList.remove('hidden');

    var msg = filter === 'errors'
      ? 'No error records found.'
      : filter === 'all'
        ? 'No operations recorded yet. Perform operations while logged in to see your history here.'
        : 'No ' + filter + ' records found.';
    noData.querySelector('p').textContent = msg;
    return;
  }

  noData.classList.add('hidden');
  if (table) table.style.display = '';

  rows.forEach(function(r, i) {
    var op1  = r.operand1Value != null ? (fmtR(r.operand1Value) + ' ' + (r.operand1Unit || '')) : '—';
    var op2  = r.operand2Value != null ? (fmtR(r.operand2Value) + ' ' + (r.operand2Unit || '')) : '—';
    var res  = r.hasError
      ? '<span class="status-err"><i class="fas fa-times-circle"></i> ' + escR(r.errorMessage || 'Error') + '</span>'
      : fmtResultCell(r);
    var time = r.createdAt ? new Date(r.createdAt).toLocaleString() : '—';
    var num  = rows.length - i;

    var tr = document.createElement('tr');
    tr.innerHTML =
      '<td>' + num + '</td>' +
      '<td><span class="op-badge op-' + r.operationType + '">' + r.operationType + '</span></td>' +
      '<td>' + (r.measurementCategory || '—') + '</td>' +
      '<td>' + op1 + '</td>' +
      '<td>' + op2 + '</td>' +
      '<td>' + res + '</td>' +
      '<td>' + (r.hasError
        ? '<span class="status-err"><i class="fas fa-times-circle"></i> Error</span>'
        : '<span class="status-ok"><i class="fas fa-check-circle"></i> OK</span>') + '</td>' +
      '<td>' + time + '</td>';
    tbody.appendChild(tr);
  });
}

function renderRecStats() {
  var el = document.getElementById('recStats');
  if (!el) return;
  var total = allHistoryRecords.length;
  var errs  = allHistoryRecords.filter(function(r) { return r.hasError; }).length;
  var ok    = total - errs;
  var html  = '<span class="rstat">Total: <strong>' + total + '</strong></span>';
  html += '<span class="rstat">Successful: <strong>' + ok + '</strong></span>';
  if (errs) html += '<span class="rstat" style="color:#c62828">Errors: <strong>' + errs + '</strong></span>';
  ['COMPARE','CONVERT','ADD','SUBTRACT','DIVIDE'].forEach(function(op) {
    var c = allHistoryRecords.filter(function(r) { return r.operationType === op && !r.hasError; }).length;
    if (c) html += '<span class="rstat">' + op + ': <strong>' + c + '</strong></span>';
  });
  el.innerHTML = html;
}

function fmtResultCell(r) {
  if (r.operationType === 'COMPARE') {
    return r.resultValue === 1
      ? '<span class="status-ok"><i class="fas fa-equals"></i> EQUAL</span>'
      : '<span style="color:#c2185b"><i class="fas fa-not-equal"></i> NOT EQUAL</span>';
  }
  if (r.resultValue != null) {
    var u = r.resultUnit ? ' ' + r.resultUnit : '';
    return '<strong>' + fmtR(r.resultValue) + u + '</strong>';
  }
  return '—';
}

function fmtR(v) {
  if (v == null) return '—';
  return parseFloat(Number(v).toFixed(6)).toString();
}

function escR(str) {
  return String(str).replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
