// src/shared/types.ts
var PLUGIN = "dsh-ivory-shell";
var VERSION = "0.0.1";

// src/core/index.ts
function probeHealth() {
  return { ok: true, plugin: PLUGIN, version: VERSION };
}
export {
  PLUGIN,
  VERSION,
  probeHealth
};
//# sourceMappingURL=core.mjs.map
