// Erro no formato da API: { error: { code, message } }.
export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

const NETWORK_ERROR_MESSAGE =
  'Não foi possível falar com o servidor. Verifique sua conexão e tente de novo.'

// As chamadas usam caminhos relativos (/api/...): no desenvolvimento o Vite
// encaminha para a API e no deploy o mesmo domínio atende as duas camadas.
// FormData (envio de arquivos) segue como multipart; o resto vai como JSON.
export async function apiRequest<T>(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  let response: Response
  const isForm = init.body instanceof FormData

  try {
    response = await fetch(path, {
      method: init.method ?? 'GET',
      credentials: 'same-origin',
      headers:
        init.body === undefined || isForm
          ? undefined
          : { 'Content-Type': 'application/json' },
      body:
        init.body === undefined
          ? undefined
          : isForm
            ? (init.body as FormData)
            : JSON.stringify(init.body),
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', NETWORK_ERROR_MESSAGE)
  }

  if (response.status === 204) return undefined as T

  const data: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const error = (data as { error?: { code?: string; message?: string } })
      ?.error

    throw new ApiError(
      response.status,
      error?.code ?? 'UNKNOWN_ERROR',
      error?.message ?? 'Ocorreu um erro inesperado.',
    )
  }

  return data as T
}
