// Today's training from the weekly plan, each exercise opening the tracker to log it; rest days show the next training.
const TRACKER = "https://claude.ai/artifact/T3CoFd3jNGUseM8Au5JKew#training";
const ARMS = [["Bizeps Curls", "2 × 10–12"], ["Skull Crushers", "2 × 8–10"], ["Seitheben Drop-Satz", "2 × 8–10"], ["Cable Curls einarmig", "2 × 8–10"], ["Trizeps Pushdowns", "2 × ~10"]];
const PLAN = [   // index = weekday, 0 is Sunday
  { name: "Pause", ex: [] },
  { name: "Schultern & Arme", short: "Arme", ex: [["Schulterdrücken schwer", "2 × ~8"], ...ARMS] },
  { name: "Beine", ex: [["Hack Squat", "3 × 10"], ["Leg Curls", "3 × 10"], ["Leg Extensions", "3 × 10"], ["Abduktoren / Adduktoren", "1 × 10"], ["Wadenheben stehend", "3 × 10"]] },
  { name: "Brust & Rücken", short: "Brust", ex: [["Incline Press", "2 × 10"], ["Front Rows", "2 × 10"], ["Butterfly", "2 × 10"], ["Rack Pulls", "2 × 10"]] },
  { name: "Pause", ex: [] },
  { name: "Lower Body", ex: [["Split Squats", "3 × 10"], ["Leg Curls", "3 × 10"], ["Leg Extensions", "3 × 10"], ["Wadenheben stehend", "3 × 10"]] },
  { name: "Upper Body", ex: [["Incline Press", "2 × 10"], ["Front Rows", "2 × 10"], ["Seitheben", "2 × 8–10"], ["Bizeps Curls", "2 × 10–12"], ["Trizeps Pushdowns", "2 × ~10"], ["Reverse Butterfly", "3 × 10"]] },
];
const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const system = ({ ground, well, ink, gray, accent = ink }) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, design: "rounded", ...FULL } }; };

const GROUND = "#0E0F11", WELL = "#1E2024", INK = "#E4E7EB", GRAY = "#B4BAC3", MUTED = "#8C929B", SILVER = "#C3C8CF";   // black and silver
const { t, second, root: base } = system({ ground: GROUND, well: WELL, ink: INK, gray: GRAY, accent: SILVER });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };

const todayWd = ctx => partsOf(dayOf(ctx.now, ctx.timeZone)).weekday;
const nextTraining = wd => { for (let i = 1; i <= 7; i++) { const w = (wd + i) % 7; if (PLAN[w].ex.length) return { wd: w, inDays: i }; } };

// Parts
const strip = (wd, w) => { const cell = Math.min(36, (w - 6 * 6) / 7);   // the week, Monday first: today solid, training days as dots, rest days as rings
  return HStack({ spacing: 6, height: 32 }, [1, 2, 3, 4, 5, 6, 0].map(d => VStack({ spacing: 4, width: cell },
    t(WD[d], 13, d === wd ? "semibold" : "regular", { color: d === wd ? INK : MUTED, label: WD[d] + (PLAN[d].ex.length ? ", Training" : ", Pause") + (d === wd ? ", heute" : "") }),
    PLAN[d].ex.length ? Circle({ fill: d === wd ? SILVER : { color: SILVER, opacity: 0.35 }, width: 10, height: 10 }) : Circle({ stroke: { color: SILVER, opacity: 0.35 }, lineWidth: 1.5, width: 10, height: 10 })))); };
const shortOf = d => PLAN[d].short || PLAN[d].name;
// whole rows that fill the room: all of them if they fit at 32+, else pages
const rowsFor = (room, count) => room / count >= 32 ? Math.floor(room / count) - 1 : (room - 24) / Math.max(1, Math.floor((room - 24) / 36));
const exRow = (h, dim) => ([name, sets]) => Link(TRACKER, HStack({ spacing: 8, height: h, maxWidth: "infinity" },
  t(name, 15, "semibold", { ...LEFT, color: dim ? GRAY : INK }), second(sets, 15, { fixedSize: true })));
