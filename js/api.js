// ─── API Client ────────────────────────────────────────────────────────────

async function apiFetch(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const headers = { 'Content-Type': 'application/json' };

  const token = localStorage.getItem('qm_token');
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(url, { ...options, headers });
  } catch (networkErr) {
    throw new Error(
      `Cannot reach backend at ${url}. ` +
      `Make sure the backend is running: cd QuantityMeasurementApi && dotnet run`
    );
  }

  let body = {};
  try { body = await response.json(); } catch { /* empty response */ }

  if (!response.ok) {
    // Try several places where the backend puts error messages
    const msg =
      body?.message ||
      body?.title   ||
      body?.errors  ||
      `Request failed with status ${response.status}`;
    throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
  }

  return body;
}

// ── PUBLIC OPERATIONS (no token) ─────────────────────────────────────────

async function apiCompare(val1, unit1, val2, unit2, category) {
  return apiFetch('/quantities/compare', {
    method: 'POST',
    body: JSON.stringify({
      thisQuantityDTO: { value: Number(val1), unitName: unit1, category },
      thatQuantityDTO: { value: Number(val2), unitName: unit2, category }
    })
  });
}

async function apiConvert(val, unit, category, targetUnit) {
  return apiFetch('/quantities/convert', {
    method: 'POST',
    body: JSON.stringify({
      thisQuantityDTO: { value: Number(val), unitName: unit, category },
      targetUnit: targetUnit
    })
  });
}

async function apiAdd(val1, unit1, val2, unit2, category) {
  return apiFetch('/quantities/add', {
    method: 'POST',
    body: JSON.stringify({
      thisQuantityDTO: { value: Number(val1), unitName: unit1, category },
      thatQuantityDTO: { value: Number(val2), unitName: unit2, category }
    })
  });
}

async function apiSubtract(val1, unit1, val2, unit2, category) {
  return apiFetch('/quantities/subtract', {
    method: 'POST',
    body: JSON.stringify({
      thisQuantityDTO: { value: Number(val1), unitName: unit1, category },
      thatQuantityDTO: { value: Number(val2), unitName: unit2, category }
    })
  });
}

async function apiDivide(val1, unit1, val2, unit2, category) {
  return apiFetch('/quantities/divide', {
    method: 'POST',
    body: JSON.stringify({
      thisQuantityDTO: { value: Number(val1), unitName: unit1, category },
      thatQuantityDTO: { value: Number(val2), unitName: unit2, category }
    })
  });
}

// ── AUTH ─────────────────────────────────────────────────────────────────

async function apiLogin(email, password) {
  return apiFetch('/users/login', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim(), password })
  });
}

async function apiSignup(username, email, password) {
  return apiFetch('/users/signup', {
    method: 'POST',
    body: JSON.stringify({ username: username.trim(), email: email.trim(), password })
  });
}

// ── PROTECTED HISTORY (JWT required) ─────────────────────────────────────

async function apiGetAllHistory() {
  return apiFetch('/quantities/history/all');
}

async function apiGetHistoryByOperation(opType) {
  return apiFetch(`/quantities/history/operation/${opType}`);
}

async function apiGetHistoryByCategory(category) {
  return apiFetch(`/quantities/history/category/${category}`);
}

async function apiGetErrorHistory() {
  return apiFetch('/quantities/history/errors');
}
