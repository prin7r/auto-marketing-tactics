/**
 * Feature flag + experiment eligibility rules engine.
 * Supports JSON-defined rules with AND / OR / NOT combinators,
 * plus atomic operators: eq, neq, gt, gte, lt, lte, between, in, not_in, regex, exists.
 */

export type RuleOperator =
  | "eq"
  | "neq"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "between"
  | "in"
  | "not_in"
  | "regex"
  | "exists";

export interface AtomicRule {
  type: "atomic";
  field: string;
  operator: RuleOperator;
  /** Value(s) to compare against. Use array for 'between', 'in', 'not_in'. */
  value?: unknown;
}

export interface AndRule {
  type: "and";
  rules: Rule[];
}

export interface OrRule {
  type: "or";
  rules: Rule[];
}

export interface NotRule {
  type: "not";
  rule: Rule;
}

export type Rule = AtomicRule | AndRule | OrRule | NotRule;

export type Context = Record<string, unknown>;

/**
 * Retrieve a nested value from a context object via dot-path.
 * e.g. getField(ctx, "account.industry") === ctx.account?.industry
 */
function getField(ctx: Context, field: string): unknown {
  const parts = field.split(".");
  let cursor: unknown = ctx;
  for (const part of parts) {
    if (cursor === null || cursor === undefined || typeof cursor !== "object") {
      return undefined;
    }
    cursor = (cursor as Record<string, unknown>)[part];
  }
  return cursor;
}

function evalAtomic(rule: AtomicRule, ctx: Context): boolean {
  const fieldVal = getField(ctx, rule.field);

  switch (rule.operator) {
    case "exists":
      return fieldVal !== undefined && fieldVal !== null;

    case "eq":
      return fieldVal === rule.value;

    case "neq":
      return fieldVal !== rule.value;

    case "gt":
      return typeof fieldVal === "number" &&
        typeof rule.value === "number" &&
        fieldVal > rule.value;

    case "gte":
      return typeof fieldVal === "number" &&
        typeof rule.value === "number" &&
        fieldVal >= rule.value;

    case "lt":
      return typeof fieldVal === "number" &&
        typeof rule.value === "number" &&
        fieldVal < rule.value;

    case "lte":
      return typeof fieldVal === "number" &&
        typeof rule.value === "number" &&
        fieldVal <= rule.value;

    case "between": {
      if (!Array.isArray(rule.value) || rule.value.length !== 2) return false;
      const [lo, hi] = rule.value as [number, number];
      return (
        typeof fieldVal === "number" && fieldVal >= lo && fieldVal <= hi
      );
    }

    case "in": {
      if (!Array.isArray(rule.value)) return false;
      return (rule.value as unknown[]).includes(fieldVal);
    }

    case "not_in": {
      if (!Array.isArray(rule.value)) return false;
      return !(rule.value as unknown[]).includes(fieldVal);
    }

    case "regex": {
      if (typeof rule.value !== "string" || typeof fieldVal !== "string")
        return false;
      return new RegExp(rule.value).test(fieldVal);
    }

    default:
      return false;
  }
}

/**
 * Evaluate a rule tree against a context object.
 * Returns true if the context satisfies all conditions.
 */
export function evaluateRule(rule: Rule, ctx: Context): boolean {
  switch (rule.type) {
    case "atomic":
      return evalAtomic(rule, ctx);

    case "and":
      return rule.rules.every((r) => evaluateRule(r, ctx));

    case "or":
      return rule.rules.some((r) => evaluateRule(r, ctx));

    case "not":
      return !evaluateRule(rule.rule, ctx);

    default:
      return false;
  }
}

/**
 * Check whether a user/account context passes all eligibility rules.
 * Returns { eligible: boolean; failedRule?: string } for observability.
 */
export function checkEligibility(
  rules: Rule[],
  ctx: Context
): { eligible: boolean; reasons: string[] } {
  const reasons: string[] = [];
  for (const rule of rules) {
    if (!evaluateRule(rule, ctx)) {
      reasons.push(`failed rule: ${JSON.stringify(rule)}`);
    }
  }
  return { eligible: reasons.length === 0, reasons };
}
