import { isSingleCrime } from "./crime";

// Sorts main news by topic, from headline words alone. The reader's order, best
// first, is TOPIC_POINTS. For scale: a second paper adds about 2.5 points and a
// third about 2, so a one-paper policy story beats an accident or an oddity in
// two papers, but not one in all three.
export const TOPIC_POINTS = {
  government: 3.5,
  economy: 3,
  world: 2.4,
  politics: 1.1,
  other: 0,
  disaster: -1.25,
  // Keeps a case in two papers below everything, and one in all three above the odds and ends.
  crime: -4.75,
};
export type NewsTopic = keyof typeof TOPIC_POINTS;

const words = (list: string[], flags = "i") => new RegExp(list.join("|"), flags);

/** Daily notices that borrow big words: "Petrol prices today". */
const NOTICE = /\bprices? today\b|\bcheck (fuel|details|dates|timings)\b|open or closed/i;

// Case matters here: "Centre" is the government, "centre" is a place.
const INSTITUTIONS = words(
  [
    "\\bLok Sabha\\b(?! (seats?|polls?|elections?))", "\\bRajya Sabha\\b", "\\bCentre\\b(?! for)", "\\bUnion (Cabinet|[Gg]overnment|[Bb]udget)\\b",
    "\\bSupreme Court\\b", "\\bSC\\b", "\\bCJI\\b", "\\b[Cc]ollegium\\b", "\\bHigh Court\\b", "\\bHC\\b", "\\bUCC\\b",
    "\\b(House|Parliamentary|parliamentary) panel\\b", "\\bStanding Committee\\b", "\\bCAG\\b", "\\bElection Commission\\b", "\\bEC\\b", "\\bPM to\\b", "\\b[Cc]hief [Ss]ecretaries\\b", "\\bBudget\\b",
    "\\b(introduces|moves|passes|clears) (private |[A-Z][a-z]+ )*[Bb]ills?\\b", "\\bAct\\b(?! of)",
  ],
  "",
);
const GOVERNMENT = words([
  "\\bgovernments?\\b", "\\bgovts?\\b", "\\bparliament", "\\bcabinet\\b", "\\bbills? (to|on|for)\\b", "\\blaws?\\b(?! (and order|student|college|firm))",
  "\\bordinance\\b", "constitution", "\\bcourts?\\b", "\\btribunal\\b", "\\bministry\\b", "\\bpolic(y|ies)\\b", "\\bschemes?\\b", "\\bquota\\b",
  "\\bdelimitation\\b", "\\bcensus\\b", "\\baudit\\b", "\\bregulat", "\\bguidelines\\b", "\\bcitizenship\\b", "\\bguardrails\\b",
]);
const ECONOMY = words([
  "\\beconom(y|ic|ies)\\b", "\\binflation\\b", "\\bliving costs\\b", "\\b(gdp|gst|fdi|rbi|sebi|imf|msmes?|ipo)\\b", "\\brupee\\b", "\\bsensex\\b", "\\bnifty\\b",
  "\\btariffs?\\b", "\\b(ex|im)ports?\\b", "\\btrade\\b", "\\bfreight\\b", "\\bcargo\\b", "\\bjobs\\b", "\\bunemployment\\b", "\\blayoffs\\b", "\\bwages\\b",
  "\\binvest(s|ed|ment|ments|ors?)\\b", "\\bindustr(y|ies)\\b", "\\bmanufactur", "\\bcrude\\b", "\\b(petrol|diesel) price", "\\bfiscal\\b", "\\brevenue\\b",
  "\\binterest rates?\\b", "\\bbanking\\b", "\\bbillion\\b", "\\bpension\\b", "\\bprices (crash|surge|soar|jump|rise|fall|drop)",
]);
// Capitals matter here too: "US" is not "us", and "SP" is a party.
const POLITICS = words(
  [
    "\\b(BJP|Congress|AAP|TMC|Trinamool|DMK|AIADMK|SP|BSP|RJD|NCP|CPI|YSRCP|TDP|BRS|NDA|RSS|PDP|TVK|AIMIM|VCK|Sena|Akali|INDIA bloc)\\b", "\\bJD\\((S|U)\\)", "\\b(flays|slams|hits out)\\b",
    "\\b(Rahul|Kharge|Akhilesh|Mamata|Owaisi|Kejriwal|Tejashwi|Stalin)\\b", "\\bL[oO]P\\b", "\\bMLAs?\\b",
    "\\b[Oo]pposition\\b", "\\b([Pp]olls?|[Ee]lections?|[Ee]lectoral|[Ss]eat[- ]sharing|[Pp]olitic(s|al))\\b",
  ],
  "",
);
const ABROAD = words(
  [
    "\\bUS\\b", "\\bU\\.S\\.", "\\bUK\\b", "\\bU\\.K\\.", "\\bEU\\b", "\\bUN(SC)?\\b", "\\bUAE\\b", "\\bNATO\\b", "\\bH-1B\\b", "\\bAmerica\\b", "Trump", "Washington",
    "\\bBrit(ain|ish)\\b", "\\bChin(a|ese)\\b", "Beijing", "Taiwan", "Hong Kong", "Japan", "Korea", "Pakistan", "Islamabad", "Bangladesh", "Dhaka", "Hasina",
    "Nepal", "Sri Lanka", "Maldives", "Myanmar", "Afghan", "Taliban", "Russia", "Putin", "Moscow", "Ukrain", "Kyiv", "Europe", "\\bFrance\\b", "\\bFrench\\b",
    "\\bGerman", "\\bItal(y|ian)\\b", "\\bSpain\\b", "\\bPol(and|ish)\\b", "\\bFin(land|nish)\\b", "Canad", "Australia", "Israel", "Gaza", "Palestin", "Hamas",
    "Leban", "Hezbollah", "\\bIran", "\\bIraq", "Syria", "Saudi", "Emirati", "Qatar", "\\bOman\\b", "Yemen", "Houthi", "\\bTurk(ey|ish)\\b", "Egypt", "Sudan",
    "Ethiopia", "Congo\\b", "Kenya", "Nigeria", "South Africa", "Brazil", "Venezuela", "Cuba", "Mexic", "\\bPeru\\b", "Singapore", "Thailand", "Malaysia",
    "Indonesia", "Vietnam", "Philippines", "West Asia", "\\bPope\\b", "Vatican", "\\b[Ff]oreign ([Mm]inister|[Ss]ecretary)\\b", "\\b[Bb]ilateral\\b",
  ],
  "",
);
/** A foreign name next to one of these is India's business too. */
const HOME = /\bIndia\b|\bNew Delhi\b|\bModi\b|\bLok Sabha\b|\bRajya Sabha\b|\bCentre\b/;
const DISASTER = words([
  "\\b(earth)?quake\\b", "\\bfloods?\\b", "\\b(land|mud)slides?\\b", "\\bcyclone\\b", "\\bstorm\\b", "\\bheavy (rain|snow)", "\\brainfall\\b", "\\bsnow(fall)?\\b", "\\bfog\\b",
  "\\b(cold|heat) ?wave\\b", "\\bsevere cold\\b", "\\bblaze\\b", "\\bgutted\\b", "\\bfire (breaks|kills|at|on|in)\\b", "\\b(major|massive) fire\\b",
  "\\b(road|train|rail|bus|car|plane|air) (accident|crash|collision)", "\\bcar (crashes|collides)\\b", "\\b(falls|plunges) into (a )?(gorge|river|well|canal|valley)\\b", "\\bderail", "\\bcapsiz", "\\bstampede\\b",
  "\\bmine (blast|explosion|collapse)\\b", "\\bexplosion\\b", "\\bbuilding collapse", "\\btrapped\\b", "\\bcrushed (under|beneath|to death)\\b", "\\bboulders?\\b", "\\bdrown(s|ed|ing)?\\b", "\\belectrocut", "\\bfeared dead\\b", "\\bdeath toll\\b",
  "\\b(elephant|tusker|leopard|tiger)\\b", "\\bflights?\\b.*\\bcancel",
]);

/** Takes every article a story has; any one headline can show the topic. */
export function newsTopic(articles: { title: string; url?: string }[]): NewsTopic {
  const titles = articles.map((a) => a.title);
  const has = (re: RegExp) => titles.some((t) => re.test(t));
  if (isSingleCrime(titles)) return "crime";
  if (titles.every((t) => NOTICE.test(t))) return "other";

  const foreign = has(ABROAD) || articles.some((a) => /\/(news\/international|article\/world)\//.test(a.url ?? ""));
  const abroad = foreign && !has(HOME);
  if (!abroad && has(INSTITUTIONS)) return "government";
  if (has(DISASTER)) return "disaster";
  if (!abroad && has(ECONOMY)) return "economy";
  if (foreign) return "world";
  if (has(POLITICS)) return "politics";
  if (has(GOVERNMENT)) return "government";
  return "other";
}
