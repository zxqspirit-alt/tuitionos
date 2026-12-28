export type FieldErrors = Record<string, string>;

const STATUS = {
  invalid: 400,
  no_session: 401,
  denied: 403,
  not_found: 404,
  conflict: 409,
  too_large: 413,
} as const;

/** An expected failure with a message that is safe to show to the user. */
export class AppError extends Error {
  readonly status: number;
  constructor(
    readonly code: keyof typeof STATUS,
    message: string,
    readonly fieldErrors: FieldErrors = {},
  ) {
    super(message);
    this.status = STATUS[code];
  }
}

export const notFound = (what: string) => new AppError("not_found", `${what} was not found.`);
export const conflict = (message: string) => new AppError("conflict", message);
export const invalid = (message: string, fields?: FieldErrors) =>
  new AppError("invalid", message, fields);
