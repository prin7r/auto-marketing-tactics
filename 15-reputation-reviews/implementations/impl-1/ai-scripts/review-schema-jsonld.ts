/**
 * review-schema-jsonld.ts
 * Generates AggregateRating + Review JSON-LD schema for site embedding.
 * Refreshed nightly by n8n cron from PostgreSQL review data.
 * Conforms to schema.org/Review and schema.org/AggregateRating specs.
 */

// ── Types ────────────────────────────────────────────────────────────────────

export interface ReviewRecord {
  id: string;
  author_name: string;
  rating: number; // 1-5
  text: string;
  review_date: string; // ISO 8601
  source: string;
  language: string;
  sentiment: string;
}

export interface AggregateRatingInput {
  entity_name: string;
  entity_type:
    | "LocalBusiness"
    | "Product"
    | "Organization"
    | "SoftwareApplication";
  entity_url: string;
  reviews: ReviewRecord[];
  // Optional: additional entity fields
  address?: {
    street?: string;
    city?: string;
    country?: string;
    postal_code?: string;
  };
  image?: string;
  description?: string;
  price_range?: string; // "$$" etc
  telephone?: string;
}

// Schema.org JSON-LD types (simplified)
export interface JsonLdAggregateRating {
  "@type": "AggregateRating";
  ratingValue: string;
  reviewCount: number;
  bestRating: "5";
  worstRating: "1";
}

export interface JsonLdReview {
  "@type": "Review";
  author: { "@type": "Person"; name: string };
  reviewRating: {
    "@type": "Rating";
    ratingValue: string;
    bestRating: "5";
    worstRating: "1";
  };
  reviewBody: string;
  datePublished: string;
  inLanguage: string;
  publisher?: { "@type": "Organization"; name: string };
}

export interface JsonLdEntity {
  "@context": "https://schema.org";
  "@type": AggregateRatingInput["entity_type"];
  name: string;
  url: string;
  image?: string;
  description?: string;
  telephone?: string;
  priceRange?: string;
  address?: {
    "@type": "PostalAddress";
    streetAddress?: string;
    addressLocality?: string;
    addressCountry?: string;
    postalCode?: string;
  };
  aggregateRating: JsonLdAggregateRating;
  review: JsonLdReview[];
}

// ── Schema builder ────────────────────────────────────────────────────────────

const SOURCE_LABEL: Record<string, string> = {
  gbp: "Google Business Profile",
  trustpilot: "Trustpilot",
  yandex: "Яндекс.Карты",
  "2gis": "2ГИС",
  flamp: "Flamp",
  otzovik: "Отзовик",
  irecommend: "iRecommend",
  yotpo: "Yotpo",
  g2: "G2",
};

function computeAggregate(reviews: ReviewRecord[]): {
  avg: number;
  count: number;
} {
  if (reviews.length === 0) return { avg: 0, count: 0 };
  const sum = reviews.reduce((acc, r) => acc + (r.rating || 0), 0);
  return {
    avg: Math.round((sum / reviews.length) * 10) / 10,
    count: reviews.length,
  };
}

function sanitizeText(text: string, maxLen = 500): string {
  return text
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .substring(0, maxLen);
}

function toIsoDate(dateStr: string): string {
  try {
    return new Date(dateStr).toISOString().split("T")[0];
  } catch {
    return new Date().toISOString().split("T")[0];
  }
}

/**
 * Build complete JSON-LD schema for a business/product.
 * @param input - business info + reviews
 * @param options.maxReviews - max reviews to include in schema (default: 10)
 * @param options.minRating - exclude reviews below this rating (default: 1)
 * @param options.sortBy - 'date' | 'rating' (default: 'date')
 */
