import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

test("dry-run, atomic apply, repeat apply, app identity and original protection", async t => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const fixture = await mkdtemp(path.join(root, ".patch-test-"));
  t.after(() => rm(fixture, {recursive:true,force:true}));
  const script = path.join(fixture,"license-patches","apply-paid-mode.mjs");
  await mkdir(path.dirname(script));
  await copyFile(new URL("./apply-paid-mode.mjs",import.meta.url),script);
  const invoke = (...args) => spawnSync(process.execPath,[script,...args],{encoding:"utf8"});
  for (const [id,panel] of [["shipguard","shipguard-issue-panel"],["dealdesk","dealdesk-approval-panel"],["medcapa","medcapa-gxp-panel"]]) {
    const dir = path.join(fixture,"commercial-clones",id);
    const file = path.join(dir,"manifest.yml");
    await mkdir(dir,{recursive:true});
    const source = ["modules:","  jira:issuePanel:","    - key: " + panel,"app: # commercial",
      ...(id === "medcapa" ? ["  licensing:","    enabled: false # preserve"] : []),
      "  id: commercial-test","  runtime:","    name: nodejs24.x",""].join("\r\n");
    await writeFile(file,source);
    assert.equal(invoke(id,"--clone","--dry-run").status,0);
    assert.equal(await readFile(file,"utf8"),source);
    assert.equal(invoke(id,"--clone","--apply").status,0);
    const updated = await readFile(file,"utf8");
    assert.match(updated,/licensing:\r\n    enabled: true/);
    assert.ok(updated.includes("# commercial"));
    if (id === "medcapa") assert.ok(updated.includes("true # preserve"));
    assert.match(invoke(id,"--clone","--apply").stdout,/Already enabled/);
    assert.equal(await readFile(file,"utf8"),updated);
    assert.notEqual(invoke(id,"--apply").status,0);
    await writeFile(file,source.replace(panel,"different-app"));
    assert.notEqual(invoke(id,"--clone","--apply").status,0);
    assert.equal(await readFile(file,"utf8"),source.replace(panel,"different-app"));
  }
});
