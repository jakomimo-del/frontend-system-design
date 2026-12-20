// Quick access to the Lifestyle-Tracker: pick a meal slot, tap a favorite to log it there, or open an own entry / today's checklist.
const TRACKER = "https://claude.ai/artifact/T3CoFd3jNGUseM8Au5JKew";
const SLOTS = [
  { key: "fruehstueck", name: "Frühstück", from: 5 },
  { key: "mittag", name: "Mittag", from: 10 },
  { key: "abend", name: "Abend", from: 15 },
  { key: "snack", name: "Snack", from: 21 },
];
// The tracker's saved favorites (ids match its store), with the slot they belong to
const FAVS = [
  { id: "proteinkaffee", name: "Protein-Kaffee", short: "Kaffee", slot: "fruehstueck", kcal: 112, p: 23 },
  { id: "skyrbowl", name: "Skyr-Bowl", slot: "mittag", kcal: 1225, p: 80 },
  { id: "wraphuhn", name: "Wrap Hähnchen", slot: "mittag", kcal: 380, p: 47 },
  { id: "wraprind", name: "Wrap Rind", slot: "mittag", kcal: 420, p: 43 },
  { id: "7ufgcxp2", name: "Spaghetti mit Rind", slot: "mittag", kcal: 1090, p: 64 },
  { id: "banane", name: "Banane mit Honig & Salz", short: "Banane", slot: "abend", kcal: 151, p: 1 },
  { id: "eisandwich", name: "Ei-Sandwich", short: "Sandwich", slot: "abend", kcal: 390, p: 25 },
];
const PICK_HOURS = 3;   // a tapped slot holds this long, then the clock decides again

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, design: "rounded", ...FULL } }; };

const { ground, well, ink, gray, t, second, root: base } = system({ ground: "#0E0F11", well: "#1E2024", ink: "#E4E7EB", gray: "#B4BAC3", muted: "#8C929B", accent: "#C3C8CF" });   // black and silver
const SILVER = "#C3C8CF";
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const fmt = n => n.toLocaleString("de-DE");

