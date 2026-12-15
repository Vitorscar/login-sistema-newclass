/* Ponte entre a interface e as Edge Functions existentes do Supabase.
 * NÃO simula autenticação: sem configuração, falha com NOT_CONFIGURED.
 * Autenticação e autorização continuam 100% no servidor. */
(function () {
  const C = window.NEWCLASS_CONFIG;

  function fail(code, status) {
    const e = new Error(code); e.code = code; e.status = status; return e;
  }

  async function signIn({ profile, identifier, password }) {
    const { url, anonKey, functions } = C.supabase;
    if (!url || !anonKey || !functions.signIn) throw fail('NOT_CONFIGURED');

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    let res;
    try {
      res = await fetch(`${url}/functions/v1/${functions.signIn}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: anonKey, Authorization: `Bearer ${anonKey}` },
        // Ajuste o corpo ao contrato da sua função. `portal` é só informativo.
        body: JSON.stringify({ identifier, password, portal: profile }),
        signal: ctrl.signal,
      });
    } catch (_) {
      throw fail('NETWORK');
    } finally { clearTimeout(timer); }

    const data = await res.json().catch(() => null);
    if (res.ok) return data; // sessão/token: trate conforme o fluxo atual do projeto
    if (res.status === 401 || res.status === 400) throw fail('INVALID_CREDENTIALS', res.status);
    if (res.status === 403) throw fail('FORBIDDEN', res.status);
    if (res.status === 429) throw fail('RATE_LIMIT', res.status);
    throw fail('SERVER', res.status);
  }

  window.NewclassAuth = { signIn };

})();
