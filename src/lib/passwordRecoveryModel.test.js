import { describe, expect, it } from "vitest";
import { isEmailSendLimit, isRecoveryHash, passwordUpdateAttributes } from "./passwordRecoveryModel";

describe("password recovery", () => {
  it("distinguishes the email-sending cap from other failures", () => {
    expect(isEmailSendLimit({ code: "over_email_send_rate_limit" })).toBe(true);
    expect(isEmailSendLimit({ message: "Email rate limit exceeded" })).toBe(true);
    expect(isEmailSendLimit({ code: "invalid_credentials", message: "Invalid login credentials" })).toBe(false);
  });
  it("recognizes the recovery link, not a normal sign-in link", () => {
    expect(isRecoveryHash("#type=recovery&access_token=test")).toBe(true);
    expect(isRecoveryHash("#type=signup")).toBe(false);
    expect(isRecoveryHash("#mode=reset")).toBe(false);
  });
  it("never sends a current password during email recovery", () => {
    expect(passwordUpdateAttributes("NewPassword123!", true, "OldPassword123!")).toEqual({ password: "NewPassword123!" });
  });
  it("requires the current password for an ordinary signed-in change", () => {
    expect(() => passwordUpdateAttributes("NewPassword123!", false)).toThrow();
    expect(passwordUpdateAttributes("NewPassword123!", false, "OldPassword123!")).toEqual({ password: "NewPassword123!", current_password: "OldPassword123!" });
  });
});