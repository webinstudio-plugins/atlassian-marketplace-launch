import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "parse5";
import { SaxesParser } from "saxes";
import config from "../docs/assets/config.js";

const root = path.resolve(fileURLToPath(new URL("../", import.meta.url)));
const siteRoot = path.join(root, "docs");
const assets = path.join(root, "marketplace-assets");
const listing = path.join(root, "LISTING_SHEETS.md");
const pages = ["index","pricing","privacy","terms","security","support"];
const ids = new Map();
const refs = [];
const svgMeta = new Map();
let phoneScans = 0;
let checkedLinks = 0;

async function walk(dir) {
  const out = [];
  for (const item of await readdir(dir, {withFileTypes:true})) {
    const file = path.join(dir,item.name);
    if (item.isDirectory()) out.push(...await walk(file));
    else if (item.isFile()) out.push(file);
    else throw Error("Unexpected linked file in publish tree: " + file);
  }
  return out;
}

// Reject phone URIs, long dial strings, common domestic groupings and international forms.
// SVG geometry uses space-separated coordinates that can resemble local numbers.
function checkPhones(file, source) {
  const text = source.normalize("NFKC").replace(/\b(?:d|points|viewBox|transform)="[-+\da-z.,()\s]+"/gi, "");
  const patterns = [
    /(?:tel|sms|callto)\s*:/i,
    /(?<![\w])\d{7,15}(?![\w])/,
    /(?:^|[^\w])\+\d(?:[\s().-]*\d){7,14}(?!\d)/,
    /(?:^|[^\w])\(?0\d{1,3}\)?[ .-]?\d{3,4}[ .-]?\d{4}(?!\d)/,
    /(?:^|[^\w])(?:\(\d{3}\)[ .-]?|\d{3}[ .-])\d{3}[ .-]\d{4}(?!\d)/,
    /(?:^|[^\w])\d{3}[-.]\d{4}(?!\d)/,
    /(?:^|[^\w])(?:\d{2}[ .-]){4}\d{2}(?!\d)/
  ];
  assert.ok(!patterns.some(regex => regex.test(text)), "Possible phone contact in " + path.relative(root,file));
}

