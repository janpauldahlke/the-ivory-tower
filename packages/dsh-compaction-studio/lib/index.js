// src/shared/types.ts
var PLUGIN = "dsh-compaction-studio";
var VERSION = "0.1.1";

// src/core/config.ts
var VALID_LANGUAGE_POLICIES = Object.freeze([
  "preserve-conversation",
  "en",
  "de"
]);
var MAX_EXTRA_PRESERVE_RULES = 5;
var MAX_EXTRA_RULE_LENGTH = 200;
var MAX_EXTRA_RULES_TOTAL_LENGTH = 600;
var ALLOWED_KEYS = /* @__PURE__ */ new Set(["enabled", "languagePolicy", "extraPreserveRules"]);
var EMPTY_RULES = Object.freeze([]);
var DEFAULT_STUDIO_CONFIG = Object.freeze({
  enabled: true,
  languagePolicy: "preserve-conversation",
  extraPreserveRules: EMPTY_RULES
});
function resolveStudioConfig(rawConfig) {
  if (rawConfig === void 0) {
    return DEFAULT_STUDIO_CONFIG;
  }
  if (rawConfig === null || typeof rawConfig !== "object" || Array.isArray(rawConfig)) {
    throw new Error("StudioCompactionConfig: expected a configuration object");
  }
  const record = rawConfig;
  for (const key of Object.keys(record)) {
    if (!ALLOWED_KEYS.has(key)) {
      throw new Error(`StudioCompactionConfig: unknown key "${key}"`);
    }
  }
  let enabled = true;
  if (record.enabled !== void 0) {
    if (typeof record.enabled !== "boolean") {
      throw new Error('StudioCompactionConfig: "enabled" must be a boolean');
    }
    enabled = record.enabled;
  }
  let languagePolicy = "preserve-conversation";
  if (record.languagePolicy !== void 0) {
    if (typeof record.languagePolicy !== "string" || !VALID_LANGUAGE_POLICIES.includes(record.languagePolicy)) {
      throw new Error(
        `StudioCompactionConfig: invalid "languagePolicy" "${String(record.languagePolicy)}" (expected "preserve-conversation", "en", or "de")`
      );
    }
    languagePolicy = record.languagePolicy;
  }
  let extraPreserveRules = EMPTY_RULES;
  if (record.extraPreserveRules !== void 0) {
    if (!Array.isArray(record.extraPreserveRules)) {
      throw new Error('StudioCompactionConfig: "extraPreserveRules" must be an array of strings');
    }
    if (record.extraPreserveRules.length > MAX_EXTRA_PRESERVE_RULES) {
      throw new Error(
        `StudioCompactionConfig: "extraPreserveRules" exceeds max ${MAX_EXTRA_PRESERVE_RULES} items (received ${record.extraPreserveRules.length})`
      );
    }
    const normalized = [];
    let totalChars = 0;
    for (let i = 0; i < record.extraPreserveRules.length; i++) {
      const item = record.extraPreserveRules[i];
      if (typeof item !== "string") {
        throw new Error(`StudioCompactionConfig: "extraPreserveRules[${i}]" must be a string`);
      }
      if (item.includes("\r") || item.includes("\n")) {
        throw new Error(
          `StudioCompactionConfig: "extraPreserveRules[${i}]" must be single-line (no CR/LF)`
        );
      }
      const trimmed = item.trim();
      if (trimmed.length === 0) {
        throw new Error(
          `StudioCompactionConfig: "extraPreserveRules[${i}]" must not be empty`
        );
      }
      if (trimmed.length > MAX_EXTRA_RULE_LENGTH) {
        throw new Error(
          `StudioCompactionConfig: "extraPreserveRules[${i}]" exceeds max ${MAX_EXTRA_RULE_LENGTH} chars (received ${trimmed.length})`
        );
      }
      totalChars += trimmed.length;
      if (totalChars > MAX_EXTRA_RULES_TOTAL_LENGTH) {
        throw new Error(
          `StudioCompactionConfig: "extraPreserveRules" total length exceeds max ${MAX_EXTRA_RULES_TOTAL_LENGTH} chars (received ${totalChars})`
        );
      }
      normalized.push(trimmed);
    }
    extraPreserveRules = normalized.length === 0 ? EMPTY_RULES : Object.freeze(normalized);
  }
  return Object.freeze({
    enabled,
    languagePolicy,
    extraPreserveRules
  });
}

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
function buildStudioCompactionInstruction(config) {
  const resolved = resolveStudioConfig(config);
  const languageRule = LANGUAGE_RULE_LINES[resolved.languagePolicy];
  const lines = [
    "You are now acting as the context compaction engine for a document, research, and curriculum co-authoring studio. Condense the conversation ABOVE into a structured editorial checkpoint so work can resume seamlessly with zero loss of essential context, provenance, or constraints.",
    "",
    "Output EXACTLY the Markdown structure below: keep every `##` section heading verbatim and in this exact order. Use concise, information-dense bullets rather than prose paragraphs. Write `(none)` for any empty section \u2014 never omit or rename a section.",
    "",
    "## Editorial & Authoring Goal",
    "- [the user's original and evolving document, research, or unit-planning intent; quote key user phrasing verbatim where wording matters]",
    "",
    "## Active Workbenches & Unit Spine",
    "- [active galley packetIds (e.g. p-\u2026), templateIds, blockIds (e.g. b1, b2), sheetIds (e.g. s1), review mode (`Auto` vs `Review`), almanac unit/lesson slots, and active functional gear or subject lens]",
    "",
    "## Vetted Sources, Quotes & Media",
    "- [exact fundusIds (e.g. pas-\u2026, src-\u2026), quoteSha256 hashes, bibliographic citations/locators, vetted URLs, web-mission IDs, media asset IDs (e.g. a1), plateIds (e.g. plt-\u2026), and key verbatim quotes or data points in play]",
    "",
    "## Craft, Didactic & House-Style Constraints",
    '- [audience/grade/reading-level targets, operator or rubric constraints, page/layout budgets (maxPages, overflow limits), tone rules, and explicit user corrections or "do not" instructions]',
    "",
    "## Open Reviews & Diagnostics",
    "- [unresolved annotations/Randnotizen, stale `dependsOn` blocks, preflight/quote-hash warnings, or rejected proposals]",
    "",
    "## Pending Work",
    "- [explicitly requested work not yet completed, respecting staged-draft boundaries]",
    "",
    "## Next Step",
    "- [the single immediate next action directly aligned with the user's most recent request, or `(none)`]",
    "",
    "Rules:",
    `- ${languageRule}`,
    "- Keep the exact English `##` headings above unchanged regardless of bullet language so tools can parse checkpoints deterministically.",
    "- Preserve ALL exact identifiers verbatim: `packetId`s, `blockId`s, `fundusId`s, `quoteSha256` hashes, `mission_id`s, file paths, URLs, dates, numbers, citations, and quoted primary-source fragments. Never paraphrase away an ID or hash.",
    "- Capture user feedback, rejections, and explicit corrections faithfully.",
    "- Do NOT mention this summarization request or acknowledge that context was compacted.",
    "- Output ONLY the Markdown checkpoint text: do NOT call any tools, do NOT emit images, and do NOT wrap the output in outer XML/code fences.",
    "- If the conversation above already contains a <compacted-summary> block, it is a PRIOR checkpoint: do not copy it verbatim \u2014 keep still-valid facts, drop superseded ones, and merge newer developments into one consolidated checkpoint under the same headings."
  ];
  for (const extraRule of resolved.extraPreserveRules) {
    lines.push(`- ${extraRule}`);
  }
  return lines.join("\n");
}

