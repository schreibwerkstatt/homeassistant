// Dashboard strategy for the Schreibwerkstatt integration.
//
//   strategy:
//     type: custom:schreibwerkstatt
//     entry_id: …        # optional, only with several Schreibwerkstatt servers
//
// Built-in cards only. Entity IDs come from the integration (websocket
// `schreibwerkstatt/entities`), never from names: they depend on the users'
// display names and the HA language. One section per user (or per user chosen in
// the integration options, the rest in one compact list), a daily-goal bar only
// where a goal is set, one series per AI model — all models ever used, the ones of
// own servers marked as local.
// "Take control" in the dashboard menu turns the result into editable YAML.

const TEXT = {
  de: {
    title: "Schreibwerkstatt",
    today: "Heute", history: "Verlauf", ops: "Bestand & Betrieb", diag: "Diagnose",
    writtenToday: "Heute geschrieben", writingHeading: "Schreiben", writing: "Schreibzeit", words: "Wörter", wordsToday: "Wörter heute",
    editing: "Lektorat", dictation: "Diktat", dictatedChars: "Diktierte Zeichen",
    writing7: "Schreibzeit – 7 Tage", goal: "Tagesziel", aiToday: "KI heute", aiMonth: "KI Monat",
    aiTotal: "KI gesamt", books: "Bücher", aiCost: "KI-Kosten", thisMonth: "Dieser Monat",
    billed: "Anthropic abgerechnet", costPerDay: "Kosten pro Tag – 30 Tage",
    times: "Schreib-, Lektorats- und Diktatzeit pro Tag", netWords: "Netto-Wörter pro Tag",
    wordsStock: "Wörter im Bestand", perPerson: "Pro Person", writingPerPerson: "Schreibzeit pro Person",
    goalPerPerson: "Tagesziel pro Person (%)", aiPerPerson: "KI-Kosten pro Person",
    costPerModel: "KI-Kosten pro Modell und Tag", ai: "KI", costPerMonth: "KI-Kosten pro Monat",
    ledger: "Ledger", inputPerDay: "Input-Tokens pro Tag", outputPerDay: "Output-Tokens pro Tag (inkl. Denken)",
    cacheRead: "Cache", cacheReadTokens: "Cache-Read-Tokens", cacheWriteTokens: "Cache-Write-Tokens",
    otherPeople: "Weitere Personen – länger nicht gesehen", restPeople: "Restliche Personen",
    stock: "Bestand", chapters: "Kapitel", pages: "Abschnitte", normPages: "Normseiten", chars: "Zeichen",
    charsToday: "Zeichen heute", chars7: "Zeichen pro Tag – 7 Tage", charsTotal: "Zeichen gesamt",
    perBook: "Pro Buch (Ø)", perAuthor: "Pro Person (Ø)", charsPerDay: "Netto-Zeichen pro Tag",
    charsStock: "Zeichen im Bestand", charsStock90: "Zeichen – 90 Tage", averages: "Ø Zeichen pro Buch und Person",
    charsPerPerson: "Zeichen pro Person", charsTodayPerPerson: "Netto-Zeichen pro Tag und Person",
    pace: "Zeichen pro Schreibstunde", paceShort: "Tempo", pacePerPerson: "Zeichen pro Schreibstunde und Person",
    booksWritten: "Bücher mit Text", people: "Personen", todayPerPerson: "Heute pro Person", charsPerMonth: "Netto-Zeichen pro Monat und Person",
    weekMonth: "Woche & Monat", thisWeek: "Diese Woche", lastWeek: "Letzte Woche", lastMonth: "Letzter Monat",
    users: "Benutzer", active24: "Aktiv 24 h", active7: "Aktiv 7 Tage",
    status: { active: "Aktiv", invited: "Eingeladen", suspended: "Gesperrt", deleted: "Gelöscht" },
    registrations: "Offene Registrierungen", registrationsShort: "Registrierungen",
    jobs: "Jobs", running: "Laufend", queued: "Wartend", ended24: "Beendet in 24 h",
    jobStatus: { done: "Erfolgreich", error: "Fehler", cancelled: "Abgebrochen" },
    jobs24: "Jobs – 24 h", failedJobs: "Fehlgeschlagene Jobs", jobsRunning: "Jobs laufen",
    server: "Server", database: "Datenbank", dbSize: "Datenbankgrösse", jsErrors: "JS-Fehler 24 h",
    aiTotals: "KI-Modelle", inputTokens: "Input-Tokens", outputTokens: "Output-Tokens",
    local: "Lokal", localModels: "Lokale Modelle", idleModels: "Seit 30 Tagen nicht genutzt",
    process: "Prozess", uptime: "Laufzeit", schema: "Schema", memory24: "Speicher – 24 h",
    memory: "Arbeitsspeicher", heap: "Heap", merge: "Block-Merge", silent: "Still",
    conflicts: "Konflikte", overwritten: "Überschrieben", resolved: "Konflikte gelöst",
    choice: { local: "Lokal", remote: "Server", both: "Beide" },
    billing: "Abrechnung", billedDiff: "Abweichung Anthropic ↔ Ledger", more: "Weitere Werte",
    moreHint:
      "Aufschlüsselungen mit vielen Label-Kombinationen (Kosten nach Job-Typ, Cache-Tokens, " +
      "Job-Historie je Typ …) sind standardmässig deaktiviert. Unter *Einstellungen → Geräte & " +
      "Dienste → Schreibwerkstatt → Entitäten* aktivieren – sie erscheinen dann hier.",
    noUsers:
      "Keine Werte pro Person: Das API-Token liefert keine **Per-user values**. In Schreibwerkstatt " +
      "unter *Admin → Einstellungen → API / Metrics* ein Token mit dieser Option erstellen und " +
      "in Home Assistant neu authentifizieren.",
    noGoal: "Kein Tagesziel gesetzt.",
    notLoaded: "Die Integration Schreibwerkstatt ist nicht eingerichtet oder nicht geladen.",
  },
  en: {
    title: "Schreibwerkstatt",
    today: "Today", history: "History", ops: "Content & operations", diag: "Diagnostics",
    writtenToday: "Written today", writingHeading: "Writing", writing: "Writing time", words: "Words", wordsToday: "Words today",
    editing: "Editing", dictation: "Dictation", dictatedChars: "Dictated characters",
    writing7: "Writing time – 7 days", goal: "Daily goal", aiToday: "AI today", aiMonth: "AI month",
    aiTotal: "AI total", books: "Books", aiCost: "AI cost", thisMonth: "This month",
    billed: "Billed by Anthropic", costPerDay: "Cost per day – 30 days",
    times: "Writing, editing and dictation time per day", netWords: "Net words per day",
    wordsStock: "Words in stock", perPerson: "Per person", writingPerPerson: "Writing time per person",
    goalPerPerson: "Daily goal per person (%)", aiPerPerson: "AI cost per person",
    costPerModel: "AI cost per model and day", ai: "AI", costPerMonth: "AI cost per month",
    ledger: "Ledger", inputPerDay: "Input tokens per day", outputPerDay: "Output tokens per day (incl. thinking)",
    cacheRead: "Cache", cacheReadTokens: "Cache read tokens", cacheWriteTokens: "Cache write tokens",
    otherPeople: "Other people – not seen recently", restPeople: "Other people",
    stock: "Content", chapters: "Chapters", pages: "Sections", normPages: "Standard pages", chars: "Characters",
    charsToday: "Characters today", chars7: "Characters per day – 7 days", charsTotal: "Characters total",
    perBook: "Per book (avg)", perAuthor: "Per person (avg)", charsPerDay: "Net characters per day",
    charsStock: "Characters in stock", charsStock90: "Characters – 90 days", averages: "Avg characters per book and person",
    charsPerPerson: "Characters per person", charsTodayPerPerson: "Net characters per day and person",
    pace: "Characters per writing hour", paceShort: "Pace", pacePerPerson: "Characters per writing hour and person",
    booksWritten: "Books with text", people: "People", todayPerPerson: "Today per person", charsPerMonth: "Net characters per month and person",
    weekMonth: "Week & month", thisWeek: "This week", lastWeek: "Last week", lastMonth: "Last month",
    users: "Users", active24: "Active 24 h", active7: "Active 7 days",
    status: { active: "Active", invited: "Invited", suspended: "Suspended", deleted: "Deleted" },
    registrations: "Pending registrations", registrationsShort: "Registrations",
    jobs: "Jobs", running: "Running", queued: "Queued", ended24: "Finished in 24 h",
    jobStatus: { done: "Done", error: "Failed", cancelled: "Cancelled" },
    jobs24: "Jobs – 24 h", failedJobs: "Failed jobs", jobsRunning: "Jobs running",
    server: "Server", database: "Database", dbSize: "Database size", jsErrors: "JS errors 24 h",
    aiTotals: "AI models", inputTokens: "Input tokens", outputTokens: "Output tokens",
    local: "Local", localModels: "Local models", idleModels: "Not used in the last 30 days",
    process: "Process", uptime: "Uptime", schema: "Schema", memory24: "Memory – 24 h",
    memory: "Memory", heap: "Heap", merge: "Block merge", silent: "Silent",
    conflicts: "Conflicts", overwritten: "Overwritten", resolved: "Conflicts resolved",
    choice: { local: "Local", remote: "Server", both: "Both" },
    billing: "Billing", billedDiff: "Difference Anthropic ↔ ledger", more: "More values",
    moreHint:
      "Breakdowns with many label combinations (cost per job type, cache tokens, job history " +
      "per type …) are disabled by default. Enable them under *Settings → Devices & services → " +
      "Schreibwerkstatt → Entities* and they show up here.",
    noUsers:
      "No per-user values: the API token does not include **Per-user values**. Create a token " +
      "with this option in Schreibwerkstatt (*Admin → Settings → API / Metrics*) and " +
      "re-authenticate in Home Assistant.",
    noGoal: "No daily goal set.",
    notLoaded: "The Schreibwerkstatt integration is not set up or not loaded.",
  },
};

