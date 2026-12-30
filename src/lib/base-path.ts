/** Set only when the site lives under a folder, as on GitHub Pages. Next adds it to links itself, but not to images or fetches. */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const asset = (path: string) => `${base}${path}`;
