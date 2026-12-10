import type { EventCategory } from "../events/catalog";

export const requiredDetails = ["category", "date", "group_size", "budget"] as const;
export type RequiredDetail = (typeof requiredDetails)[number];
export type Detail = RequiredDetail | "location" | "preferences";
export type SearchDetails = Partial<Record<Detail, string>> & { event_type?: "ticketed" | "service"; date_mode?: "on" | "by" };
export type CompleteDetails = SearchDetails & Record<"date" | "group_size", string>;

const categories: Record<EventCategory["id"], RegExp> = {
  birthday: /\bbirthdays?\b|জন্মদিন/u,
  wedding: /\b(?:weddings?|bridal|nikah)\b|বিয়ে|বিয়ে|বিবাহ/u,
  concert: /\b(?:concerts?|live music|gigs?)\b|কনসার্ট/u,
  corporate: /\b(?:corporate|conferences?|seminars?|team offsite)\b|কর্পোরেট/u,
  cultural: /\b(?:cultural|heritage|theat(?:er|re))\b|সাংস্কৃতিক/u,
  others: /\b(?:others?|workshops?|classes)\b|ওয়ার্কশপ|কর্মশালা|অন্যান্য/u,
};

const months = [
  ["january", "jan", "জানুয়ারি", "জানুয়ারি"], ["february", "feb", "ফেব্রুয়ারি", "ফেব্রুয়ারি"],
  ["march", "mar", "মার্চ"], ["april", "apr", "এপ্রিল"], ["may", "মে"], ["june", "jun", "জুন"],
  ["july", "jul", "জুলাই"], ["august", "aug", "আগস্ট"], ["september", "sept", "sep", "সেপ্টেম্বর"],
  ["october", "oct", "অক্টোবর"], ["november", "nov", "নভেম্বর"], ["december", "dec", "ডিসেম্বর"],
].map((aliases) => aliases.map((alias) => alias.normalize("NFKC")));
const monthNames = months.flat().join("|");
const dayNumber = String.raw`(\d{1,2})(?:st|nd|rd|th)?(?!\d)`;
const namedDay = new RegExp(String.raw`(?<!\d)${dayNumber}\s+(${monthNames})(?![\p{L}\p{M}])(?:[ ,]+(20\d{2})(?!\d))?`, "u");
const namedMonth = new RegExp(String.raw`(?<![\p{L}\p{M}])(${monthNames})\s+${dayNumber}(?:[ ,]+(20\d{2})(?!\d))?`, "u");

