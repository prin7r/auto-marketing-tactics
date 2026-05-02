/**
 * Clearbit Reveal (reverse-IP lookup) + Prospector (lead enrichment) client.
 * 2026 pricing: from ~$12,000/year.
 *
 * Privacy note (ФЗ-152 / GDPR):
 * - Raw IP addresses are never stored; only the resolved company data is persisted.
 * - Resolution is logged with a hashed IP for audit purposes.
 * - Account data is purged after DATA_RETENTION_DAYS if no engagement.
 */

import axios, { type AxiosInstance } from "axios";
import { createHash } from "crypto";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

let revealClient: AxiosInstance | null = null;

function getRevealClient(): AxiosInstance {
  if (!revealClient) {
    revealClient = axios.create({
      baseURL: config.CLEARBIT_BASE_URL,
      auth: { username: config.CLEARBIT_KEY, password: "" },
      timeout: 8_000,
    });
  }
  return revealClient;
}

export interface ClearbitCompany {
  id?: string;
  name: string;
  domain: string;
  legalName?: string;
  description?: string;
  industry?: string;
  subIndustry?: string;
  employeesRange?: string;
  estimatedAnnualRevenue?: string;
  country?: string;
  state?: string;
  city?: string;
  techStack?: string[];
  tags?: string[];
  type?: "private" | "public" | "education" | "government" | "nonprofit";
}

export interface ClearbitRevealResult {
  /** SHA-256 hash of the resolved IP (for audit log — never store raw IP) */
  ipHash: string;
  company: ClearbitCompany | null;
  /** Clearbit confidence: "very_high" | "high" | "medium" | "low" */
  confidenceScore?: string;
}

/**
 * Resolve a visitor IP address to a company profile.
 * The raw IP is hashed before any logging; it is NOT persisted.
 */
export async function revealByIP(ip: string): Promise<ClearbitRevealResult> {
  const ipHash = createHash("sha256").update(ip).digest("hex");

  try {
    const c = getRevealClient();
    const res = await c.get<{
      company: ClearbitCompany | null;
      confidenceScore?: string;
    }>("/companies/find", { params: { ip } });

    logger.info(
      { ipHash, domain: res.data.company?.domain },
      "[CLEARBIT] IP resolved to company"
    );

    return {
      ipHash,
      company: res.data.company ?? null,
      confidenceScore: res.data.confidenceScore,
    };
  } catch (err: unknown) {
    if (
      axios.isAxiosError(err) &&
      err.response?.status === 404
    ) {
      logger.debug({ ipHash }, "[CLEARBIT] no company match for IP");
      return { ipHash, company: null };
    }
    logger.warn({ err, ipHash }, "[CLEARBIT] reveal request failed");
    return { ipHash, company: null };
  }
}

/**
 * Enrich a company by domain.
 */
export async function enrichByDomain(
  domain: string
): Promise<ClearbitCompany | null> {
  try {
    const c = getRevealClient();
    const res = await c.get<ClearbitCompany>("/companies/find", {
      params: { domain },
    });
    return res.data ?? null;
  } catch (err) {
    logger.warn({ err, domain }, "[CLEARBIT] domain enrichment failed");
    return null;
  }
}
