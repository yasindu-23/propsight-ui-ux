import type { Priority } from "./app-store";

/*
 * "Describe it and we'll fill in the form" (staging's Add with AI). Demo: plain text rules that run in the browser,
 * so nothing is sent anywhere. The person always checks the form before saving.
 */

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export type Filled = { text: string; amount: string; dates: string[]; priority: Priority | ""; email: string; phone: string; repeats: string };

/** `lean`: which way a date without a year points (money is usually in the past, tasks in the future). */
export function readNote(note: string, lean: "past" | "future"): Filled {
  let rest = ` ${note.trim()} `;
  /** Finds a pattern, removes it from the text and returns the match. */
  const take = (re: RegExp) => {
    const m = rest.match(re);
    if (m) rest = rest.replace(m[0], " ");
    return m;
  };
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const shift = (days: number) => iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));

  const email = take(/[\w.+-]+@[\w-]+\.[\w.-]*\w/)?.[0] ?? "";
  const money = take(/(?:for |of |is )?(?:a?u?\$)\s?(\d[\d,]*(?:\.\d+)?)\s?(k\b)?/i) ?? take(/\b(\d[\d,]*(?:\.\d+)?)\s?(k)?\s?(?:dollars|aud)\b/i);
  const amount = money ? String(parseFloat(money[1].replaceAll(",", "")) * (money[2] ? 1000 : 1)) : "";

  const found: { at: number; date: string }[] = [];
  /** Reads every date of one shape, remembering where it was, so "1 January to 31 December" stays in order. */
  const dates = (re: RegExp, read: (m: RegExpMatchArray) => string) => {
    for (const m of [...rest.matchAll(re)]) {
      const date = read(m);
      if (!date) continue;
      found.push({ at: m.index, date });
      rest = rest.replace(m[0], " ".repeat(m[0].length));
    }
  };
  const lead = "(?:\\b(?:by|on|due|before|from|to|until|for)\\s+)?";
  const dayMonth = (d: number, m: number, y?: number) => {
    if (d < 1 || d > 31 || m < 0 || m > 11) return "";
    const out = new Date(y ?? now.getFullYear(), m, d);
    if (y === undefined && lean === "past" && out > now) out.setFullYear(out.getFullYear() - 1);
    if (y === undefined && lean === "future" && out < now) out.setFullYear(out.getFullYear() + 1);
    return iso(out);
  };
  const year = (y?: string) => (y ? Number(y.length === 2 ? `20${y}` : y) : undefined);
  dates(new RegExp(`${lead}\\b(\\d{4}-\\d{2}-\\d{2})\\b`, "gi"), (m) => m[1]);
  dates(new RegExp(`${lead}\\b(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?\\b`, "gi"), (m) => dayMonth(Number(m[1]), Number(m[2]) - 1, year(m[3])));
  dates(new RegExp(`${lead}\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH}\\b(?:\\s+(\\d{4}))?`, "gi"), (m) => dayMonth(Number(m[1]), MONTHS.indexOf(m[2].toLowerCase()), year(m[3])));
  dates(new RegExp(`${lead}\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?`, "gi"), (m) => dayMonth(Number(m[2]), MONTHS.indexOf(m[1].toLowerCase()), year(m[3])));
  dates(new RegExp(`${lead}\\b(today|yesterday|tomorrow)\\b`, "gi"), (m) => shift({ today: 0, yesterday: -1, tomorrow: 1 }[m[1].toLowerCase()]!));
  dates(new RegExp(`${lead}\\bin (\\d+) (day|week|month)s?\\b`, "gi"), (m) => shift(Number(m[1]) * { day: 1, week: 7, month: 30 }[m[2].toLowerCase()]!));
  dates(new RegExp(`${lead}\\b(?:(next|last|this)\\s+)?(${DAYS.join("|")})\\b`, "gi"), (m) => {
    const back = m[1]?.toLowerCase() === "last" || (!m[1] && lean === "past");
    const ahead = (DAYS.indexOf(m[2].toLowerCase()) - now.getDay() + 7) % 7 || 7;
    return shift(back ? ahead - 7 || -7 : ahead);
  });

  const high = take(/,?\s*\b(?:it'?s |very )?(urgent(?:ly)?|asap|emergency|high priority)\b/i);
  const low = high ? null : take(/,?\s*\b(no rush|low priority|not urgent|whenever)\b/i);
  const repeat = take(/\b(?:every |each |per )?(weekly|fortnightly|monthly|quarterly|yearly|week|fortnight|month|quarter|year)\b/i)?.[1].toLowerCase() ?? "";
  const phone = take(/(?:\+?\d[\d\s()-]{7,}\d)/)?.[0].trim() ?? "";

  const text = rest
    .replace(/\s+/g, " ")
    .replace(/\s+([,.])/g, "$1")
    .replace(/([,.])[,.\s]*(?=[,.])/g, "")
    .replace(/^[\s,.]+|[\s,.]+$/g, "")
    .replace(/\s+(?:on|for|by|at|of|to|from|due|and|is|was)$/i, "");
  return {
    text: text.charAt(0).toUpperCase() + text.slice(1),
    amount,
    dates: found.sort((a, b) => a.at - b.at).map((f) => f.date),
    priority: high ? "High" : low ? "Low" : "",
    email,
    phone,
    repeats: { week: "Weekly", fortnight: "Fortnightly", month: "Monthly", quarter: "Quarterly", year: "Yearly" }[repeat.replace(/ly$/, "")] ?? "",
  };
}

/** The first list entry whose keywords appear in the text. */
export function pickKind(text: string, words: Record<string, RegExp>, fallback: string) {
  return Object.entries(words).find(([, re]) => re.test(text))?.[0] ?? fallback;
}

export const tradeWords: Record<string, RegExp> = {
  Plumber: /tap|leak|pipe|toilet|drain|hot water|shower|plumb|sink/i,
  Electrician: /electric|light|power|switch|wiring|oven|smoke alarm/i,
  Painter: /paint/i,
  Gardener: /garden|lawn|tree|hedge|mow/i,
  Handyman: /fence|door|gutter|roof|lock|window|handle|hinge|tile/i,
};
