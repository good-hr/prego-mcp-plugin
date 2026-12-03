import assert from "node:assert/strict";
import test from "node:test";

import { hiringBudgetComparisonHtml } from "./hiring-budget-comparison-html.mjs";

test("interactive hiring comparison is self-contained and has CSV fallback", () => {
  const html = hiringBudgetComparisonHtml();
  assert.match(html, /id="calculate"/);
  assert.match(html, /id="download"/);
  assert.match(html, /annual-scenario-total-half-up/);
  assert.match(html, /scenario,month,headcount,incrementalGrossBasePay/);
  assert.doesNotMatch(html, /https?:\/\//);
  assert.doesNotMatch(html, /fetch\(/);
});
