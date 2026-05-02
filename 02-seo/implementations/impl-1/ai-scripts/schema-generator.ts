#!/usr/bin/env -S deno run --allow-env --allow-net --allow-read

/**
 * schema-generator.ts — Schema.org JSON-LD generator
 * Produces Article + FAQPage + HowTo JSON-LD from a content brief or page data.
 * Outputs a <script type="application/ld+json"> block per schema type.
 *
 * Usage:
 *   echo '{"title":"How to do SEO","url":"https://site.com/seo","type":"HowTo"}' \
 *     | deno run --allow-env --allow-net ai-scripts/schema-generator.ts
 *   # or:
 *   deno run --allow-env --allow-net ai-scripts/schema-generator.ts --input brief.json --types Article,FAQPage
 */

interface SchemaInput {
  title: string;
  url: string;
  description?: string;
  author_name?: string;
  author_url?: string;
  organization_name?: string;
  organization_url?: string;
  logo_url?: string;
  published_date?: string; // ISO 8601
  modified_date?: string;
  image_url?: string;
  language?: string; // "en" | "ru"
  // For FAQPage
  faq_pairs?: { question: string; answer: string }[];
  // For HowTo
  howto_steps?: { name: string; text: string; url?: string; image_url?: string }[];
  howto_total_time?: string; // ISO 8601 duration, e.g. PT30M
  howto_estimated_cost?: { currency: string; value: string };
  // For Article
  article_body_snippet?: string; // first 300 chars
  word_count?: number;
  article_section?: string;
  keywords?: string[];
  // Schema types to generate
  types?: ("Article" | "FAQPage" | "HowTo" | "BreadcrumbList")[];
  breadcrumbs?: { name: string; url: string }[];
}

interface JsonLdBlock {
  type: string;
  json_ld: Record<string, unknown>;
  script_tag: string;
}

function buildArticleSchema(input: SchemaInput): Record<string, unknown> {
  const now = new Date().toISOString();
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": input.title,
    "url": input.url,
    "description": input.description || input.title,
    "datePublished": input.published_date || now,
    "dateModified": input.modified_date || now,
    "inLanguage": input.language === "ru" ? "ru-RU" : "en-US",
    "author": {
      "@type": "Person",
      "name": input.author_name || "Editorial Team",
      "url": input.author_url || input.organization_url || input.url,
    },
    "publisher": {
      "@type": "Organization",
      "name": input.organization_name || "Unknown",
      "url": input.organization_url || input.url,
      "logo": input.logo_url
        ? {
            "@type": "ImageObject",
            "url": input.logo_url,
          }
        : undefined,
    },
    "image": input.image_url
      ? {
          "@type": "ImageObject",
          "url": input.image_url,
        }
      : undefined,
    "articleBody": input.article_body_snippet || undefined,
    "wordCount": input.word_count || undefined,
    "articleSection": input.article_section || undefined,
    "keywords": input.keywords?.join(", ") || undefined,
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": input.url,
    },
  };
}

function buildFaqSchema(input: SchemaInput): Record<string, unknown> | null {
  if (!input.faq_pairs || input.faq_pairs.length === 0) {
    return null;
  }

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "url": input.url,
    "mainEntity": input.faq_pairs.map((pair) => ({
      "@type": "Question",
      "name": pair.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": pair.answer,
      },
    })),
  };
}

function buildHowToSchema(input: SchemaInput): Record<string, unknown> | null {
  if (!input.howto_steps || input.howto_steps.length === 0) {
    return null;
  }

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "name": input.title,
    "url": input.url,
    "description": input.description || input.title,
    "totalTime": input.howto_total_time || "PT15M",
    "step": input.howto_steps.map((step, idx) => ({
      "@type": "HowToStep",
      "position": idx + 1,
      "name": step.name,
      "text": step.text,
      "url": step.url || `${input.url}#step-${idx + 1}`,
      "image": step.image_url
        ? { "@type": "ImageObject", "url": step.image_url }
        : undefined,
    })),
  };

  if (input.howto_estimated_cost) {
    schema["estimatedCost"] = {
      "@type": "MonetaryAmount",
      "currency": input.howto_estimated_cost.currency,
      "value": input.howto_estimated_cost.value,
    };
  }

  return schema;
}

function buildBreadcrumbSchema(
  input: SchemaInput
): Record<string, unknown> | null {
  if (!input.breadcrumbs || input.breadcrumbs.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": input.breadcrumbs.map((crumb, idx) => ({
      "@type": "ListItem",
      "position": idx + 1,
      "name": crumb.name,
      "item": crumb.url,
    })),
  };
}

function removeUndefined(obj: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(JSON.stringify(obj));
}

function toScriptTag(schema: Record<string, unknown>): string {
  const json = JSON.stringify(removeUndefined(schema), null, 2);
  return `<script type="application/ld+json">\n${json}\n</script>`;
}

function generateSchemas(input: SchemaInput): JsonLdBlock[] {
  const types = input.types || ["Article", "FAQPage"];
  const blocks: JsonLdBlock[] = [];

  if (types.includes("Article")) {
    const schema = buildArticleSchema(input);
    blocks.push({
      type: "Article",
      json_ld: removeUndefined(schema),
      script_tag: toScriptTag(schema),
    });
  }

  if (types.includes("FAQPage")) {
    const schema = buildFaqSchema(input);
    if (schema) {
      blocks.push({
        type: "FAQPage",
        json_ld: removeUndefined(schema),
        script_tag: toScriptTag(schema),
      });
    }
  }

  if (types.includes("HowTo")) {
    const schema = buildHowToSchema(input);
    if (schema) {
      blocks.push({
        type: "HowTo",
        json_ld: removeUndefined(schema),
        script_tag: toScriptTag(schema),
      });
    }
  }

  if (types.includes("BreadcrumbList")) {
    const schema = buildBreadcrumbSchema(input);
    if (schema) {
      blocks.push({
        type: "BreadcrumbList",
        json_ld: removeUndefined(schema),
        script_tag: toScriptTag(schema),
      });
    }
  }

  return blocks;
}

async function main() {
  const args = Deno.args;
  const inputFlagIdx = args.indexOf("--input");
  const typesFlag = args[args.indexOf("--types") + 1];

  let input: SchemaInput;

  if (inputFlagIdx !== -1 && args[inputFlagIdx + 1]) {
    const text = await Deno.readTextFile(args[inputFlagIdx + 1]);
    input = JSON.parse(text);
  } else {
    const stdinReader = Deno.stdin.readable.getReader();
    const chunk = await stdinReader.read();
    const text = new TextDecoder().decode(chunk.value ?? new Uint8Array());
    input = JSON.parse(text.trim());
  }

  // Override types from --types flag if provided
  if (typesFlag) {
    input.types = typesFlag.split(",").map((t) => t.trim()) as SchemaInput["types"];
  }

  const blocks = generateSchemas(input);

  if (args.includes("--html")) {
    // Output only the script tags for direct HTML embedding
    for (const block of blocks) {
      console.log(`<!-- Schema.org ${block.type} -->`);
      console.log(block.script_tag);
      console.log();
    }
  } else {
    // Output full JSON result
    console.log(
      JSON.stringify(
        {
          url: input.url,
          generated_types: blocks.map((b) => b.type),
          blocks: blocks.map((b) => ({
            type: b.type,
            json_ld: b.json_ld,
          })),
          html_snippet: blocks.map((b) => b.script_tag).join("\n\n"),
        },
        null,
        2
      )
    );
  }

  console.error(
    `[schema-generator] Generated ${blocks.length} schema block(s): ${blocks.map((b) => b.type).join(", ")}`
  );
}

await main();
