/* NEWCLASS — configuração do portal de login.
 * Tudo que muda entre ambientes (domínios, Edge Functions) fica aqui.
 *
 * ESTRATÉGIA DE DESENVOLVIMENTO LOCAL
 * - redirect.enabled = false (padrão): escolher um perfil NÃO sai da página.
 *   A tela de login do perfil abre no próprio portal e a URL vira  #/aluno,
 *   #/professor, #/instituicao ou #/familia (dá para testar cada fluxo por link).
 * - Quando os subdomínios existirem: redirect.enabled = true.
 *   O portal passa a enviar para https://aluno.newclass.school etc.
 * - Em um subdomínio de perfil (aluno.newclass.school), o app detecta o perfil
 *   pelo hostname e abre direto na tela de login.
 * - Para simular subdomínios localmente sem DNS, use  aluno.localhost:8080
 *   (navegadores modernos resolvem *.localhost para 127.0.0.1).
 */
window.NEWCLASS_CONFIG = {
  baseDomain: 'newclass.school',
  portalUrl: 'https://newclass.school/',

  redirect: { enabled: false, protocol: 'https' },

  supabase: {
    url: '',      // ex.: https://xxxx.supabase.co
    anonKey: '',  // chave pública (anon). Nunca coloque service_role aqui.
    functions: {
      signIn: '',  // nome da Edge Function de login existente
    },
  },

  /* Fluxos já existentes (recuperação de senha / primeiro acesso).
   * Informe a URL de cada um; se vazio, a interface avisa que ainda não está ligado. */
  routes: { forgotPassword: '', firstAccess: '' },

  /* Para onde ir após login bem-sucedido, por perfil (opcional). */
  afterLogin: { aluno: '', professor: '', instituicao: '', familia: '' },

  /* Perfis. `portal` é só uma dica de interface enviada ao servidor:
   * quem decide papel e permissão é sempre o backend. */
  profiles: [
    { key: 'aluno', label: 'Aluno', subdomain: 'aluno', a: '#a77bf5', b: '#5ecfe4',
      idLabel: 'CIE', idPlaceholder: 'Digite seu CIE', idMode: 'text', sub: 'Acesse suas aulas, atividades e notas.',
      icon: '<path d="M4 5.5c2.5-1 5.5-1 8 .5 2.5-1.5 5.5-1.5 8-.5V18c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5Z"/><path d="M12 6v12.5"/>' },
    { key: 'professor', label: 'Professor', subdomain: 'professor', a: '#7f7cf0', b: '#4aa8ef',
      idLabel: 'CIE', idPlaceholder: 'Digite seu CIE', idMode: 'text', sub: 'Gerencie turmas, planos e avaliações.',
      icon: '<rect x="3" y="4" width="18" height="12" rx="2.5"/><path d="M8 20h8M12 16v4M7 9h6M7 12h4"/>' },
    { key: 'instituicao', label: 'Instituição', subdomain: 'instituicao', a: '#6f8df0', b: '#4cc4cf',
      idLabel: 'Identificador institucional', idPlaceholder: 'Digite o identificador da instituição', idMode: 'text', sub: 'Acompanhe a gestão da sua escola.',
      icon: '<path d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6"/>' },
    { key: 'familia', label: 'Pais e responsáveis', subdomain: 'familia', a: '#c08af5', b: '#78c9ee',
      idLabel: 'CIE do responsável', idPlaceholder: 'Digite seu CIE', idMode: 'text', sub: 'Acompanhe a vida escolar de quem você cuida.',
      icon: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="10" r="2.3"/><path d="M3.5 20c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5M15 14.8c.700-.300 1.4-.400 2-.300 2.2.300 3.5 2 3.5 4.5"/>' },
  ],
};
