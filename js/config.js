/* NEWCLASS — configuração do portal de login (backend: API própria + PostgreSQL).
 *
 * O navegador NUNCA fala direto com o PostgreSQL. Ele chama uma API HTTP sua
 * (Node, Python, Go…) que valida tudo no servidor e consulta o banco.
 * Contrato dos endpoints: veja README.md.
 *
 * DESENVOLVIMENTO LOCAL
 * - redirect.enabled=false: escolher perfil abre o login na mesma página (#aluno, #professor…).
 * - Para simular subdomínios sem DNS: aluno.localhost:8080.
 * - api.baseUrl vazio = "plataforma não configurada" (nada é simulado).
 */
window.NEWCLASS_CONFIG = {
  baseDomain: 'newclass.school',
  portalUrl: 'https://newclass.school/',
  redirect: { enabled: false, protocol: 'https' },

  api: {
    baseUrl: '', // ex.: https://api.newclass.school
    paths: {
      login: '/auth/login',
      forgot: '/auth/password/forgot',
      lookup: '/auth/activation/lookup',
      activate: '/auth/activation/complete',
      reset: '/auth/password/reset',
      logout: '/auth/logout',
    },
  },

  passwordMinLength: 10,
  afterLogin: { aluno: '', professor: '', instituicao: '', familia: '' },

  /* `portal` é só dica de interface enviada à API. Papel e permissão vêm do banco. */
  profiles: [
    { key: 'aluno', label: 'Aluno', subdomain: 'aluno', a: '#a77bf5', b: '#5ecfe4', sub: 'Acesse suas aulas, atividades e notas.',
      icon: '<path d="M4 5.5c2.5-1 5.5-1 8 .5 2.5-1.5 5.5-1.5 8-.5V18c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5Z"/><path d="M12 6v12.5"/>' },
    { key: 'professor', label: 'Professor', subdomain: 'professor', a: '#7f7cf0', b: '#4aa8ef', sub: 'Gerencie turmas, planos e avaliações.',
      icon: '<rect x="3" y="4" width="18" height="12" rx="2.5"/><path d="M8 20h8M12 16v4M7 9h6M7 12h4"/>' },
    { key: 'instituicao', label: 'Instituição', subdomain: 'instituicao', a: '#6f8df0', b: '#4cc4cf', sub: 'Acompanhe a gestão da sua escola.',
      icon: '<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/>' },
    { key: 'familia', label: 'Pais e responsáveis', subdomain: 'familia', a: '#c08af5', b: '#78c9ee', sub: 'Acompanhe a vida escolar de quem você cuida.',
      icon: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="10" r="2.3"/><path d="M3.5 20c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5M15 14.8c.7-.3 1.4-.4 2-.3 2.2.3 3.5 2 3.5 4.5"/>' },
  ],
};
