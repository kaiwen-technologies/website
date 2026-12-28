/**
 * Accounts whose repositories and packages may appear on the site. The sync rejects a
 * registry entry that does not point back to one of them.
 */
export const trustedGitHubOwners = ["kaiwen-technologies", "ImtheKaiwen"] as const;
export const trustedNpmMaintainers = ["imthekaiwen"] as const;
export const trustedHubOwners = ["kaiwen-technologies"] as const;

/** Snapshot entries older than this are labelled as possibly out of date. */
export const staleAfterDays = 14;
