// Tells a crime against one person or shop from the news around it. Papers all
// carry murder cases, so counting papers alone puts them at the top of the list.

const CRIME = new RegExp(
  [
    "\\bmurder", "\\bbehead", "\\bstabb", "\\bstrang(le|ulat)", "\\bhacked to death", "\\bsho(o)?ts? dead\\b",
    "\\b(gang-?)?rap(e|ed|es|ing|ist)\\b", "\\bsexual(ly)? (assault|abuse|harass)", "\\bmolest",
    "\\bkidnap", "\\babduct", "\\brobb(ed|ery|eries|ers?|ing)\\b", "\\bburgl", "\\bchain-snatch", "\\bdowry",
    "\\bkill(s|ed|ing) (his |her |own )?(wife|husband|brother|sister|mother|father|son|daughter|parents|family|girlfriend|boyfriend|lover|neighbour|friend)\\b",
    "\\b(man|woman|couple|youth|duo|trio|gang|peddlers?|transporter)\\b.*\\b(held|nabbed|arrested|booked)\\b",
  ].join("|"),
  "i",
);

// Any of these makes it more than one case: conflict, politics, corruption,
// courts and law, crime figures, or many victims.
const BIGGER = new RegExp(
  [
    "terror", "militant", "maoist", "naxal", "insurgen", "\\bbomb", "\\bblast", "ambush", "\\bmanipur\\b",
    "\\b(army|soldiers?|jawans?|troops|bsf|crpf|gunmen)\\b", "\\briots?\\b", "communal", "lynch", "mass shooting", "serial",
    "minister", "\\b(mlas?|cm|bjp|congress|aap|trinamool|tmc|dmk|aiadmk)\\b", "politic", "candidate", "\\bpolls?\\b", "election",
    "parliament", "assembly", "lok sabha", "rajya sabha", "\\bgovernor\\b", "journalist", "activist",
    "\\b(ed|cbi|nia)\\b", "\\bscam\\b", "corrupt", "brib", "custodial", "encounter", "\\bips\\b",
    "supreme court", "high court", "\\b(sc|hc|nhrc)\\b", "\\bbills?\\b", "\\blaws\\b", "\\bnew law\\b", "policy", "reform", "protest",
    "\\d%", "per cent", "\\brate\\b", "\\bncrb\\b", "crimes against", "\\bcases of\\b",
    "\\b([3-9]|\\d{2,}) (people |persons )?(killed|dead|shot|injured)\\b",
  ].join("|"),
  "i",
);

/** Takes every headline a story has. Any one of them can show it is bigger than a case. */
export function isSingleCrime(titles: string[]): boolean {
  return titles.some((t) => CRIME.test(t)) && !titles.some((t) => BIGGER.test(t));
}