function anchor(file,id) {
  if (!ids.has(file)) ids.set(file,new Set());
  assert.ok(!ids.get(file).has(id), "Duplicate fragment " + id + " in " + file);
  ids.get(file).add(id);
}
function cssRefs(file,css) {
  for (const m of css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)|@import\s+["']([^"']+)["']/gi)) refs.push([file,m[1] || m[2]]);
}
function checkHtml(file,body) {
  const errors = [];
  const tree = parse(body,{onParseError: error => errors.push(error.code)});
  assert.deepEqual(errors, [], "HTML parse errors in " + file + ": " + errors);
  function visit(node) {
    const attrs = Object.fromEntries((node.attrs || []).map(a => [a.name,a.value]));
    if (attrs.id) anchor(file,attrs.id);
    for (const name of ["href","src","action","poster"]) if (attrs[name] !== undefined) refs.push([file,attrs[name]]);
    if (attrs.srcset) for (const src of attrs.srcset.split(",")) refs.push([file,src.trim().split(/\s/)[0]]);
    if (attrs.style) cssRefs(file,attrs.style);
    if (node.tagName === "style") cssRefs(file,node.childNodes.map(n => n.value).join(""));
    if (node.nodeName === "#text") checkPhones(file,node.value);
    for (const val of Object.values(attrs)) checkPhones(file,val);
    for (const child of node.childNodes || []) visit(child);
  }
  visit(tree);
}
function checkSvg(file,body) {
  const parser = new SaxesParser({xmlns:true});
  let meta;
  parser.on("doctype", () => { throw Error("Unexpected SVG doctype in " + file); });
  parser.on("opentag", tag => {
    if (!meta) {
      assert.equal(tag.local,"svg",file);
      assert.equal(tag.uri,"http://www.w3.org/2000/svg",file);
      meta = [Number(tag.attributes.width?.value),Number(tag.attributes.height?.value)];
    }
    for (const attr of Object.values(tag.attributes)) {
      if (attr.local === "id") anchor(file,attr.value);
      if (attr.local === "href") refs.push([file,attr.value]);
      cssRefs(file,attr.value);
    }
  });
  parser.write(body).close();
  assert.ok(meta, "Missing SVG root in " + file);
  svgMeta.set(file,meta);
}
async function checkLink(file,ref) {
  const base = "https://portal.invalid/";
  const localPath = file === listing ? "LISTING_SHEETS.md" : path.relative(siteRoot,file).split(path.sep).join("/");
  const url = new URL(ref, new URL(localPath,base));
  if (url.protocol === "mailto:") return;
  assert.ok(["https:","http:"].includes(url.protocol), "Unsupported URL scheme in " + file);
  const published = url.hostname === config.CUSTOM_DOMAIN_PLACEHOLDER;
  if (!published && url.origin !== new URL(base).origin) return;
  let dest;
  const dir = published ? siteRoot : file === listing ? root : file.startsWith(assets + path.sep) ? assets : siteRoot;
  const pathname = decodeURIComponent(ref.split(/[?#]/,1)[0]);
  if (published || pathname.startsWith("/")) dest = path.resolve(dir,"." + decodeURIComponent(url.pathname));
  else dest = pathname ? path.resolve(path.dirname(file),pathname) : file;
  assert.ok(dest === dir || dest.startsWith(dir + path.sep), "Link escapes root: " + ref);
  if (url.pathname.endsWith("/")) dest = path.join(dest,"index.html");
  assert.ok((await stat(dest).catch(() => null))?.isFile(), "Missing link in " + file + ": " + ref);
  // Pages on a Linux host need exact filename case even when verified on Windows.
  let entry = dest;
  while (entry !== root && entry !== path.dirname(entry)) {
    assert.ok((await readdir(path.dirname(entry))).includes(path.basename(entry)), "Case mismatch: " + ref);
    entry = path.dirname(entry);
  }
  if (url.hash) assert.ok(ids.get(dest)?.has(decodeURIComponent(url.hash.slice(1))), "Missing fragment in " + file + ": " + ref);
  checkedLinks++;
}

const docs = await walk(siteRoot);
const graphics = await walk(assets);
for (const page of pages) assert.ok(docs.includes(path.join(siteRoot,page + ".html")), "Missing page " + page);
for (const file of [...docs,listing,...graphics.filter(f => f.endsWith(".svg"))]) {
  const body = await readFile(file,"utf8");
  if (file === listing || docs.includes(file)) { checkPhones(file,body); phoneScans++; }
  if (file.endsWith(".html")) checkHtml(file,body);
  if (file.endsWith(".css")) cssRefs(file,body);
  if (file.endsWith(".svg")) checkSvg(file,body);
  if (file === listing) for (const m of body.matchAll(/\[[^\]]+\]\(([^)\s]+)\)|https:\/\/apps\.webinstudio\.co\.kr\/[^\s|)]*/g)) refs.push([file,m[1] || m[0]]);
}
for (const [file,ref] of refs) await checkLink(file,ref);
assert.equal((await readFile(path.join(siteRoot,"CNAME"),"utf8")).trim(),config.CUSTOM_DOMAIN_PLACEHOLDER);
for (const app of config.apps) {
  for (const [kind,width,height] of [["icon",144,144],["banner",1120,548]]) {
    const base = path.join(assets,app.id + "-" + kind);
    assert.deepEqual(svgMeta.get(base + ".svg"),[width,height]);
    assert.deepEqual(await pngSize(base + ".png"),[width,height]);
  }
  for (const n of [1,2,3]) for (const [kind,width,height] of [["full",1840,900],["crop",580,330]]) {
    assert.deepEqual(await pngSize(path.join(assets,app.id + "-highlight-" + n + "-" + kind + ".png")),[width,height]);
  }
}
async function pngSize(file) {
  const bytes = await readFile(file);
  assert.equal(bytes.subarray(0,8).toString("hex"),"89504e470d0a1a0a",file);
  return [bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
}
console.log("Verified " + pages.length + " required pages, " + checkedLinks + " internal references, " + phoneScans + " phone-free publication files, " + svgMeta.size + " well-formed SVGs, 24 Marketplace PNG dimensions and the custom domain.");
