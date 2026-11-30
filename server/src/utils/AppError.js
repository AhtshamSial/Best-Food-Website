// An error we throw on purpose, with the HTTP status it should produce
export class AppError extends Error {
  constructor(status, message, details) {
    super(message)
    this.status = status
    this.details = details
  }
}
