type SentryTarget = {
  storeUrl: string;
  authHeader: string;
};

/**
 * Reads a Sentry DSN of the form https://publicKey@host/projectId.
 * Returns null when the DSN is missing or not valid.
 */
export function parseSentryDsn(dsn: string | null | undefined): SentryTarget | null {
  if (!dsn || dsn.trim().length === 0) {
    return null;
  }

  try {
    const url = new URL(dsn.trim());
    if (url.protocol !== "https:") {
      return null;
    }

    const publicKey = url.username;
    const projectId = url.pathname.replace(/^\/+/, "").split("/").pop() ?? "";

    if (!publicKey || !/^\d+$/.test(projectId)) {
      return null;
    }

    return {
      storeUrl: `${url.protocol}//${url.host}/api/${projectId}/store/`,
      authHeader: `Sentry sentry_version=7, sentry_key=${publicKey}, sentry_client=codexly/0.1.0`,
    };
  } catch {
    return null;
  }
}

function eventId(): string {
  return globalThis.crypto.randomUUID().replace(/-/g, "");
}

function safeTags(context: Record<string, string | undefined>): Record<string, string> {
  const tags: Record<string, string> = {};
  for (const [key, value] of Object.entries(context)) {
    if (typeof value === "string" && value.length > 0) {
      tags[key] = value.slice(0, 200);
    }
  }
  return tags;
}

/**
 * Sends one exception to Sentry when SENTRY_DSN is set. Never throws.
 * Without a DSN the error is dropped; the app keeps its normal behavior.
 */
export async function captureException(
  error: unknown,
  context: Record<string, string | undefined> = {},
): Promise<void> {
  const target = parseSentryDsn(process.env.SENTRY_DSN);
  if (!target) {
    return;
  }

  const message = error instanceof Error ? error.message : String(error);
  const name = error instanceof Error ? error.name : "Error";
  const stack = error instanceof Error ? error.stack : undefined;

  const payload = {
    event_id: eventId(),
    timestamp: new Date().toISOString(),
    platform: "javascript",
    level: "error",
    logger: "codexly",
    message: { formatted: message.slice(0, 1000) },
    exception: {
      values: [
        {
          type: name,
          value: message.slice(0, 1000),
          stacktrace: {
            frames: stack ? [{ filename: "codexly", function: stack.slice(0, 4000) }] : [],
          },
        },
      ],
    },
    tags: safeTags(context),
  };

  try {
    await fetch(target.storeUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Sentry-Auth": target.authHeader,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Monitoring must never break the request.
  }
}
