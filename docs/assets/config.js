// Shared by the static-page builder and the browser calculator. Rates are USD cents.
const VENDOR_CONFIG = {
  VENDOR_NAME: "Webin Studio",
  CONTACT_EMAIL: "support@webinstudio.co.kr",
  CUSTOM_DOMAIN_PLACEHOLDER: "apps.webinstudio.co.kr",
  SUPPORT_EMAIL_TEMPLATE: "support@webinstudio.co.kr",
  pricing: {
    currency: "USD",
    freeMax: 10,
    annualMonthsCharged: 10,
    bands: [
      { label: "11–100", ceiling: 100 },
      { label: "101–250", ceiling: 250 },
      { label: "251–500", ceiling: 500 },
      { label: "501–1,000", ceiling: 1000 },
      { label: "1,001+", ceiling: Infinity }
    ]
  },
  platform: {
    required: "Jira Cloud", optional: "Confluence Cloud", runtime: "nodejs24.x",
    scopes: ["storage:app", "read:jira-work", "write:jira-work", "read:jira-user",
      "read:confluence-content.all", "read:confluence-space.summary", "read:space:confluence",
      "search:confluence", "write:confluence-content", "write:page:confluence"]
  },
  apps: [
    {
      id: "shipguard", name: "ShipGuard Context", audience: "Software teams",
      purpose: "Release readiness", description: "Review blockers, rollback plans and runbooks before a release goes out.",
      panel: "ShipGuard Context", console: "ShipGuard Readiness", agent: "ShipGuard Reviewer",
      verdicts: ["SHIP", "HOLD", "BLOCK"], rates: [200, 160, 130, 100, 80],
      actions: ["evaluate-issue-readiness", "audit-project-release", "find-related-runbooks", "publish-release-gate-brief"]
    },
    {
      id: "dealdesk", name: "DealDesk Context", audience: "Business & RevOps teams",
      purpose: "Deal approvals", description: "Bring margin, contract terms and stakeholder sign-offs into the deal review.",
      panel: "DealDesk Context", console: "DealDesk Executive Pipeline", agent: "DealDesk Strategist",
      verdicts: ["APPROVE", "ESCALATE", "HOLD"], rates: [300, 240, 190, 150, 120],
      actions: ["assess-deal-readiness", "audit-pipeline-approvals", "discover-contract-docs", "publish-deal-memo"]
    },
    {
      id: "medcapa", name: "MedCAPA Context", audience: "MedTech & GxP teams",
      purpose: "CAPA traceability", description: "Trace quality holds to SOPs, validation evidence and reviewer attestations.",
      panel: "MedCAPA GxP Audit", console: "MedCAPA Inspection Console", agent: "MedCAPA Quality Auditor",
      verdicts: ["AUDIT-READY", "CAPA-GAP", "QUARANTINE"], rates: [400, 320, 260, 200, 160],
      actions: ["inspect-capa-record", "audit-quality-queue", "locate-sop-validation", "file-gxp-audit-memo"]
    }
  ]
};
if (typeof module !== "undefined") module.exports = VENDOR_CONFIG;
