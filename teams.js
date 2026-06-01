export const IPL_TEAMS = [
  "Chennai Super Kings",
  "Mumbai Indians",
  "Royal Challengers Bengaluru",
  "Kolkata Knight Riders",
  "Rajasthan Royals",
  "Delhi Capitals",
  "Sunrisers Hyderabad",
  "Punjab Kings",
  "Gujarat Titans",
  "Lucknow Super Giants",
];

export const TEAM_SHORT_NAMES = {
  "Chennai Super Kings": "CSK",
  "Mumbai Indians": "MI",
  "Royal Challengers Bengaluru": "RCB",
  "Kolkata Knight Riders": "KKR",
  "Rajasthan Royals": "RR",
  "Delhi Capitals": "DC",
  "Sunrisers Hyderabad": "SRH",
  "Punjab Kings": "PBKS",
  "Gujarat Titans": "GT",
  "Lucknow Super Giants": "LSG",
};

export const TEAM_LOGOS = {
  "Chennai Super Kings": "/assets/logo9.jpg",
  "Mumbai Indians": "/assets/logo5.jpg",
  "Royal Challengers Bengaluru": "/assets/logo2.jpg",
  "Kolkata Knight Riders": "/assets/logo10.jpg",
  "Rajasthan Royals": "/assets/logo3.jpg",
  "Delhi Capitals": "/assets/logo7.jpg",
  "Sunrisers Hyderabad": "/assets/logo1.jpg",
  "Punjab Kings": "/assets/logo4.jpg",
  "Gujarat Titans": "/assets/logo8.jpg",
  "Lucknow Super Giants": "/assets/logo6.jpg",
};

/* ── Real IPL Auction Rules ── */
export const DEFAULT_BUDGET       = 100;   // ₹100 Cr per team
export const MAX_PLAYERS_PER_TEAM = 25;    // max squad size
export const MIN_PLAYERS_PER_TEAM = 18;    // min squad size to be valid
export const MAX_FOREIGN_PER_TEAM = 8;     // max overseas players
export const MIN_FOREIGN_PER_TEAM = 4;     // min overseas players required
export const NO_BID_SECONDS       = 15;    // timer per player
export const RTM_PER_TEAM         = 1;     // Right To Match cards per team

/* Bid increment rules (real IPL) */
export function getBidIncrement(currentPrice) {
  if (currentPrice < 1)   return 0.2;   // < ₹1 Cr  → +₹20L
  if (currentPrice < 2)   return 0.25;  // 1–2 Cr   → +₹25L
  if (currentPrice < 5)   return 0.5;   // 2–5 Cr   → +₹50L
  if (currentPrice < 10)  return 1;     // 5–10 Cr  → +₹1 Cr
  if (currentPrice < 20)  return 2;     // 10–20 Cr → +₹2 Cr
  return 5;                              // >20 Cr   → +₹5 Cr
}
