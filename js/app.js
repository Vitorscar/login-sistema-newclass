/* NEWCLASS — portal: seleção de perfil + login, primeiro acesso, recuperação e redefinição de senha. */
(function () {
  'use strict';
  const C = window.NEWCLASS_CONFIG, Auth = window.NEWCLASS_AUTH, MIN = C.passwordMinLength;
  const $ = (s) => document.querySelector(s);
  const stage = $('#stage');
  const panels = { intro: $('#panel-intro'), profiles: $('#panel-profiles'), login: $('#panel-login') };
  const ORDER = ['intro', 'profiles', 'login'];
  const desktop = matchMedia('(min-width:960px)'), mouse = matchMedia('(hover:hover) and (pointer:fine)');
  const el = { list: $('#profiles'), auth: $('#auth'), empty: $('#auth-empty'), body: $('#auth-body'), badge: $('#auth-badge'),
    title: $('#login-title'), sub: $('#auth-sub'), alert: $('#alert'), back: $('#back') };
  const svg = (i) => `<svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg>`;
  const byKey = (k) => C.profiles.find((p) => p.key === k);
  const host = location.hostname.toLowerCase();
  const hostProfile = C.profiles.find((p) => host === `${p.subdomain}.${C.baseDomain}` || host.startsWith(`${p.subdomain}.localhost`));
  let current = null, mode = 'login', ctx = null, resetToken = null, busy = false;

  /* ---------- Helpers (mesmas regras do login.logic.js) ---------- */
  function formatCIE(v) {
    const x = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 9);
    if (x.length > 6) return x.slice(0, 3) + '-' + x.slice(3, 6) + '-' + x.slice(6);
    if (x.length > 3) return x.slice(0, 3) + '-' + x.slice(3);
    return x;
  }
  const val = (id) => $('#' + id).value.trim();
  const EYE = (id) => `<button type="button" class="pw__toggle" data-act="toggle" data-target="${id}" aria-label="Mostrar senha" aria-pressed="false">
    <svg class="i-show" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
    <svg class="i-hide" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 6a9.6 9.6 0 0 1 1.4-.1c6.4 0 10 6.5 10 6.5a17 17 0 0 1-3 3.8M6.5 7.7A16.6 16.6 0 0 0 2 12.4S5.6 18.9 12 18.9c1.5 0 2.8-.3 4-.9M9.9 10a3 3 0 0 0 4.1 4.1"/></svg></button>`;
  const NOCORR = 'autocorrect="off" spellcheck="false"';
  function fld(id, label, o = {}) {
    return `<div class="field" data-field="${id}"><label for="${id}">${label}</label>
      <div class="${o.pw ? 'pw' : ''}"><input id="${id}" type="${o.pw ? 'password' : 'text'}" class="${o.up ? 'upper' : ''}" ${o.fmt ? `data-fmt="${o.fmt}"` : ''} ${o.attrs || ''} aria-describedby="${id}-err">${o.pw ? EYE(id) : ''}</div>
      ${o.hint ? `<p class="hint-s">${o.hint}</p>` : ''}<p class="field__err" id="${id}-err" hidden></p></div>`;
  }
  const submitBtn = (t) => `<button type="submit" class="btn btn--grad"><span class="btn__label">${t}</span><span class="spinner" aria-hidden="true"></span></button>`;
  const SCHOOL = `placeholder="Ex.: SO-123" maxlength="10" autocomplete="organization" autocapitalize="characters" ${NOCORR} enterkeyhint="next"`;
  const CIE = `placeholder="000-000-AAA" maxlength="11" autocomplete="username" autocapitalize="characters" ${NOCORR} enterkeyhint="next"`;
  const PW = (ac, hint) => `autocomplete="${ac}" autocapitalize="none" ${NOCORR} enterkeyhint="${hint}"`;

  /* ---------- Telas do painel de autenticação ---------- */
  const SCREENS = {
    login: () => `<form data-form="login" novalidate>
        ${fld('school', 'Código da escola', { attrs: SCHOOL, up: 1, hint: 'Código exclusivo da sua escola.' })}
        ${fld('cie', 'CIE', { attrs: CIE, up: 1, fmt: 'cie', hint: 'Seu identificador permanente no NEWCLASS.' })}
        ${fld('password', 'Senha', { pw: 1, attrs: PW('current-password', 'go') })}
        <button type="button" class="link" data-act="forgot">Esqueci minha senha</button>
        ${submitBtn('Entrar')}
      </form>
      <footer class="auth__foot"><span>É seu primeiro acesso?</span>
        <button type="button" class="tab" data-act="first">Primeiro acesso ${svg('<path d="m9 5 7 7-7 7"/>')}</button></footer>`,
    lookup: () => `<form data-form="lookup" novalidate>
        ${fld('school', 'Código da escola', { attrs: SCHOOL, up: 1 })}
        ${fld('enroll', 'Matrícula', { attrs: `placeholder="Sua matrícula" maxlength="32" autocomplete="off" autocapitalize="characters" ${NOCORR} enterkeyhint="go"`, up: 1, hint: 'A matrícula está no cartão ou no e-mail da escola.' })}
        ${submitBtn('Localizar meu CIE')}</form>`,
    confirm: () => `<form data-form="confirm" novalidate>
        ${fld('cie', 'CIE completo', { attrs: CIE, up: 1, fmt: 'cie' })}
        ${fld('fname', 'Seu nome completo', { attrs: 'maxlength="200" autocomplete="name"' })}
        ${fld('npw', `Criar senha (mín. ${MIN} caracteres)`, { pw: 1, attrs: PW('new-password', 'next') })}
        ${fld('npw2', 'Confirmar senha', { pw: 1, attrs: PW('new-password', 'go') })}
        ${submitBtn('Ativar minha conta')}</form>`,
    reset: () => `<form data-form="reset" novalidate>
        ${fld('npw', 'Nova senha', { pw: 1, attrs: PW('new-password', 'next') })}
        ${fld('npw2', 'Confirmar senha', { pw: 1, attrs: PW('new-password', 'go') })}
        ${submitBtn('Salvar nova senha')}</form>`,
  };
  const HEAD = {
    login: () => [`Entrar como ${current.label.toLowerCase()}`, current.sub],
    lookup: () => ['Primeiro acesso', 'Informe a escola e a matrícula para localizar seu CIE.'],
    confirm: () => ['Confirme seu CIE', `Encontramos sua matrícula em ${ctx.institution_name}. Seu CIE é ${ctx.masked_cie}. Digite-o completo, como está no seu cartão.`],
    reset: () => ['Defina uma nova senha', `Use uma senha forte com pelo menos ${MIN} caracteres.`],
  };
  const BUSY = { login: 'Conectando…', lookup: 'Consultando…', confirm: 'Ativando…', reset: 'Salvando…' };

  function setMode(m, o = {}) {
    mode = m;
    const [t, s] = HEAD[m]();
    el.title.textContent = t; el.sub.textContent = s; // textContent: dados do servidor nunca viram HTML
    el.body.innerHTML = SCREENS[m]();
    if (m === 'confirm') $('#fname').value = ctx.full_name || '';
    el.back.setAttribute('aria-label', m === 'login' || m === 'reset' ? 'Voltar para a seleção de perfil' : 'Voltar');
    o.alert ? showAlert(...o.alert) : clearAlert();
    el.auth.style.animation = 'none'; void el.auth.offsetWidth; el.auth.style.animation = '';
    setTimeout(() => { const i = el.body.querySelector('input'); (mouse.matches && i ? i : el.title).focus({ preventScroll: true }); }, desktop.matches ? 60 : 380);
  }

  /* ---------- Navegação ---------- */
  function setView(v) {
    stage.dataset.view = v;
    const i = ORDER.indexOf(v);
    ORDER.forEach((k, n) => (panels[k].dataset.pos = n < i ? 'before' : n > i ? 'after' : 'active'));
  }
  function renderProfiles() {
    el.list.innerHTML = C.profiles.map((p) => `<button type="button" class="profile" data-key="${p.key}" aria-pressed="false" style="--pa:${p.a};--pb:${p.b}">
      <span class="profile__check">${svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>')}</span><span class="profile__ico">${svg(p.icon)}</span><span class="profile__name">${p.label}</span></button>`).join('');
  }
  function select(key, o = {}) {
    const p = byKey(key); if (!p) return;
    if (C.redirect.enabled && !hostProfile && !o.fromHash) { location.assign(`${C.redirect.protocol}://${p.subdomain}.${C.baseDomain}/`); return; }
    current = p;
    const r = document.documentElement.style; r.setProperty('--a', p.a); r.setProperty('--b', p.b);
    el.list.querySelectorAll('.profile').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.key === key)));
    el.badge.innerHTML = svg(p.icon);
    el.empty.hidden = true; el.auth.hidden = false;
    setMode(o.mode || 'login', o);
    setView('login');
    if (!o.fromHash && !o.mode && location.hash !== `#${key}`) history.pushState(null, '', `#${key}`);
  }
  function leave() {
    if (hostProfile && C.portalUrl && !C.portalUrl.includes(host)) { location.assign(C.portalUrl); return; }
    const prev = current; current = null; ctx = null;
    el.list.querySelectorAll('.profile').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    el.auth.hidden = true; el.empty.hidden = false;
    document.documentElement.style.removeProperty('--a'); document.documentElement.style.removeProperty('--b');
    setView('profiles');
    if (location.hash) history.pushState(null, '', location.pathname + location.search);
    setTimeout(() => (prev && el.list.querySelector(`[data-key="${prev.key}"]`) || el.list.firstElementChild).focus({ preventScroll: true }), 300);
  }
  function back() {
    if (busy) return;
    if (mode === 'confirm') return setMode('lookup');
    if (mode === 'lookup') return setMode('login');
    leave();
  }

  /* ---------- Mensagens ---------- */
  const E = {
    not_configured: 'Plataforma não configurada. Contate o administrador da escola.',
    network: 'Não foi possível conectar. Verifique sua internet e tente novamente.',
    rate_limited: 'Muitas tentativas. Aguarde alguns minutos.',
    server: 'O serviço não respondeu como esperado. Tente novamente em instantes.',
  };
  const loginMsg = (c) => E[c] && c !== 'not_configured' ? E[c]
    : c === 'profile_not_provisioned' ? 'Conta criada, mas ainda não foi vinculada a um perfil NEWCLASS. Fale com a administração da escola.'
    : 'Escola, CIE ou senha inválidos.';
  const ACT = {
    invalid_activation: 'CIE, matrícula ou escola não conferem.',
    already_activated: 'Essa matrícula já foi ativada. Use a tela de login.',
    identity_unavailable: 'Essa matrícula já foi ativada. Use a tela de login.',
    institution_inactive: 'A escola está com acesso suspenso. Fale com a secretaria.',
  };
  function showAlert(msg, type = 'error') { el.alert.dataset.type = type; el.alert.textContent = msg; el.alert.hidden = false; }
  function clearAlert() { el.alert.hidden = true; el.alert.textContent = ''; }
  function fieldError(id, msg) {
    const f = document.querySelector(`[data-field="${id}"]`), e = $(`#${id}-err`); if (!f || !e) return;
    f.dataset.invalid = String(!!msg); e.hidden = !msg; e.textContent = msg; $('#' + id).setAttribute('aria-invalid', String(!!msg));
  }
  function check(rules) { // [[id, mensagem, falhou?]]
    clearAlert(); let first = null;
    rules.forEach(([id, msg, bad]) => { fieldError(id, bad ? msg : ''); if (bad && !first) first = id; });
    if (first) $('#' + first).focus();
    return !first;
  }
  async function run(form, fn) {
    const b = form.querySelector('[type=submit]'), l = b.querySelector('.btn__label'), t = l.textContent;
    busy = true; b.disabled = true; b.setAttribute('aria-busy', 'true'); l.textContent = BUSY[form.dataset.form];
    try { await fn(); } finally { busy = false; if (b.isConnected) { b.disabled = false; b.removeAttribute('aria-busy'); l.textContent = t; } }
  }

  /* ---------- Ações ---------- */
  const HANDLERS = {
    async login(f) {
      const school = val('school').toUpperCase(), cie = formatCIE(val('cie')), pw = $('#password').value;
      if (!check([['school', 'Informe o código da escola.', !school], ['cie', 'Informe seu CIE.', !cie], ['password', 'Informe sua senha.', !pw]])) return;
      if (!Auth.isConfigured()) return showAlert(E.not_configured);
      await run(f, async () => {
        try {
          const data = await Auth.signIn({ school_code: school, cie, password: pw, portal: current.key });
          document.dispatchEvent(new CustomEvent('newclass:auth-success', { detail: { profile: current.key, data } }));
          const next = C.afterLogin[current.key];
          next ? location.assign(next) : showAlert('Login concluído. Defina “afterLogin” na configuração para continuar.', 'ok');
        } catch (err) {
          console.error('Falha de autenticação:', err);
          showAlert(loginMsg(err.code));
          if (err.code === 'invalid_credentials') { $('#password').value = ''; $('#password').focus(); }
        }
      });
    },
    async lookup(f) {
      const school = val('school').toUpperCase(), mat = val('enroll').toUpperCase();
      if (!check([['school', 'Informe o código da escola.', !school], ['enroll', 'Informe sua matrícula.', !mat]])) return;
      if (!Auth.isConfigured()) return showAlert('Primeiro acesso disponível apenas com a plataforma conectada.');
      await run(f, async () => {
        try {
          const r = await Auth.activationLookup({ school_code: school, enrollment_code: mat });
          if (!r?.masked_cie) throw new Error('not_found');
          ctx = { school, mat, ...r }; setMode('confirm');
        } catch (err) {
          console.error(err);
          showAlert(err.code === 'rate_limited' ? E.rate_limited : err.code === 'network' ? E.network : 'Não encontramos essa matrícula nessa escola. Confira os dados ou procure a secretaria.');
        }
      });
    },
    async confirm(f) {
      const cie = formatCIE(val('cie')), name = val('fname'), pw = $('#npw').value, pw2 = $('#npw2').value;
      if (!check([['cie', 'Digite seu CIE completo.', !cie], ['fname', 'Informe seu nome completo.', name.length < 2],
        ['npw', `A senha deve ter pelo menos ${MIN} caracteres.`, pw.length < MIN], ['npw2', 'As senhas não conferem.', pw !== pw2]])) return;
      await run(f, async () => {
        try {
          await Auth.activationComplete({ school_code: ctx.school, enrollment_code: ctx.mat, cie, password: pw, full_name: name });
          ctx = null; setMode('login', { alert: ['Conta ativada! Faça login com sua senha.', 'ok'] });
        } catch (err) {
          console.error(err);
          showAlert(ACT[err.code] || (err.code === 'rate_limited' ? E.rate_limited : err.code === 'network' ? E.network : 'Não foi possível ativar agora. Tente novamente.'));
        }
      });
    },
    async reset(f) {
      const pw = $('#npw').value, pw2 = $('#npw2').value;
      if (!check([['npw', `A nova senha deve ter pelo menos ${MIN} caracteres.`, pw.length < MIN], ['npw2', 'As senhas não conferem.', pw !== pw2]])) return;
      if (!resetToken) return showAlert('Link de redefinição inválido. Solicite um novo link.');
      await run(f, async () => {
        try {
          await Auth.resetPassword({ token: resetToken, password: pw });
          resetToken = null; setMode('login', { alert: ['Senha atualizada. Entre com sua nova senha.', 'ok'] });
        } catch (err) {
          console.error(err);
          showAlert(err.code === 'network' ? E.network : 'Não foi possível atualizar a senha. Solicite um novo link.');
        }
      });
    },
  };

  async function forgot() {
    if (busy) return;
    if (!Auth.isConfigured()) return showAlert('Recuperação de senha indisponível. Contate a secretaria.', 'info');
    const school = val('school').toUpperCase(), cie = formatCIE(val('cie'));
    if (!school || !cie) {
      check([['school', 'Informe o código da escola.', !school], ['cie', 'Informe seu CIE.', !cie]]);
      return showAlert('Preencha código da escola e CIE para receber o link de redefinição.');
    }
    check([]);
    try {
      await Auth.requestPasswordResetByCie({ school_code: school, cie });
      showAlert('Se os dados estiverem corretos, você receberá instruções para redefinir a senha.', 'info'); // resposta sempre genérica
    } catch (err) { console.error(err); showAlert('Não foi possível solicitar a redefinição agora. Tente novamente.'); }
  }

  /* ---------- Eventos ---------- */
  renderProfiles();
  el.list.addEventListener('click', (e) => { const b = e.target.closest('.profile'); if (b) select(b.dataset.key); });
  $('#start').addEventListener('click', () => { setView('profiles'); setTimeout(() => el.list.firstElementChild.focus({ preventScroll: true }), 380); });
  document.querySelector('[data-back-intro]').addEventListener('click', () => setView('intro'));
  el.back.addEventListener('click', back);
  el.body.addEventListener('submit', (e) => { e.preventDefault(); if (!busy) HANDLERS[e.target.dataset.form](e.target); });
  el.body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'toggle') {
      const i = $('#' + b.dataset.target), show = i.type === 'password'; i.type = show ? 'text' : 'password';
      b.setAttribute('aria-pressed', String(show)); b.setAttribute('aria-label', show ? 'Ocultar senha' : 'Mostrar senha');
    } else if (b.dataset.act === 'forgot') forgot();
    else if (b.dataset.act === 'first') setMode('lookup');
  });
  el.body.addEventListener('input', (e) => {
    const t = e.target; if (t.dataset.fmt === 'cie') t.value = formatCIE(t.value);
    if (t.id) fieldError(t.id, '');
  });
  addEventListener('hashchange', () => { const k = location.hash.replace(/^#\/?/, ''); if (byKey(k)) { if (!current || current.key !== k) select(k, { fromHash: true }); } else if (current) leave(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) back(); });

  /* ---------- Início ---------- */
  setView('intro');
  const q = new URLSearchParams(location.search);
  if (q.get('reset')) { // link do e-mail: ?reset=TOKEN → token sai da URL e do histórico
    resetToken = q.get('reset'); history.replaceState(null, '', location.pathname + location.hash);
    select((hostProfile || C.profiles[0]).key, { fromHash: true, mode: 'reset' });
  } else {
    const k = hostProfile ? hostProfile.key : location.hash.replace(/^#\/?/, '');
    if (byKey(k)) select(k, { fromHash: true });
  }
})();