const compact = (list) => list.flat().filter(Boolean);

// Lookup of entity IDs by metric, labels and user.
class Entities {
  constructor(entities) {
    this.all = entities;
    this.used = new Set();
  }

  list(metric, user = null) {
    return this.all.filter((e) => e.metric === metric && e.user === user);
  }

  id(metric, labels = {}, user = null) {
    const hit = this.list(metric, user).find((e) =>
      Object.entries(labels).every(([k, v]) => e.labels[k] === v),
    );
    if (!hit) return undefined;
    this.used.add(hit.entity_id);
    return hit.entity_id;
  }

  // Lookup that does not count as placed: the value also has its own spot elsewhere.
  peek(metric, user = null) {
    return this.list(metric, user)[0]?.entity_id;
  }

  // Whether an AI model runs at a cloud provider; undefined when the server does not say.
  cloud(labels) {
    const key = modelKey(labels);
    return this.all.find((e) => typeof e.cloud === "boolean" && modelKey(e.labels) === key)?.cloud;
  }

  // A user shown only in the compact list: their other values must not end up under
  // "More values" either.
  retire(user) {
    for (const e of this.all) if (e.user === user) this.used.add(e.entity_id);
  }

  unused() {
    return this.all.filter((e) => !this.used.has(e.entity_id)).map((e) => e.entity_id);
  }
}

