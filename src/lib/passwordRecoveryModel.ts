export function isRecoveryHash(hash: string): boolean {
  return new URLSearchParams(hash.replace(/^#/, "")).get("type") === "recovery";
}

export function isEmailSendLimit(error: { code?: string; message?: string }): boolean {
  return error.code === "over_email_send_rate_limit" || /email rate limit exceeded/i.test(error.message || "");
}

export function passwordUpdateAttributes(password: string, recovery: boolean, currentPassword?: string) {
  if (recovery) return { password };
  if (!currentPassword) throw new Error("Enter your current password, or request a password-reset email.");
  return { password, current_password: currentPassword };
}