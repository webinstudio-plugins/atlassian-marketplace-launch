import { randomUUID } from "node:crypto";
import { readFile, realpath, stat, writeFile, rename, unlink, open } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { parseDocument } from "yaml";

const root = fileURLToPath(new URL("../", import.meta.url));
const apps = {
  shipguard: ["shipguard-forge/app", "shipguard-issue-panel"],
  dealdesk: ["dealdesk-forge", "dealdesk-approval-panel"],
  medcapa: ["medcapa-forge", "medcapa-gxp-panel"]
};

function parseYaml(source) {
  const doc = parseDocument(source, { uniqueKeys: true });
  if (doc.errors.length || doc.warnings.length) throw Error("Invalid or ambiguous manifest YAML");
  return doc;
}

function patch(source, panel) {
  const doc = parseYaml(source);
  const before = doc.toJS();
  if (!before.modules?.["jira:issuePanel"]?.some(item => item.key === panel) || !before.app?.id)
    throw Error("Manifest does not match the selected application");
  const enabled = before.app.licensing?.enabled;
  if (enabled === true) return source;
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  let updated;
  if (enabled === false) {
    const node = doc.getIn(["app", "licensing", "enabled"], true);
    const [start, end] = node.range;
    updated = source.slice(0, start) + "true" + source.slice(end);
  } else {
    if (Object.hasOwn(before.app, "licensing")) throw Error("Review existing nonstandard app.licensing mapping");
    if (!/^app:[ \t]*(?:#.*)?\r?$/m.test(source)) throw Error("Expected block-style app mapping");
    updated = source.replace(/^app:[^\n]*\n/m, line => line + "  licensing:" + newline + "    enabled: true" + newline);
  }
  before.app.licensing ??= {};
  before.app.licensing.enabled = true;
  if (!isDeepStrictEqual(before, parseYaml(updated).toJS())) throw Error("Patch verification failed");
  return updated;
}

function inside(parent, child) {
  const rel = path.relative(parent, child);
  return rel !== "" && rel !== ".." && !rel.startsWith(".." + path.sep) && !path.isAbsolute(rel);
}

async function main() {
  const [id, ...args] = process.argv.slice(2);
  if (!Object.hasOwn(apps, id) || args.some(arg => !["--apply", "--dry-run", "--clone"].includes(arg))
    || args.includes("--apply") && args.includes("--dry-run")) {
    throw Error("Usage: node license-patches/apply-paid-mode.mjs <shipguard|dealdesk|medcapa> [--clone] [--dry-run|--apply]");
  }
  const apply = args.includes("--apply");
  const clone = args.includes("--clone");
  if (apply && !clone) throw Error("Apply requires --clone. Original manifests are read-only.");
  const [project, panel] = apps[id];
  const candidate = clone ? path.join(root, "commercial-clones", id, "manifest.yml")
    : path.resolve(root, "..", project, "manifest.yml");
  const target = await realpath(candidate);
  if (clone && (!inside(await realpath(root), target) || path.relative(path.resolve(await realpath(root), "commercial-clones", id, "manifest.yml"), target) !== ""))
    throw Error("Clone manifest must be a regular path inside the launch workspace");
  const source = await readFile(target, "utf8");
  const updated = patch(source, panel);
  console.log(target);
  if (source === updated) { console.log("Already enabled."); return; }
  if (!apply) {
    console.log("Dry run. Proposed app.licensing.enabled = true");
    console.log(updated.slice(updated.search(/^app:/m)).split(/\r?\n/).slice(0, 7).join("\n"));
    return;
  }
  const lockPath = target + ".paid-mode.lock";
  const lock = await open(lockPath, "wx");
  const temp = target + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temp, updated, { flag: "wx", mode: (await stat(target)).mode });
    if (await readFile(target, "utf8") !== source) throw Error("Manifest changed during patch. Retry.");
    await rename(temp, target);
    console.log("Enabled licensing on the commercial clone.");
  } finally {
    await unlink(temp).catch(error => { if (error.code !== "ENOENT") throw error; });
    await lock.close();
    await unlink(lockPath);
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
