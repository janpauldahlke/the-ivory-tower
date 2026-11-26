// src/packs/academic.ts
var MARGIN = { top: 2, right: 2.5, bottom: 2, left: 2.5 };
var seminarHandout = {
  id: "seminar-handout",
  title: "Seminar Handout",
  description: "Two-page A4 seminar handout: thesis callout, numbered primary excerpt, discussion prompt",
  locale: "en",
  sheets: [
    {
      id: "s1",
      title: "Seminar Handout",
      geometry: { paper: "a4", orientation: "portrait", margin: MARGIN, targetPages: 2 },
      starterBlocks: [
        { type: "header", fields: { title: "Seminar Handout", subtitle: "", meta: "", date: "" } },
        { type: "callout", tone: "info", body: "**Thesis / Core Question:** Summarize the central argument." },
        { type: "source_text", title: "Primary Excerpt", lineNumbers: { every: 5, start: 1 }, body: "Insert primary quotation or passage here." },
        { type: "task", body: "Discussion prompt for seminar participants." }
      ]
    }
  ]
};
var peerReviewResponse = {
  id: "peer-review-response",
  title: "Peer-Review Response Letter",
  description: "Unbounded A4 author-response letter: point-by-point comment table (R1.1, R1.2, R2.1)",
  locale: "en",
  sheets: [
    {
      id: "s1",
      title: "Author Response",
      geometry: { paper: "a4", orientation: "portrait", margin: MARGIN },
      starterBlocks: [
        { type: "header", fields: { title: "Response to Reviewers", subtitle: "Manuscript ID", meta: "", date: "" } },
        {
          type: "prose",
          body: "We thank the editors and reviewers for their constructive feedback. Below we address each comment point by point."
        },
        {
          type: "table",
          colWidths: ["14%", "43%", "43%"],
          headers: ["Comment", "Reviewer Point", "Author Response & Changes"],
          rows: [
            ["R1.1", "", ""],
            ["R1.2", "", ""],
            ["R2.1", "", ""]
          ]
        }
      ]
    }
  ]
};
var literatureMatrix = {
  id: "literature-matrix",
  title: "Literature Synthesis Matrix",
  description: "Landscape A4 synthesis matrix: one row per study (research question, methodology, key findings, limitations)",
  locale: "en",
  sheets: [
    {
      id: "s1",
      title: "Literature Matrix",
      geometry: { paper: "a4", orientation: "landscape", margin: MARGIN },
      starterBlocks: [
        { type: "header", fields: { title: "Literature Matrix", subtitle: "", meta: "", date: "" } },
        {
          type: "table",
          colWidths: ["18%", "22%", "24%", "20%", "16%"],
          headers: ["Study / Year", "Research Question", "Methodology / Sample", "Key Findings", "Limitations / Notes"],
          rows: [
            ["", "", "", "", ""],
            ["", "", "", "", ""]
          ]
        }
      ]
    }
  ]
};
var ACADEMIC = {
  id: "academic",
  title: "Academic & Research",
  description: "English academic pack (locale en): seminar-handout, peer-review-response, literature-matrix",
  locale: "en",
  templates: [seminarHandout, peerReviewResponse, literatureMatrix]
};

