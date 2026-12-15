/* NEWCLASS — lógica do portal: seleção de perfil, navegação e formulário de login. */
(function () {
  'use strict';
  const C = window.NEWCLASS_CONFIG, Auth = window.NewclassAuth;
  const $ = (s) => document.querySelector(s);
  const stage = $('#stage');
  const panels = { intro: $('#panel-intro'), profiles: $('#panel-profiles'), login: $('#panel-login') };
  const ORDER = ['intro', 'profiles', 'login'];
  const desktop = window.matchMedia('(min-width:960px)');
  const el = {
    list: $('#profiles'), auth: $('#auth'), empty: $('#auth-empty'), form: $('#form'),
    badge: $('#auth-badge'), title: $('#login-title'), sub: $('#auth-sub'),
    idLabel: $('#identifier-label'), id: $('#identifier'), pw: $('#password'),
    toggle: $('#toggle-pw'), alert: $('#alert'), submit: $('#submit'),
  };
  const svg = (inner) => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
  const byKey = (k) => C.profiles.find((p) => p.key === k);
  const host = location.hostname.toLowerCase();
  const hostProfile = C.profiles.find((p) => host === `${p.subdomain}.${C.baseDomain}` || host.startsWith(`${p.subdomain}.localhost`));
  let current = null, busy = false;

  /* ---------- Navegação ---------- */
  function setView(v) {
    stage.dataset.view = v;
    const i = ORDER.indexOf(v);
    ORDER.forEach((k, n) => (panels[k].dataset.pos = n < i ? 'before' : n > i ? 'after' : 'active'));
  }

  function renderProfiles() {
    el.list.innerHTML = C.profiles.map((p) => `
      <button type="button" class="profile" data-key="${p.key}" aria-pressed="false" style="--pa:${p.a};--pb:${p.b}">
        <span class="profile__check">${svg('<path d="m5 12.500 4.500 4.500L19 7.500"/>')}</span>
        <span class="profile__ico">${svg(p.icon)}</span>
        <span class="profile__name">${p.name || p.label}</span>
      </button>`).join('');
  }

  function profileUrl(p) { return `${C.redirect.protocol}://${p.subdomain}.${C.baseDomain}/`; }

  function select(key, opts = {}) {
    const p = byKey(key); if (!p) return;
    // Com subdomínios configurados, o portal encaminha; caso contrário, abre o login aqui.
    if (C.redirect.enabled && !hostProfile && !opts.fromHash) { location.assign(profileUrl(p)); return; }
    current = p;
    stage.style.setProperty('--a', p.a); stage.style.setProperty('--b', p.b);
    document.documentElement.style.setProperty('--a', p.a); document.documentElement.style.setProperty('--b', p.b);
    el.list.querySelectorAll('.profile').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.key === key)));
    el.badge.innerHTML = svg(p.icon);
    el.title.textContent = `Entrar como ${p.label.toLowerCase()}`;
    el.sub.textContent = p.sub;
    el.idLabel.textContent = p.idLabel; el.id.placeholder = p.idPlaceholder; el.id.inputMode = p.idMode;
    resetForm();
    el.empty.hidden = true; el.auth.hidden = false;
    // reinicia a animação de entrada
    el.auth.style.animation = 'none'; void el.auth.offsetWidth; el.auth.style.animation = '';
    setView('login');
    if (!opts.fromHash && location.hash !== `#/${key}`) history.pushState(null, '', `#/${key}`);
    requestAnimationFrame(() => setTimeout(() => el.id.focus({ preventScroll: true }), desktop.matches ? 60 : 380));
  }

  function back() {
    if (hostProfile && C.portalUrl && !C.portalUrl.includes(host)) { location.assign(C.portalUrl); return; }
    const prev = current; current = null;
    el.list.querySelectorAll('.profile').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    el.auth.hidden = true; el.empty.hidden = false;
    document.documentElement.style.removeProperty('--a'); document.documentElement.style.removeProperty('--b');
    setView('profiles');
    if (location.hash) history.pushState(null, '', location.pathname + location.search);
    const btn = prev && el.list.querySelector(`[data-key="${prev.key}"]`);
    setTimeout(() => (btn || el.list.firstElementChild).focus({ preventScroll: true }), 300);
  }

  function fromHash() {
    const key = location.hash.replace(/^#\/?/, '');
    if (byKey(key)) select(key, { fromHash: true });
    else if (current) back();
  }

  /* ---------- Formulário ---------- */
  function resetForm() {
    el.form.reset(); clearAlert(); setBusy(false);
    ['identifier', 'password'].forEach((n) => fieldError(n, ''));
    setPw(false);
  }
  function fieldError(name, msg) {
    const f = document.querySelector(`[data-field="${name}"]`), e = $(`#${name}-err`), i = $(`#${name}`);
    f.dataset.invalid = String(!!msg); e.hidden = !msg; e.textContent = msg;
    i.setAttribute('aria-invalid', String(!!msg));
  }
  function showAlert(msg, type = 'error') { el.alert.dataset.type = type; el.alert.textContent = msg; el.alert.hidden = false; }
  function clearAlert() { el.alert.hidden = true; el.alert.textContent = ''; }
  function setBusy(on) {
    busy = on; el.submit.disabled = on; el.submit.setAttribute('aria-busy', String(on));
    el.submit.querySelector('.btn__label').textContent = on ? 'Entrando…' : 'Entrar';
  }
  function setPw(show) {
    el.pw.type = show ? 'text' : 'password';
    el.toggle.setAttribute('aria-pressed', String(show));
    el.toggle.setAttribute('aria-label', show ? 'Ocultar senha' : 'Mostrar senha');
  }
  function validate() {
    const id = el.id.value.trim(), pw = el.pw.value;
    const idMsg = !id ? `Preencha o campo "${el.idLabel.textContent}".` : '';
    const pwMsg = !pw ? 'Preencha o campo "Senha".' : '';
    fieldError('identifier', idMsg); fieldError('password', pwMsg);
    if (idMsg) { el.id.focus(); return false; }
    if (pwMsg) { el.pw.focus(); return false; }
    return true;
  }
  const ERRORS = {
    NOT_CONFIGURED: 'A conexão de login ainda não foi configurada neste ambiente. Preencha js/config.js.',
    INVALID_CREDENTIALS: 'Identificador ou senha incorretos. Confira os dados e tente de novo.',
    FORBIDDEN: 'Este acesso não está liberado para o perfil escolhido. Verifique se escolheu o perfil certo.',
    RATE_LIMIT: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.',
    NETWORK: 'Não foi possível conectar. Verifique sua internet e tente novamente.',
    SERVER: 'O serviço não respondeu como esperado. Tente novamente em instantes.',
  };

  async function submit(e) {
    e.preventDefault(); if (busy || !current) return;
    clearAlert(); if (!validate()) return;
    setBusy(true);
    try {
      const data = await Auth.signIn({ profile: current.key, identifier: el.id.value.trim(), password: el.pw.value });
      document.dispatchEvent(new CustomEvent('newclass:auth-success', { detail: { profile: current.key, data } }));
      const next = C.afterLogin[current.key];
      if (next) location.assign(next); else showAlert('Login concluído. Defina "afterLogin" em config.js para continuar.', 'info');
    } catch (err) {
      showAlert(ERRORS[err.code] || ERRORS.SERVER);
      if (err.code === 'INVALID_CREDENTIALS') { el.pw.value = ''; el.pw.focus(); }
    } finally { setBusy(false); }
  }

  function openFlow(name) {
    const url = C.routes[name];
    if (!url) { showAlert('Este fluxo já existe no NEWCLASS, mas ainda não foi ligado aqui. Informe a URL em config.js.', 'info'); return; }
    const u = new URL(url, location.href); u.searchParams.set('perfil', current.key); location.assign(u);
  }

  /* ---------- Eventos ---------- */
  renderProfiles();
  el.list.addEventListener('click', (e) => { const b = e.target.closest('.profile'); if (b) select(b.dataset.key); });
  $('#start').addEventListener('click', () => { setView('profiles'); setTimeout(() => el.list.firstElementChild.focus({ preventScroll: true }), 380); });
  document.querySelector('[data-back-intro]').addEventListener('click', () => setView('intro'));
  $('#back').addEventListener('click', back);
  el.toggle.addEventListener('click', () => setPw(el.pw.type === 'password'));
  el.form.addEventListener('submit', submit);
  el.id.addEventListener('input', () => fieldError('identifier', ''));
  el.pw.addEventListener('input', () => fieldError('password', ''));
  $('#forgot').addEventListener('click', () => openFlow('forgotPassword'));
  $('#first-access').addEventListener('click', () => openFlow('firstAccess'));
  window.addEventListener('hashchange', fromHash);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current && !busy) back(); });

  /* ---------- Início ---------- */
  setView('intro');
  const initial = hostProfile ? hostProfile.key : location.hash.replace(/^#\/?/, '');
  if (byKey(initial)) select(initial, { fromHash: true });
})();
      
