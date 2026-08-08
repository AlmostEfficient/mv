// Maiden Voyage Festival 2026 — Saturday 08 August, Burgess Park, London
// All times are local (Europe/London) 24hr, straight off the lineup poster.
const EVENT_DATE = "2026-08-08"; // YYYY-MM-DD

// Raza's plan for the day. Times here are the intended viewing windows, which
// can be shorter than the artist's full set (for example, a tail end).
const PERSONAL_PLAN = [
  { stageId: "main", artist: "TAAHLIAH", start: "13:15", end: "14:15", priority: "if-time", note: "Optional warm-up" },
  { stageId: "main", artist: "SHERELLE", start: "14:30", end: "16:00", priority: "must", note: "Locked" },
  { stageId: "main", artist: "Taylah Elaine", start: "16:00", end: "17:00", priority: "if-time", note: "Optional / easy break, same stage" },
  { stageId: "howl", artist: "D.Tiffany", start: "17:00", end: "17:30", priority: "if-time", note: "Optional tail end · tight walk to Plant Room after" },
  { stageId: "plant", artist: "DJ Gigola", start: "17:30", end: "19:00", priority: "must", note: "Locked" },
  { stageId: "howl", artist: "HAAi", start: "19:00", end: "20:00", priority: "want", note: "Recommended tail end · sets up the walk to UNFOLD" },
  { stageId: "unfold", artist: "Helena Hauff", start: "20:00", end: "22:00", priority: "must", note: "Locked · UNFOLD time is an unconfirmed prediction" },
];

const SKIPPED_CLASHES = [
  { artist: "Yaeji", reason: "Same slot as HAAi; HAAi takes priority" },
  { artist: "Jyoty", reason: "Clashes with Helena Hauff" },
  { artist: "Job Jobse", reason: "Same slot as Helena Hauff" },
  { artist: "James Newmarch", reason: "Overlaps most of SHERELLE" },
  { artist: "Tygapaw", reason: "Same slot as SHERELLE" },
];

const STAGES = [
  {
    id: "main",
    label: "Main Stage",
    name: "PXSSY PALACE",
    color: "#f9addf",
    text: "#20101c",
    sets: [
      { artist: "PXSSY PALACE", tag: "DJs", start: "12:00", end: "13:15" },
      { artist: "TAAHLIAH", tag: "Live", start: "13:15", end: "14:15" },
      { artist: "SHERELLE", tag: null, start: "14:30", end: "16:00" },
      { artist: "Taylah Elaine", tag: null, start: "16:00", end: "17:00" },
      { artist: "UK Power Hour", tag: null, start: "17:15", end: "18:15" },
      { artist: "Yaeji", tag: "DJ", start: "18:30", end: "20:00" },
      { artist: "Jyoty", tag: null, start: "20:00", end: "21:20" },
      { artist: "Tokischa", tag: null, start: "21:45", end: "22:30" },
    ],
  },
  {
    id: "plant",
    label: "Plant Room",
    name: "LIVE FROM EARTH",
    color: "#e3f26e",
    text: "#171a08",
    sets: [
      { artist: "dj g2g", tag: null, start: "12:00", end: "13:30" },
      { artist: "ALCATRAZ B2B Margo XS", tag: null, start: "13:30", end: "15:00" },
      { artist: "Mietze Conte", tag: null, start: "15:00", end: "16:00" },
      { artist: "DJ HEARTSTRING", tag: null, start: "16:30", end: "17:30" },
      { artist: "DJ Gigola", tag: null, start: "17:30", end: "19:00" },
      { artist: "Skin On Skin", tag: null, start: "19:00", end: "21:00" },
      { artist: "Confidence Man", tag: "DJs", start: "21:00", end: "22:30" },
    ],
  },
  {
    id: "howl",
    label: "HOWL",
    name: "HOWL",
    color: "#f1885a",
    text: "#1c0d04",
    sets: [
      { artist: "Tedesco", tag: null, start: "12:00", end: "14:30" },
      { artist: "Tygapaw", tag: null, start: "14:30", end: "15:30" },
      { artist: "LSDXOXO", tag: null, start: "15:30", end: "17:00" },
      { artist: "D.Tiffany", tag: null, start: "17:00", end: "18:30" },
      { artist: "HAAi", tag: null, start: "18:30", end: "20:00" },
      { artist: "Job Jobse", tag: null, start: "20:00", end: "22:00" },
    ],
  },
  {
    id: "unfold",
    label: "UNFOLD",
    name: "UNFOLD",
    color: "#232326",
    text: "#f5f5f7",
    accent: "#f5f5f7",
    sets: [
      { artist: "ALCATRAZ / UNFOLD Resident", tag: null, start: "12:00", end: "14:00", predicted: true },
      { artist: "James Newmarch", tag: null, start: "14:00", end: "16:00", predicted: true },
      { artist: "Voicedrone", tag: null, start: "16:00", end: "18:00", predicted: true },
      { artist: "LSDXOXO", tag: null, start: "18:00", end: "20:00", predicted: true },
      { artist: "Helena Hauff", tag: null, start: "20:00", end: "22:00", predicted: true },
    ],
    note: "The festival hasn't announced UNFOLD's running order. Times above are a fan guess, not official — treat them as a rough steer, not a promise.",
  },
];