// src/packs/teachingDe.ts
var MARGIN2 = { top: 2, right: 2.5, bottom: 2, left: 2.5 };
var arbeitsblatt = {
  id: "arbeitsblatt",
  title: "Arbeitsblatt + Erwartungshorizont",
  description: "German classroom worksheet: one-page student sheet (with student fill-in line) + Erwartungshorizont answer sheet linked via dependsOn",
  locale: "de",
  sheets: [
    {
      id: "s1",
      title: "Arbeitsblatt",
      geometry: { paper: "a4", orientation: "portrait", margin: MARGIN2, targetPages: 1 },
      starterBlocks: [
        { type: "header", fields: { titel: "Arbeitsblatt", fach: "", klasse: "", datum: "", name: "" } },
        { type: "task", body: "Erste Aufgabe" }
      ]
    },
    {
      id: "s2",
      title: "Erwartungshorizont",
      geometry: { paper: "a4", orientation: "portrait", margin: MARGIN2 },
      starterBlocks: [
        { type: "heading", level: 1, body: "Erwartungshorizont" },
        { type: "answer", body: "L\xF6sung", dependsOn: ["b2"] }
      ]
    }
  ]
};
var verlaufsplan = {
  id: "verlaufsplan",
  title: "Verlaufsplan",
  description: "Landscape A4 lesson plan: 6-column phase table (Zeit, Phase, Ablauf, Material, Ziel, Notizen); teacher-only \u2014 header omits the student name line",
  locale: "de",
  sheets: [
    {
      id: "s1",
      title: "Verlaufsplan",
      geometry: { paper: "a4", orientation: "landscape", margin: MARGIN2, targetPages: 1 },
      starterBlocks: [
        // Teacher-only sheet: `name` MUST be omitted (no student fill-in line).
        { type: "header", fields: { titel: "Verlaufsplan", fach: "", klasse: "", datum: "" } },
        {
          type: "table",
          colWidths: ["9%", "12%", "34%", "13%", "17%", "15%"],
          headers: ["Zeit", "Phase", "Ablauf (Lehrer / Sch\xFCler)", "Material", "Ziel", "Notizen"],
          // 6th column (Notizen) stays empty '' for handwritten teacher notes.
          rows: [
            ["0\u20135 min", "Einstieg", "", "", "", ""],
            ["5\u201325 min", "Erarbeitung", "", "", "", ""],
            ["25\u201340 min", "Sicherung", "", "", "", ""],
            ["40\u201345 min", "Abschluss", "", "", "", ""]
          ]
        }
      ]
    }
  ]
};
var quellensammlung = {
  id: "quellensammlung",
  title: "Quellensammlung",
  description: "One-page German source collection: numbered source text (line numbers every 5) + Worterkl\xE4rungen hint callout",
  locale: "de",
  sheets: [
    {
      id: "s1",
      title: "Quellensammlung",
      geometry: { paper: "a4", orientation: "portrait", margin: MARGIN2, targetPages: 1 },
      starterBlocks: [
        { type: "header", fields: { titel: "Quellensammlung", fach: "", klasse: "", datum: "", name: "" } },
        { type: "source_text", title: "Quelle M1", lineNumbers: { every: 5, start: 1 }, body: "Quellentext hier einf\xFCgen." },
        { type: "callout", tone: "hint", body: "**Worterkl\xE4rungen:** Begriff = Erkl\xE4rung." }
      ]
    }
  ]
};
var TEACHING_DE = {
  id: "teaching-de",
  title: "German Didaktik",
  description: "German teaching pack (locale de): arbeitsblatt, verlaufsplan, quellensammlung \u2014 German print labels, English UI",
  locale: "de",
  templates: [arbeitsblatt, verlaufsplan, quellensammlung]
};

// src/packs/index.ts
var PACKS = [TEACHING_DE, ACADEMIC];
var ALL_PACK_IDS = PACKS.map((p) => p.id);
function resolveActivePacks(config) {
  const requested = Array.isArray(config?.packs) && config.packs.length > 0 ? config.packs : ALL_PACK_IDS;
  const out = [];
  for (const id of requested) {
    const pack = PACKS.find((p) => p.id === id);
    if (pack) out.push(pack);
  }
  return out;
}

// src/host/index.ts
var name = "dsh-galley-templates";
var inject = ["galley"];
var PACK_IDS = ALL_PACK_IDS;
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}
function apply(ctx, config) {
  try {
    const activePacks = Array.isArray(config?.packs) && config.packs.length > 0 ? config.packs : ALL_PACK_IDS;
    const packs = resolveActivePacks({ packs: [...activePacks] });
    const galley = ctx.galley;
    if (!galley || typeof galley.registerTemplate !== "function") {
      ctx.logger?.(name)?.warn?.("ctx.galley service missing \u2014 packs not mounted (dsh-galley absent?)");
      return;
    }
    const disposers = [];
    for (const pack of packs) {
      for (const blueprint of pack.templates) {
        disposers.push(galley.registerTemplate(blueprint));
      }
      for (const preflight of pack.preflights ?? []) {
        disposers.push(galley.registerPreflight(preflight.id, preflight.check));
      }
    }
    for (const id of activePacks) {
      if (!packs.some((p) => p.id === id)) {
        ctx.logger?.(name)?.warn?.(`unknown pack '${String(id)}' skipped`);
      }
    }
    ctx.effect(
      () => () => {
        for (const dispose of disposers) {
          dispose();
        }
      },
      "galley-templates: packs"
    );
  } catch (error) {
    ctx.logger?.(name)?.warn?.("pack mounting failed: %s", errorMessage(error));
  }
}
export {
  PACK_IDS,
  apply,
  inject,
  name
};
//# sourceMappingURL=index.js.map
