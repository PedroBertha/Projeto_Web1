export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    // Detalhes extras enviados no corpo, como os campos que falharam na
    // validação.
    public readonly details?: unknown,
  ) {
    super(message)
    this.name = 'AppError'
  }
}
