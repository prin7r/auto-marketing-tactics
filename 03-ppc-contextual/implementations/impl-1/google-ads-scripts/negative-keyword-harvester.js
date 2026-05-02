/**
 * negative-keyword-harvester.js
 * Google Ads Scripts (native in-engine automation)
 * Runs inside Google Ads → Tools → Scripts editor.
 * No external infrastructure required.
 *
 * Schedule: Weekly (Sunday, 06:00 account timezone)
 *
 * What it does:
 * 1. Queries search terms from last 14 days with clicks > 5 and zero conversions
 * 2. Applies brand filter (excludes brand terms you configure below)
 * 3. Checks against existing campaign-level negative keyword lists (prevents duplicates)
 * 4. Adds approved terms as campaign-level negative keywords (EXACT match)
 * 5. Logs all additions to a Google Sheet (append-only audit log)
 * 6. Sends email summary via MailApp
 *
 * Requirements:
 * - Google Ads account with search campaigns
 * - Google Sheet (create a new one, paste the Sheet ID below)
 * - Valid email address for summary reports
 *
 * Configuration: edit the CONFIG object below.
 */

// ─── Configuration ────────────────────────────────────────────────────────────

var CONFIG = {
  // Search terms with more than this many clicks AND zero conversions will be reviewed
  MIN_CLICKS_THRESHOLD: 5,

  // Minimum cost (in account currency) before a zero-conversion term is added as negative
  // Set to 0 to disable cost filter
  MIN_COST_THRESHOLD: 0,

  // Maximum number of negatives to add per run (safety cap)
  MAX_NEGATIVES_PER_RUN: 50,

  // Date range for search term analysis
  DATE_RANGE: "LAST_14_DAYS",

  // Google Sheet ID for audit logging (create a new Sheet and paste the ID here)
  // The Sheet ID is the long string in the URL: docs.google.com/spreadsheets/d/[SHEET_ID]/...
  SHEET_ID: "REPLACE_WITH_YOUR_GOOGLE_SHEET_ID",

  // Name of the tab in the Sheet to write the log to
  SHEET_TAB_NAME: "NegativeKeywords",

  // Email address(es) for weekly summary (comma-separated)
  NOTIFICATION_EMAIL: "ppc@yourcompany.com",

  // Brand keywords to ALWAYS exclude from negative lists (regex patterns, case-insensitive)
  // These will never be added as negatives even if they have zero conversions
  BRAND_TERMS: [
    "your brand name",
    "yourbrand",
    "your company",
    // Add more brand terms here
  ],

  // Terms that should NEVER be negated regardless of performance
  // (e.g. partial matches of important keywords)
  WHITELIST_PATTERNS: [
    // "important keyword",
  ],

  // Campaign name filter: only process campaigns matching this regex
  // Set to null to process ALL enabled campaigns
  CAMPAIGN_NAME_FILTER: null,  // e.g. /^search_/i to only process campaigns starting with "search_"
};

// ─── Main function ────────────────────────────────────────────────────────────

function main() {
  Logger.log("[NEG_KW_HARVESTER] Starting negative keyword harvester");
  Logger.log("[NEG_KW_HARVESTER] Config: MIN_CLICKS=" + CONFIG.MIN_CLICKS_THRESHOLD +
    " DATE_RANGE=" + CONFIG.DATE_RANGE);

  var sheet = getOrCreateSheet();
  var existingNegatives = getExistingNegatives();
  var searchTerms = getWastefulSearchTerms();

  Logger.log("[NEG_KW_HARVESTER] Found " + searchTerms.length + " wasteful search terms");

  var toAdd = filterTerms(searchTerms, existingNegatives);
  Logger.log("[NEG_KW_HARVESTER] After filtering: " + toAdd.length + " terms to add");

  var added = addNegativeKeywords(toAdd, sheet);
  sendSummaryEmail(added, searchTerms.length);

  Logger.log("[NEG_KW_HARVESTER] Complete. Added " + added.length + " negative keywords.");
}

// ─── GAQL Search Term Query ───────────────────────────────────────────────────

