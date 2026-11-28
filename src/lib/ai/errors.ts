import "server-only";

/** Error codes shared by every server-side AI service. */
export type AiServiceErrorCode =
  | "NOT_CONFIGURED"
  | "INVALID_AUDIO"
  | "RATE_LIMITED"
  | "UPSTREAM_ERROR";

export class AiServiceError extends Error {
  readonly code: AiServiceErrorCode;

  constructor(code: AiServiceErrorCode, message: string) {
    super(message);
    this.name = "AiServiceError";
    this.code = code;
  }
}
