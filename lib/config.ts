/**
 * Public, per-install configuration. Set these in .env.local.
 *
 * NEXT_PUBLIC_DEFAULT_COUNTRY  Market you prospect in. Lebanon ships with the most
 *                              detailed local search rules (see lib/discovery/*).
 * NEXT_PUBLIC_SENDER_NAME      Your first name, used in generated outreach messages.
 * NEXT_PUBLIC_SENDER_LOCATION  Where you are based, used in generated outreach messages.
 */
export const DEFAULT_COUNTRY = process.env.NEXT_PUBLIC_DEFAULT_COUNTRY || "Lebanon";
export const SENDER_NAME = process.env.NEXT_PUBLIC_SENDER_NAME || "Sam";
export const SENDER_LOCATION = process.env.NEXT_PUBLIC_SENDER_LOCATION || DEFAULT_COUNTRY;
