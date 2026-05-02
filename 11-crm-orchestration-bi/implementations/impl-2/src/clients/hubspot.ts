import { Client as HubSpotClient } from "@hubspot/api-client";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

let _client: HubSpotClient | null = null;

export function getHubSpotClient(): HubSpotClient {
  if (!_client) {
    _client = new HubSpotClient({ accessToken: config.HUBSPOT_ACCESS_TOKEN });
  }
  return _client;
}

export interface HsContact {
  id?: string;
  email: string;
  firstname?: string;
  lastname?: string;
  phone?: string;
  company?: string;
  source?: string;
  [key: string]: unknown;
}

export interface HsDeal {
  id?: string;
  dealname: string;
  amount?: number;
  dealstage?: string;
  pipeline?: string;
  hubspot_owner_id?: string;
  closedate?: string;
  [key: string]: unknown;
}

/** Create or update a contact in HubSpot by email (upsert). */
export async function upsertContact(contact: HsContact): Promise<string> {
  const client = getHubSpotClient();
  const { email, ...rest } = contact;

  try {
    const existing = await client.crm.contacts.basicApi.getById(
      email,
      undefined,
      undefined,
      undefined,
      false,
      "email"
    );
    if (existing.id) {
      await client.crm.contacts.basicApi.update(existing.id, {
        properties: { email, ...rest } as Record<string, string>,
      });
      logger.info({ contactId: existing.id }, "HubSpot contact updated");
      return existing.id;
    }
  } catch {
    // not found — create
  }

  const created = await client.crm.contacts.basicApi.create({
    properties: { email, ...rest } as Record<string, string>,
    associations: [],
  });
  logger.info({ contactId: created.id }, "HubSpot contact created");
  return created.id;
}

/** Create a deal in HubSpot. */
export async function createDeal(deal: HsDeal): Promise<string> {
  const client = getHubSpotClient();
  const created = await client.crm.deals.basicApi.create({
    properties: deal as Record<string, string>,
    associations: [],
  });
  logger.info({ dealId: created.id }, "HubSpot deal created");
  return created.id;
}

/** Get a deal by HubSpot deal ID. */
export async function getDeal(dealId: string): Promise<HsDeal | null> {
  const client = getHubSpotClient();
  try {
    const deal = await client.crm.deals.basicApi.getById(dealId, [
      "dealname",
      "amount",
      "dealstage",
      "pipeline",
      "closedate",
    ]);
    return { id: deal.id, ...deal.properties } as unknown as HsDeal;
  } catch {
    return null;
  }
}

/** Send a custom behavioural event to HubSpot. */
export async function trackEvent(
  eventName: string,
  properties: Record<string, string>,
  contactId?: string
): Promise<void> {
  const client = getHubSpotClient();
  await client.events.send.sendEventRequest({
    eventName,
    properties,
    objectId: contactId,
  });
}