function getWastefulSearchTerms() {
  var query = [
    "SELECT",
    "  search_term_view.search_term,",
    "  search_term_view.status,",
    "  campaign.id,",
    "  campaign.name,",
    "  ad_group.id,",
    "  ad_group.name,",
    "  metrics.clicks,",
    "  metrics.impressions,",
    "  metrics.cost_micros,",
    "  metrics.conversions",
    "FROM search_term_view",
    "WHERE segments.date DURING " + CONFIG.DATE_RANGE,
    "  AND metrics.clicks >= " + CONFIG.MIN_CLICKS_THRESHOLD,
    "  AND metrics.conversions < 1",
    "  AND search_term_view.status != 'EXCLUDED'",
    "  AND campaign.status = 'ENABLED'",
    "ORDER BY metrics.cost_micros DESC",
    "LIMIT 500"
  ].join(" ");

  var terms = [];
  var report = AdsApp.search(query);

  while (report.hasNext()) {
    var row = report.next();
    var term = row.searchTermView.searchTerm;
    var campaignName = row.campaign.name;

    // Apply campaign name filter if configured
    if (CONFIG.CAMPAIGN_NAME_FILTER && !CONFIG.CAMPAIGN_NAME_FILTER.test(campaignName)) {
      continue;
    }

    var cost = row.metrics.costMicros / 1e6;
    if (CONFIG.MIN_COST_THRESHOLD > 0 && cost < CONFIG.MIN_COST_THRESHOLD) {
      continue;
    }

    terms.push({
      searchTerm: term.toLowerCase().trim(),
      campaignId: row.campaign.id,
      campaignName: campaignName,
      adGroupId: row.adGroup.id,
      adGroupName: row.adGroup.name,
      clicks: row.metrics.clicks,
      impressions: row.metrics.impressions,
      cost: cost,
      conversions: row.metrics.conversions
    });
  }

  return terms;
}

// ─── Brand & Whitelist Filtering ──────────────────────────────────────────────

function isBrandTerm(term) {
  var lowerTerm = term.toLowerCase();
  for (var i = 0; i < CONFIG.BRAND_TERMS.length; i++) {
    if (lowerTerm.indexOf(CONFIG.BRAND_TERMS[i].toLowerCase()) !== -1) {
      return true;
    }
  }
  return false;
}

function isWhitelisted(term) {
  var lowerTerm = term.toLowerCase();
  for (var i = 0; i < CONFIG.WHITELIST_PATTERNS.length; i++) {
    if (lowerTerm.indexOf(CONFIG.WHITELIST_PATTERNS[i].toLowerCase()) !== -1) {
      return true;
    }
  }
  return false;
}

// ─── Existing Negatives Check ─────────────────────────────────────────────────

function getExistingNegatives() {
  var existing = {};
  var campaignIterator = AdsApp.campaigns()
    .withCondition("Status = ENABLED")
    .get();

  while (campaignIterator.hasNext()) {
    var campaign = campaignIterator.next();
    var negativeIterator = campaign.negativeKeywords().get();
    while (negativeIterator.hasNext()) {
      var neg = negativeIterator.next();
      var key = campaign.getId() + "::" + neg.getText().toLowerCase().trim();
      existing[key] = true;
    }
  }

  Logger.log("[NEG_KW_HARVESTER] Loaded " + Object.keys(existing).length + " existing negative keywords");
  return existing;
}

// ─── Filter to actionable terms ───────────────────────────────────────────────

function filterTerms(terms, existingNegatives) {
  var filtered = [];

  for (var i = 0; i < terms.length; i++) {
    var t = terms[i];

    if (isBrandTerm(t.searchTerm)) {
      Logger.log("[NEG_KW_HARVESTER] Skipping brand term: " + t.searchTerm);
      continue;
    }

    if (isWhitelisted(t.searchTerm)) {
      Logger.log("[NEG_KW_HARVESTER] Skipping whitelisted term: " + t.searchTerm);
      continue;
    }

    var existingKey = t.campaignId + "::" + t.searchTerm;
    if (existingNegatives[existingKey]) {
      Logger.log("[NEG_KW_HARVESTER] Already negated: " + t.searchTerm);
      continue;
    }

    filtered.push(t);

    if (filtered.length >= CONFIG.MAX_NEGATIVES_PER_RUN) {
      Logger.log("[NEG_KW_HARVESTER] Hit MAX_NEGATIVES_PER_RUN cap: " + CONFIG.MAX_NEGATIVES_PER_RUN);
      break;
    }
  }

  return filtered;
}

