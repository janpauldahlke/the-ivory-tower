window.__ModuleLoader__.load({ id: "dsh-morgue", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.ts
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);

// src/shared/types.ts
var PLUGIN = "dsh-morgue";
var API_ROUTES = Object.freeze({
  HEALTH: "/api/morgue/health",
  REPLAY: "/api/morgue/replay",
  CERTIFICATE: "/api/morgue/certificate",
  MODE: "/api/morgue/mode"
});
var MORGUE_ACTION_TYPES = Object.freeze([
  "PACKET_OPENED",
  "PACKET_UPDATED",
  "BLOCK_COMMITTED",
  "PROPOSAL_STAGED",
  "PROPOSAL_ACCEPTED",
  "PROPOSAL_REJECTED",
  "ANNOTATION_ADDED",
  "ANNOTATION_EDITED",
  "ANNOTATION_REMOVED",
  "ANNOTATION_APPROVED",
  "ANNOTATION_REOPENED",
  "QUOTE_VERIFIED",
  "QUOTE_DRIFT_FLAGGED",
  "MISSION_VERIFIED",
  "GUARD_BLOCKED",
  "COLOPHON_UPDATED",
  "SHEET_UPDATED",
  "HISTORY_STEPPED",
  "ASSET_STAGED",
  "DOCUMENT_EXPORTED",
  "ATTACHMENT_ADMITTED"
]);

// src/client/index.ts
var name = PLUGIN;
var inject = [];
function apply() {
}
return module.exports; } });
//# sourceMappingURL=client.js.map
