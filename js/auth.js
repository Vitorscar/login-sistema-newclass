/* window.NEWCLASS_AUTH — mesma interface usada pelo login, agora sobre a API própria (PostgreSQL).
 * Sessão: recomendado cookie httpOnly + SameSite emitido pela API (`credentials: 'include'`),
 * com proteção CSRF no servidor. O front não guarda token nem senha.
 * Erros: a API responde { "error": "codigo" }; aqui viram Error.code. */
(function () {
  const C = window.NEWCLASS_CONFIG;
  const mk = (code, status) => { const e = new Error(code); e.code = code; e.status = status; return e; };
  const isConfigured = () => Boolean(C.api.baseUrl);

  async function call(key, body) {
    if (!isConfigured()) throw mk('not_configured');
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 15000);
    let res;
    try {
      res = await fetch(C.api.baseUrl.replace(/\/$/, '') + C.api.paths[key], {
        method: 'POST', credentials: 'include', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body || {}),
      });
    } catch (_) { throw mk('network'); } finally { clearTimeout(timer); }
    const data = await res.json().catch(() => null);
    if (res.ok) return data;
    throw mk(String(data?.error || (res.status === 429 ? 'rate_limited' : res.status === 401 ? 'invalid_credentials' : 'server')).toLowerCase(), res.status);
  }

  window.NEWCLASS_AUTH = {
    isConfigured,
    signIn: (p) => call('login', p),                    // {school_code, cie, password, portal}
    requestPasswordResetByCie: (p) => call('forgot', p), // {school_code, cie}
    activationLookup: (p) => call('lookup', p),          // {school_code, enrollment_code} → {masked_cie, institution_name, full_name}
    activationComplete: (p) => call('activate', p),      // {school_code, enrollment_code, cie, password, full_name}
    resetPassword: (p) => call('reset', p),              // {token, password}
    signOut: () => call('logout'),
  };
})();
