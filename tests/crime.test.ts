import assert from "node:assert/strict";
import { test } from "node:test";
import { isSingleCrime } from "../lib/grouper/crime";

// Real headlines from 24 to 26 December 2026.
const SINGLE_CASES = [
  "Indian-origin man charged with wife’s murder after she planned India return",
  "Coimbatore woman’s beheading: Accused picked up while wandering through Goa market",
  "Woman techie found beheaded at Tamil Nadu crematorium; cops probe boyfriend’s role",
  "Singapore police shoot dead Indian bus driver after two-hour chase",
  "Man hacked to death near Theroor in Kanniyakumari",
  "Man held for sexually assaulting student after coming to view house for rent",
  "Man held within three hours of chain-snatching, allowed to attend daughter’s wedding",
  "Interstate marijuana transporter held with 9.6 kg consignment in Mangalhat",
];

const BIGGER_THAN_A_CASE = [
  // conflict and terrorism
  "Kuki-Zo man shot dead in Manipur on Christmas Eve",
  "27 killed at Pakistan funeral after suicide bombing, President slams ‘extreme cowardice’",
  "Three dead as Syria security source reports Damascus car bomb",
  // politics and corruption
  "In Punjab, 6 AAP candidates face ED heat on poll eve: CM’s OSD to Minister, MLAs",
  "Nirav Modi's sister Purvi gets pardon in PNB fraud cases: What she told CBI about overseas transactions, fund transfers",
  "Sheikh Hasina return: Bangladesh prosecutor urges India to arrest Awami League fugitives",
  // courts, law and policy
  "Lok Sabha clears three GST Bills removing officials’ power to arrest, increasing prosecution ceiling",
  "Dowry-death case against father, Jharkhand High Court gives son’s custody to granddad",
  "Future City records 4% fall in crime in first year, crimes against women and children rise",
  "Annual report 2026: Yadadri Bhuvanagiri records 14% drop in crime",
  // deaths that are not crimes
  "Chhattisgarh elephant kills four-year-old – month after it was tranquilised",
  "Six of Chincholi family killed in road accident during trip to Ayodhya",
  "Death toll rises to 61 in Peru mudslide linked to El Nino",
  "Congo floods: At least 115 dead as heavy rain swamps Kinshasa",
];

test("a crime against one person is a single case", () => {
  for (const title of SINGLE_CASES) assert.equal(isSingleCrime([title]), true, title);
});

test("conflict, politics, courts, policy and accidents are not", () => {
  for (const title of BIGGER_THAN_A_CASE) assert.equal(isSingleCrime([title]), false, title);
});

test("one paper's headline is enough to tell what the story is", () => {
  assert.equal(isSingleCrime(["Techie’s death: boyfriend traced to Goa", "Accused in Coimbatore woman’s murder held"]), true);
  assert.equal(isSingleCrime(["Doctor’s murder: accused held", "Supreme Court takes up doctor’s murder, orders hospital safety rules"]), false);
});
