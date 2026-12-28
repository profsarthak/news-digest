import assert from "node:assert/strict";
import { test } from "node:test";
import { newsTopic, type NewsTopic } from "../lib/grouper/topics";

// Real headlines from 24 and 25 December 2026.
const REAL: Record<NewsTopic, string[]> = {
  government: [
    "Lok Sabha clears three GST Bills removing officials’ power to arrest, increasing prosecution ceiling",
    "Centre raises job guarantee to 175 days in drought-hit areas of five States",
    "Centre weighs inflation-linked payouts for pension scheme",
    "Live-in regulation, uniform divorce and inheritance laws: Odisha could be next to bring UCC",
    "Supreme Court invokes Article 142 powers to appoint Scheduled Caste woman as Delhi district judge",
    "BJP MP Baijayant Panda introduces Bills on AI deepfakes, children’s online safety",
    "Amid Siang protests, government looks at back-up options for dam project",
    "SHANTI Act on nuclear energy comes into force",
  ],
  economy: [
    "MSME registrations down for second year in FY26, reported closures jump 59%",
    "Trump’s offshoring review puts India’s $98-billion GCC industry and jobs in focus",
    "Microlenders dial RBI on Maharashtra's recovery curbs",
    "West Asia war boosts India's air cargo growth as freight shifts from sea to air",
  ],
  world: [
    "Sheikh Hasina’s return: Son accuses Tarique Rahman government of blocking her homecoming",
    "US and China agree to extend Busan trade agreement for six more months",
    "China urges Trump to block U.S. chip Bill, warns of 'resolute' countermeasures",
    "27 killed at Pakistan funeral after suicide bombing, President slams ‘extreme cowardice’",
    "Bangladesh halts Indian cargo trains ahead of Sheikh Hasina’s planned return",
    "Canada warns citizens, OCI cardholders against participating in anti-government protests in India",
    "Poland looks to India for 155 mm ammunition as defence ties deepen",
  ],
  politics: [
    "Amit Shah’s word of caution for Rahul Gandhi: ‘Keeps calling everyone traitor… will end up isolated’",
    "In Punjab, 6 AAP candidates face ED heat on poll eve: CM’s OSD to Minister, MLAs",
    "Bulldozers at centre of BJP campaign in UP: ‘Mafia par loha yeh garam hai’",
    "Akhilesh’s Uttarakhand ambitions: SP seeks Congress alliance, but Mulayam’s legacy casts a shadow",
    "Kharge accuses Modi government of 'weakening democracy', says delimitation will hurt SCs, STs",
  ],
  disaster: [
    "Fire on water: 7 houseboats gutted in blaze on Srinagar’s Dal Lake",
    "Flights to and from Srinagar airport cancelled as snow blankets Kashmir",
    "Many feared trapped after explosion at Meghalaya rat-hole mine",
    "US flight cancellations: Christmas storm disrupts over 1,200 flights",
    "Death toll rises to 61 in Peru mudslide linked to El Nino",
    "Six of Chincholi family killed in road accident during trip to Ayodhya",
    "Chhattisgarh elephant kills four-year-old – month after it was tranquilised",
  ],
  crime: ["Coimbatore woman’s beheading: Accused picked up while wandering through Goa market"],
  other: [
    "How Charles Dickens shaped the Christmas we celebrate today",
    "Petrol and diesel prices today, December 25: Check fuel rates in Delhi, Mumbai, Noida, Gurugram, Bengaluru, other cities",
    "Christmas 2026: Are banks open or closed today, December 25? Check details",
    "Gaganyaan delay: India’s first uncrewed space mission pushed to 2027",
  ],
};

for (const [topic, titles] of Object.entries(REAL)) {
  test(`${topic} headlines are recognised`, () => {
    const wrong = titles.map((t) => [newsTopic([{ title: t }]), t]).filter(([got]) => got !== topic);
    assert.deepEqual(wrong, []);
  });
}

test("a paper's own world section counts, whatever the headline says", () => {
  const url = "https://www.thehindu.com/news/international/bethlehem-celebrates/article1.ece";
  assert.equal(newsTopic([{ title: "Bethlehem celebrates Christmas with hopes for post-war turnaround", url }]), "world");
});

test("headlines it first got wrong on 26 December", () => {
  const fixed: [NewsTopic, string][] = [
    ["government", "Last FY, EC projected Rs 36 crore for EVMs, why it rose to Rs 987 crore"],
    ["government", "PM to meet chief secretaries, boosting state growth tops agenda"],
    ["government", "Anganwadi workers’ demands will be examined in next Budget, says Karnataka Chief Minister D.K. Shivakumar"],
    ["economy", "Onion prices crash to ₹25 to ₹35 per kg amid market glut in Karnataka; further dip likely"],
    ["politics", "Gujarat gained more Lok Sabha seats, U.P. got raw deal in delimitation: Akhilesh Yadav"],
    ["politics", "Anbumani flays T.N. govt. over private firm shifting ₹52,474-crore project to Odisha"],
    ["politics", "JD(S) leader H.D. Kumaraswamy accepts Karnataka Chief Minister D.K. Shivakumar’s challenge to contest from Kanakapura, dares him to try contesting from elsewhere"],
    ["disaster", "Fresh snowfall in Kashmir hits Srinagar airport operations; brings road, rail traffic to halt"],
    ["disaster", "19 Sabarimala pilgrims injured as minibus falls into gorge in Idukki"],
    ["disaster", "All flights from Srinagar airport cancelled on Saturday due to adverse weather"],
    ["disaster", "4 from Odisha crushed under boulder while heading to Jammu from Kashmir"],
    ["disaster", "At least four tourists killed as boulder crushes cab on Jammu-Srinagar highway"],
    ["politics", "In battle for Chandigarh, BJP trumps Congress, AAP routed"],
    ["other", "Who is Aman Bhutani? GoDaddy CEO flags 3 mistakes candidates make during job interviews"],
  ];
  assert.deepEqual(fixed.map(([, t]) => [newsTopic([{ title: t }]), t]).filter(([got], i) => got !== fixed[i][0]), []);
});
