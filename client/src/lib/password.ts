/** Keep in sync with server/src/utils/password.ts */
export const PASSWORD_RULES = {
  minLength: 8,
  maxLength: 128,
  requireLetter: true,
  requireNumber: true,
} as const;

export function getPasswordIssues(password: string): string[] {
  const issues: string[] = [];

  if (password.length < PASSWORD_RULES.minLength) {
    issues.push(`At least ${PASSWORD_RULES.minLength} characters`);
  }
  if (password.length > PASSWORD_RULES.maxLength) {
    issues.push(`At most ${PASSWORD_RULES.maxLength} characters`);
  }
  if (PASSWORD_RULES.requireLetter && !/[A-Za-z]/.test(password)) {
    issues.push("At least one letter");
  }
  if (PASSWORD_RULES.requireNumber && !/[0-9]/.test(password)) {
    issues.push("At least one number");
  }

  return issues;
}

export function passwordStrengthLabel(password: string): "weak" | "ok" | "strong" | "empty" {
  if (!password) return "empty";
  const issues = getPasswordIssues(password);
  if (issues.length > 0) return "weak";
  if (password.length >= 12 && /[^A-Za-z0-9]/.test(password)) return "strong";
  return "ok";
}
