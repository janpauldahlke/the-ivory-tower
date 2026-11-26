// src/shared/types.ts
var PLUGIN = "dsh-compaction-studio";
var VERSION = "0.0.1";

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
