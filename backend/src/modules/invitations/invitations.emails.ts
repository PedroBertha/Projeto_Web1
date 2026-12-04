import type { MailMessage } from '../../mail/mailer.js'

const escapeHtml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

export function buildInvitationEmail(params: {
  to: string
  inviterName: string
  projectName: string
  inviteUrl: string
}): MailMessage {
  const inviter = escapeHtml(params.inviterName)
  const project = escapeHtml(params.projectName)
  const url = escapeHtml(params.inviteUrl)

  return {
    to: params.to,
    subject: `${params.inviterName} convidou você para "${params.projectName}" no Nexo`,
    text: [
      'Olá!',
      '',
      `${params.inviterName} convidou você para participar do projeto "${params.projectName}" no Nexo.`,
      '',
      'Para aceitar ou recusar, abra o link abaixo:',
      params.inviteUrl,
      '',
      'Se você ainda não tem conta, crie uma com este mesmo e-mail. O convite vale por 7 dias.',
      '',
      'Equipe Nexo',
    ].join('\n'),
    html: `<!doctype html>
<html lang="pt-BR">
  <head><meta charset="utf-8"><title>Convite para ${project}</title></head>
  <body style="margin:0;padding:24px;background:#f3f5f9;font-family:Arial,sans-serif;color:#141a26">
    <table role="presentation" width="100%" style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:8px;padding:32px">
      <tr><td>
        <p style="margin:0 0 24px;font-size:22px;font-weight:bold;color:#2d5be3">Nexo</p>
        <h1 style="font-size:20px;margin:0 0 16px">Você foi convidado para “${project}”</h1>
        <p style="margin:0 0 24px;line-height:1.5">${inviter} quer você no projeto <strong>${project}</strong>.</p>
        <p style="margin:0 0 24px"><a href="${url}" style="display:inline-block;background:#2d5be3;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:6px;font-weight:bold">Ver convite</a></p>
        <p style="margin:0 0 8px;font-size:13px;color:#5b6577">Se o botão não funcionar, copie este endereço no navegador:</p>
        <p style="margin:0 0 24px;font-size:13px;word-break:break-all"><a href="${url}" style="color:#2d5be3">${url}</a></p>
        <p style="margin:0;font-size:13px;color:#5b6577">Não tem conta? Crie uma com este mesmo e-mail. O convite vale por 7 dias.</p>
      </td></tr>
    </table>
  </body>
</html>`,
  }
}
