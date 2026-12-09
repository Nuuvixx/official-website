export const PRIMARY_EMAIL = "hello@nuuvixx.com";
export const FALLBACK_EMAIL = "nuuvixx@gmail.com";

const configuredEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim().toLowerCase();
export const CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL_VERIFIED === "true" && configuredEmail === PRIMARY_EMAIL
    ? PRIMARY_EMAIL
    : FALLBACK_EMAIL;
