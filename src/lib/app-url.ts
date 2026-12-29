// Public origin of the app. Vercel fills in the production domain by itself;
// set NEXT_PUBLIC_APP_URL to override it (custom domain, other hosts).
const vercelDomain = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;

export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  (vercelDomain ? `https://${vercelDomain}` : "http://localhost:3000");