const tile = (entity, name, color, extra = {}) => entity && { type: "tile", entity, name, color, ...extra };

const WIDE = { grid_options: { columns: 12 } };

// Only while the value is above zero.
const aboveZero = (entity) => ({ visibility: [{ condition: "numeric_state", entity, above: 0 }] });

// Daily goal in percent as a bar; `inline` puts it next to the value, on one row.
const goalTile = (entity, name, extra = {}) =>
  tile(entity, name, "green", { icon: "mdi:target", features: [{ type: "bar-gauge" }], ...WIDE, ...extra });

const rows = (pairs) => pairs.filter(([entity]) => entity).map(([entity, name]) => ({ entity, name }));

function glance(pairs, extra = {}) {
  const entities = rows(pairs);
  return entities.length > 0 && { type: "glance", entities, ...extra };
}

function stats(title, pairs, stat, opts = {}) {
  const entities = rows(pairs);
  if (entities.length === 0) return null;
  return {
    type: "statistics-graph",
    title,
    entities,
    chart_type: "bar",
    period: "day",
    days_to_show: 30,
    stat_types: [stat],
    ...(entities.length === 1 ? { hide_legend: true } : {}),
    ...opts,
  };
}

function history(title, hours, pairs) {
  const entities = rows(pairs);
  return entities.length > 0 && { type: "history-graph", title, hours_to_show: hours, entities };
}

// Net change over a calendar week or month; offset -1 is the one before.
const periodTotal = (entity, name, period, offset) => ({
  type: "statistic",
  entity,
  name,
  icon: period === "week" ? "mdi:calendar-week" : "mdi:calendar-month",
  period: { calendar: { period, offset } },
  stat_type: "change",
  grid_options: { columns: 6 },
});

// Charts for a section two columns wide: two per row, the first on a row of its own
// when their number is odd. "full", because 12 columns are only half of such a section.
function paired(charts) {
  const [first, ...others] = compact(charts);
  if (!first || others.length % 2 === 1) return compact([first, ...others]);
  return [{ ...first, grid_options: { columns: "full" } }, ...others];
}

// A section only when it has something besides its heading.
function section(heading, icon, cards, { badges, tap, ...extra } = {}) {
  const body = compact(cards);
  if (body.length === 0) return null;
  const head = {
    type: "heading",
    heading,
    icon,
    ...(badges ? { badges: compact(badges) } : {}),
    ...(tap ? { tap_action: tap } : {}),
  };
  return { type: "grid", ...extra, cards: [head, ...body] };
}

function view(title, path, icon, sections, extra = {}) {
  return { title, path, icon, type: "sections", ...extra, sections: compact(sections) };
}

// Badge that only shows while the value is above zero.
function alertBadge(entity, name, color, extra = {}) {
  return (
    entity && {
      type: "entity",
      entity,
      name,
      show_name: true,
      color,
      ...aboveZero(entity),
      ...extra,
    }
  );
}

