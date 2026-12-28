/** True when at least one link is a GitHub repository of a trusted owner. */
export function pointsToTrustedRepository(links: (string | null | undefined)[], owners: readonly string[]): boolean {
  return links.some((link) => {
    const owner = link?.match(/^(?:git\+)?(?:https:\/\/|ssh:\/\/git@|git:\/\/)github\.com\/([^/]+)\/[^/]+/i)?.[1];
    return owner !== undefined && owners.some((trusted) => trusted.toLowerCase() === owner.toLowerCase());
  });
}