// ─── Add Negative Keywords ────────────────────────────────────────────────────

function addNegativeKeywords(terms, sheet) {
  var added = [];
  var byCampaign = {};

  terms.forEach(function(t) {
    if (!byCampaign[t.campaignId]) {
      byCampaign[t.campaignId] = { name: t.campaignName, terms: [] };
    }
    byCampaign[t.campaignId].terms.push(t);
  });

  Object.keys(byCampaign).forEach(function(campaignId) {
    var group = byCampaign[campaignId];
    var campaignIterator = AdsApp.campaigns()
      .withIds([parseInt(campaignId)])
      .get();

    if (!campaignIterator.hasNext()) {
      Logger.log("[NEG_KW_HARVESTER] Campaign not found: " + campaignId);
      return;
    }

    var campaign = campaignIterator.next();

    group.terms.forEach(function(t) {
      try {
        // Add as EXACT match negative at campaign level
        // TODO: verify — AdsApp.Campaign.createNegativeKeyword syntax in current Scripts API
        campaign.createNegativeKeyword("[" + t.searchTerm + "]");

        var timestamp = new Date().toISOString();
        var logRow = [
          timestamp,
          t.searchTerm,
          "EXACT",
          t.campaignName,
          t.adGroupName,
          t.clicks,
          t.cost.toFixed(2),
          t.conversions,
          "auto-harvester"
        ];

        sheet.appendRow(logRow);
        added.push(t);

        Logger.log("[NEG_KW_HARVESTER] Added: [" + t.searchTerm + "] to campaign: " + t.campaignName);
      } catch (e) {
        Logger.log("[NEG_KW_HARVESTER] Error adding [" + t.searchTerm + "]: " + e.message);
      }
    });
  });

  return added;
}

// ─── Google Sheets Helper ─────────────────────────────────────────────────────

function getOrCreateSheet() {
  var ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);
  var sheet = ss.getSheetByName(CONFIG.SHEET_TAB_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_TAB_NAME);
    // Write headers
    sheet.appendRow([
      "Timestamp",
      "Search Term",
      "Match Type",
      "Campaign",
      "Ad Group",
      "Clicks (14d)",
      "Cost (14d)",
      "Conversions (14d)",
      "Source"
    ]);
    Logger.log("[NEG_KW_HARVESTER] Created sheet tab: " + CONFIG.SHEET_TAB_NAME);
  }

  return sheet;
}

// ─── Email Summary ────────────────────────────────────────────────────────────

function sendSummaryEmail(added, totalWasteful) {
  if (!CONFIG.NOTIFICATION_EMAIL) return;

  var subject = "[PPC] Negative Keyword Harvest — " + added.length + " added";
  var topTerms = added.slice(0, 10)
    .map(function(t) {
      return "  • [" + t.searchTerm + "] — " +
        t.clicks + " clicks, " + t.cost.toFixed(2) + " cost (campaign: " + t.campaignName + ")";
    })
    .join("\n");

  var body = [
    "Negative Keyword Harvester — Weekly Report",
    "==========================================",
    "",
    "Wasteful search terms found: " + totalWasteful,
    "Negative keywords added this run: " + added.length,
    "",
    "Top terms added (by spend):",
    topTerms || "  (none added)",
    "",
    "Full log: https://docs.google.com/spreadsheets/d/" + CONFIG.SHEET_ID,
    "",
    "-- Automated by Google Ads Scripts negative-keyword-harvester.js"
  ].join("\n");

  MailApp.sendEmail(CONFIG.NOTIFICATION_EMAIL, subject, body);
  Logger.log("[NEG_KW_HARVESTER] Summary email sent to: " + CONFIG.NOTIFICATION_EMAIL);
}