// The server knows prices for Claude only; every other model counts as 0 $, also one of a
// cloud provider behind an OpenAI-compatible API. A missing provider falls back to the
// model name — a Claude ID speaks for itself.
function isPriced(labels) {
  const provider = labels.provider;
  if (provider && provider !== "unknown") return provider === "claude";
  return /^claude-/.test(labels.model || "");
}

// Self-hosted, as the server says; servers that do not say: every model but Claude.
const isLocal = (ent, labels) => !(ent.cloud(labels) ?? isPriced(labels));

// Label of an AI sample: Claude IDs shortened (claude-opus-5-5 → Opus 5.5,
// claude-opus-4-8[1m] → Opus 4.8 (1M)), self-hosted models marked as local
// ("Lokal · mistral-small3.2"), anything the server could not resolve collected
// under "Lokale Modelle" — the raw "unknown" never reaches the dashboard.
function modelName(t, ent, labels) {
  const model = [labels.model, labels.provider].find((v) => v && v !== "unknown");
  if (!model) return t.localModels;
  const m = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?(\[1m\])?$/.exec(model);
  if (!m) return isLocal(ent, labels) ? `${t.local} · ${model}` : model;
  const family = m[1][0].toUpperCase() + m[1].slice(1);
  return `${family} ${m[2]}${m[3] ? `.${m[3]}` : ""}${m[4] ? " (1M)" : ""}`;
}

const modelKey = (labels) => `${labels.provider}|${labels.model}`;

// Input tokens per model over the last 30 days, from the recorder's long-term statistics.
// The ledger counts every model ever used, so all-time totals would put a model retired
// long ago ahead of the one in use now. No recorder or no statistics yet: usage unknown.
async function modelUsage(hass, ent) {
  const usage = new Map();
  await Promise.all(
    ent.list("sw_tokens_in_total").map(async (e) => {
      try {
        const res = await hass.callWS({
          type: "recorder/statistic_during_period",
          statistic_id: e.entity_id,
          rolling_window: { duration: { days: 30 } },
          types: ["change"],
        });
        if (typeof res?.change === "number") usage.set(modelKey(e.labels), res.change);
      } catch {
        // Usage stays unknown; the model is shown.
      }
    }),
  );
  return usage;
}

// Most used in the last 30 days first; unknown usage after, in reported order.
const byUsage = (models, usage) =>
  [...models].sort((a, b) => (usage.get(modelKey(b)) ?? -1) - (usage.get(modelKey(a)) ?? -1));

// Models for the daily charts: only those in use. Unknown usage counts as in use.
const inUse = (models, usage) => byUsage(models, usage).filter((l) => usage.get(modelKey(l)) !== 0);

const ACTIVE_DAYS = 14;

// Seen within ACTIVE_DAYS. Without a last-seen value (sensor off, not yet reported): active.
function isActive(hass, ent, user) {
  const seen = ent.peek("sw_user_last_seen_timestamp_seconds", user.user);
  const t = Date.parse(seen && hass.states[seen]?.state);
  return Number.isNaN(t) || Date.now() - t < ACTIVE_DAYS * 86400_000;
}

// Net per day: servers from 4.21 report it as a daily total (the day's change); before,
// as a measurement whose daily maximum is the best there is.
const netStat = (hass, entity) => (hass.states[entity]?.attributes?.state_class === "measurement" ? "max" : "change");

// Exactly zero, not unknown or unavailable.
const isZero = (hass, entity) => entity !== undefined && Number(hass.states[entity]?.state ?? NaN) === 0;