const weekRow = (wd, h) => d => HStack({ spacing: 12, height: h, ...LEFT },
  t(WD[d], 15, d === wd ? "semibold" : "regular", { width: 28, frameAlign: "leading", color: d === wd ? INK : GRAY }), t(PLAN[d].name, 15, d === wd ? "semibold" : "regular", { ...LEFT, color: d === wd ? INK : GRAY }),
  second(PLAN[d].ex.length ? PLAN[d].ex.length + " Übungen" : "", 15, { fixedSize: true }));

widget = {
  layout: 2,
  initialState: {},
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  render(ctx) {
    const f = ctx.family, R = ctx.height - 40, W = ctx.width - 40, wd = todayWd(ctx), day = PLAN[wd], rest = !day.ex.length;
    const nx = nextTraining(wd), shown = rest ? PLAN[nx.wd] : day;
    const label = rest ? "Heute Pause · " + (nx.inDays === 1 ? "morgen" : WD[nx.wd]) : "Heute · " + day.ex.length + " Übungen";
    const nextWords = (nx.inDays === 1 ? "Morgen: " : WD[nx.wd] + ": ") + PLAN[nx.wd].name, nextShort = (nx.inDays === 1 ? "Morgen: " : WD[nx.wd] + ": ") + shortOf(nx.wd);
    const root = { ...base, align: "leading", spacing: 0 };
    const hero = VStack({ align: "leading", spacing: 2, height: 54, frameAlign: "topLeading" }, second(label, 15), t(shown === day ? day.name : PLAN[nx.wd].name, 28, "bold", { minScale: 0.8 }));
    const list = room => List({ id: "ex-" + wd, spacing: 0 }, shown.ex.map(exRow(rowsFor(room, shown.ex.length), rest)));
    if (f === "small") return VStack(root,
      second(rest ? (nx.inDays === 1 ? "Pause · morgen" : "Pause · " + WD[nx.wd]) : "Training", 15), t(shown === day ? day.name : PLAN[nx.wd].name, 17, "bold", { lineLimit: 2, ...LEFT }),
      second(shown.ex.length + " Übungen", 15, { padding: { top: 4 } }),
      Spacer({ minLength: 0 }),
      Link(TRACKER, HStack({ spacing: 6, height: 36, padding: { horizontal: 12 }, maxWidth: "infinity", background: SILVER, cornerRadius: 12, margin: { horizontal: -4, bottom: -4 } },
        Icon(rest ? "calendar" : "barbell", { font: 17, color: GROUND }), t(rest ? "Plan" : "Eintragen", 15, "semibold", { color: GROUND, ...LEFT }))));
    if (f === "medium") return VStack(root, List({ id: "ex-" + wd, spacing: 0 },
      Header({ height: 32 }, t(rest ? nextShort : day.name, 17, "semibold", { minScale: 0.8, ...LEFT })), shown.ex.map(exRow((R - 32) / 2, rest))));
    if (f === "large") return VStack({ ...root, spacing: 12 }, hero, strip(wd, W), list(R - 54 - 12 - 32 - 12));
    if (f === "extraLarge") return VStack({ ...root, spacing: 12 }, hero, list(R - 54 - 12 - 12 - 238),
      VStack({ spacing: 0 }, second("Woche", 15, { ...LEFT, height: 28 }), [1, 2, 3, 4, 5, 6, 0].map(weekRow(wd, 30))));
    return HStack({ ...root, align: "top", spacing: 32 },   // extraWide (iPad): today left, the week right
      VStack({ align: "leading", spacing: 12, ...FULL }, hero, list(R - 54 - 12)),
      VStack({ align: "leading", spacing: 0, ...FULL }, second("Woche", 15, { ...LEFT, height: 28 }), [1, 2, 3, 4, 5, 6, 0].map(weekRow(wd, (R - 28) / 7))));
  },
  extraWide: ctx => widget.render(ctx),
};
