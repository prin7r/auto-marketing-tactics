/** Snowflake layer/schema/table name constants — single source of truth */

export const DWH = {
  database: "CRM_DWH",

  schemas: {
    raw: "RAW",
    staging: "STAGING",
    marts: "MARTS",
    analytics: "ANALYTICS",
  },

  raw: {
    hubspotContacts: "RAW.HUBSPOT_CONTACTS",
    hubspotDeals: "RAW.HUBSPOT_DEALS",
    amocrmLeads: "RAW.AMOCRM_LEADS",
    amocrmContacts: "RAW.AMOCRM_CONTACTS",
    bitrix24Leads: "RAW.BITRIX24_LEADS",
    bitrix24Contacts: "RAW.BITRIX24_CONTACTS",
    /** Staging area for dual-write ingest from API */
    contactsStage: "RAW.CONTACTS_STAGE",
    dealsStage: "RAW.DEALS_STAGE",
  },

  staging: {
    contacts: "STAGING.STG_CONTACTS",
    deals: "STAGING.STG_DEALS",
    leads: "STAGING.STG_LEADS",
  },

  marts: {
    dimCustomer: "MARTS.DIM_CUSTOMER",
    fctPipelineDaily: "MARTS.FCT_PIPELINE_DAILY",
    fctRevenue: "MARTS.FCT_REVENUE",
  },

  analytics: {
    churnScores: "ANALYTICS.CHURN_SCORES",
  },
} as const;

/** Masking policy names — applied to PII columns for ФЗ-152 compliance */
export const MASKING_POLICIES = {
  emailMask: "CRM_DWH.SECURITY.MASK_EMAIL",
  phoneMask: "CRM_DWH.SECURITY.MASK_PHONE",
  nameMask: "CRM_DWH.SECURITY.MASK_NAME",
} as const;

export type DwhTable = (typeof DWH.raw)[keyof typeof DWH.raw];