function userSection(t, ent, hass, user) {
  const u = user.user;
  const goal = ent.id("sw_user_daily_goal_percent", {}, u);
  const reached = ent.id("daily_goal_reached", {}, u);
  const seen = ent.id("sw_user_last_seen_timestamp_seconds", {}, u);
  const aiToday = ent.id("sw_user_cost_usd_today", {}, u);
  const aiMonth = ent.id("sw_user_cost_usd_month", {}, u);
  const aiTotal = ent.id("sw_user_cost_usd_total", {}, u);
  // Never used AI: two tiles at 0 $ say nothing. They appear once there is a cost.
  const usesAi = !isZero(hass, aiTotal);
  // Characters where the server reports them; words only from servers before that.
  const charsToday = ent.id("sw_user_chars_today", {}, u);
  const wordsToday = ent.id("sw_user_words_today", {}, u);
  const editing = ent.id("sw_user_lektorat_seconds_today", {}, u);
  const dictation = ent.id("sw_user_stt_seconds_today", {}, u);
  return section(
    user.name,
    "mdi:account-edit",
    [
      goalTile(goal, t.goal),
      tile(charsToday || wordsToday, charsToday ? t.charsToday : t.wordsToday, "indigo", WIDE),
      tile(ent.id("sw_user_writing_seconds_today", {}, u), t.writing, "indigo"),
      tile(ent.id("sw_user_chars_per_hour", {}, u), t.paceShort, "indigo"),
      tile(editing, t.editing, "purple", aboveZero(editing)),
      tile(dictation, t.dictation, "teal", aboveZero(dictation)),
      usesAi && tile(aiToday, t.aiToday, "amber"),
      usesAi && tile(aiMonth, t.aiMonth, "amber"),
      glance(
        [
          [ent.id("sw_user_books", {}, u), t.books],
          [ent.id("sw_user_chars", {}, u), t.chars],
          [ent.id("sw_user_words", {}, u), t.words],
          [usesAi && aiTotal, t.aiTotal],
        ],
        { show_icon: false, state_color: false },
      ),
    ],
    {
      badges: [
        seen && { type: "entity", entity: seen, icon: "mdi:account-clock" },
        reached && {
          type: "entity",
          entity: reached,
          show_state: false,
          icon: "mdi:trophy",
          color: "amber",
          visibility: [{ condition: "state", entity: reached, state: "on" }],
        },
      ],
    },
  );
}

// People not shown in full (not seen for ACTIVE_DAYS, or not chosen in the options):
// one row each with when they were last seen, or their characters if that is unknown
// (never signed in, sensor disabled).
function compactSection(heading, ent, users) {
  const entities = compact(
    users.map((user) => {
      const entity = ["sw_user_last_seen_timestamp_seconds", "sw_user_chars", "sw_user_words"]
        .map((metric) => ent.peek(metric, user.user))
        .find(Boolean);
      ent.retire(user.user);
      return entity && { entity, name: user.name, icon: "mdi:account-clock" };
    }),
  );
  return section(heading, "mdi:account-multiple-outline", [
    entities.length > 0 && { type: "entities", entities, state_color: false },
  ]);
}

// Per active person: characters today (words on older servers), below it the daily goal
// where one is set; the heading opens the people view.
function todayPeople(t, ent, users) {
  return section(
    t.todayPerPerson,
    "mdi:account-group",
    users.flatMap((user) => {
      const entity = ent.peek("sw_user_chars_today", user.user) || ent.peek("sw_user_words_today", user.user);
      const goal = ent.peek("sw_user_daily_goal_percent", user.user);
      return [
        tile(entity, user.name, "indigo", { icon: "mdi:account-edit", ...WIDE }),
        goalTile(goal, `${user.name} · ${t.goal}`, { features_position: "inline" }),
      ];
    }),
    { tap: { action: "navigate", navigation_path: "personen" } },
  );
}

function peopleView(t, ent, entry, hass, people) {
  // Token without per-user values: say so instead of silently showing nobody.
  const noUsers =
    !entry.includes_users && section(t.perPerson, "mdi:account-group", [{ type: "markdown", content: t.noUsers }]);
  return view(
    t.people,
    "personen",
    "mdi:account-group",
    [
      ...people.active.map((user) => userSection(t, ent, hass, user)),
      noUsers,
      compactSection(people.chosen ? t.restPeople : t.otherPeople, ent, people.rest),
    ],
    { max_columns: 4 },
  );
}

