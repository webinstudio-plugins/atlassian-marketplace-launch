import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { getLicenseStatus as status, formatLicenseBanner } from "./licenseGuard.js";

test("active Marketplace entitlement", () => {
  const result = status({ license: { active: true, isEvaluation: false } });
  assert.equal(result.allowed, true);
  assert.equal(result.isMarketplacePaid, true);
  assert.equal(result.state, "active");
});
test("evaluation access has a distinct banner and status", () => {
  const result = status({ license: { active: true, isEvaluation: true } });
  assert.equal(result.isEvaluation, true);
  assert.equal(result.isMarketplacePaid, false);
  assert.equal(result.allowed, true);
  assert.equal(result.banner.tone, "info");
});
test("inactive trial cannot enter through demo fallback", () => {
  for (const mode of ["development", "marketplace", "unlicensed", "direct-share"])
    assert.equal(status({ license: { active: false, isEvaluation: true } }, { mode }).allowed, false);
});
test("missing license in explicitly unlicensed builds", () => {
  for (const mode of ["development", "unlicensed", "direct-share"]) {
    const result = status({}, { mode });
    assert.equal(result.state, "demo");
    assert.equal(result.allowed, true);
    assert.equal(result.isMarketplacePaid, false);
  }
});
test("missing paid license fails closed including client-supplied mode", () => {
  assert.equal(status({ mode: "direct-share" }).allowed, false);
  assert.equal(status().state, "unverified");
});
test("malformed records and ambiguous flags fail closed", () => {
  for (const active of ["true", null, 1, {}])
    assert.equal(status({ license: { active, isActive: true } }).allowed, false);
  assert.equal(status({ license: {} }, { mode: "direct-share" }).allowed, false);
  assert.throws(() => status({}, { mode: "typo" }));
});
test("canonical active flag wins over legacy alias", () => {
  assert.equal(status({ license: { active: false, isActive: true } }).allowed, false);
  assert.equal(status({ license: { isActive: true, state: "trial" } }).state, "evaluation");
});
test("UI and Rovo can serialize the same banner without identifiers", () => {
  const result = status({ license: { active: false, supportEntitlementNumber: "secret" } });
  assert.deepEqual(result.banner, { tone: "warning", message: "License inactive. Ask your site admin to review the app subscription." });
  assert.ok(!JSON.stringify(result).includes("secret"));
  assert.equal(formatLicenseBanner("unknown").tone, "warning");
});
test("CommonJS require and ESM import expose the same function", () => {
  assert.equal(createRequire(import.meta.url)("./licenseGuard.js").getLicenseStatus, status);
});