const hourOf = ctx => +formatOf("en-GB", { timeZone: ctx.timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(ctx.now));
const clockSlot = ctx => { const h = hourOf(ctx); return h < 5 ? "snack" : [...SLOTS].reverse().find(s => h >= s.from).key; };
const slotOf = ctx => { const p = ctx.state.pick; return p && ctx.now - p.at < PICK_HOURS * 3600000 ? p.key : clockSlot(ctx); };
const favsFor = key => [...FAVS.filter(f => f.slot === key), ...FAVS.filter(f => f.slot !== key)];   // the slot's own first, then the rest
const nameOf = key => SLOTS.find(s => s.key === key).name;

// Parts
const TABW = s => s.name.length * 8 + 20;   // fixed width, so a tab does not move when its weight changes
const tab = (s, on) => Button({ action: "pick", args: { key: s.key } },
  t(s.name, 13, on ? "semibold" : "regular", { color: on ? ink : gray, width: TABW(s), height: 32, background: on ? well : { color: well, opacity: 0 }, cornerRadius: 10, label: s.name + (on ? ", gewählt" : "") }));
const tabs = key => HStack({ spacing: 4, height: 32, ...LEFT, margin: { leading: -4 } }, SLOTS.map(s => tab(s, s.key === key)));
const meta = (key, f) => (f.slot === key ? "" : nameOf(f.slot) + " · ") + fmt(f.kcal) + " kcal" + (f.slot === key ? " · " + f.p + " g Eiweiß" : "");
const favRow = (key, h, two) => f => Link(TRACKER + "#fav-" + f.id,
  HStack({ spacing: 8, height: h, maxWidth: "infinity" },
    two ? VStack({ align: "leading", spacing: 4, ...LEFT }, t(f.name, 13, "semibold"), second(meta(key, f), 13))
      : HStack({ spacing: 8, ...LEFT }, t(f.name, 15, "semibold", { layoutPriority: 1 }), second(f.slot === key ? fmt(f.kcal) + " kcal" : nameOf(f.slot), 15, { fixedSize: true })),
    Icon("plus", { font: 17, color: gray, label: f.name + " eintragen" })));
const ownRow = (key, h) => Link(TRACKER + "#meal-" + key, HStack({ spacing: 8, height: h, maxWidth: "infinity" }, t("Eigene Mahlzeit", 15, "semibold", LEFT), Icon("pencil-simple", { font: 17, color: gray, label: "Eigene Mahlzeit" })));
const linkBtn = (label, url, icon, o = {}, fg = ink) => Link(url, HStack({ spacing: 6, height: 40, padding: { horizontal: 12 }, maxWidth: "infinity", background: well, cornerRadius: 12, ...o },
  Icon(icon, { font: 17, color: fg }), t(label, 15, "semibold", { color: fg, ...LEFT })));
const tile = ([label, sub, hash, icon]) => Link(TRACKER + hash, VStack({ align: "leading", spacing: 4, padding: 12, ...LEFT, background: well, cornerRadius: 10 },
  Icon(icon, { font: 17, color: ink, padding: { bottom: 4 } }), t(label, 13, "semibold"), second(sub, 13, { padding: { top: 2 } })));
const TILES = [["Abhaken", "Stack & Ziele", "#heute", "list-checks"], ["Training", "Übungen", "#training", "barbell"], ["Schlaf", "Letzte Nacht", "#schlaf", "moon"], ["Essen", "Tag & Statistik", "#essen", "fork-knife"]];
const tiles = () => Grid({ spacing: 8 }, GridRow(tile(TILES[0]), tile(TILES[1])), GridRow(tile(TILES[2]), tile(TILES[3])));
const TILES_H = 2 * 86 + 8;
const fill = room => { const n = Math.max(1, Math.floor((room - 24) / 48)); return [n, (room - 24) / n]; };   // whole 2-line rows that fill the room, page buttons under them

widget = {
  layout: 2,
  initialState: { pick: null },
  actions: {
    pick(ctx, a) { ctx.state.pick = { key: a.key, at: ctx.now }; },
    next(ctx) { const i = SLOTS.findIndex(s => s.key === slotOf(ctx)); ctx.state.pick = { key: SLOTS[(i + 1) % SLOTS.length].key, at: ctx.now }; },
  },
  leftOut: { small: ["pick"], medium: ["pick"], large: ["pick"] },
  timeline(ctx) {   // a new picture when the clock moves to the next meal
    const d = new Date(ctx.now), out = [];
    for (let day = 0; day < 2; day++) for (const s of SLOTS) { const at = new Date(d.getFullYear(), d.getMonth(), d.getDate() + day, s.from).getTime() + 1000; if (at > ctx.now) out.push({ at, state: {} }); }
    return out.slice(0, 6);
  },
  refreshMinutes: 720,
  render(ctx) {
    const f = ctx.family, R = ctx.height - 40, key = slotOf(ctx), favs = favsFor(key), own = favs.filter(x => x.slot === key);
    const root = { ...base, align: "leading", spacing: 0 };
    const next = Button({ action: "next" }, Icon("caret-right", { font: 17, color: gray, width: 32, height: 32, frameAlign: "topTrailing", label: "Nächste Mahlzeit" }));
    if (f === "small") {
      const top = own[0];
      return VStack(root,
        HStack({ align: "top", spacing: 0 }, t(nameOf(key), 15, "semibold", { color: gray, ...LEFT, contentTransition: "interpolate" }), next),
        t(top ? top.short || top.name : "Eigenes", 17, "bold", LEFT),
        second(top ? fmt(top.kcal) + " kcal" : "Freie Eingabe", 15, { padding: { top: 6 } }),
        Spacer({ minLength: 0 }),
        Link(TRACKER + (top ? "#fav-" + top.id : "#meal-" + key), HStack({ spacing: 6, height: 36, padding: { horizontal: 12 }, maxWidth: "infinity", background: SILVER, cornerRadius: 12, margin: { horizontal: -4, bottom: -4 } },
          Icon(top ? "plus" : "pencil-simple", { font: 17, color: ground }), t("Eintragen", 15, "semibold", { color: ground, ...LEFT }))));
    }
    if (f === "medium") return ZStack({ ...root, align: "topTrailing" },
      List({ id: "meals-" + key, spacing: 0 }, Header({ height: 32, padding: { trailing: 32 } }, t(nameOf(key), 17, "semibold", { minScale: 0.8, ...LEFT })),
        [...favs.map(favRow(key, (R - 32) / 2, false)), ownRow(key, (R - 32) / 2)]),
      next);
    const list = room => { const [n, h] = fill(room); return List({ id: "meals-" + key, spacing: 0 }, favs.map(favRow(key, h, true))); };
    const bar = HStack({ spacing: 8, margin: { horizontal: -4, bottom: -4 } }, linkBtn("Eintragen", TRACKER + "#meal-" + key, "pencil-simple", { cornerRadius: "concentric" }), linkBtn("Abhaken", TRACKER + "#heute", "list-checks", { cornerRadius: "concentric" }));
    const hero = HStack({ align: "top", spacing: 0, height: 34 }, t(nameOf(key), 28, "bold", { ...LEFT, contentTransition: "interpolate" }), next);
    if (f === "large") return VStack({ ...root, spacing: 8 }, hero, list(R - 34 - 8 - 36 - 8), bar);
    if (f === "extraLarge") return VStack({ ...root, spacing: 8 }, hero, tabs(key), list(R - 34 - 8 - 32 - 8 - 36 - 8), bar);
    // extraWide (iPad): the meals left, the tracker's sections right
    return HStack({ ...root, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 8, ...FULL }, hero, tabs(key), list(R - 34 - 8 - 32 - 8)),
      VStack({ align: "leading", spacing: 8, ...FULL, margin: { horizontal: -4, vertical: -4 } }, linkBtn("Eigene Mahlzeit: " + nameOf(key), TRACKER + "#meal-" + key, "pencil-simple", { background: SILVER }, ground), Spacer({ minLength: 0 }), tiles()));
  },
  extraWide: ctx => widget.render(ctx),
};
