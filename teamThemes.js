// Each team's brand colors + gradient for full UI theming
export const TEAM_THEMES = {
  "Chennai Super Kings": {
    primary:   "#f5c518",
    secondary: "#1a3a6b",
    accent:    "#f5c518",
    gradient:  "linear-gradient(135deg, #1a3a6b 0%, #f5c518 100%)",
    bg:        "linear-gradient(135deg, #0d1f3c 0%, #1a3a6b 60%, #2a4a8b 100%)",
    glow:      "rgba(245,197,24,0.35)",
    logo:      "/assets/logo9.jpg",
    short:     "CSK",
  },
  "Mumbai Indians": {
    primary:   "#005da0",
    secondary: "#d4a017",
    accent:    "#00aaff",
    gradient:  "linear-gradient(135deg, #003d6b 0%, #005da0 60%, #00aaff 100%)",
    bg:        "linear-gradient(135deg, #001a2e 0%, #003d6b 60%, #005da0 100%)",
    glow:      "rgba(0,170,255,0.35)",
    logo:      "/assets/logo5.jpg",
    short:     "MI",
  },
  "Royal Challengers Bengaluru": {
    primary:   "#ec1c24",
    secondary: "#000000",
    accent:    "#ff4444",
    gradient:  "linear-gradient(135deg, #1a0000 0%, #6b0000 60%, #ec1c24 100%)",
    bg:        "linear-gradient(135deg, #0d0000 0%, #3d0000 60%, #6b0000 100%)",
    glow:      "rgba(236,28,36,0.35)",
    logo:      "/assets/logo2.jpg",
    short:     "RCB",
  },
  "Kolkata Knight Riders": {
    primary:   "#3a225d",
    secondary: "#d4a017",
    accent:    "#c89b3c",
    gradient:  "linear-gradient(135deg, #1a0d2e 0%, #3a225d 60%, #c89b3c 100%)",
    bg:        "linear-gradient(135deg, #0d0618 0%, #1a0d2e 60%, #3a225d 100%)",
    glow:      "rgba(200,155,60,0.35)",
    logo:      "/assets/logo10.jpg",
    short:     "KKR",
  },
  "Rajasthan Royals": {
    primary:   "#e8196d",
    secondary: "#254aa5",
    accent:    "#ff4d9e",
    gradient:  "linear-gradient(135deg, #1a0d2e 0%, #6b0d3a 60%, #e8196d 100%)",
    bg:        "linear-gradient(135deg, #0d0618 0%, #3d0620 60%, #6b0d3a 100%)",
    glow:      "rgba(232,25,109,0.35)",
    logo:      "/assets/logo3.jpg",
    short:     "RR",
  },
  "Delhi Capitals": {
    primary:   "#0078bc",
    secondary: "#ef1c25",
    accent:    "#00aaff",
    gradient:  "linear-gradient(135deg, #001a2e 0%, #0078bc 60%, #ef1c25 100%)",
    bg:        "linear-gradient(135deg, #000d1a 0%, #001a2e 60%, #003d6b 100%)",
    glow:      "rgba(0,120,188,0.35)",
    logo:      "/assets/logo7.jpg",
    short:     "DC",
  },
  "Sunrisers Hyderabad": {
    primary:   "#f7a721",
    secondary: "#e8461a",
    accent:    "#ff8c00",
    gradient:  "linear-gradient(135deg, #2e1200 0%, #8b3a00 60%, #f7a721 100%)",
    bg:        "linear-gradient(135deg, #1a0a00 0%, #2e1200 60%, #5a2000 100%)",
    glow:      "rgba(247,167,33,0.35)",
    logo:      "/assets/logo1.jpg",
    short:     "SRH",
  },
  "Punjab Kings": {
    primary:   "#ed1b24",
    secondary: "#a7a9ac",
    accent:    "#ff4444",
    gradient:  "linear-gradient(135deg, #1a0000 0%, #6b0000 60%, #ed1b24 100%)",
    bg:        "linear-gradient(135deg, #0d0000 0%, #3d0000 60%, #6b0000 100%)",
    glow:      "rgba(237,27,36,0.35)",
    logo:      "/assets/logo4.jpg",
    short:     "PBKS",
  },
  "Gujarat Titans": {
    primary:   "#1c4f9c",
    secondary: "#c8a951",
    accent:    "#4a90d9",
    gradient:  "linear-gradient(135deg, #0a1a3a 0%, #1c4f9c 60%, #c8a951 100%)",
    bg:        "linear-gradient(135deg, #050d1a 0%, #0a1a3a 60%, #1c4f9c 100%)",
    glow:      "rgba(28,79,156,0.35)",
    logo:      "/assets/logo8.jpg",
    short:     "GT",
  },
  "Lucknow Super Giants": {
    primary:   "#a72b2a",
    secondary: "#00b4d8",
    accent:    "#00d4ff",
    gradient:  "linear-gradient(135deg, #001a2e 0%, #003d5c 60%, #00b4d8 100%)",
    bg:        "linear-gradient(135deg, #000d1a 0%, #001a2e 60%, #003d5c 100%)",
    glow:      "rgba(0,180,216,0.35)",
    logo:      "/assets/logo6.jpg",
    short:     "LSG",
  },
};

export const DEFAULT_THEME = {
  primary:   "#ff8c00",
  secondary: "#f5c518",
  accent:    "#ff8c00",
  gradient:  "linear-gradient(135deg, #071026 0%, #0d1b2a 100%)",
  bg:        "linear-gradient(135deg, #071026 0%, #0d1b2a 100%)",
  glow:      "rgba(255,140,0,0.35)",
  logo:      null,
  short:     "IPL",
};

export function applyTheme(teamName) {
  const t = TEAM_THEMES[teamName] || DEFAULT_THEME;
  const r = document.documentElement.style;
  r.setProperty('--accent',    t.primary);
  r.setProperty('--accent2',   t.secondary);
  r.setProperty('--team-glow', t.glow);
  r.setProperty('--team-grad', t.gradient);
  // Update body background
  document.body.style.setProperty('--team-bg', t.bg);
  // Store for persistence
  if (teamName) localStorage.setItem('ipl_fav_team', teamName);
}

export function loadSavedTheme() {
  const saved = localStorage.getItem('ipl_fav_team');
  if (saved) applyTheme(saved);
}
