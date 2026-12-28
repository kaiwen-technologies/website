/**
 * Cloudflare Web Analytics stays off until PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN holds the
 * site token. The token is a public client identifier, not an account credential.
 */
export function readAnalyticsToken(value: string | undefined): string | null {
  const token = value?.trim();
  if (!token) return null;
  if (!/^[a-f0-9]{32}$/i.test(token)) {
    throw new Error("PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN must be the 32 character site token from Cloudflare Web Analytics.");
  }
  return token;
}

interface BuildSettings {
  PROD: boolean;
  BASE_URL: string;
  PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN?: string;
}
/** The token for this build. Always null in `pnpm dev` and on the preview address, so only the real site is counted. */
export function activeAnalyticsToken(env: BuildSettings): string | null {
  const token = readAnalyticsToken(env.PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN);
  return env.PROD && env.BASE_URL === "/" ? token : null;
}
