/**
 * Addresses used by earlier versions of kaiwen.com.tr. GitHub Pages cannot send a 301, so each
 * becomes a small static page that points to its replacement. See docs/deployment.md.
 */
export const legacyRedirects: Record<string, string> = {
  "/projects": "/products/",
  "/proposal": "/contact/",
  "/en": "/",
  "/en/about": "/about/",
  "/en/contact": "/contact/",
  "/en/projects": "/products/",
  "/en/start-a-project": "/contact/",
  "/tr/projects": "/tr/products/",
  "/tr/start-a-project": "/tr/contact/",
  "/en/projects/campus-meal/privacy": "/privacy-policy.html",
  "/tr/projects/campus-meal/privacy": "/privacy-policy.html",
  "/en/projects/kallor/privacy": "/kallor-privacy-policy.html",
  "/tr/projects/kallor/privacy": "/kallor-privacy-policy.html",
};
