export interface HttpOptions {
  headers?: Record<string, string>;
  attempts?: number;
  timeoutMs?: number;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

export class HttpError extends Error {
  readonly status: number;
  constructor(url: string, status: number) {
    super(`${url} answered ${status}`);
    this.status = status;
  }
}

const maxDelay = 20_000;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Seconds the server asked us to wait, from Retry-After or GitHub's rate limit headers. */
export function requestedDelay(headers: Headers, now = Date.now()): number | null {
  const retryAfter = Number(headers.get("retry-after"));
  if (retryAfter > 0) return retryAfter * 1000;
  if (headers.get("x-ratelimit-remaining") === "0") {
    const reset = Number(headers.get("x-ratelimit-reset")) * 1000;
    if (reset > now) return reset - now;
  }
  return null;
}

/** GET JSON with a timeout and a bounded number of retries for transient failures. */
export async function getJson(url: string, options: HttpOptions = {}): Promise<unknown> {
  const { attempts = 3, timeoutMs = 15_000, sleep = wait } = options;
  const request = options.fetch ?? fetch;
  let failure: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    let delay = Math.min(1000 * 2 ** attempt, maxDelay);
    try {
      const response = await request(url, {
        headers: { accept: "application/json", "user-agent": "website-metadata-sync", ...options.headers },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (response.ok) return await response.json();
      failure = new HttpError(url, response.status);
      const limited = response.status === 429 || (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0");
      if (!limited && response.status < 500) break;
      const requested = requestedDelay(response.headers);
      // A long wait means the quota is used up. Keep the previous snapshot instead of blocking the job.
      if (requested !== null && requested > maxDelay) break;
      delay = requested ?? delay;
    } catch (error) {
      failure = error;
    }
    if (attempt < attempts - 1) await sleep(delay);
  }
  throw failure;
}
