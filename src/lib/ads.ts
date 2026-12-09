// Static export bakes these in at build time; an empty value keeps the slot out of the page.
export const adBlocks = {
  content: process.env.NEXT_PUBLIC_YAN_CONTENT_BLOCK,
  footer: process.env.NEXT_PUBLIC_YAN_FOOTER_BLOCK,
} as const;

export type AdPlacement = keyof typeof adBlocks;

export const adsEnabled = Object.values(adBlocks).some(Boolean);
