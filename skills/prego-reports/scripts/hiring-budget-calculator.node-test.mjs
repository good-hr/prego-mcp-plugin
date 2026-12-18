import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  calculateHiringBudget,
  hiringBudgetCsv,
} from "./hiring-budget-calculator.mjs";

test("common 50 million KRW annual scenarios round only at the scenario total", () => {
  const april = calculateHiringBudget({
    startMonth: "2026-04",
    endMonth: "2026-12",
    headcount: 2,
    annualGrossBasePay: 50_000_000,
  });
  const july = calculateHiringBudget({
    startMonth: "2026-07",
    endMonth: "2026-12",
    headcount: 2,
    annualGrossBasePay: 50_000_000,
  });

  assert.equal(april.incrementalGrossBasePay, 75_000_000);
  assert.equal(july.incrementalGrossBasePay, 50_000_000);
  assert.equal(april.incrementalGrossBasePay - july.incrementalGrossBasePay, 25_000_000);
  assert.equal(april.rounding, "scenario-total-half-up-to-krw");
});

test("monthly scenarios and their portable CSV are deterministic", () => {
  const result = calculateHiringBudget({
    startMonth: "2026-04",
    endMonth: "2026-04",
    headcount: 1,
    monthlyGrossBasePay: 4_166_667,
  });
  assert.equal(result.incrementalGrossBasePay, 4_166_667);
  assert.match(
    hiringBudgetCsv("april-hire", result),
    /^scenario,startMonth,endMonth,coveredMonths,headcount,monthlyGrossBasePay,annualGrossBasePay,incrementalGrossBasePay,currency,exclusions\napril-hire,2026-04,2026-04,1,1,4166667,,4166667,KRW,/,
  );
});

test("ambiguous or invalid inputs are rejected", () => {
  assert.throws(
    () => calculateHiringBudget({
      startMonth: "2026-04",
      endMonth: "2026-12",
      headcount: 1,
      monthlyGrossBasePay: 4_000_000,
      annualGrossBasePay: 48_000_000,
    }),
    /exactly one/,
  );
  assert.throws(
    () => calculateHiringBudget({
      startMonth: "2026-12",
      endMonth: "2026-04",
      headcount: 1,
      monthlyGrossBasePay: 4_000_000,
    }),
    /endMonth/,
  );
});

test("code-enabled hosts can invoke the packaged calculator and receive CSV", () => {
  const output = execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./hiring-budget-calculator.mjs", import.meta.url)), "--csv"],
    {
      input: JSON.stringify({
        scenario: "april-hire",
        startMonth: "2026-04",
        endMonth: "2026-12",
        headcount: 2,
        annualGrossBasePay: 50_000_000,
      }),
      encoding: "utf8",
    },
  );
  assert.match(
    output,
    /april-hire,2026-04,2026-12,9,2,,50000000,75000000,KRW/,
  );
});

test("CSV escapes a scenario label without changing numeric values", () => {
  const result = calculateHiringBudget({
    startMonth: "2026-04",
    endMonth: "2026-04",
    headcount: 1,
    monthlyGrossBasePay: 4_000_000,
  });
  assert.match(
    hiringBudgetCsv('A, "pilot"', result).split("\n")[1],
    /^"A, ""pilot""",2026-04/,
  );
});

test("CSV keeps user-supplied scenario labels as spreadsheet text", () => {
  const result = calculateHiringBudget({
    startMonth: "2026-11", endMonth: "2026-11", headcount: 1, monthlyGrossBasePay: 1,
  });
  assert.match(hiringBudgetCsv("=1+1", result), /\n'=1\+1,/);
});

test("large annual intermediate products preserve exact rounding", () => {
  const annual = 9007199254740989;
  const input = {startMonth: "2026-01", endMonth: "2026-05", headcount: 2, annualGrossBasePay: annual};
  const expected = Number((BigInt(annual) * 10n + 6n) / 12n);
  assert.equal(calculateHiringBudget(input).incrementalGrossBasePay, expected);
});