export function buildJsonLd(
  input: AggregateRatingInput,
  options: {
    maxReviews?: number;
    minRating?: number;
    sortBy?: "date" | "rating";
  } = {}
): JsonLdEntity {
  const maxReviews = options.maxReviews ?? 10;
  const minRating = options.minRating ?? 1;
  const sortBy = options.sortBy ?? "date";

  const { avg, count } = computeAggregate(input.reviews);

  // Filter + sort reviews for schema inclusion
  const filteredReviews = input.reviews
    .filter(
      (r) => r.rating >= minRating && r.text && r.text.trim().length > 10
    )
    .sort((a, b) => {
      if (sortBy === "rating") return b.rating - a.rating;
      return new Date(b.review_date).getTime() -
        new Date(a.review_date).getTime();
    })
    .slice(0, maxReviews);

  const schemaReviews: JsonLdReview[] = filteredReviews.map((r) => ({
    "@type": "Review",
    author: {
      "@type": "Person",
      name: sanitizeText(r.author_name || "Anonymous", 100),
    },
    reviewRating: {
      "@type": "Rating",
      ratingValue: String(Math.round(r.rating)),
      bestRating: "5",
      worstRating: "1",
    },
    reviewBody: sanitizeText(r.text),
    datePublished: toIsoDate(r.review_date),
    inLanguage: r.language || "auto",
    publisher: r.source
      ? {
          "@type": "Organization",
          name: SOURCE_LABEL[r.source] || r.source,
        }
      : undefined,
  }));

  const entity: JsonLdEntity = {
    "@context": "https://schema.org",
    "@type": input.entity_type,
    name: input.entity_name,
    url: input.entity_url,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: String(avg),
      reviewCount: count,
      bestRating: "5",
      worstRating: "1",
    },
    review: schemaReviews,
  };

  if (input.image) entity.image = input.image;
  if (input.description) entity.description = input.description;
  if (input.telephone) entity.telephone = input.telephone;
  if (input.price_range) entity.priceRange = input.price_range;

  if (input.address) {
    entity.address = {
      "@type": "PostalAddress",
      streetAddress: input.address.street,
      addressLocality: input.address.city,
      addressCountry: input.address.country,
      postalCode: input.address.postal_code,
    };
  }

  return entity;
}

/**
 * Render JSON-LD as a script tag string for HTML embedding.
 */
export function renderScriptTag(schema: JsonLdEntity): string {
  const json = JSON.stringify(schema, null, 2);
  return `<script type="application/ld+json">\n${json}\n</script>`;
}

/**
 * Build JSON-LD for multiple locations/products.
 * Returns an array of entities (one per location).
 */
export function buildMultiLocationJsonLd(
  locations: AggregateRatingInput[],
  options?: Parameters<typeof buildJsonLd>[1]
): JsonLdEntity[] {
  return locations.map((loc) => buildJsonLd(loc, options));
}

/**
 * Validate that a JSON-LD entity meets minimum Google requirements:
 * - AggregateRating.reviewCount >= 1
 * - AggregateRating.ratingValue between 1.0 and 5.0
 * - At least 1 Review with reviewBody
 * Returns list of validation errors (empty = valid)
 */
export function validateJsonLd(entity: JsonLdEntity): string[] {
  const errors: string[] = [];
  const agg = entity.aggregateRating;

  if (!agg || agg.reviewCount < 1) {
    errors.push("aggregateRating.reviewCount must be >= 1");
  }

  const rv = parseFloat(agg?.ratingValue || "0");
  if (rv < 1.0 || rv > 5.0) {
    errors.push(`aggregateRating.ratingValue must be 1.0-5.0, got ${rv}`);
  }

  if (!entity.review || entity.review.length === 0) {
    errors.push("At least one Review is required by Google structured data guidelines");
  }

  for (const r of entity.review || []) {
    if (!r.reviewBody || r.reviewBody.trim().length < 10) {
      errors.push(`Review by ${r.author?.name} has insufficient reviewBody`);
    }
    const rrv = parseFloat(r.reviewRating?.ratingValue || "0");
    if (rrv < 1 || rrv > 5) {
      errors.push(`Review by ${r.author?.name} has invalid ratingValue: ${rrv}`);
    }
  }

  return errors;
}

// ── CLI / n8n Code node usage ─────────────────────────────────────────────────

if (import.meta.main) {
  // Demo: generate schema for a sample business
  const sampleInput: AggregateRatingInput = {
    entity_name: "Example Company",
    entity_type: "LocalBusiness",
    entity_url: "https://example.com",
    description: "Leading provider of example services",
    telephone: "+7-495-000-0000",
    address: {
      city: "Moscow",
      country: "RU",
    },
    reviews: [
      {
        id: "1",
        author_name: "Иван Петров",
        rating: 5,
        text: "Отличный сервис, очень доволен покупкой. Быстрая доставка и качественный товар.",
        review_date: "2026-04-15",
        source: "yandex",
        language: "ru",
        sentiment: "positive",
      },
      {
        id: "2",
        author_name: "Maria S.",
        rating: 4,
        text: "Great product, fast shipping. Would definitely recommend.",
        review_date: "2026-04-10",
        source: "trustpilot",
        language: "en",
        sentiment: "positive",
      },
    ],
  };

  const schema = buildJsonLd(sampleInput, { maxReviews: 10 });
  const errors = validateJsonLd(schema);

  if (errors.length > 0) {
    console.error("Validation errors:", errors);
  } else {
    console.log("Valid schema.org JSON-LD:");
    console.log(renderScriptTag(schema));
  }
}
