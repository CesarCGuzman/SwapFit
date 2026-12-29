/** Polite page reader: one request at a time, obeys robots.txt, and takes no for an answer. */
export type Page =
  | { kind: "page"; body: string; url: string }
  | { kind: "file"; bytes: Buffer; url: string }
  | { kind: "gone"; why: string }
  | { kind: "blocked"; why: string };

const AGENT = "source-checker/1.0";
const PAUSE_MS = 2000;
const last = new Map<string, number>();
const robots = new Map<string, string[]>();

async function get(url: string) {
  const host = new URL(url).host;
  const wait = (last.get(host) ?? 0) + PAUSE_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  try {
    return await fetch(url, { headers: { "user-agent": AGENT }, signal: AbortSignal.timeout(30_000) });
  } finally { last.set(host, Date.now()); }
}

/** The Allow and Disallow lines that apply to every robot. */
export function parseRobots(txt: string): string[] {
  const rules: string[] = [];
  let applies = false, inAgents = false;
  for (const raw of txt.split(/\r?\n/)) {
    const m = /^\s*([\w-]+)\s*:\s*([^#]*)/.exec(raw);
    if (!m) continue;
    const [key, value] = [m[1].toLowerCase(), m[2].trim()];
    if (key === "user-agent") {
      applies = (inAgents && applies) || value === "*";
      inAgents = true;
    } else {
      inAgents = false;
      if (applies && value && (key === "allow" || key === "disallow")) rules.push(`${key} ${value}`);
    }
  }
  return rules;
}
export function robotsAllow(rules: string[], path: string): boolean {
  let best = { length: -1, allow: true };
  for (const r of rules) {
    const [key, pattern] = [r.slice(0, r.indexOf(" ")), r.slice(r.indexOf(" ") + 1)];
    const re = new RegExp("^" + pattern.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replaceAll("*", ".*").replace(/\$(?!$)/g, "\\$"));
    if (re.test(path) && (pattern.length > best.length || (pattern.length === best.length && key === "allow"))) best = { length: pattern.length, allow: key === "allow" };
  }
  return best.allow;
}

export async function fetchPage(url: string): Promise<Page> {
  const u = new URL(url);
  try {
    if (!robots.has(u.origin)) {
      const r = await get(`${u.origin}/robots.txt`);
      robots.set(u.origin, r.ok ? parseRobots(await r.text()) : []);
    }
    if (!robotsAllow(robots.get(u.origin)!, u.pathname + u.search)) return { kind: "blocked", why: "the site asks robots not to read this page" };
    const r = await get(url);
    if (r.status === 404 || r.status === 410) return { kind: "gone", why: `HTTP ${r.status}` };
    if (!r.ok) return { kind: "blocked", why: `HTTP ${r.status}` };
    if (u.pathname !== "/" && new URL(r.url).pathname === "/") return { kind: "gone", why: "it now goes to the home page" };
    if (!/html|text/.test(r.headers.get("content-type") ?? "html")) return { kind: "file", bytes: Buffer.from(await r.arrayBuffer()), url: r.url };
    const body = await r.text();
    if (/<title>[^<]*(security checkpoint|just a moment|access denied|attention required)/i.test(body)) return { kind: "blocked", why: "the site showed a robot check" };
    return { kind: "page", body, url: r.url };
  } catch (e) {
    return { kind: "blocked", why: ((e as Error).cause as Error)?.message ?? (e as Error).message };
  }
}
