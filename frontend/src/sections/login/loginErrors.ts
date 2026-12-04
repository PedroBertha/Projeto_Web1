// Mensagens para os códigos que o backend devolve em /login?erro=<código>
// depois do login com Google.
const GOOGLE_ERRORS: Record<string, string> = {
  google_cancelado: 'O login com Google foi cancelado.',
  google_sessao_expirada: 'O login com Google demorou demais. Tente de novo.',
  google_nao_configurado:
    'O login com Google ainda não está disponível neste servidor.',
  google_email_not_verified:
    'Sua conta Google não tem o e-mail confirmado. Use outra conta ou entre com e-mail e senha.',
  google_falhou: 'Não foi possível entrar com Google. Tente de novo.',
}

export function googleErrorMessage(code: string | null): string | null {
  if (!code) return null

  return (
    GOOGLE_ERRORS[code] ?? 'Não foi possível entrar com Google. Tente de novo.'
  )
}