// src/core/interceptor.ts
var COMPACTION_SUMMARY_MARKER = "<compacted-summary>";
function buildFrozenCompactionUserMessage(instructionText) {
  const textPart = Object.freeze({
    type: "text",
    text: instructionText
  });
  const content = Object.freeze([textPart]);
  return Object.freeze({
    role: "user",
    content
  });
}
function isCompactionInstructionMessage(message) {
  if (!message || typeof message !== "object") {
    return false;
  }
  const msg = message;
  if (msg.role !== "user" || !Array.isArray(msg.content)) {
    return false;
  }
  let concatenatedText = "";
  for (const part of msg.content) {
    if (part && typeof part === "object" && part.type === "text" && typeof part.text === "string") {
      concatenatedText += part.text;
    }
  }
  return concatenatedText.includes(COMPACTION_SUMMARY_MARKER);
}
function isFrozenCompactionMessage(value) {
  return Boolean(value) && typeof value === "object" && value.role === "user" && Array.isArray(value.content);
}
function rewriteCompactionOptions(options, replacement) {
  if (!options || typeof options !== "object" || !Array.isArray(options.messages)) {
    return null;
  }
  const len = options.messages.length;
  if (len < 1) {
    return null;
  }
  const lastMessage = options.messages[len - 1];
  if (!isCompactionInstructionMessage(lastMessage)) {
    return null;
  }
  let trailingMessage;
  if (typeof replacement === "string") {
    trailingMessage = buildFrozenCompactionUserMessage(replacement);
  } else if (isFrozenCompactionMessage(replacement)) {
    trailingMessage = replacement;
  } else {
    trailingMessage = buildFrozenCompactionUserMessage(
      buildStudioCompactionInstruction(replacement)
    );
  }
  const nextMessages = Object.freeze([...options.messages.slice(0, -1), trailingMessage]);
  return Object.freeze({
    ...options,
    messages: nextMessages
  });
}
function safeWarn(onWarn, message) {
  if (!onWarn) return;
  try {
    onWarn(message);
  } catch {
  }
}
function createCompactionStreamHandler(init = {}) {
  const resolvedConfig = resolveStudioConfig(init.config);
  const instructionText = buildStudioCompactionInstruction(resolvedConfig);
  const frozenTrailingMessage = buildFrozenCompactionUserMessage(instructionText);
  const rewritten = /* @__PURE__ */ new WeakSet();
  return function compactionStreamListener(options, next) {
    if (!resolvedConfig.enabled || !options || typeof options !== "object" || options.purpose !== "compaction" || rewritten.has(options)) {
      return next();
    }
    const rewrittenOptions = rewriteCompactionOptions(options, frozenTrailingMessage);
    if (!rewrittenOptions) {
      safeWarn(
        init.onWarn,
        'purpose="compaction" stream did not match expected trailing <compacted-summary> user instruction; failing open without rewrite'
      );
      return next();
    }
    const selfRuntime = this && typeof this.stream === "function" ? this : void 0;
    const runtime = selfRuntime ?? init.getRuntime?.();
    if (!runtime || typeof runtime.stream !== "function") {
      safeWarn(
        init.onWarn,
        'purpose="compaction" stream lacked an active LlmRuntime.stream receiver; failing open without rewrite'
      );
      return next();
    }
    rewritten.add(rewrittenOptions);
    return runtime.stream(rewrittenOptions);
  };
}

