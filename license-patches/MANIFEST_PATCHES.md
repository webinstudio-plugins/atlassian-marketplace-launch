# Commercial Forge licensing

All three inspected manifests have a top-level `app` mapping. Apply this diff to each commercial copy. The ShipGuard source is under `shipguard-forge/app`. DealDesk and MedCAPA have their manifest at their project roots.

```diff
 app:
+  licensing:
+    enabled: true
   runtime:
     name: nodejs24.x
```

## Preview and apply

From the launch kit root, install the pinned tooling with `npm ci`. Run the three previews against the read-only originals.

```sh
node license-patches/apply-paid-mode.mjs shipguard
node license-patches/apply-paid-mode.mjs dealdesk
node license-patches/apply-paid-mode.mjs medcapa
```

Use a commercial clone at `commercial-clones/<slug>/manifest.yml` with its sources alongside it. Preserve each manifest's issue-panel key. From the clone directory, use `forge register` under the intended developer space for a **separate app identity**. Check the new `app.id` against the original before deploying. A copied manifest still identifies the judged app until registration assigns a new ID. For a post-judging release of the original identity, the same diff can be promoted through the owner's normal release review.

```sh
node license-patches/apply-paid-mode.mjs shipguard --clone --dry-run
node license-patches/apply-paid-mode.mjs shipguard --clone --apply
```

Substitute `dealdesk` and `medcapa` for the other two apps. Apply is local and idempotent. The patcher checks the app signature, verifies the parsed diff and replaces the file atomically. A concurrent invocation may report an existing lock. If the process was interrupted, check for another writer before removing a stale `.paid-mode.lock`. Revert the two-line change in clone version control to undo it.

## Enforce entitlements in the clone

The manifest enables billing. The JavaScript guard enforces it. Copy `licenseGuard.js` into a CommonJS package boundary, or copy it as `src/licenseGuard.cjs` in an ESM app. ESM supports named imports, and CommonJS supports `require("./licenseGuard.cjs")`. Compute status afresh inside each backend invocation.

```js
import { getAppContext } from "@forge/api";
import { getLicenseStatus } from "./licenseGuard.cjs";

function withLicense(operation) {
  return async (...args) => {
    const license = getLicenseStatus(getAppContext());
    if (!license.allowed) return { error: license.banner.message, license };
    return operation(...args);
  };
}
```

Wrap the existing callback passed to each `resolver.define` and wrap each exported action function. Keep successful response shapes intact. Add a small resolver for fetching the same status for panel banners. Render `license.banner.message` as text and handle the denied response before reading normal fields. The four actions listed for each app in `docs/assets/config.js` serve both its agent and MCP module. Cover reads, comments, Confluence publishing and KVS writes before accessing tenant data. Authorization for the specific Jira issue, project or Confluence space is a separate check.

Use default `marketplace` for a commercial release, even on the free starter tier. An active entitlement identifies access, regardless of invoice amount. `isMarketplacePaid` denotes an active non-evaluation entitlement in that release mode. An active trial grants normal access. An inactive license blocks access immediately. Missing or malformed paid context yields a retryable warning. There is no locally invented billing grace period. For a separately configured unlicensed build, explicitly pass `{ mode: "unlicensed" }`, `"development"` or `"direct-share"` as the mode value. Only a missing license receives this fallback. Set mode in server-owned release code. User input, Rovo prompts and browser context are unsuitable sources.

## Commercial acceptance

1. Build both Custom UI bundles in each independent clone using its package scripts. Run its tests and `forge lint`. Review access checks, particularly ShipGuard's use of the app principal for reads and writes.
2. Deploy the commercial identity to development and install it on a test site. Exercise active, trial and inactive states using the CLI license override supported by your installed version. Verify the panel, project page, all four Rovo/MCP functions, denial before writes, and the free starter entitlement. Reinstall or upgrade the site as required after manifest changes.
3. Clear test overrides. Run the Forge eligibility check, deploy the separately registered commercial identity to production, enable distribution and link that production ID in the listing. Confirm the paid release remains locked on a missing entitlement. Enable Paid via Atlassian in the listing and enter prices. Retain the judged app's existing distribution for its judges.
4. Verify an evaluation on a separate site before opening sales. A licensed or listed Forge app has restrictions on distribution by installation link. Keep demos on their own unlicensed identity. [Forge listing and testing](https://developer.atlassian.com/platform/marketplace/listing-forge-apps/) · [Forge app context](https://developer.atlassian.com/platform/forge/runtime-reference/app-context-api/) · [Forge distribution](https://developer.atlassian.com/platform/forge/distribute-your-apps/)
