// Shapes used by the free news grouper. The archive's shapes are in lib/types.ts.

export type Paper = "The Indian Express" | "The Hindu" | "Mint" | "The New York Times";

/** The papers whose stories are matched with each other. The NYT stands apart. */
export const PAPERS: Paper[] = ["The Indian Express", "The Hindu", "Mint"];

export type Kind =
  | "news"
  | "world"
  | "money"
  | "explained"
  | "editorial"
  | "oped"
  | "textcontext"
  | "opinion";

/** One article as the public feed describes it: headline, blurb and link only. */
export type Article = {
  url: string;
  title: string;
  blurb: string;
  paper: Paper;
  kind: Kind;
  /** ISO timestamp from the feed. */
  publishedAt: string;
  /** Place in the paper's own feed, lowest first. Only for feeds read in order. */
  rank?: number;
};

export type Slot = "morning" | "evening";

export type Story = {
  /** The one to open. */
  lead: Article;
  /** The same story elsewhere. */
  also: Article[];
  /** True when an earlier list gave this story and there is something new on it. */
  update?: boolean;
};

export type SectionKey = "news" | "world" | "opinion" | "explained" | "money" | "updates";

export type Section = {
  key: SectionKey;
  stories: Story[];
};

export type ReadingList = {
  /** Indian calendar day, e.g. "2026-12-24". */
  date: string;
  slot: Slot;
  builtAt: string;
  /** Rough reading time for the picks. */
  minutes: number;
  /** The finite list. */
  sections: Section[];
  /** Everything else, for /today/all. */
  rest: Section[];
  /** Papers whose feeds all failed or were empty. */
  missingPapers: Paper[];
};
