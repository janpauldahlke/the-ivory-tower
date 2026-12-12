// src/shared/types.ts
var PLUGIN = "dsh-echo";
var VERSION = "0.1.0";
var API_ROUTES = Object.freeze({
  health: "/api/echo/health",
  state: "/api/echo/state",
  mode: "/api/echo/mode",
  forget: "/api/echo/forget"
});
var DEFAULT_ECHO_PARAMS = Object.freeze({
  mode: "course-only",
  warmVeteranSeats: 32,
  warmRecentSeats: 32,
  maxPerPacket: 2,
  maxHotSeats: 4,
  maxHotTokens: 400,
  minSameCourseAnchors: 2,
  minBridgeAnchors: 3,
  probationDays: 30,
  stickyMissTurns: 3,
  bm25K1: 1.2,
  bm25B: 0.75
});

// src/core/vault.ts
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

// src/core/anchors.ts
import { basename } from "node:path";
var STUDIO_ID_RE = /\b(?:src|pas|plt|pkt)-[a-z0-9]{4,}\b/gi;
var STOPWORDS = /* @__PURE__ */ new Set([
  // German function words
  "aber",
  "alle",
  "allem",
  "allen",
  "aller",
  "alles",
  "als",
  "also",
  "am",
  "an",
  "ander",
  "andere",
  "anderem",
  "anderen",
  "anderer",
  "anderes",
  "auch",
  "auf",
  "aus",
  "bei",
  "bin",
  "bis",
  "bist",
  "bitte",
  "da",
  "damit",
  "dann",
  "das",
  "dass",
  "da\xDF",
  "dazu",
  "dein",
  "deine",
  "dem",
  "den",
  "denn",
  "der",
  "deren",
  "des",
  "dessen",
  "dich",
  "die",
  "dies",
  "diese",
  "diesem",
  "diesen",
  "dieser",
  "dieses",
  "dir",
  "doch",
  "dort",
  "durch",
  "ein",
  "eine",
  "einem",
  "einen",
  "einer",
  "eines",
  "er",
  "es",
  "etwas",
  "euch",
  "euer",
  "eure",
  "f\xFCr",
  "fuer",
  "ganz",
  "gegen",
  "gern",
  "gerne",
  "gibt",
  "gut",
  "habe",
  "haben",
  "hat",
  "hatte",
  "hier",
  "hin",
  "hinter",
  "ich",
  "ihm",
  "ihn",
  "ihnen",
  "ihr",
  "ihre",
  "im",
  "immer",
  "in",
  "ins",
  "ist",
  "jede",
  "jedem",
  "jeden",
  "jeder",
  "jedes",
  "jetzt",
  "kann",
  "kein",
  "keine",
  "keinem",
  "keinen",
  "keiner",
  "k\xF6nnen",
  "koennen",
  "kurz",
  "mal",
  "man",
  "mehr",
  "mein",
  "meine",
  "mich",
  "mir",
  "mit",
  "muss",
  "m\xFCssen",
  "muessen",
  "nach",
  "nicht",
  "nichts",
  "noch",
  "nun",
  "nur",
  "oder",
  "ohne",
  "sehr",
  "sein",
  "seine",
  "seinem",
  "seinen",
  "seiner",
  "sich",
  "sie",
  "sind",
  "so",
  "soll",
  "sollen",
  "sondern",
  "sonst",
  "\xFCber",
  "ueber",
  "um",
  "und",
  "uns",
  "unser",
  "unsere",
  "unter",
  "viel",
  "vom",
  "von",
  "vor",
  "wann",
  "war",
  "waren",
  "warum",
  "was",
  "weil",
  "weiter",
  "welche",
  "welchem",
  "welchen",
  "welcher",
  "welches",
  "wenn",
  "wer",
  "werde",
  "werden",
  "wie",
  "wieder",
  "will",
  "wir",
  "wird",
  "wirst",
  "wo",
  "wollen",
  "wollte",
  "w\xFCrde",
  "wuerde",
  "zu",
  "zum",
  "zur",
  "zwar",
  "zwischen",
  // English function words
  "about",
  "above",
  "after",
  "again",
  "against",
  "all",
  "also",
  "and",
  "any",
  "are",
  "because",
  "been",
  "before",
  "being",
  "below",
  "between",
  "both",
  "but",
  "can",
  "could",
  "did",
  "does",
  "doing",
  "done",
  "down",
  "during",
  "each",
  "few",
  "for",
  "from",
  "further",
  "get",
  "give",
  "good",
  "had",
  "has",
  "have",
  "having",
  "her",
  "here",
  "hers",
  "herself",
  "him",
  "himself",
  "his",
  "how",
  "into",
  "its",
  "itself",
  "just",
  "keep",
  "like",
  "make",
  "many",
  "may",
  "more",
  "most",
  "much",
  "must",
  "need",
  "nor",
  "not",
  "now",
  "off",
  "once",
  "only",
  "other",
  "our",
  "ours",
  "out",
  "over",
  "own",
  "please",
  "same",
  "should",
  "some",
  "such",
  "than",
  "that",
  "the",
  "their",
  "theirs",
  "them",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "through",
  "too",
  "under",
  "until",
  "very",
  "want",
  "was",
  "were",
  "what",
  "when",
  "where",
  "which",
  "while",
  "who",
  "whom",
  "why",
  "will",
  "with",
  "would",
  "you",
  "your",
  "yours",
  // Studio-chrome stopwords (too generic to distinguish topics)
  "arbeitsblatt",
  "arbeitsblaetter",
  "arbeitsbl\xE4tter",
  "seite",
  "seiten",
  "bogen",
  "blatt",
  "tabelle",
  "block",
  "bloecke",
  "bl\xF6cke",
  "aufgabe",
  "aufgaben",
  "loesung",
  "loesungen",
  "l\xF6sung",
  "l\xF6sungen",
  "pdf",
  "docx",
  "mach",
  "mache",
  "erstelle",
  "erstell",
  "schreib",
  "schreibe",
  "baue",
  "bauen",
  "neue",
  "neues",
  "neuer",
  "naechste",
  "n\xE4chste",
  "n\xE4chstes",
  "worksheet",
  "sheet",
  "sheets",
  "page",
  "pages",
  "task",
  "tasks",
  "block",
  "blocks",
  "create",
  "write",
  "build",
  "generate",
  "export",
  "document",
  "file",
  "galley",
  "studio"
]);
var EMAIL_RE = /(?:^|[\s(<\[,;:])[A-Z0-9ÄÖÜäöüß._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
var SECRET_TOKEN_RE = /(?:\b(?:sk-[A-Za-z0-9_-]{12,}|sk_live_[A-Za-z0-9_-]{12,}|ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,}|[Bb]earer\s+[A-Za-z0-9._+/=-]{16,})|-----BEGIN [A-Z ]*PRIVATE KEY-----)/;
var PHONE_RE = /(?:(?:\+49|0049|\+\d{1,3})[\s./-]?(?:\(0\)[\s./-]?)?\d{2,5}[\s./-]?\d{3,10}|\b0[1-9]\d{1,3}[\s/-]\d{5,10})\b/;
var STUDENT_GRADE_RE = /(?:\b(?:[Ss]chüler(?:in)?|[Ss]tudent(?:in)?)\s+[A-ZÄÖÜ][a-zäöüß]+(?:\s+[A-ZÄÖÜ][a-zäöüß]+)?\s*(?:[:\-–]|\b(?:hat|bekommt|erhält|got)\b)?\s*(?:[Nn]ote\s*[1-6]|[Gg]rade\s*[A-F][+-]?|\d{1,2}\s*[Pp]unkte)|\b[A-ZÄÖÜ][a-zäöüß]+\s+[A-ZÄÖÜ][a-zäöüß]+\s*(?:[:\-–]\s*(?:[Nn]ote\s*[1-6]|[Gg]rade\s*[A-F][+-]?)|\bhat\s+(?:[Nn]ote\s*[1-6]|\d{1,2}\s*[Pp]unkte)))/;
function checkZeroPiiAndSecrets(text) {
  const sample = text.length > 2048 ? text.slice(0, 2048) : text;
  if (EMAIL_RE.test(sample)) {
    return { ok: false, reason: "Email address detected (zero-PII policy)" };
  }
  if (SECRET_TOKEN_RE.test(sample)) {
    return { ok: false, reason: "API key or bearer token detected (zero-secrets policy)" };
  }
  if (PHONE_RE.test(sample)) {
    return { ok: false, reason: "Phone number detected (zero-PII policy)" };
  }
  if (STUDENT_GRADE_RE.test(sample)) {
    return { ok: false, reason: "Student grade / personal data detected (zero-student-PII policy)" };
  }
  return { ok: true };
}
var ERROR_SCAR_RE = /(?:\b(?:TypeError|ReferenceError|SyntaxError|RangeError|ENOENT|EACCES|ECONNREFUSED|EPERM|SQLITE_ERROR|ERR_INVALID\w*|stack trace|UnhandledPromiseRejection|typst compile error)\b|\bat\s+\S+\s+\([^)]+:\d+:\d+\))/i;
function isNegativeErrorScar(text) {
  return ERROR_SCAR_RE.test(text);
}
function extractExactStudioIds(text) {
  const out = /* @__PURE__ */ new Set();
  for (const m of text.matchAll(STUDIO_ID_RE)) {
    out.add(m[0].toLowerCase());
  }
  return Array.from(out).sort();
}
function extractAnchors(text) {
  if (!text || !text.trim()) return [];
  const lowered = text.toLowerCase();
  const anchors = /* @__PURE__ */ new Set();
  for (const id of extractExactStudioIds(lowered)) {
    anchors.add(id);
  }
  const rawTokens = lowered.match(/[a-z0-9äöüß]+(?:[_-][a-z0-9äöüß]+)*/g) ?? [];
  for (const tok of rawTokens) {
    if (tok.length >= 3 && !STOPWORDS.has(tok) && !/^\d+$/.test(tok)) {
      anchors.add(tok);
    }
    if (tok.includes("_") || tok.includes("-")) {
      for (const part of tok.split(/[_-]+/)) {
        if (part.length >= 3 && !STOPWORDS.has(part) && !/^\d+$/.test(part)) {
          anchors.add(part);
        }
      }
    }
  }
  return Array.from(anchors).sort();
}
function sanitizeCourseSlug(raw) {
  if (!raw || !raw.trim()) return "default";
  const trimmed = raw.trim().replace(/[\\/]+$/, "");
  const base = trimmed.includes("/") || trimmed.includes("\\") ? basename(trimmed) : trimmed;
  const slug = base.toLowerCase().replace(/[^a-z0-9äöüß._-]+/g, "-").replace(/^-+|-+$/g, "");
  return slug || "default";
}
function buildFtsQuery(anchors) {
  if (anchors.length === 0) return null;
  const safe = anchors.map((a) => a.replace(/"/g, "").trim()).filter((a) => a.length >= 2).slice(0, 32);
  if (safe.length === 0) return null;
  return safe.map((a) => `"${a}"`).join(" OR ");
}

// src/core/petri.ts
function computeNormalizedBm25(queryAnchors, docAnchors, stats, k1 = DEFAULT_ECHO_PARAMS.bm25K1, b = DEFAULT_ECHO_PARAMS.bm25B) {
  if (queryAnchors.length === 0 || docAnchors.length === 0) return 0;
  const N = Math.max(1, stats.totalDocs);
  const avgdl = Math.max(1, stats.avgDocLen);
  const tf = /* @__PURE__ */ new Map();
  for (const a of docAnchors) {
    tf.set(a, (tf.get(a) ?? 0) + 1);
  }
  const docLen = docAnchors.length;
  let numerator = 0;
  let ceiling = 0;
  const seenQuery = /* @__PURE__ */ new Set();
  for (const q of queryAnchors) {
    if (seenQuery.has(q)) continue;
    seenQuery.add(q);
    const df = stats.docFreq.get(q) ?? 0;
    const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
    ceiling += idf * (k1 + 1);
    const f = tf.get(q) ?? 0;
    if (f > 0) {
      numerator += idf * f * (k1 + 1) / (f + k1 * (1 - b + b * docLen / avgdl));
    }
  }
  if (ceiling <= 0) return 0;
  const ratio = numerator / ceiling;
  return Math.max(0, Math.min(1, Number(ratio.toFixed(6))));
}
function foldReceipts(traces, receipts) {
  const tracesById = /* @__PURE__ */ new Map();
  for (const t of traces) {
    tracesById.set(t.id, {
      ...t,
      strength: t.initialStrength,
      forgotten: false
    });
  }
  const hotBySession = /* @__PURE__ */ new Map();
  let lastSeq = 0;
  for (const r of receipts) {
    if (r.seq > lastSeq) lastSeq = r.seq;
    const existing = tracesById.get(r.traceId);
    if (r.transition === "FORGET") {
      if (existing) {
        tracesById.set(r.traceId, { ...existing, forgotten: true });
      }
      for (const [sid, seats] of hotBySession.entries()) {
        const filtered = seats.filter((s) => s.traceId !== r.traceId);
        if (filtered.length !== seats.length) hotBySession.set(sid, filtered);
      }
      continue;
    }
    if (r.transition === "STRENGTHEN") {
      if (existing) {
        const nextStrength = typeof r.strengthAfter === "number" ? r.strengthAfter : existing.strength + 1;
        tracesById.set(r.traceId, { ...existing, strength: nextStrength, forgotten: false });
        for (const [sid, seats] of hotBySession.entries()) {
          let changed = false;
          const updatedSeats = seats.map((s) => {
            if (s.traceId !== r.traceId) return s;
            changed = true;
            return { ...s, strength: nextStrength };
          });
          if (changed) hotBySession.set(sid, updatedSeats);
        }
      }
      continue;
    }
    if (r.transition === "ADMIT") {
      const seats = [...hotBySession.get(r.sessionId) ?? []];
      const idx = seats.findIndex((s) => s.traceId === r.traceId);
      const trace = tracesById.get(r.traceId);
      if (trace && !trace.forgotten) {
        const seat = {
          traceId: trace.id,
          course: trace.locus.course,
          act: trace.act,
          strength: trace.strength,
          admittedAtTurn: r.turn,
          missStreak: 0
        };
        if (idx >= 0) seats[idx] = seat;
        else seats.push(seat);
        hotBySession.set(r.sessionId, seats);
      }
      continue;
    }
    if (r.transition === "EVICT") {
      const seats = hotBySession.get(r.sessionId);
      if (seats) {
        hotBySession.set(
          r.sessionId,
          seats.filter((s) => s.traceId !== r.traceId)
        );
      }
    }
  }
  for (const seats of hotBySession.values()) {
    seats.sort((a, b) => a.traceId.localeCompare(b.traceId));
  }
  return { tracesById, hotBySession, lastSeq };
}
function evaluatePins(input) {
  const {
    candidate,
    queryAnchors,
    queryExactIds,
    currentCourse,
    nowMs,
    currentSeats,
    normalizedBm25,
    config
  } = input;
  const querySet = new Set(queryAnchors);
  const matchedAnchors = candidate.anchors.filter((a) => querySet.has(a));
  const exactIdHit = queryExactIds.length > 0 && extractExactStudioIds(candidate.verbatim).some((id) => queryExactIds.includes(id));
  const sameCourse = candidate.locus.course === currentCourse;
  const isGlobalStandingPref = config.mode === "full" && candidate.act === "explicit_preference" && candidate.locus.course === "__global__";
  const isStandingCoursePref = candidate.act === "explicit_preference" && sameCourse || isGlobalStandingPref;
  const pin1Anchors = isStandingCoursePref || exactIdHit || matchedAnchors.length >= config.minSameCourseAnchors;
  const pin2Scope = sameCourse || isGlobalStandingPref || config.mode === "full" && candidate.act !== "settled_canon" && matchedAnchors.length >= config.minBridgeAnchors;
  const probationMs = config.probationDays * 864e5;
  const pin3Vitality = candidate.strength >= 1 || Math.max(0, nowMs - candidate.createdAtMs) <= probationMs;
  const alreadySeated = currentSeats.some((s) => s.traceId === candidate.id);
  const hasFreeSeat = currentSeats.length < config.maxHotSeats;
  const canDisplace = currentSeats.some(
    (seat) => seat.missStreak > 0 && (sameCourse && seat.course !== currentCourse ? true : sameCourse === (seat.course === currentCourse) && candidate.strength > seat.strength)
  );
  const pin4StickyOrFree = alreadySeated || hasFreeSeat || canDisplace;
  return {
    pin1Anchors,
    pin2Scope,
    pin3Vitality,
    pin4StickyOrFree,
    matchedAnchors,
    exactIdHit,
    normalizedBm25
  };
}
function compareCandidates(a, b, currentCourse) {
  const aPref = a.trace.act === "explicit_preference" && a.trace.locus.course === currentCourse ? 1 : 0;
  const bPref = b.trace.act === "explicit_preference" && b.trace.locus.course === currentCourse ? 1 : 0;
  if (aPref !== bPref) return bPref - aPref;
  const aSame = a.trace.locus.course === currentCourse ? 1 : 0;
  const bSame = b.trace.locus.course === currentCourse ? 1 : 0;
  if (aSame !== bSame) return bSame - aSame;
  if (a.trace.strength !== b.trace.strength) return b.trace.strength - a.trace.strength;
  if (a.pins.normalizedBm25 !== b.pins.normalizedBm25) {
    return b.pins.normalizedBm25 - a.pins.normalizedBm25;
  }
  return a.trace.id.localeCompare(b.trace.id);
}
function stepHotDesk(input) {
  const {
    sessionId,
    currentCourse,
    queryText,
    queryAnchors,
    candidates,
    tracesById,
    currentSeats,
    corpusStats,
    turn,
    nowMs,
    config
  } = input;
  let seq = input.nextSeqStart;
  const ts = new Date(nowMs).toISOString();
  const newReceipts = [];
  const querySet = new Set(queryAnchors);
  const queryExactIds = extractExactStudioIds(queryText);
  let seats = [];
  for (const seat of currentSeats) {
    const trace = tracesById.get(seat.traceId);
    if (!trace || trace.forgotten) {
      newReceipts.push({
        seq: ++seq,
        ts,
        sessionId,
        course: currentCourse,
        turn,
        transition: "EVICT",
        traceId: seat.traceId,
        reason: "Trace forgotten or missing"
      });
      continue;
    }
    if (config.mode === "course-only" && trace.locus.course !== currentCourse) {
      newReceipts.push({
        seq: ++seq,
        ts,
        sessionId,
        course: currentCourse,
        turn,
        transition: "EVICT",
        traceId: seat.traceId,
        reason: "Evicted by course-only fence"
      });
      continue;
    }
    const standingCoursePref = trace.act === "explicit_preference" && (trace.locus.course === currentCourse || config.mode === "full" && trace.locus.course === "__global__");
    const hit = standingCoursePref || trace.anchors.some((a) => querySet.has(a));
    const nextMiss = hit ? 0 : seat.missStreak + 1;
    if (nextMiss >= config.stickyMissTurns) {
      newReceipts.push({
        seq: ++seq,
        ts,
        sessionId,
        course: currentCourse,
        turn,
        transition: "EVICT",
        traceId: seat.traceId,
        reason: `Sticky missStreak reached ${nextMiss} >= ${config.stickyMissTurns}`
      });
      continue;
    }
    seats.push({
      ...seat,
      strength: trace.strength,
      missStreak: nextMiss
    });
  }
  const evaluated = [];
  for (const candidate of candidates) {
    if (candidate.forgotten) continue;
    const bm25 = computeNormalizedBm25(
      queryAnchors,
      candidate.anchors,
      corpusStats,
      config.bm25K1,
      config.bm25B
    );
    const pins = evaluatePins({
      candidate,
      queryAnchors,
      queryExactIds,
      currentCourse,
      nowMs,
      currentSeats: seats,
      normalizedBm25: bm25,
      config
    });
    if (pins.pin1Anchors && pins.pin2Scope && pins.pin3Vitality) {
      evaluated.push({ trace: candidate, pins });
    }
  }
  evaluated.sort((a, b) => compareCandidates(a, b, currentCourse));
  const packetCounts = /* @__PURE__ */ new Map();
  for (const s of seats) {
    const t = tracesById.get(s.traceId);
    const grp = t?.locus.packetId ?? t?.locus.sessionId ?? s.traceId;
    packetCounts.set(grp, (packetCounts.get(grp) ?? 0) + 1);
  }
  for (const { trace, pins } of evaluated) {
    if (seats.some((s) => s.traceId === trace.id)) continue;
    const isExplicitPref = trace.act === "explicit_preference";
    const grp = trace.locus.packetId ?? trace.locus.sessionId ?? trace.id;
    if (!isExplicitPref && (packetCounts.get(grp) ?? 0) >= config.maxPerPacket) continue;
    if (seats.length < config.maxHotSeats) {
      seats.push({
        traceId: trace.id,
        course: trace.locus.course,
        act: trace.act,
        strength: trace.strength,
        admittedAtTurn: turn,
        missStreak: 0
      });
      packetCounts.set(grp, (packetCounts.get(grp) ?? 0) + 1);
      newReceipts.push({
        seq: ++seq,
        ts,
        sessionId,
        course: currentCourse,
        turn,
        transition: "ADMIT",
        traceId: trace.id,
        pins,
        reason: trace.act === "explicit_preference" && trace.locus.course === currentCourse ? "Standing course preference admitted" : `Admitted (${pins.matchedAnchors.length} anchors, r=${pins.normalizedBm25})`
      });
      continue;
    }
    let victimIdx = -1;
    for (let i = 0; i < seats.length; i++) {
      const s = seats[i];
      const eligible = s.missStreak > 0 && (trace.locus.course === currentCourse && s.course !== currentCourse || trace.locus.course === currentCourse === (s.course === currentCourse) && trace.strength > s.strength);
      if (!eligible) continue;
      if (victimIdx < 0) {
        victimIdx = i;
        continue;
      }
      const cur = seats[victimIdx];
      const sCross = s.course !== currentCourse ? 1 : 0;
      const curCross = cur.course !== currentCourse ? 1 : 0;
      if (sCross !== curCross) {
        if (sCross > curCross) victimIdx = i;
        continue;
      }
      if (s.strength !== cur.strength) {
        if (s.strength < cur.strength) victimIdx = i;
        continue;
      }
      if (s.missStreak !== cur.missStreak) {
        if (s.missStreak > cur.missStreak) victimIdx = i;
        continue;
      }
      if (s.traceId.localeCompare(cur.traceId) < 0) {
        victimIdx = i;
      }
    }
    if (victimIdx >= 0) {
      const victim = seats[victimIdx];
      seats.splice(victimIdx, 1);
      const victimTrace = tracesById.get(victim.traceId);
      const victimGrp = victimTrace?.locus.packetId ?? victimTrace?.locus.sessionId ?? victim.traceId;
      packetCounts.set(victimGrp, Math.max(0, (packetCounts.get(victimGrp) ?? 1) - 1));
      newReceipts.push({
        seq: ++seq,
        ts,
        sessionId,
        course: currentCourse,
        turn,
        transition: "EVICT",
        traceId: victim.traceId,
        reason: `Displaced by stronger candidate ${trace.id}`
      });
      seats.push({
        traceId: trace.id,
        course: trace.locus.course,
        act: trace.act,
        strength: trace.strength,
        admittedAtTurn: turn,
        missStreak: 0
      });
      packetCounts.set(grp, (packetCounts.get(grp) ?? 0) + 1);
      newReceipts.push({
        seq: ++seq,
        ts,
        sessionId,
        course: currentCourse,
        turn,
        transition: "ADMIT",
        traceId: trace.id,
        pins,
        reason: `Displaced decaying seat ${victim.traceId}`
      });
    }
  }
  seats.sort((a, b) => a.traceId.localeCompare(b.traceId));
  return { nextSeats: seats, newReceipts, nextSeq: seq };
}
function renderTransientTip(hotTraces, maxHotTokens = DEFAULT_ECHO_PARAMS.maxHotTokens) {
  if (hotTraces.length === 0) return { text: "", estimatedTokens: 0 };
  const sorted = [...hotTraces].sort((a, b) => a.id.localeCompare(b.id));
  const maxChars = Math.max(200, Math.floor(maxHotTokens * 3.5));
  const header = "[dsh-echo | course craft preferences]";
  const lines = [header];
  let charCount = header.length;
  for (const t of sorted) {
    const tag = t.act === "explicit_preference" ? "pref" : t.act === "approved_principle" ? "review" : "canon";
    const line = `- (${tag} \xB7 ${t.id}) ${t.verbatim}`;
    if (charCount + 1 + line.length > maxChars) break;
    lines.push(line);
    charCount += 1 + line.length;
  }
  if (lines.length === 1) return { text: "", estimatedTokens: 0 };
  const text = lines.join("\n");
  return {
    text,
    estimatedTokens: Math.ceil(text.length / 3.5)
  };
}

// src/core/vault.ts
var MAX_VERBATIM_CHARS = 360;
function resolveEchoConfig(raw) {
  const mode = raw?.mode === "off" || raw?.mode === "course-only" || raw?.mode === "full" ? raw.mode : DEFAULT_ECHO_PARAMS.mode;
  const defaultVault = join(homedir(), ".ivory-tower", "echo");
  const vaultDir = typeof raw?.vaultDir === "string" && raw.vaultDir.trim() ? resolve(raw.vaultDir.trim()) : defaultVault;
  return {
    mode,
    vaultDir,
    warmVeteranSeats: clampInt(raw?.warmVeteranSeats, 1, 128, DEFAULT_ECHO_PARAMS.warmVeteranSeats),
    warmRecentSeats: clampInt(raw?.warmRecentSeats, 1, 128, DEFAULT_ECHO_PARAMS.warmRecentSeats),
    maxPerPacket: clampInt(raw?.maxPerPacket, 1, 8, DEFAULT_ECHO_PARAMS.maxPerPacket),
    maxHotSeats: clampInt(raw?.maxHotSeats, 1, 8, DEFAULT_ECHO_PARAMS.maxHotSeats),
    maxHotTokens: clampInt(raw?.maxHotTokens, 80, 1200, DEFAULT_ECHO_PARAMS.maxHotTokens),
    minSameCourseAnchors: clampInt(
      raw?.minSameCourseAnchors,
      1,
      6,
      DEFAULT_ECHO_PARAMS.minSameCourseAnchors
    ),
    minBridgeAnchors: clampInt(raw?.minBridgeAnchors, 2, 8, DEFAULT_ECHO_PARAMS.minBridgeAnchors),
    probationDays: clampInt(raw?.probationDays, 1, 365, DEFAULT_ECHO_PARAMS.probationDays),
    stickyMissTurns: clampInt(raw?.stickyMissTurns, 1, 10, DEFAULT_ECHO_PARAMS.stickyMissTurns),
    bm25K1: DEFAULT_ECHO_PARAMS.bm25K1,
    bm25B: DEFAULT_ECHO_PARAMS.bm25B
  };
}
function clampInt(val, min, max, fallback) {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  const n = Math.trunc(val);
  return Math.max(min, Math.min(max, n));
}
function readJsonl(filePath) {
  if (!existsSync(filePath)) return [];
  const raw = readFileSync(filePath, "utf8");
  const items = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      items.push(JSON.parse(trimmed));
    } catch {
    }
  }
  return items;
}
function appendJsonl(filePath, item) {
  appendFileSync(filePath, `${JSON.stringify(item)}
`, "utf8");
}
function deterministicTraceId(course, act, verbatim) {
  const normalized = verbatim.trim().toLowerCase().replace(/\s+/g, " ");
  const digest = createHash("sha256").update(`${course}|${act}|${normalized}`).digest("hex").slice(0, 12);
  return `echo-${digest}`;
}
var EchoVault = class {
  config;
  db = null;
  tracesById = /* @__PURE__ */ new Map();
  hotBySession = /* @__PURE__ */ new Map();
  lastTipBySession = /* @__PURE__ */ new Map();
  lastSeq = 0;
  constructor(rawConfig) {
    this.config = resolveEchoConfig(rawConfig);
    mkdirSync(this.config.vaultDir, { recursive: true });
    const persistedMode = this.readPersistedMode();
    if (persistedMode) {
      this.config = { ...this.config, mode: persistedMode };
    }
    this.openAndRebuild();
  }
  get modePath() {
    return join(this.config.vaultDir, "mode.json");
  }
  readPersistedMode() {
    try {
      if (!existsSync(this.modePath)) return null;
      const parsed = JSON.parse(readFileSync(this.modePath, "utf8"));
      if (parsed?.mode === "off" || parsed?.mode === "course-only" || parsed?.mode === "full") {
        return parsed.mode;
      }
      return null;
    } catch {
      return null;
    }
  }
  writePersistedMode(mode) {
    try {
      writeFileSync(
        this.modePath,
        `${JSON.stringify({ mode, updatedAt: (/* @__PURE__ */ new Date()).toISOString() }, null, 2)}
`,
        "utf8"
      );
    } catch {
    }
  }
  get tracesPath() {
    return join(this.config.vaultDir, "traces.jsonl");
  }
  get receiptsPath() {
    return join(this.config.vaultDir, "receipts.jsonl");
  }
  get stethoscopePath() {
    return join(this.config.vaultDir, "stethoscope.jsonl");
  }
  get sqlitePath() {
    return join(this.config.vaultDir, "echo.sqlite");
  }
  getMode() {
    return this.config.mode;
  }
  setMode(mode) {
    if (mode === "off" || mode === "course-only" || mode === "full") {
      this.writePersistedMode(mode);
      if (mode === this.config.mode) return this.config.mode;
      this.config = { ...this.config, mode };
      this.lastTipBySession.clear();
    }
    return this.config.mode;
  }
  getConfig() {
    return this.config;
  }
  getVaultDir() {
    return this.config.vaultDir;
  }
  ensureDb() {
    if (this.db) return this.db;
    const db = new DatabaseSync(this.sqlitePath);
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;

      CREATE TABLE IF NOT EXISTS traces (
        trace_id       TEXT PRIMARY KEY,
        created_at_ms  INTEGER NOT NULL,
        act            TEXT NOT NULL,
        actor          TEXT NOT NULL,
        course         TEXT NOT NULL,
        session_id     TEXT NOT NULL,
        packet_group   TEXT NOT NULL,
        anchors_json   TEXT NOT NULL,
        verbatim       TEXT NOT NULL,
        strength       INTEGER NOT NULL DEFAULT 0,
        forgotten      INTEGER NOT NULL DEFAULT 0
      ) STRICT;

      CREATE INDEX IF NOT EXISTS idx_traces_veteran
        ON traces (forgotten, strength DESC, created_at_ms DESC)
        WHERE forgotten = 0 AND strength >= 1;

      CREATE INDEX IF NOT EXISTS idx_traces_recent
        ON traces (forgotten, created_at_ms DESC)
        WHERE forgotten = 0;

      CREATE VIRTUAL TABLE IF NOT EXISTS traces_fts USING fts5(
        trace_id UNINDEXED,
        anchors_text,
        verbatim,
        tokenize = 'unicode61 remove_diacritics 0'
      );
    `);
    this.db = db;
    return db;
  }
  openAndRebuild() {
    const traces = readJsonl(this.tracesPath);
    const receipts = readJsonl(this.receiptsPath);
    const folded = foldReceipts(traces, receipts);
    this.tracesById = folded.tracesById;
    this.hotBySession = folded.hotBySession;
    this.lastSeq = folded.lastSeq;
    this.lastTipBySession.clear();
    for (const [sid, seats] of this.hotBySession.entries()) {
      const hotTraces = [];
      for (const seat of seats) {
        const t = this.tracesById.get(seat.traceId);
        if (t && !t.forgotten) hotTraces.push(t);
      }
      if (hotTraces.length > 0) {
        const rendered = renderTransientTip(hotTraces, this.config.maxHotTokens);
        if (rendered.text) this.lastTipBySession.set(sid, rendered.text);
      }
    }
    const db = this.ensureDb();
    db.exec("DELETE FROM traces; DELETE FROM traces_fts;");
    const insertTrace = db.prepare(`
      INSERT OR REPLACE INTO traces (
        trace_id, created_at_ms, act, actor, course, session_id,
        packet_group, anchors_json, verbatim, strength, forgotten
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertFts = db.prepare(`
      INSERT INTO traces_fts (trace_id, anchors_text, verbatim) VALUES (?, ?, ?)
    `);
    for (const t of this.tracesById.values()) {
      const packetGroup = t.locus.packetId ?? t.locus.sessionId;
      insertTrace.run(
        t.id,
        t.createdAtMs,
        t.act,
        t.actor,
        t.locus.course,
        t.locus.sessionId,
        packetGroup,
        JSON.stringify(t.anchors),
        t.verbatim,
        t.strength,
        t.forgotten ? 1 : 0
      );
      insertFts.run(t.id, t.anchors.join(" "), t.verbatim);
    }
    return { traces: this.tracesById.size, receipts: receipts.length };
  }
  upsertTraceIntoSqlite(t) {
    const db = this.ensureDb();
    const packetGroup = t.locus.packetId ?? t.locus.sessionId;
    db.prepare(`
      INSERT OR REPLACE INTO traces (
        trace_id, created_at_ms, act, actor, course, session_id,
        packet_group, anchors_json, verbatim, strength, forgotten
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      t.id,
      t.createdAtMs,
      t.act,
      t.actor,
      t.locus.course,
      t.locus.sessionId,
      packetGroup,
      JSON.stringify(t.anchors),
      t.verbatim,
      t.strength,
      t.forgotten ? 1 : 0
    );
    db.prepare("DELETE FROM traces_fts WHERE trace_id = ?").run(t.id);
    db.prepare("INSERT INTO traces_fts (trace_id, anchors_text, verbatim) VALUES (?, ?, ?)").run(
      t.id,
      t.anchors.join(" "),
      t.verbatim
    );
  }
  remember(input) {
    if (this.config.mode === "off") {
      return { ok: false, code: "DISABLED", reason: "dsh-echo mode is off" };
    }
    const raw = (input.rule ?? "").trim().replace(/\s+/g, " ");
    if (!raw) {
      return { ok: false, code: "REJECTED_EMPTY", reason: "Rule text must be non-empty" };
    }
    const pii = checkZeroPiiAndSecrets(raw);
    if (!pii.ok) {
      return { ok: false, code: "REJECTED_PII", reason: pii.reason };
    }
    if (isNegativeErrorScar(raw)) {
      return {
        ok: false,
        code: "REJECTED_NEGATIVE_SCAR",
        reason: "Rule #1: error logs and stack traces are never stored in Echo"
      };
    }
    const act = input.act ?? "explicit_preference";
    const course = input.scope === "global" && act === "explicit_preference" ? "__global__" : sanitizeCourseSlug(input.course);
    const verbatim = raw.length > MAX_VERBATIM_CHARS ? `${raw.slice(0, MAX_VERBATIM_CHARS - 1)}\u2026` : raw;
    const nowMs = typeof input.nowMs === "number" ? input.nowMs : Date.now();
    const ts = new Date(nowMs).toISOString();
    if (act === "settled_canon" && input.packetId) {
      for (const existing2 of this.tracesById.values()) {
        if (!existing2.forgotten && existing2.act === "settled_canon" && existing2.locus.course === course && existing2.locus.packetId === input.packetId) {
          const nextStrength = existing2.strength + 1;
          const receipt = {
            seq: ++this.lastSeq,
            ts,
            sessionId: input.sessionId,
            course,
            turn: 0,
            transition: "STRENGTHEN",
            traceId: existing2.id,
            strengthAfter: nextStrength,
            reason: `Strengthened existing packet canon (${input.packetId})`
          };
          appendJsonl(this.receiptsPath, receipt);
          const updated = { ...existing2, strength: nextStrength };
          this.tracesById.set(existing2.id, updated);
          this.upsertTraceIntoSqlite(updated);
          for (const [sid, seats] of this.hotBySession.entries()) {
            let changed = false;
            const nextSeats = seats.map((s) => {
              if (s.traceId !== existing2.id) return s;
              changed = true;
              return { ...s, strength: nextStrength };
            });
            if (changed) this.hotBySession.set(sid, nextSeats);
          }
          return {
            ok: true,
            code: "DUPLICATE_STRENGTHENED",
            trace: existing2,
            strength: nextStrength
          };
        }
      }
    }
    const id = deterministicTraceId(course, act, verbatim);
    const existing = this.tracesById.get(id);
    if (existing) {
      const nextStrength = existing.forgotten ? 1 : existing.strength + 1;
      const receipt = {
        seq: ++this.lastSeq,
        ts,
        sessionId: input.sessionId,
        course,
        turn: 0,
        transition: "STRENGTHEN",
        traceId: id,
        strengthAfter: nextStrength,
        reason: existing.forgotten ? "Re-remembered previously forgotten trace" : "Duplicate affirmative preference reinforced"
      };
      appendJsonl(this.receiptsPath, receipt);
      const updated = { ...existing, strength: nextStrength, forgotten: false };
      this.tracesById.set(id, updated);
      this.upsertTraceIntoSqlite(updated);
      for (const [sid, seats] of this.hotBySession.entries()) {
        let changed = false;
        const nextSeats = seats.map((s) => {
          if (s.traceId !== id) return s;
          changed = true;
          return { ...s, strength: nextStrength };
        });
        if (changed) this.hotBySession.set(sid, nextSeats);
      }
      return {
        ok: true,
        code: existing.forgotten ? "RECORDED" : "DUPLICATE_STRENGTHENED",
        trace: updated,
        strength: nextStrength
      };
    }
    const anchors = extractAnchors(verbatim);
    const trace = {
      id,
      createdAt: ts,
      createdAtMs: nowMs,
      act,
      actor: input.actor ?? "human",
      locus: {
        course,
        sessionId: input.sessionId || "unknown",
        ...input.packetId ? { packetId: input.packetId } : {}
      },
      anchors,
      verbatim,
      initialStrength: 1
    };
    appendJsonl(this.tracesPath, trace);
    const folded = { ...trace, strength: 1, forgotten: false };
    this.tracesById.set(id, folded);
    this.upsertTraceIntoSqlite(folded);
    return { ok: true, code: "RECORDED", trace, strength: 1 };
  }
  forget(traceId, ctx) {
    const existing = this.tracesById.get(traceId);
    if (!existing) {
      return { ok: false, traceId, reason: "Trace not found" };
    }
    if (existing.forgotten) {
      return { ok: true, traceId, reason: "Already forgotten" };
    }
    const receipt = {
      seq: ++this.lastSeq,
      ts: (/* @__PURE__ */ new Date()).toISOString(),
      sessionId: ctx?.sessionId ?? "manual",
      course: sanitizeCourseSlug(ctx?.course ?? existing.locus.course),
      turn: ctx?.turn ?? 0,
      transition: "FORGET",
      traceId,
      reason: "User-requested FORGET tombstone"
    };
    appendJsonl(this.receiptsPath, receipt);
    const updated = { ...existing, forgotten: true };
    this.tracesById.set(traceId, updated);
    this.upsertTraceIntoSqlite(updated);
    for (const [sid, seats] of this.hotBySession.entries()) {
      const next = seats.filter((s) => s.traceId !== traceId);
      if (next.length !== seats.length) {
        this.hotBySession.set(sid, next);
        this.lastTipBySession.delete(sid);
      }
    }
    return { ok: true, traceId };
  }
  list(options) {
    const filterCourse = options?.course ? sanitizeCourseSlug(options.course) : void 0;
    const includeForgotten = Boolean(options?.includeForgotten);
    const out = [];
    for (const t of this.tracesById.values()) {
      if (!includeForgotten && t.forgotten) continue;
      if (filterCourse && t.locus.course !== filterCourse && t.locus.course !== "__global__") {
        continue;
      }
      out.push(t);
    }
    out.sort((a, b) => {
      if (a.strength !== b.strength) return b.strength - a.strength;
      if (a.createdAtMs !== b.createdAtMs) return b.createdAtMs - a.createdAtMs;
      return a.id.localeCompare(b.id);
    });
    return out;
  }
  queryWarmCandidates(currentCourse, queryAnchors, nowMs) {
    const db = this.ensureDb();
    const candidateIds = /* @__PURE__ */ new Set();
    const probationCutoffMs = nowMs - this.config.probationDays * 864e5;
    const standingStmt = db.prepare(`
      SELECT trace_id FROM traces
      WHERE forgotten = 0
        AND act = 'explicit_preference'
        AND (course = ? OR (? = 'full' AND course = '__global__'))
      ORDER BY strength DESC, created_at_ms DESC, trace_id ASC
      LIMIT ?
    `);
    const standingRows = standingStmt.all(
      currentCourse,
      this.config.mode,
      this.config.warmVeteranSeats
    );
    for (const r of standingRows) candidateIds.add(r.trace_id);
    const ftsQuery = buildFtsQuery(queryAnchors);
    if (ftsQuery) {
      try {
        const warmSql = `
          WITH matched AS (
            SELECT
              t.trace_id,
              t.created_at_ms,
              t.act,
              t.course,
              t.packet_group,
              t.strength,
              (t.course = ?) AS same_course,
              bm25(traces_fts, 0.0, 2.0, 1.0) AS raw_fts_rank
            FROM traces_fts
            JOIN traces t ON t.trace_id = traces_fts.trace_id
            WHERE traces_fts MATCH ?
              AND t.forgotten = 0
              AND (
                t.course = ?
                OR (? = 'full' AND t.act != 'settled_canon')
              )
          ),
          diversified AS (
            SELECT
              *,
              ROW_NUMBER() OVER (
                PARTITION BY packet_group
                ORDER BY same_course DESC, strength DESC, raw_fts_rank ASC, trace_id ASC
              ) AS pkt_rk
            FROM matched
          ),
          veterans AS (
            SELECT trace_id FROM diversified
            WHERE pkt_rk <= ? AND strength >= 1
            ORDER BY same_course DESC, strength DESC, raw_fts_rank ASC, trace_id ASC
            LIMIT ?
          ),
          recent AS (
            SELECT trace_id FROM diversified
            WHERE pkt_rk <= ?
              AND created_at_ms >= ?
              AND trace_id NOT IN (SELECT trace_id FROM veterans)
            ORDER BY same_course DESC, created_at_ms DESC, raw_fts_rank ASC, trace_id ASC
            LIMIT ?
          )
          SELECT trace_id FROM veterans
          UNION ALL
          SELECT trace_id FROM recent
        `;
        const rows = db.prepare(warmSql).all(
          currentCourse,
          ftsQuery,
          currentCourse,
          this.config.mode,
          this.config.maxPerPacket,
          this.config.warmVeteranSeats,
          this.config.maxPerPacket,
          probationCutoffMs,
          this.config.warmRecentSeats
        );
        for (const r of rows) candidateIds.add(r.trace_id);
      } catch {
      }
    }
    const out = [];
    for (const id of candidateIds) {
      const t = this.tracesById.get(id);
      if (t && !t.forgotten) out.push(t);
    }
    return out;
  }
  computeCorpusStats() {
    let totalDocs = 0;
    let totalLen = 0;
    const docFreq = /* @__PURE__ */ new Map();
    for (const t of this.tracesById.values()) {
      if (t.forgotten) continue;
      totalDocs += 1;
      totalLen += t.anchors.length;
      const unique = new Set(t.anchors);
      for (const a of unique) {
        docFreq.set(a, (docFreq.get(a) ?? 0) + 1);
      }
    }
    return {
      totalDocs: Math.max(1, totalDocs),
      avgDocLen: totalDocs > 0 ? totalLen / totalDocs : 1,
      docFreq
    };
  }
  evaluateTurn(input) {
    const course = sanitizeCourseSlug(input.course);
    if (this.config.mode === "off") {
      return {
        mode: "off",
        course,
        hotSeats: [],
        hotTraces: [],
        receipts: [],
        tipText: "",
        tipChanged: false,
        estimatedTokens: 0
      };
    }
    const nowMs = typeof input.nowMs === "number" ? input.nowMs : Date.now();
    const queryAnchors = extractAnchors(input.queryText);
    const candidates = this.queryWarmCandidates(course, queryAnchors, nowMs);
    const currentSeats = this.hotBySession.get(input.sessionId) ?? [];
    const corpusStats = this.computeCorpusStats();
    const stepped = stepHotDesk({
      sessionId: input.sessionId,
      currentCourse: course,
      queryText: input.queryText,
      queryAnchors,
      candidates,
      tracesById: this.tracesById,
      currentSeats,
      corpusStats,
      turn: input.turn,
      nowMs,
      nextSeqStart: this.lastSeq,
      config: this.config
    });
    this.lastSeq = stepped.nextSeq;
    this.hotBySession.set(input.sessionId, [...stepped.nextSeats]);
    for (const r of stepped.newReceipts) {
      appendJsonl(this.receiptsPath, r);
    }
    const hotTraces = [];
    for (const seat of stepped.nextSeats) {
      const t = this.tracesById.get(seat.traceId);
      if (t && !t.forgotten) hotTraces.push(t);
    }
    const rendered = renderTransientTip(hotTraces, this.config.maxHotTokens);
    const prevTip = this.lastTipBySession.get(input.sessionId) ?? "";
    const tipChanged = rendered.text !== prevTip;
    this.lastTipBySession.set(input.sessionId, rendered.text);
    return {
      mode: this.config.mode,
      course,
      hotSeats: stepped.nextSeats,
      hotTraces,
      receipts: stepped.newReceipts,
      tipText: rendered.text,
      tipChanged,
      estimatedTokens: rendered.estimatedTokens
    };
  }
  getSessionHotSeats(sessionId) {
    return this.hotBySession.get(sessionId) ?? [];
  }
  recordStethoscope(event) {
    try {
      appendJsonl(this.stethoscopePath, {
        ts: (/* @__PURE__ */ new Date()).toISOString(),
        plugin: PLUGIN,
        version: VERSION,
        ...event
      });
    } catch {
    }
  }
  close() {
    if (this.db) {
      try {
        this.db.close();
      } catch {
      }
      this.db = null;
    }
  }
};

// src/core/index.ts
function probeHealth(config) {
  const resolved = resolveEchoConfig(config);
  return Object.freeze({
    ok: true,
    plugin: PLUGIN,
    version: VERSION,
    mode: resolved.mode,
    vaultDir: resolved.vaultDir
  });
}
export {
  API_ROUTES,
  DEFAULT_ECHO_PARAMS,
  EchoVault,
  PLUGIN,
  VERSION,
  buildFtsQuery,
  checkZeroPiiAndSecrets,
  computeNormalizedBm25,
  evaluatePins,
  extractAnchors,
  extractExactStudioIds,
  foldReceipts,
  isNegativeErrorScar,
  probeHealth,
  renderTransientTip,
  resolveEchoConfig,
  sanitizeCourseSlug,
  stepHotDesk
};
//# sourceMappingURL=core.mjs.map
