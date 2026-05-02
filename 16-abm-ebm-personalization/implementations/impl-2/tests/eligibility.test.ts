import { describe, it, expect } from "vitest";
import {
  evaluateRule,
  checkEligibility,
  type Rule,
  type Context,
} from "../src/lib/eligibility.js";

describe("evaluateRule — atomic operators", () => {
  const ctx: Context = {
    account: {
      industry: "software",
      employees: 450,
      country: "US",
      domain: "acme.com",
      tier: "tier1",
    },
    user: {
      plan: "growth",
    },
  };

  it("eq: matches equal value", () => {
    const rule: Rule = { type: "atomic", field: "account.industry", operator: "eq", value: "software" };
    expect(evaluateRule(rule, ctx)).toBe(true);
  });

  it("eq: rejects unequal value", () => {
    const rule: Rule = { type: "atomic", field: "account.industry", operator: "eq", value: "healthcare" };
    expect(evaluateRule(rule, ctx)).toBe(false);
  });

  it("neq: matches when value differs", () => {
    const rule: Rule = { type: "atomic", field: "account.country", operator: "neq", value: "RU" };
    expect(evaluateRule(rule, ctx)).toBe(true);
  });

  it("gt: passes when field > value", () => {
    const rule: Rule = { type: "atomic", field: "account.employees", operator: "gt", value: 100 };
    expect(evaluateRule(rule, ctx)).toBe(true);
  });

  it("gte: passes when field == value", () => {
    const rule: Rule = { type: "atomic", field: "account.employees", operator: "gte", value: 450 };
    expect(evaluateRule(rule, ctx)).toBe(true);
  });

  it("lt: fails when field is above threshold", () => {
    const rule: Rule = { type: "atomic", field: "account.employees", operator: "lt", value: 100 };
    expect(evaluateRule(rule, ctx)).toBe(false);
  });

  it("lte: passes when field <= value", () => {
    const rule: Rule = { type: "atomic", field: "account.employees", operator: "lte", value: 500 };
    expect(evaluateRule(rule, ctx)).toBe(true);
  });

  it("between: includes both bounds", () => {
    const rule: Rule = {
      type: "atomic",
      field: "account.employees",
      operator: "between",
      value: [100, 500],
    };
    expect(evaluateRule(rule, ctx)).toBe(true);
  });

  it("between: excludes value outside range", () => {
    const rule: Rule = {
      type: "atomic",
      field: "account.employees",
      operator: "between",
      value: [500, 1000],
    };
    expect(evaluateRule(rule, ctx)).toBe(false);
  });

  it("in: matches when value is in list", () => {
    const rule: Rule = {
      type: "atomic",
      field: "account.tier",
      operator: "in",
      value: ["tier1", "tier2"],
    };
    expect(evaluateRule(rule, ctx)).toBe(true);
  });

  it("not_in: passes when value not in list", () => {
    const rule: Rule = {
      type: "atomic",
      field: "account.country",
      operator: "not_in",
      value: ["RU", "CN"],
    };
    expect(evaluateRule(rule, ctx)).toBe(true);
  });

  it("regex: matches domain pattern", () => {
    const rule: Rule = {
      type: "atomic",
      field: "account.domain",
      operator: "regex",
      value: "^acme\\.",
    };
    expect(evaluateRule(rule, ctx)).toBe(true);
  });

  it("regex: rejects non-matching domain", () => {
    const rule: Rule = {
      type: "atomic",
      field: "account.domain",
      operator: "regex",
      value: "^bigcorp\\.",
    };
    expect(evaluateRule(rule, ctx)).toBe(false);
  });

  it("exists: true for present field", () => {
    const rule: Rule = { type: "atomic", field: "account.industry", operator: "exists" };
    expect(evaluateRule(rule, ctx)).toBe(true);
  });

  it("exists: false for missing field", () => {
    const rule: Rule = { type: "atomic", field: "account.intentScore", operator: "exists" };
    expect(evaluateRule(rule, ctx)).toBe(false);
  });
});