function todayView(t, ent, entry, hass, people) {
  const failed = ent.id("sw_jobs_ended_24h", { status: "error" });
  const running = ent.id("sw_jobs_running");
  const pending = ent.id("sw_registration_requests_pending");
  const writing = ent.id("sw_writing_seconds_today");
  const charsToday = ent.id("sw_chars_today");
  const chars = ent.id("sw_chars");
  const costToday = ent.id("sw_cost_usd_today");
  const billed = ent.id("sw_billed_usd_month");
  const active24 = ent.id("sw_active_users_24h");
  const jsErrors = ent.id("sw_js_errors_24h");
  const dictation = ent.id("sw_stt_seconds_today");
  const dictated = ent.id("sw_stt_chars_today");
  // Servers before 4.21 report the day's net as a measurement: no sum to add up.
  const summable = charsToday && netStat(hass, charsToday) === "change";
  const toOps = { tap_action: { action: "navigate", navigation_path: "betrieb" } };

  return view(
    t.today,
    "heute",
    "mdi:fountain-pen-tip",
    [
      section(
        t.writtenToday,
        "mdi:calendar-today",
        [
          // Characters lead; on servers without them the writing time takes their place.
          tile(charsToday || writing, charsToday ? t.chars : t.writing, "indigo", WIDE),
          tile(ent.id("sw_words_today"), t.words, "indigo"),
          charsToday && tile(writing, t.writing, "indigo"),
          tile(ent.id("sw_chars_per_hour"), t.paceShort, "indigo"),
          tile(ent.id("sw_lektorat_seconds_today"), t.editing, "purple"),
          tile(dictation, t.dictation, "teal", aboveZero(dictation)),
          tile(dictated, t.dictatedChars, "teal", aboveZero(dictated)),
          charsToday
            ? stats(t.chars7, [[charsToday, t.chars]], netStat(hass, charsToday), { days_to_show: 7 })
            : stats(t.writing7, [[writing, t.writing]], "change", { days_to_show: 7 }),
        ],
        {
          badges: [active24 && { type: "entity", entity: active24, icon: "mdi:account-clock", color: "green" }],
        },
      ),
      section(
        t.weekMonth,
        "mdi:calendar-range",
        summable
          ? [
              periodTotal(charsToday, t.thisWeek, "week", 0),
              periodTotal(charsToday, t.lastWeek, "week", -1),
              periodTotal(charsToday, t.thisMonth, "month", 0),
              periodTotal(charsToday, t.lastMonth, "month", -1),
            ]
          : [],
      ),
      section(t.chars, "mdi:format-letter-case", [
        tile(chars, t.charsTotal, "indigo", WIDE),
        tile(ent.id("sw_chars_per_book"), t.perBook, "indigo", { icon: "mdi:book-open-page-variant" }),
        tile(ent.id("sw_chars_per_author"), t.perAuthor, "indigo", { icon: "mdi:account-edit" }),
        stats(t.charsStock90, [[chars, t.chars]], "max", { chart_type: "line", days_to_show: 90 }),
      ]),
      todayPeople(t, ent, people.active),
      section(t.aiCost, "mdi:robot-outline", [
        tile(costToday, t.today, "amber"),
        tile(ent.id("sw_cost_usd_month"), t.thisMonth, "amber"),
        tile(billed, t.billed, "deep-orange", { icon: "mdi:receipt-text", grid_options: { columns: 12 } }),
        stats(t.costPerDay, [[costToday, t.aiCost]], "change"),
      ]),
    ],
    {
      max_columns: 4,
      badges: compact([
        alertBadge(pending, t.registrationsShort, "orange", {
          tap_action: { action: "navigate", navigation_path: "/config/integrations/integration/schreibwerkstatt" },
        }),
        alertBadge(failed, t.failedJobs, "red", toOps),
        alertBadge(jsErrors, t.jsErrors, "red", toOps),
        alertBadge(running, t.jobsRunning, "blue", toOps),
      ]),
    },
  );
}

function historyView(t, ent, hass, people, usage) {
  const id = ent.id.bind(ent);
  const per = (metric, users = people.active) => users.map((user) => [ent.id(metric, {}, user.user), user.name]);
  const aiUsers = people.active.filter((user) => !isZero(hass, ent.id("sw_user_cost_usd_total", {}, user.user)));
  const models = inUse(
    ent.list("sw_tokens_in_total").map((e) => e.labels),
    usage,
  );
  // One series per model in use.
  const series = (metric, prefix = "") =>
    models.map((labels) => [id(metric, labels), `${prefix}${modelName(t, ent, labels)}`]);

  const weekly = { chart_type: "line", period: "week", days_to_show: 365 };
  const charsToday = id("sw_chars_today");
  const wordsToday = id("sw_words_today");
  const chars = id("sw_chars");
  const perToday = per("sw_user_chars_today").filter(([entity]) => entity);
  const perTodayStat = netStat(hass, perToday[0]?.[0]);

  return view(
    t.history,
    "verlauf",
    "mdi:chart-bar",
    [
      section(
        t.chars,
        "mdi:format-letter-case",
        paired([
          stats(t.charsPerDay, [[charsToday, t.chars]], netStat(hass, charsToday)),
          stats(t.charsStock, [[chars, t.chars]], "max", weekly),
          stats(
            t.averages,
            [
              [id("sw_chars_per_book"), t.perBook],
              [id("sw_chars_per_author"), t.perAuthor],
            ],
            "mean",
            weekly,
          ),
        ]),
        { column_span: 2 },
      ),
      section(
        t.writingHeading,
        "mdi:fountain-pen-tip",
        paired([
          stats(
            t.times,
            [
              [id("sw_writing_seconds_today"), t.writing],
              [id("sw_lektorat_seconds_today"), t.editing],
              [id("sw_stt_seconds_today"), t.dictation],
            ],
            "change",
          ),
          stats(t.pace, [[id("sw_chars_per_hour"), t.chars]], "mean"),
          stats(t.netWords, [[wordsToday, t.words]], netStat(hass, wordsToday)),
          // Runs parallel to the characters in stock; only where those are missing.
          !chars && stats(t.wordsStock, [[id("sw_words"), t.words]], "max", weekly),
        ]),
        { column_span: 2 },
      ),
      section(
        t.perPerson,
        "mdi:account-group",
        paired([
          stats(t.charsTodayPerPerson, perToday, perTodayStat),
          // Side by side: one group of bars per month, one bar per person.
          perTodayStat === "change" &&
            stats(t.charsPerMonth, perToday, "change", { period: "month", days_to_show: 365 }),
          stats(t.charsPerPerson, per("sw_user_chars"), "max", weekly),
          stats(t.writingPerPerson, per("sw_user_writing_seconds_today"), "change"),
          stats(t.pacePerPerson, per("sw_user_chars_per_hour"), "mean"),
          stats(t.goalPerPerson, per("sw_user_daily_goal_percent"), "max"),
          stats(t.aiPerPerson, per("sw_user_cost_usd_today", aiUsers), "change"),
        ]),
        { column_span: 2 },
      ),
      section(
        t.ai,
        "mdi:robot-outline",
        paired([
          stats(
            t.costPerMonth,
            [
              [id("sw_cost_usd_month"), t.ledger],
              [id("sw_billed_usd_month"), "Anthropic"],
            ],
            "change",
            { period: "month", days_to_show: 365 },
          ),
          stats(
            t.costPerModel,
            models.filter(isPriced).map((l) => [id("sw_cost_usd_total", l), modelName(t, ent, l)]),
            "change",
          ),
          // Input and output apart: on models that think, output (thinking included) is
          // the expensive part and would vanish next to the input on a shared axis.
          stats(
            t.inputPerDay,
            [...series("sw_tokens_in_total"), ...series("sw_cache_read_tokens_total", `${t.cacheRead} · `)],
            "change",
          ),
          stats(t.outputPerDay, series("sw_tokens_out_total"), "change"),
        ]),
        { column_span: 2 },
      ),
    ],
    { max_columns: 2 },
  );
}

