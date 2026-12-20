// Today's supplements to tick off, in 3 compartments: morning, midday, evening. Vitamin D is weekly. The day turns at 4 AM.
const ITEMS = [
  { id: "kpv", name: "KPV", dose: "500 mcg", at: "m" },
  { id: "vitd", name: "Vitamin D3", dose: "1 Tropfen/Woche", at: "mi", weekly: true },
  { id: "fischoel", name: "Fischöl", dose: "3 Kapseln", at: "a" },
  { id: "magnesium", name: "Magnesium", dose: "1 Löffel", at: "a" },
  { id: "zink", name: "Zink", dose: "8 Tropfen", at: "a" },
];
const GROUPS = [{ key: "m", name: "Morgens", icon: "sun-horizon" }, { key: "mi", name: "Mittags", icon: "sun" }, { key: "a", name: "Abends", icon: "moon" }];
const TURN = 4;   // hour when a new day starts, so an evening tick after midnight still counts
const TRACKER = "https://claude.ai/artifact/T3CoFd3jNGUseM8Au5JKew#heute";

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
const system = ({ ground, well, ink, gray, accent = ink }) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, design: "rounded", ...FULL } }; };

const GROUND = "#0E0F11", WELL = "#1E2024", INK = "#E4E7EB", GRAY = "#B4BAC3", MUTED = "#8C929B", SILVER = "#C3C8CF";   // black and silver
const { t, second, root: base } = system({ ground: GROUND, well: WELL, ink: INK, gray: GRAY, accent: SILVER });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };

const today = ctx => dayOf(ctx.now - TURN * 3600000, ctx.timeZone);
const takenOn = (ctx, day) => ctx.state.log[day] || [];
const weekStart = day => day - (partsOf(day).weekday + 6) % 7;   // Monday
// The list for today: the daily ones, and Vitamin D while it was not taken on an earlier day of this week
function todays(ctx) {
  const d = today(ctx), ws = weekStart(d);
  const earlier = id => { for (let x = ws; x < d; x++) if (takenOn(ctx, x).includes(id)) return true; return false; };
  return ITEMS.filter(it => !it.weekly || !earlier(it.id));
}
const isDone = (ctx, id) => takenOn(ctx, today(ctx)).includes(id);
function setDone(ctx, ids, on) {
  const d = today(ctx), cur = new Set(takenOn(ctx, d));
  for (const id of ids) on ? cur.add(id) : cur.delete(id);
  const log = Object.fromEntries(Object.entries(ctx.state.log).filter(([k]) => +k > d - 35));
  log[d] = [...cur];
  ctx.state.log = log;
}

// Parts
const tick = (ctx, it, h, two) => { const on = isDone(ctx, it.id);
  return Button({ action: "toggle", args: { id: it.id } }, HStack({ spacing: 12, height: h, maxWidth: "infinity" },
    Icon(on ? "check-circle" : "circle", { style: on ? "fill" : "regular", font: 20, color: on ? SILVER : MUTED, label: (on ? "Genommen, " : "Offen, ") + it.name }),
    two ? VStack({ align: "leading", spacing: 4, ...LEFT }, t(it.name, 15, "semibold", { color: on ? MUTED : INK, privacy: true }), second(it.dose, 15))
      : HStack({ spacing: 8, ...LEFT }, t(it.name, 15, "semibold", { color: on ? MUTED : INK, privacy: true, layoutPriority: 1 }), second(it.dose, 15, { minScale: 0.85 })))); };
// A compartment of the pill box: solid silver once all of its items are taken
const box = (ctx, g, list, w, h, words) => { const its = list.filter(it => it.at === g.key), n = its.filter(it => isDone(ctx, it.id)).length, full = n === its.length;
  const state = its.length ? n + " von " + its.length : "frei";
  if (!words) return Button({ action: "group", args: { key: g.key } }, Icon(g.icon, { font: 17, style: full ? "fill" : "regular", color: full ? GROUND : GRAY, width: w, height: h, background: full ? SILVER : WELL, cornerRadius: 10, label: g.name + ", " + state }));
  return Button({ action: "group", args: { key: g.key } }, VStack({ align: "leading", spacing: 4, width: w, padding: { horizontal: 12, vertical: 8 }, background: full ? SILVER : WELL, cornerRadius: 10, border: full ? { color: INK, width: 2 } : undefined },
    t(g.name, 13, "semibold", { color: full ? GROUND : INK }), t(full && its.length ? "✓ " + state : state, 13, "regular", { color: full ? GROUND : GRAY }))); };
