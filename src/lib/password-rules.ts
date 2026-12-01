/** The only sign-up password rule: a minimum length. No uppercase, number or symbol requirements. */
export const MIN_PASSWORD_LENGTH = 6;

export function passwordProblem(password: string): string | null {
  return password.length < MIN_PASSWORD_LENGTH
    ? `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
    : null;
}
