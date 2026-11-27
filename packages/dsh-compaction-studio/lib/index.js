// src/shared/types.ts
var PLUGIN = "dsh-compaction-studio";
var VERSION = "0.1.0";

// src/core/config.ts
var VALID_LANGUAGE_POLICIES = Object.freeze([
  "preserve-conversation",
  "en",
  "de"
]);
var EMPTY_RULES = Object.freeze([]);
var DEFAULT_STUDIO_CONFIG = Object.freeze({
  enabled: true,
  languagePolicy: "preserve-conversation",
  extraPreserveRules: EMPTY_RULES
});

// src/core/prompt.ts
var SECTION_HEADINGS = Object.freeze([
  "## Editorial & Authoring Goal",
  "## Active Workbenches & Unit Spine",
  "## Vetted Sources, Quotes & Media",
  "## Craft, Didactic & House-Style Constraints",
  "## Open Reviews & Diagnostics",
  "## Pending Work",
  "## Next Step"
]);
var LANGUAGE_RULE_LINES = Object.freeze({
  "preserve-conversation": "Write bullet content in the dominant human language used by the user in the conversation (for example, German if the user writes in German, English if in English); preserve original-language source quotes verbatim.",
  en: "Write concise English bullet content; preserve non-English primary-source quotes and proper terms verbatim where relevant.",
  de: "Write concise German bullet content (pr\xE4zise Stichpunkte auf Deutsch); preserve non-German primary-source quotes and technical identifiers verbatim."
});

// src/core/index.ts
function probeHealth() {
  return { ok: true, plugin: PLUGIN, version: VERSION };
}

// src/host/index.ts
var name = PLUGIN;
var inject = [];
function apply(ctx) {
  try {
    ctx.logger?.(PLUGIN)?.debug?.("%s@%s mounted", PLUGIN, VERSION);
  } catch {
  }
}
export {
  PLUGIN,
  VERSION,
  apply,
  inject,
  name,
  probeHealth
};
//# sourceMappingURL=index.js.map
