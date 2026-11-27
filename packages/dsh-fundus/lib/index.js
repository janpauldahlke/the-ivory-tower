// src/shared/types.ts
var PLUGIN = "dsh-fundus";
var VERSION = "0.1.0";

// src/core/vault.ts
import { DatabaseSync } from "node:sqlite";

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