const places: [string, RegExp][] = [
  ["Dhaka", /\bdhaka(?:y|te)?\b|ঢাকা/u], ["Chattogram", /\b(?:chattogram|chittagong)\b|চট্টগ্রাম/u],
  ["Sylhet", /\bsylhet\b|সিলেট/u], ["Khulna", /\bkhulna\b|খুলনা/u], ["Rajshahi", /\brajshahi\b|রাজশাহী/u],
  ["Barishal", /\b(?:barishal|barisal)\b|বরিশাল/u], ["Rangpur", /\brangpur\b|রংপুর/u],
  ["Mymensingh", /\bmymensingh\b|ময়মনসিংহ|ময়মনসিংহ/u], ["Cumilla", /\b(?:cumilla|comilla)\b|কুমিল্লা/u],
  ["Cox's Bazar", /\bcox['’]?s bazar\b|কক্সবাজার/u], ["Gazipur", /\bgazipur\b|গাজীপুর/u],
  ["Narayanganj", /\bnarayanganj\b|নারায়ণগঞ্জ|নারায়ণগঞ্জ/u],
];

const amount = String.raw`(?<![\d.-])(\d[\d,]*(?:\.\d+)?)(?![\d.])`;
const unit = String.raw`\s*(k\b|thousand\b|lakhs?\b|lacs?\b|হাজার|লাখ|লক্ষ)`;
const budgetValue = amount + `(?:${unit})?`;
const budgetWithPrefix = new RegExp(String.raw`(?:৳|\b(?:bdt|tk)\.?\s*|\b(?:under|within|up to|max(?:imum)?|(?:budget|bugget)(?:\s+(?:is|of|to))?)\s*[:=]?\s*|বাজেট\s*[:=]?\s*)\s*(?:৳\s*|(?:bdt|tk)\s+)?${budgetValue}`, "u");
const budgetWithCurrency = new RegExp(String.raw`${budgetValue}\s*(?:৳|(?:bdt|tk|taka|budget|bugget)\b|টাকা)`, "u");
const approximateBudget = new RegExp(String.raw`\b(?:near|around|about|roughly)\s+${amount}${unit}`, "u");
const budgetReply = new RegExp(String.raw`^${budgetValue}$`, "u");
const deadline = /\b(?:by|until|no later than)\s+(?:the\s+)?(?:\d|today\b|tomorrow\b)|\btarikh?\s*(?:er\s*)?(?:modd?he|modde|vitor)\b|তারিখ(?:ের|\s+এর)?\s*মধ্যে/u;
const guestNumber = String.raw`(?<![\d.,-])(\d+(?:,\d{2,3})*)(?![\d,])`;
const guests = new RegExp(String.raw`${guestNumber}\s*(?:(?:people|guests?|tickets?|attendees?|persons?|jon(?:er)?|lok(?:er)?)\b|জন|লোক|টি\s*টিকিট)`, "u");

function isoDate(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() + 1 !== month || date.getUTCDate() !== day) return undefined;
  return date.toISOString().slice(0, 10);
}

function readDate(text: string, today: string) {
  const explicit = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (explicit) {
    const picked = isoDate(Number(explicit[1]), Number(explicit[2]), Number(explicit[3]));
    return picked && picked >= today ? picked : undefined;
  }
  const dayFirst = text.match(namedDay);
  const monthFirst = text.match(namedMonth);
  if (dayFirst || monthFirst) {
    const day = Number(dayFirst?.[1] ?? monthFirst?.[2]);
    const monthName = dayFirst?.[2] ?? monthFirst?.[1];
    const month = months.findIndex((aliases) => monthName !== undefined && aliases.includes(monthName)) + 1;
    const explicitYear = dayFirst?.[3] ?? monthFirst?.[3];
    const year = Number(explicitYear ?? today.slice(0, 4));
    const picked = isoDate(year, month, day);
    if (picked && picked >= today) return picked;
    if (picked && !explicitYear) return isoDate(year + 1, month, day);
    return undefined;
  }
  if (/\btomorrow\b|আগামীকাল/u.test(text)) {
    return new Date(Date.parse(`${today}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
  }
  if (/\btoday\b|আজ/u.test(text)) return today;

  const dayOnly = text.match(/(?<![\d.,-])(\d{1,2})\s*(?:tarik(?:h)?(?:er)?\b|তারিখ)/u)
    ?? text.match(/\b(?:by|until|no later than)\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?(?=$|[\s,.!?])/u);
  const day = Number(dayOnly?.[1]);
  if (day < 1 || day > 31 || !dayOnly) return undefined;
  const [year, month] = today.split("-").map(Number);
  for (let offset = 0; offset < 3; offset++) {
    const current = new Date(Date.UTC(year, month - 1 + offset, 1));
    const picked = isoDate(current.getUTCFullYear(), current.getUTCMonth() + 1, day);
    if (picked && picked >= today) return picked;
  }
  return undefined;
}

function readBudget(text: string, expected?: Detail) {
  const match = text.match(budgetWithPrefix) ?? text.match(budgetWithCurrency) ?? text.match(approximateBudget)
    ?? (expected === "budget" ? text.match(budgetReply) : null);
  if (!match) return undefined;
  const [whole, fraction = ""] = match[1].replaceAll(",", "").split(".");
  if (fraction.length > 2) return undefined;
  const factor = /^(?:l|ল)/u.test(match[2] ?? "") ? 100000 : match[2] ? 1000 : 1;
  const paisa = (Number(whole) * 100 + Number(fraction.padEnd(2, "0"))) * factor;
  return Number.isSafeInteger(paisa) && paisa <= 999999999999 ? (paisa / 100).toFixed(2) : undefined;
}

function readLocation(text: string, expected?: Detail) {
  if (/\b(?:anywhere|any district|any location|no location preference)\b|যেকোনো জায়গা|যেকোনো জায়গা/u.test(text)) return "";
  const phrase = text.match(/\b(?:in|near|around|location(?:\s+(?:to|is))?|district)\s*[:=]?\s+([\p{L}\p{M}].*)/u)?.[1];
  const area = phrase?.split(/[,;!?\d]|\b(?:on|for|under|with|budget|tomorrow|today|up to|by|until)\b/u)[0].trim();
  if (area && /^[\p{L}\p{M}][\p{L}\p{M} .’'-]{0,119}$/u.test(area) && !/^(?:the|a|an|two|three|total)\b/u.test(area)) {
    return places.find(([, pattern]) => area.search(pattern) === 0 && area.replace(pattern, "").length <= 2)?.[0] ?? area;
  }
  const knownPlace = places.find(([, pattern]) => pattern.test(text));
  if (knownPlace) return knownPlace[0];
  if (expected === "location" && /^[\p{L}\p{M}][\p{L}\p{M} .’'-]{0,119}$/u.test(text)) return text;
  return undefined;
}

export function parseRecommendationTurn(message: string, today: string, expected?: Detail): SearchDetails {
  const text = message.normalize("NFKC").replace(/[০-৯]/gu, (digit) => String(digit.charCodeAt(0) - 0x09e6)).trim().toLowerCase();
  const details: SearchDetails = {};
  const types = Object.entries(categories).filter(([, pattern]) => pattern.test(text));
  if (types.length === 1) details.category = types[0][0];

  const date = readDate(text, today);
  if (date) {
    details.date = date;
    details.date_mode = deadline.test(text) ? "by" : "on";
  }

  const count = text.match(guests)
    ?? text.match(/\b(?:group of|group size(?:\s+(?:of|to|is))?|party of)\s*[:=]?\s+(\d+(?:,\d{2,3})*)(?![\d,])/u)
    ?? (expected === "group_size" ? text.match(/^(?:for\s+)?(\d+(?:,\d{2,3})*)$/u) : null);
  if (count) {
    const number = Number(count[1].replaceAll(",", ""));
    if (number >= 1 && number <= 1000000) details.group_size = String(number);
  }

  const budget = readBudget(text, expected);
  if (budget !== undefined) details.budget = budget;

  const location = readLocation(text, Object.keys(details).length === 0 ? expected : undefined);
  if (location !== undefined) details.location = location;

  if (/\b(?:(?:party|community|convention) cent(?:er|re)s?|(?:birthday|wedding|party) venues?|packages?)\b|পার্টি সেন্টার|কমিউনিটি সেন্টার|কনভেনশন সেন্টার|প্যাকেজ/u.test(text)) {
    details.event_type = "service";
  } else if (/\b(?:tickets?|ticketed)\b|টিকিট/u.test(text)) {
    details.event_type = "ticketed";
  }

  const note = message.match(/(?:^|[\s,])(?:preferences?\s*[:=]|prefer\s+|ideally\s+)([\s\S]+)$/iu)?.[1]?.trim();
  const venuePreference = text.match(/\b(?:outdoor|indoor|wheelchair-accessible|family-friendly)\b|খোলা আকাশের নিচে/u)?.[0];
  if (expected === "preferences" && /^(?:no preferences?|none)$/u.test(text)) details.preferences = "";
  else if (note || venuePreference || expected === "preferences") details.preferences = (note ?? venuePreference ?? message).trim().slice(0, 400);
  return details;
}

export function missingDetail(details: SearchDetails) {
  const venueSearch = details.event_type === "service";
  return requiredDetails.find((field) => details[field] === undefined && !(venueSearch && (field === "category" || field === "budget")));
}

export function hasSearchDetails(details: SearchDetails): details is CompleteDetails {
  return missingDetail(details) === undefined;
}
