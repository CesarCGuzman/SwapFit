/** Part titles, with short hyphenated words such as "2005-2014" kept on one line. */
export const keepTogether = (t: string) => t.split(/(\S+-\S+)/).map((w, n) => (n % 2 && w.length < 14 ? <span key={n} className="whitespace-nowrap">{w}</span> : w));
