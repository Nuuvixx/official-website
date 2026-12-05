/** Canonical origin. Production serves www.nuuvixx.com (the apex redirects there), so that is the default. */
export const siteOrigin = new URL((process.env.NEXT_PUBLIC_SITE_URL || "https://www.nuuvixx.com").trim()).origin;