// src/core/index.ts
function probeHealth() {
  return { ok: true, plugin: PLUGIN, version: VERSION };
}

// src/host/index.ts
var name = PLUGIN;
var inject = ["llm"];
function apply(ctx, rawConfig) {
  const config = resolveStudioConfig(rawConfig);
  const handler = createCompactionStreamHandler({
    config,
    getRuntime: () => ctx.llm && typeof ctx.llm.stream === "function" ? ctx.llm : void 0,
    onWarn: (message) => {
      try {
        ctx.logger?.(PLUGIN)?.warn?.("[%s] %s", PLUGIN, message);
      } catch {
      }
    }
  });
  const dispose = ctx.on("llm/stream", handler, { global: true });
  ctx.effect(() => dispose, "dsh-compaction-studio: llm/stream");
  try {
    ctx.logger?.(PLUGIN)?.debug?.(
      "%s@%s mounted (enabled=%s, languagePolicy=%s, extraRules=%d)",
      PLUGIN,
      VERSION,
      config.enabled,
      config.languagePolicy,
      config.extraPreserveRules.length
    );
  } catch {
  }
}
export {
  COMPACTION_SUMMARY_MARKER,
  DEFAULT_STUDIO_CONFIG,
  LANGUAGE_RULE_LINES,
  PLUGIN,
  SECTION_HEADINGS,
  VERSION,
  apply,
  buildFrozenCompactionUserMessage,
  buildStudioCompactionInstruction,
  createCompactionStreamHandler,
  inject,
  isCompactionInstructionMessage,
  name,
  probeHealth,
  resolveStudioConfig,
  rewriteCompactionOptions
};
//# sourceMappingURL=index.js.map
