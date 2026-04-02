// ─── Auth Module ───────────────────────────────────────────────────────────

function getToken()    { return localStorage.getItem('qm_token'); }
function getUsername() { return localStorage.getItem('qm_username'); }
function isLoggedIn()  { return !!getToken(); }

function saveSession(token, username, email) {
  localStorage.setItem('qm_token',    token);
  localStorage.setItem('qm_username', username);
  localStorage.setItem('qm_email',    email);
}

function clearSession() {
  localStorage.removeItem('qm_token');
  localStorage.removeItem('qm_username');
  localStorage.removeItem('qm_email');
}

function logout() {
  clearSession();
  refreshNavbar();
  allHistoryRecords = [];
  updateOverviewStats();
}

// ─── Modal open/close ──────────────────────────────────────────────────────
function openAuthModal(defaultTab) {
  defaultTab = defaultTab || 'login';
  document.getElementById('authOverlay').classList.remove('hidden');
  switchTab(defaultTab);
  clearAuthErrors();
}

function closeAuthModal() {
  document.getElementById('authOverlay').classList.add('hidden');
  clearAuthErrors();
  _pendingPage = null;
}

function switchTab(tab) {
  document.getElementById('formLogin').classList.toggle('hidden',  tab !== 'login');
  document.getElementById('formSignup').classList.toggle('hidden', tab !== 'signup');
  document.getElementById('tabLogin').classList.toggle('active',   tab === 'login');
  document.getElementById('tabSignup').classList.toggle('active',  tab === 'signup');
  clearAuthErrors();
}

function clearAuthErrors() {
  ['loginErr','signupErr'].forEach(function(id) {
    var el = document.getElementById(id);
    if (el) { el.textContent = ''; el.classList.add('hidden'); }
  });
}

function showAuthErr(formId, msg) {
  var el = document.getElementById(formId + 'Err');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
}

function toggleEye(inputId, btn) {
  var inp = document.getElementById(inputId);
  if (!inp) return;
  inp.type = inp.type === 'password' ? 'text' : 'password';
  var icon = btn.querySelector('i');
  icon.className = inp.type === 'password' ? 'fas fa-eye' : 'fas fa-eye-slash';
}

// ─── Login ─────────────────────────────────────────────────────────────────
async function doLogin() {
  var email = document.getElementById('loginEmail').value.trim();
  var pw    = document.getElementById('loginPw').value;

  clearAuthErrors();

  if (!email || !pw) {
    showAuthErr('login', 'Please enter your email and password.');
    return;
  }

  var btn = document.querySelector('#formLogin .btn-pink.full');
  if (btn) { btn.disabled = true; btn.textContent = 'Logging in…'; }

  try {
    var resp = await apiLogin(email, pw);
    var data = resp.data;
    saveSession(data.token, data.username, data.email);
    closeAuthModal();
    refreshNavbar();
    updateOverviewStats();

    // Go to the page they were trying to reach
    if (_pendingPage === 'records') {
      showPage('records');
      loadRecords();
    } else if (_pendingPage === 'profile-login') {
      showPage('profile');
    } else {
      showPage('records');
      loadRecords();
    }
    _pendingPage = null;
  } catch (e) {
    showAuthErr('login', e.message || 'Login failed. Check your email and password.');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Login'; }
  }
}

// ─── Signup ────────────────────────────────────────────────────────────────
async function doSignup() {
  var username = document.getElementById('signupUser').value.trim();
  var email    = document.getElementById('signupEmail').value.trim();
  var pw       = document.getElementById('signupPw').value;

  clearAuthErrors();

  if (!username || !email || !pw) {
    showAuthErr('signup', 'All fields are required.'); return;
  }
  if (username.length < 3) {
    showAuthErr('signup', 'Username must be at least 3 characters.'); return;
  }
  if (pw.length < 8) {
    showAuthErr('signup', 'Password must be at least 8 characters.'); return;
  }
  if (!/[A-Z]/.test(pw)) {
    showAuthErr('signup', 'Password must include at least one uppercase letter.'); return;
  }
  if (!/[a-z]/.test(pw)) {
    showAuthErr('signup', 'Password must include at least one lowercase letter.'); return;
  }
  if (!/[0-9]/.test(pw)) {
    showAuthErr('signup', 'Password must include at least one digit.'); return;
  }
  if (!/[@$!%*?&]/.test(pw)) {
    showAuthErr('signup', 'Password must include a special character: @$!%*?&'); return;
  }

  var btn = document.querySelector('#formSignup .btn-pink.full');
  if (btn) { btn.disabled = true; btn.textContent = 'Creating account…'; }

  try {
    var resp = await apiSignup(username, email, pw);
    var data = resp.data;
    saveSession(data.token, data.username, data.email);
    closeAuthModal();
    refreshNavbar();
    updateOverviewStats();

    showPage('records');
    loadRecords();
    _pendingPage = null;
  } catch (e) {
    showAuthErr('signup', e.message || 'Signup failed. Please try again.');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account'; }
  }
}

// Close on overlay background click
document.addEventListener('click', function(e) {
  if (e.target.id === 'authOverlay') closeAuthModal();
});

// Enter key
document.addEventListener('keydown', function(e) {
  if (e.key !== 'Enter') return;
  var overlay = document.getElementById('authOverlay');
  if (!overlay || overlay.classList.contains('hidden')) return;
  var loginVisible = !document.getElementById('formLogin').classList.contains('hidden');
  if (loginVisible) doLogin(); else doSignup();
});
