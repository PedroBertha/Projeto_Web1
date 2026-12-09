import type { z } from 'zod'

// Nome de cada campo como aparece para o usuário. Campos fora da lista usam o
// próprio nome da API.
const FIELD_LABELS: Record<string, string> = {
  afterColumnId: 'coluna anterior',
  afterTaskId: 'tarefa anterior',
  assigneeId: 'responsável',
  avatarUrl: 'foto',
  code: 'código',
  collaborators: 'colaboradores',
  columnId: 'coluna',
  currentPassword: 'senha atual',
  description: 'descrição',
  dueDate: 'prazo',
  email: 'e-mail',
  invitationId: 'convite',
  login: 'e-mail ou usuário',
  moveTo: 'coluna de destino',
  name: 'nome',
  newPassword: 'nova senha',
  password: 'senha',
  permissions: 'permissões',
  priority: 'prioridade',
  projectId: 'projeto',
  role: 'papel',
  startDate: 'data de início',
  status: 'status',
  taskId: 'tarefa',
  title: 'título',
  token: 'token',
  userId: 'usuário',
  username: 'nome de usuário',
}

export interface FieldError {
  // Caminho do campo no corpo, nos parâmetros ou na query (ex.: "email",
  // "collaborators.0"). Vazio quando o erro é do objeto inteiro.
  field: string
  message: string
}

type Issue = z.core.$ZodIssue

// O primeiro nível do caminho é body, params ou query (como o validateRequest
// monta a entrada). Ele não é mostrado ao usuário.
function fieldPath(issue: Issue): string {
  return issue.path.slice(1).map(String).join('.')
}

function fieldLabel(issue: Issue): string {
  const named = [...issue.path]
    .reverse()
    .find((part): part is string => typeof part === 'string')

  if (!named || issue.path.length <= 1) return ''

  return FIELD_LABELS[named] ?? named
}

function valueAt(input: unknown, path: PropertyKey[]): unknown {
  let current = input

  for (const key of path) {
    if (current === null || typeof current !== 'object') return undefined

    current = (current as Record<PropertyKey, unknown>)[key]
  }

  return current
}

function unit(origin: string, count: number): string {
  if (origin === 'string') return count === 1 ? 'caractere' : 'caracteres'

  if (origin === 'array' || origin === 'set')
    return count === 1 ? 'item' : 'itens'

  if (origin === 'file') return 'bytes'

  return ''
}

// Mensagem em português para um problema de validação. Nunca repete o valor
// recebido, que pode ser uma senha.
function describe(issue: Issue, input: unknown): string {
  const label = fieldLabel(issue)
  const sections: Record<string, string> = {
    body: 'O corpo da requisição',
    params: 'O endereço da requisição',
    query: 'A query da requisição',
  }
  const subject = label
    ? `O campo "${label}"`
    : (sections[String(issue.path[0])] ?? 'A requisição')

  switch (issue.code) {
    case 'invalid_type': {
      if (valueAt(input, issue.path) === undefined)
        return `${subject} é obrigatório.`

      const expected: Record<string, string> = {
        string: 'um texto',
        number: 'um número',
        int: 'um número inteiro',
        boolean: 'verdadeiro ou falso',
        array: 'uma lista',
        object: 'um objeto',
        date: 'uma data',
      }
      return `${subject} deve ser ${expected[issue.expected] ?? `do tipo ${issue.expected}`}.`
    }

    case 'too_small': {
      const min = Number(issue.minimum)

      if (issue.origin === 'string' && min <= 1)
        return `${subject} não pode ficar vazio.`

      if (issue.origin === 'array' && min <= 1)
        return `${subject} precisa de ao menos 1 item.`

      const what = unit(issue.origin, min)
      return what
        ? `${subject} deve ter ao menos ${min} ${what}.`
        : `${subject} deve ser no mínimo ${min}.`
    }

    case 'too_big': {
      const max = Number(issue.maximum)
      const what = unit(issue.origin, max)
      return what
        ? `${subject} deve ter no máximo ${max} ${what}.`
        : `${subject} deve ser no máximo ${max}.`
    }

    case 'invalid_format': {
      const formats: Record<string, string> = {
        email: 'um e-mail válido',
        url: 'um endereço (URL) válido',
        uuid: 'um identificador (UUID) válido',
        datetime: 'uma data e hora válidas',
        date: 'uma data válida (AAAA-MM-DD)',
      }
      const format = formats[issue.format]
      return format
        ? `${subject} deve ser ${format}.`
        : `${subject} está em um formato inválido.`
    }

    case 'invalid_value':
      return `${subject} deve ser um destes valores: ${issue.values
        .map((value) => String(value))
        .join(', ')}.`
    case 'unrecognized_keys':
      return `Campo não permitido: ${issue.keys.join(', ')}.`
    case 'not_multiple_of':
      return `${subject} deve ser múltiplo de ${String(issue.divisor)}.`
    case 'custom':
      // Mensagens escritas nos próprios schemas (refine).
      return issue.message
    default:
      return `${subject} é inválido.`
  }
}

export function describeValidationErrors(
  error: z.ZodError,
  input: unknown,
): { message: string; details: FieldError[] } {
  const details = error.issues.map((issue) => ({
    field: fieldPath(issue),
    message: describe(issue, input),
  }))

  // Um mesmo campo pode falhar em mais de uma regra; mostra cada mensagem uma
  // vez.
  const unique = [...new Set(details.map((detail) => detail.message))]

  return { message: unique.join(' '), details }
}
