# Webin Studio · Atlassian Marketplace launch kit

The [vendor portal](docs/index.html) is a self-contained GitHub Pages site for ShipGuard Context, DealDesk Context and MedCAPA Context. Open the HTML directly to use the calculator and review the policies. Publish the `docs/` directory to serve the site. Production sales require a commercial app release, partner verification and Marketplace approval.

## Contents

| Deliverable | Entry point |
| --- | --- |
| Six-page portal, pricing calculator and billing FAQ | [Home](docs/index.html) · [Pricing](docs/pricing.html) |
| Public policies, data processing addendum, support and installation guides | [Privacy](docs/privacy.html) · [Terms](docs/terms.html) · [Security](docs/security.html) · [Support](docs/support.html) |
| Vendor settings, actual app surfaces, scopes and proposed seat rates | [Configuration](docs/assets/config.js) |
| Server-side license helper, ESM and CommonJS usage, clone-only manifest patcher | [Paid-mode instructions](license-patches/MANIFEST_PATCHES.md) · [License guard](license-patches/licenseGuard.js) |
| Three submission sheets, Korean proprietor KYC, domain, tax and USD payout setup | [Listing sheets](LISTING_SHEETS.md) |
| Editable icons and banners, native PNG exports and three pairs of highlight screenshots per app | [Marketplace artwork](marketplace-assets/) |

## Local verification

Verified on 5 December 2026 with Node.js 24 and Chrome. From the launch-kit root, run the following commands. Node dependencies support local verification and authoring. The public site loads only bundled static assets.

```sh
npm ci
node --test license-patches/licenseGuard.test.mjs
npm test
node scripts/check-browser.mjs
```

| Check | Recorded result |
| --- | --- |
| License helper | **9 of 9 passed.** Paid, evaluation and inactive states, explicitly unlicensed/demo modes, missing and malformed context, legacy flag, banner serialization, ESM and CommonJS imports. |
| Manifest patcher | **1 of 1 integration tests passed** across fixtures for all three app signatures. Covered dry run, apply, idempotence, unchanged CRLF and comments, wrong app and refusal to apply to an original. Read-only previews also passed on the three actual manifests. |
| Static publication | All **6 pages**, **127 internal references**, exact-case paths and fragments, and CNAME passed. The scan of **16 files** covering the publication tree and listing sheets found zero phone numbers. All **10 SVGs** parsed as XML. The **24 Marketplace PNGs** have the required dimensions. |
| Browser and calculator | Six pages at **320, 390, 768 and 1440 px** with no horizontal overflow, missing images or page errors. Checked every price-band boundary, all three products, zero cost, annual savings, negative ROI and invalid inputs. Reviewed the desktop homepage and a rendered Marketplace banner visually. |
| Generated output | All six HTML files and the domain file match the page builder and configuration. |

`npm test` runs the two test suites, checks the generated pages for drift and runs [the portal verifier](scripts/verify-portal.mjs). The browser check uses locally installed Google Chrome. To regenerate the six PNG icons and banners from their SVG masters, run `node scripts/check-browser.mjs --render-assets`. The highlight PNGs derive from the existing demo screenshots, cropped to Marketplace dimensions.

## Publish and maintain

1. Review the commercial assumptions below. Edit the [config](docs/assets/config.js), [page content](scripts/pages/) or [layout builder](scripts/build-portal.mjs) as needed. Run `npm run build` followed by `npm test`. Include the generated files when publishing. Review listing copy and test expectations whenever prices change.
2. Push the launch kit to the chosen GitHub repository. Select the publishing branch and **/docs** under **Settings → Pages → Deploy from a branch**. Static deployment includes [CNAME](docs/CNAME) and `.nojekyll`. The website can be served under a repository subpath because its assets and internal links are relative.
3. Verify ownership of **apps.webinstudio.co.kr**, configure the apex DNS records, enable HTTPS and check the policy URLs while signed out. Follow the [domain setup instructions](LISTING_SHEETS.md). DNS, hosting, mailbox provisioning and account submissions require the owner's accounts and were not performed here.
4. Use the paid-mode guide for a commercial clone. The three Codegeist projects were inspected read-only. All edits and deliverables are in this launch kit. The patcher applies only to manifests under this kit's ignored `commercial-clones/<slug>/` path. Keep the new commercial Forge app ID distinct when creating a clone.

## Commercial decisions and remaining release checks

- **Pricing and support.** The brief supplied the pricing bands and free threshold. The actual USD rates and support schedule are proposed. First paid-band rates are $2 for ShipGuard, $3 for DealDesk and $4 for MedCAPA per Jira seat per month. Rates decline across higher bands. Annual planning uses ten monthly equivalents, approximately 17% less than twelve at a fixed seat count. Confirm the Marketplace annual tier quote and price preview before publication. Support assumes three business days for Free, one business day for Standard and four business hours under an Enterprise support agreement, during Seoul business hours.
- **Publisher and policies.** Verify the domain, inbox, proprietor identity and adopted Bonterms terms, DPA and support commitments before accepting orders. The public contact is **webinstudio@naver.com**. **support@webinstudio.co.kr** is reserved for a verified mailbox. KYC, tax classification and beneficiary details are supplied in the owner's private onboarding workflow.
- **Authorization and personal data.** ShipGuard uses the Forge app principal for product reads and writes. Confirm caller-specific permission checks for restricted Jira and Confluence content in the commercial release. DealDesk and MedCAPA save sign-offs and reviewer names in KVS. Their inspected write handlers update these records before the subsequent issue assessment. Enforce issue access and reviewer authority before the write and address the stored names' reporting, update and erasure obligations before commercial deployment. MedCAPA assessments and attestations support review. Formal QMS validation remains with the customer. [Forge personal-data guidance](https://developer.atlassian.com/platform/forge/user-privacy-guidelines/)
- **License and release evidence.** Integrate the guard at every paid backend entry point, run the permission and entitlement checks on test tenants and run `forge eligibility -e production` on each commercial identity. The results above cover the kit locally. Live purchase, badge status, revenue history and Marketplace approval require the released app and partner account. [Forge listing guide](https://developer.atlassian.com/platform/marketplace/listing-forge-apps/)
- **Revenue share.** The USD 1 million Forge lifetime threshold applies across the partner portfolio. The kit does not independently establish the partner's remaining allowance. The public zero-egress statement covers Webin Studio's app runtime. Atlassian's Rovo model configuration and any customer-authorized external clients have separate data boundaries. [Atlassian revenue policy](https://developer.atlassian.com/platform/marketplace/pricing-payment-and-billing/) · [Rovo hosting controls](https://support.atlassian.com/organization-administration/docs/atlassian-hosted-llms/)
