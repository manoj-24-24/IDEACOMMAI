/**
 * Zod 4 removed `required_error` and `invalid_type_error`; a single `error`
 * parameter now covers both cases and accepts a function of the issue.
 *
 * This keeps the two distinct messages the API used to return: one for a
 * missing field and one for a field of the wrong type.
 */
export function missingOrWrongType(missing: string, wrongType: string) {
  return (issue: { input?: unknown }) => (issue.input === undefined ? missing : wrongType);
}
