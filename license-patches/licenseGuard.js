"use strict";

// Pass only a trusted Forge backend context and server-owned release mode.
function getLicenseStatus(context, { mode = "marketplace" } = {}) {
  if (!["marketplace", "unlicensed", "direct-share", "development"].includes(mode)) {
    throw new TypeError("Unknown license mode");
  }
  const license = context?.license;
  const active = license?.active === undefined ? license?.isActive : license.active;
  const isEvaluation = license?.isEvaluation === true || license?.state === "trial";
  let state = "unverified";
  if (active === false) state = "inactive";
  else if (active === true) state = isEvaluation ? "evaluation" : "active";
  else if (license == null && mode !== "marketplace") state = "demo";

  return {
    state,
    allowed: ["active", "evaluation", "demo"].includes(state),
    isEvaluation,
    // Identifies an active non-evaluation Marketplace entitlement, independent of invoice amount.
    isMarketplacePaid: mode === "marketplace" && state === "active",
    banner: formatLicenseBanner(state)
  };
}

function formatLicenseBanner(state) {
  const messages = {
    active: ["success", "Marketplace license active."],
    evaluation: ["info", "Your Marketplace evaluation is active."],
    demo: ["info", "Demo access is enabled for this installation."],
    inactive: ["warning", "License inactive. Ask your site admin to review the app subscription."],
    unverified: ["warning", "License unavailable. Retry or contact your site admin."]
  };
  const [tone, message] = Object.hasOwn(messages, state) ? messages[state] : messages.unverified;
  return { tone, message };
}

exports.getLicenseStatus = getLicenseStatus;
exports.formatLicenseBanner = formatLicenseBanner;
