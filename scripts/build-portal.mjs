import { readFile, writeFile } from "node:fs/promises";
import config from "../docs/assets/config.js";

const { apps, pricing, platform, VENDOR_NAME: vendor, CONTACT_EMAIL: email } = config;
const docs = new URL("../docs/", import.meta.url);
async function publish(name, content) {
  const dest = new URL(name, docs);
  if (process.argv.includes("--check")) {
    const existing = (await readFile(dest, "utf8")).replaceAll("\r\n", "\n");
    if (existing !== content.replaceAll("\r\n", "\n")) throw Error("Rebuild stale asset: " + name);
  } else {
    await writeFile(dest, content);
  }
}
const mark = '<svg class="mark" width="32" height="30" viewBox="0 0 32 30" aria-hidden="true"><path fill="currentColor" d="M0 4h7l5 15 4-12 4 12 5-15h7L22 28h-5l-2-7-2 7H9z"/></svg>';
const brand = '<a class="brand" href="index.html">' + mark + vendor + '</a>';
const links = {index:"Overview",pricing:"Pricing",security:"Security",support:"Support",privacy:"Privacy",terms:"Terms"};
const nav = (key, current) => `<a href="${key}.html"${current === key ? ' aria-current="page"' : ""}>${links[key]}</a>`;
const mail = `<a href="mailto:${email}">${email}</a>`;
const guides = apps.map(app => `<a href="support.html#${app.id}">${app.name}</a>`).join("");
const cards = apps.map(app => `<article class="app-card"><img width="42" height="42" src="assets/${app.id}-icon.svg" alt=""><span class="audience">${app.audience}</span><h3>${app.name}</h3><p>${app.description}</p><a class="card-link" href="support.html#${app.id}" aria-label="Read the ${app.name} guide">View app guide <span aria-hidden="true">↗</span></a></article>`).join("");
const options = apps.map(app => `<option value="${app.id}">${app.name}</option>`).join("");
const tables = apps.map(app => `<section class="rate-block"><h2><img alt="" width="32" height="32" src="assets/${app.id}-icon.svg"> ${app.name}</h2><table><caption>Proposed Standard monthly rates in USD</caption><thead><tr><th scope="col">Jira users</th><th scope="col">Per seat in band</th></tr></thead><tbody><tr><th scope="row">0–${pricing.freeMax}</th><td>Free</td></tr>${pricing.bands.map((band, index) => `<tr><th scope="row">${band.label}</th><td>$${(app.rates[index] / 100).toFixed(2)}</td></tr>`).join("")}</tbody></table></section>`).join("");
const fields = [
  ["seats", "Licensed Jira users", 50, 0, 100000, 1],
  ["reviews", "Reviews per month", 40, 0, 100000, 1],
  ["minutes", "Minutes saved per review", 15, 0, 10000, "any"],
  ["hourly", "Value per hour (USD)", 60, 0, 10000, "any"]
].map(([name,label,value,min,max,step]) => `<label>${label}<input required type="number" name="${name}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`);
const calc = `<section class="calculator" id="calculator"><div><span class="eyebrow">Cost planning</span><h2>Pricing &amp; ROI calculator</h2><p>Estimate the subscription cost and what recovered review time could be worth to your team.</p><a href="pricing.html">View pricing bands →</a></div><div><form id="estimate-form"><label>Application<select name="app">${options}</select></label>${fields[0]}<label>Billing cycle<select name="cycle"><option value="monthly">Monthly</option><option value="annual">Annual · ~17% savings</option></select></label>${fields.slice(1).join("")}</form><div id="estimate" aria-live="polite" aria-atomic="true"><span class="result-label">Estimated subscription</span><strong>—</strong><span class="breakdown">Enable JavaScript for a live estimate.</span></div><p class="fine">Illustrative USD rates before tax. Annual planning uses ten months at the same seat count. Atlassian quotes by annual user tier. Net value subtracts subscription cost from estimated time value. ROI divides net value by subscription cost.</p></div></section>`;
const home = `<section class="hero"><div><span class="eyebrow"><i></i> Atlassian vendor portal</span><h1>Workflow apps for<br><em>Atlassian Cloud.</em></h1><p>Review releases, deal approvals and quality records where your team already works, in Jira and Confluence.</p><div class="actions"><a class="button" href="#apps">Explore the apps <span>↓</span></a><a class="button secondary" href="#calculator">Estimate pricing <span>↗</span></a></div></div><figure><img src="assets/architecture.svg" width="530" height="340" alt="Three workflow apps on shared Forge infrastructure"><figcaption><span>Application architecture</span><span>Forge native</span></figcaption></figure></section>
<div class="trust"><strong><span class="dot"></span> Runs on Atlassian</strong><span>0 external servers · 100% Atlassian-hosted compute &amp; storage</span><a href="security.html">Security details ↗</a></div>
<section class="portfolio" id="apps"><div class="section-heading"><div><span class="eyebrow">Product portfolio</span><h2>Our applications</h2></div><span class="catalog-count">3 apps / Jira Cloud</span></div><div class="cards">${cards}</div></section>${calc}`;
const titles = {index:"Atlassian vendor portal",pricing:"Cloud pricing",security:"Security & data residency",privacy:"Privacy policy",terms:"End user agreement",support:"Support & installation"};
const summaries = {pricing:"Plan a Jira Cloud subscription for each app. Prices below are proposed launch rates in US dollars.",security:"The infrastructure, permissions and data boundaries behind our three Forge apps.",privacy:"How Webin Studio handles information in the apps, on this website and when you contact support.",terms:"Commercial terms for ShipGuard Context, DealDesk Context and MedCAPA Context.",support:"Install an app, run a first review and get help from Webin Studio."};
for (const [page, title] of Object.entries(titles)) {
  let body = home;
  if (page !== "index") {
    const content = (await readFile(new URL("./pages/" + page + ".html", import.meta.url), "utf8"))
      .replaceAll("{{mail}}", mail).replaceAll("{{tables}}", tables)
      .replaceAll("{{guides}}", guides).replaceAll("{{scopes}}", platform.scopes.map(s => "<code>" + s + "</code>").join(" "));
    body = `<div class="page-head"><span class="eyebrow"><a href="index.html">Vendor portal</a> / ${links[page]}</span><h1>${title}</h1><p>${summaries[page]}</p></div><div class="content">${content}</div>`;
  }
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="${summaries[page] || "Webin Studio workflow apps for Jira, Confluence and Rovo."}"><title>${title} · ${vendor}</title><link rel="stylesheet" href="assets/styles.css">${page === "index" ? '<script defer src="assets/config.js"></script><script defer src="assets/calculator.js"></script>' : ""}</head>
<body><a class="skip" href="#main">Skip to content</a><header><div class="shell top">${brand}<nav aria-label="Primary">${["index","pricing","security","support"].map(k => nav(k,page)).join("")}</nav><a class="contact" href="mailto:${email}">Contact studio ↗</a></div></header><main class="shell" id="main">${body}</main><footer><div class="shell foot"><div>${brand}<p>Atlassian Cloud applications</p></div><nav aria-label="Vendor information">${Object.keys(links).filter(k => k !== "index").map(k => nav(k,page)).join("")}${page === "index" ? '<a href="https://glama.ai/mcp/connectors/io.github.webinstudio-plugins/x402-intelligence-gateway">MCP Gateway</a>' : ""}</nav></div></footer></body></html>\n`;
  await publish(page + ".html", html);
}
await publish("CNAME", config.CUSTOM_DOMAIN_PLACEHOLDER + "\n");