function opsView(t, ent, usage) {
  const id = ent.id.bind(ent);
  const models = ent.list("sw_cost_usd_total").map((e) => e.labels);
  const tokenModels = ent.list("sw_tokens_in_total").map((e) => e.labels);
  // Every model ever used, the one in use first.
  const allModels = byUsage(
    [...new Map([...models, ...tokenModels].map((l) => [modelKey(l), l])).values()],
    usage,
  );
  // Cache rows only once their (by default disabled) entities are enabled.
  // Models without a known price: their 0.00 row stays out of the card, but the
  // sensor counts as placed: it belongs nowhere else either.
  const modelRows = (labels) => {
    const cost = id("sw_cost_usd_total", labels);
    return rows([
      [isPriced(labels) ? cost : null, t.aiTotal],
      [id("sw_tokens_in_total", labels), t.inputTokens],
      [id("sw_tokens_out_total", labels), t.outputTokens],
      [id("sw_cache_read_tokens_total", labels), t.cacheReadTokens],
      [id("sw_cache_creation_tokens_total", labels), t.cacheWriteTokens],
    ]);
  };
  // Not used for 30 days: one row each, with the first value of its card (the cost, or
  // the input tokens of a model without a price). Unknown usage gets the full card.
  const idle = (labels) => usage.get(modelKey(labels)) === 0;
  const idleRows = compact(
    allModels.filter(idle).map((labels) => {
      const [first] = modelRows(labels);
      return first && { ...first, name: modelName(t, ent, labels) };
    }),
  );

  return view(
    t.ops,
    "betrieb",
    "mdi:server",
    [
      section(t.stock, "mdi:bookshelf", [
        tile(id("sw_books"), t.books, "brown"),
        tile(id("sw_books_written"), t.booksWritten, "brown"),
        tile(id("sw_chapters"), t.chapters, "brown"),
        tile(id("sw_pages"), t.pages, "brown"),
        tile(id("sw_normseiten"), t.normPages, "brown"),
        tile(id("sw_words"), t.words, "indigo"),
      ]),
      section(t.users, "mdi:account-multiple", [
        tile(id("sw_active_users_24h"), t.active24, "green"),
        tile(id("sw_active_users_7d"), t.active7, "green"),
        glance(
          ent.list("sw_users").map((e) => [id("sw_users", e.labels), t.status[e.labels.status] || e.labels.status]),
          { show_icon: false },
        ),
        tile(id("sw_registration_requests_pending"), t.registrations, "orange", { grid_options: { columns: 12 } }),
      ]),
      section(t.jobs, "mdi:cog-play", [
        tile(id("sw_jobs_running"), t.running, "blue"),
        tile(id("sw_jobs_queued"), t.queued, "blue"),
        glance(
          ent
            .list("sw_jobs_ended_24h")
            .map((e) => [id("sw_jobs_ended_24h", e.labels), t.jobStatus[e.labels.status] || e.labels.status]),
          { title: t.ended24 },
        ),
        history(t.jobs24, 24, [
          [id("sw_jobs_running"), t.running],
          [id("sw_jobs_queued"), t.queued],
        ]),
      ]),
      section(t.server, "mdi:server", [
        tile(id("sw_db_size_bytes"), t.database, "blue-grey"),
        tile(id("sw_js_errors_24h"), t.jsErrors, "red"),
        stats(t.dbSize, [[id("sw_db_size_bytes"), t.database]], "max", {
          chart_type: "line",
          days_to_show: 90,
        }),
      ]),
      section(t.aiTotals, "mdi:cash", [
        ...allModels.filter((l) => !idle(l)).map((labels) => {
          const entities = modelRows(labels);
          return entities.length > 0 && { type: "entities", title: modelName(t, ent, labels), state_color: false, entities };
        }),
        idleRows.length > 0 && { type: "entities", title: t.idleModels, state_color: false, entities: idleRows },
      ]),
    ],
    { max_columns: 4 },
  );
}

