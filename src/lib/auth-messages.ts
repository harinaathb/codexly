const AUTH_ERROR_MESSAGES: Record<string, string> = {
  "link-invalid": "That link is invalid or has expired. Request a new one below.",
  "callback-failed": "We could not finish signing you in. Try again.",
  "session-missing": "Your session has ended. Log in again.",
};

export function authErrorMessage(code: string | undefined): string | null {
  if (!code) {
    return null;
  }

  return AUTH_ERROR_MESSAGES[code] ?? null;
}

export function friendlyAuthError(message: string): string {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "Email or password is incorrect.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Verify your email before logging in. Check your inbox for the link.";
  }
  if (normalized.includes("user already registered")) {
    return "An account with this email already exists. Log in instead.";
  }
  if (normalized.includes("password should be") || normalized.includes("weak password")) {
    return "Use a stronger password with at least 8 characters, one letter, and one number.";
  }
  if (normalized.includes("rate limit") || normalized.includes("too many")) {
    return "Too many requests. Wait a moment, then try again.";
  }
  if (normalized.includes("auth session missing")) {
    return "Your reset link is invalid or has expired. Request a new one.";
  }

  return "Something went wrong. Try again.";
}