describe("evaluateRule — combinators", () => {
  const ctx: Context = {
    account: { industry: "software", employees: 200, tier: "tier2" },
  };

  it("AND: passes when all sub-rules pass", () => {
    const rule: Rule = {
      type: "and",
      rules: [
        { type: "atomic", field: "account.industry", operator: "eq", value: "software" },
        { type: "atomic", field: "account.employees", operator: "gt", value: 100 },
      ],
    };
    expect(evaluateRule(rule, ctx)).toBe(true);
  });

  it("AND: fails when one sub-rule fails", () => {
    const rule: Rule = {
      type: "and",
      rules: [
        { type: "atomic", field: "account.industry", operator: "eq", value: "software" },
        { type: "atomic", field: "account.employees", operator: "gt", value: 500 }, // fails
      ],
    };
    expect(evaluateRule(rule, ctx)).toBe(false);
  });

  it("OR: passes when at least one sub-rule passes", () => {
    const rule: Rule = {
      type: "or",
      rules: [
        { type: "atomic", field: "account.tier", operator: "eq", value: "tier1" }, // fails
        { type: "atomic", field: "account.tier", operator: "eq", value: "tier2" }, // passes
      ],
    };
    expect(evaluateRule(rule, ctx)).toBe(true);
  });

  it("OR: fails when all sub-rules fail", () => {
    const rule: Rule = {
      type: "or",
      rules: [
        { type: "atomic", field: "account.tier", operator: "eq", value: "tier1" },
        { type: "atomic", field: "account.tier", operator: "eq", value: "tier3" },
      ],
    };
    expect(evaluateRule(rule, ctx)).toBe(false);
  });

  it("NOT: negates a passing rule", () => {
    const rule: Rule = {
      type: "not",
      rule: { type: "atomic", field: "account.tier", operator: "eq", value: "tier2" },
    };
    expect(evaluateRule(rule, ctx)).toBe(false);
  });

  it("NOT: negates a failing rule", () => {
    const rule: Rule = {
      type: "not",
      rule: { type: "atomic", field: "account.tier", operator: "eq", value: "tier3" },
    };
    expect(evaluateRule(rule, ctx)).toBe(true);
  });

  it("nested AND(OR, NOT): complex rule evaluates correctly", () => {
    const rule: Rule = {
      type: "and",
      rules: [
        {
          type: "or",
          rules: [
            { type: "atomic", field: "account.industry", operator: "eq", value: "software" },
            { type: "atomic", field: "account.industry", operator: "eq", value: "fintech" },
          ],
        },
        {
          type: "not",
          rule: { type: "atomic", field: "account.tier", operator: "eq", value: "tier3" },
        },
        { type: "atomic", field: "account.employees", operator: "between", value: [50, 500] },
      ],
    };
    expect(evaluateRule(rule, ctx)).toBe(true);
  });
});

describe("checkEligibility", () => {
  const ctx: Context = { account: { tier: "tier1", employees: 300 } };

  it("returns eligible=true when all rules pass", () => {
    const rules: Rule[] = [
      { type: "atomic", field: "account.tier", operator: "eq", value: "tier1" },
      { type: "atomic", field: "account.employees", operator: "gte", value: 100 },
    ];
    const result = checkEligibility(rules, ctx);
    expect(result.eligible).toBe(true);
    expect(result.reasons).toHaveLength(0);
  });

  it("returns eligible=false with reasons when rules fail", () => {
    const rules: Rule[] = [
      { type: "atomic", field: "account.tier", operator: "eq", value: "tier2" }, // fails
      { type: "atomic", field: "account.employees", operator: "gte", value: 100 }, // passes
    ];
    const result = checkEligibility(rules, ctx);
    expect(result.eligible).toBe(false);
    expect(result.reasons.length).toBeGreaterThan(0);
  });
});