function diagView(t, ent) {
  const id = ent.id.bind(ent);
  const sections = [
    section(t.process, "mdi:memory", [
      tile(id("sw_process_uptime_seconds"), t.uptime, "blue-grey"),
      tile(id("sw_db_schema_version"), t.schema, "blue-grey"),
      history(t.memory24, 24, [
        [id("sw_process_resident_memory_bytes"), t.memory],
        [id("sw_process_heap_used_bytes"), t.heap],
      ]),
    ]),
    section(t.merge, "mdi:source-merge", [
      glance(
        [
          [id("sw_merge_silent_total"), t.silent],
          [id("sw_merge_conflict_shown_total"), t.conflicts],
          [id("sw_merge_fallback_overwrite_total"), t.overwritten],
        ],
        { columns: 3 },
      ),
      glance(
        ent
          .list("sw_merge_conflict_resolved_total")
          .map((e) => [id("sw_merge_conflict_resolved_total", e.labels), t.choice[e.labels.choice] || e.labels.choice]),
        { title: t.resolved, columns: 3 },
      ),
    ]),
    section(t.billing, "mdi:receipt-text", [
      tile(id("sw_billed_diff_usd_month"), t.billedDiff, "deep-orange", {
        icon: "mdi:scale-unbalanced",
        grid_options: { columns: 12 },
      }),
    ]),
  ];
  // Everything not placed above: enabled breakdowns and metrics newer than this strategy.
  const rest = ent.unused();
  sections.push(
    section(t.more, "mdi:dots-horizontal", [
      rest.length > 0 && { type: "entities", entities: rest },
      { type: "markdown", content: t.moreHint },
    ]),
  );
  return view(t.diag, "diagnose", "mdi:stethoscope", sections, { max_columns: 3 });
}

function errorDashboard(t, message) {
  return {
    title: t.title,
    views: [{ title: t.title, type: "panel", cards: [{ type: "markdown", content: message }] }],
  };
}

class SchreibwerkstattDashboardStrategy extends HTMLElement {
  static async generate(config, hass) {
    const t = (hass.locale?.language || hass.language || "en").startsWith("de") ? TEXT.de : TEXT.en;
    let entries;
    try {
      ({ entries } = await hass.callWS({ type: "schreibwerkstatt/entities" }));
    } catch (err) {
      return errorDashboard(t, `${t.notLoaded}\n\n\`${err?.message || err?.code || err}\``);
    }
    const entry = config.entry_id ? entries.find((e) => e.entry_id === config.entry_id) : entries[0];
    if (!entry) return errorDashboard(t, t.notLoaded);

    const ent = new Entities(entry.entities);
    const usage = await modelUsage(hass, ent);
    // Chosen in the options: those in full, active or not, everyone else compact.
    // Nothing chosen: everyone seen within ACTIVE_DAYS in full.
    const chosen = new Set(entry.dashboard_users || []);
    const people = { active: [], rest: [], chosen: chosen.size > 0 };
    for (const user of entry.users) {
      const full = people.chosen ? chosen.has(user.user) : isActive(hass, ent, user);
      people[full ? "active" : "rest"].push(user);
    }
    // Order matters: the diagnostics view collects what the others did not use.
    const views = [
      todayView(t, ent, entry, hass, people),
      peopleView(t, ent, entry, hass, people),
      historyView(t, ent, hass, people, usage),
      opsView(t, ent, usage),
      diagView(t, ent),
    ];
    return { title: config.title || (entries.length > 1 ? `${t.title} · ${entry.title}` : t.title), views };
  }
}

customElements.define("ll-strategy-dashboard-schreibwerkstatt", SchreibwerkstattDashboardStrategy);