const boxes = (ctx, list, W, h, words) => HStack({ spacing: 8 }, GROUPS.map(g => box(ctx, g, list, (W - 16) / 3, h, words)));

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 720,
  actions: {
    toggle(ctx, a) { setDone(ctx, [a.id], !isDone(ctx, a.id)); },
    group(ctx, a) { const ids = todays(ctx).filter(it => it.at === a.key).map(it => it.id); setDone(ctx, ids, !ids.every(id => isDone(ctx, id))); },
  },
  timeline(ctx) {   // a fresh list each morning at the turn of the day
    const d = new Date(ctx.now);
    return [0, 1, 2].map(i => new Date(d.getFullYear(), d.getMonth(), d.getDate() + i, TURN).getTime() + 1000).filter(at => at > ctx.now).map(at => ({ at, state: {} }));
  },
  render(ctx) {
    const f = ctx.family, R = ctx.height - 40, W = ctx.width - 40, list = todays(ctx), left = list.filter(it => !isDone(ctx, it.id)).length;
    const root = { ...base, align: "leading", spacing: 0 };
    const hero = (font = 28) => VStack({ align: "leading", spacing: 2, height: font + 26, frameAlign: "topLeading" }, second("Supplements", 15), t(left ? left + " offen" : "Fertig", font, "bold", { contentTransition: "numericText", minScale: 0.8 }));
    const rows = room => List({ id: "supps", spacing: 0 }, list.map(it => tick(ctx, it, Math.floor(room / list.length) - 1, false)));
    if (f === "small") return VStack(root, hero(28), Spacer({ minLength: 0 }), VStack({ margin: { horizontal: -4, bottom: -4 } }, boxes(ctx, list, W + 8, 44, false)));
    if (f === "medium") return HStack({ ...root, align: "top", spacing: 16 },
      VStack({ align: "leading", spacing: 0, width: 120, maxHeight: "infinity" }, hero(28), Spacer({ minLength: 0 }), VStack({ margin: { leading: -4, bottom: -4 } }, boxes(ctx, list, 128, 40, false))),
      VStack({ ...FULL, margin: { vertical: -4 } }, List({ id: "supps", spacing: 0 }, list.map(it => tick(ctx, it, (R + 8 - 24) / 2, true)))));
    const box3 = w => VStack({ margin: { horizontal: -4 } }, boxes(ctx, list, w + 8, 0, true));
    if (f === "large") return VStack({ ...root, spacing: 12 }, hero(), box3(W), rows(R - 54 - 12 - 48 - 12));
    const days = 28, d = today(ctx);
    const past = Array.from({ length: days }, (_, i) => { const x = d - days + 1 + i, n = takenOn(ctx, x).length; return x === d ? (list.length ? (list.length - left) / list.length : 1) : Math.min(1, n / 4); });
    const history = VStack({ align: "leading", spacing: 8 }, second("Letzte 4 Wochen", 15),
      Dots({ data: past, columns: 14, gap: 0.3, color: SILVER, today: days - 1, maxWidth: "infinity", height: 40, label: "Letzte 4 Wochen, heute " + (list.length - left) + " von " + list.length }));
    if (f === "extraLarge") return VStack({ ...root, spacing: 12 }, hero(), box3(W), rows(5 * 40), Spacer({ minLength: 0 }), history,
      Link(TRACKER, HStack({ spacing: 6, height: 40, padding: { horizontal: 12 }, maxWidth: "infinity", background: WELL, cornerRadius: "concentric", margin: { horizontal: -4, bottom: -4 } },
        Icon("arrow-square-out", { font: 17, color: INK }), t("Im Tracker öffnen", 15, "semibold", LEFT))));
    return HStack({ ...root, align: "top", spacing: 32 },   // extraWide (iPad)
      VStack({ align: "leading", spacing: 12, ...FULL }, hero(), box3((W - 32) / 2), Spacer({ minLength: 0 }), history),
      VStack({ ...FULL }, rows(R)));
  },
  extraWide: ctx => widget.render(ctx),
};
