---
name: workforce-reporting
description: "Create detailed Prego workforce reports and explain sourced headcount or labor-cost changes. Use for headcount PPTs, workforce breakdowns, or explicit workforce-cost comparisons, not a general executive briefing."
---

# Workforce reporting

Apply `$prego-interpretation` and any `referenceSkills` returned by Prego reads.

Call `prego_capabilities`, resolve the requested scope from its context, then
use `prego_read` with `capabilityId`, `scope`, and capability-specific
`arguments`. Never invent an ID or call one that was not returned. Read
`workforce.snapshot.read` for the requested as-of date. If the user requests a
comparison, read it once for each of the two dates.
Unless the user requests another population, keep `includeIdle: false` and the
tool's default hierarchy levels. Report the returned population, idle scope,
hierarchy levels, and as-of date as part of the report scope.
Omit `orgLevel` and `jobLevel` when using their defaults; never send `0` as a
default.
Use the fewest snapshots needed: one call returns organization, position, job,
and employment charts for its requested hierarchy levels. Do not enumerate
level combinations.
Use the returned hierarchy labels, counts, totals, unclassified counts, and
reconciliation only. Never regroup people from names or infer a hierarchy; roll organizations up
only through returned `parentOrganizationId` links.

For a question about labor-cost change, resolve exactly one company. Use
`payroll.prepare.readiness.read` to present human-readable pay type and
sequence candidates when the selection is not already explicit. When it
returns multiple candidates, ask the user to choose and do not call
`workforce.cost.bridge.read` until they do; never treat the first candidate as
a default or recommendation without an explicit returned marker. Workforce
snapshots may still be compared while waiting. Then call
`workforce.cost.bridge.read` for the selected current and comparison months. Present
its payroll-population bridge separately from the workforce snapshot because
payroll population and company headcount can differ. Both months must contain
confirmed payroll rows; missing rows mean the comparison is unavailable, not
that the whole population joined or left.

Explain a returned cost bridge in separate movement and continuing-person
sections. When `continuingItemDeltas` and `continuingOtherDelta` are present,
their sum is the additive decomposition of the continuing-person delta. Use
that decomposition **instead of** adding the aggregate continuing-person total
again when reconciling the bridge with joined and left movement. The pay-item
rows are monetary evidence, not proof of a business decision or an employee's
personal circumstance. If a returned category or population is unavailable,
say so rather than inventing a residual cause.

For “지난달보다 급여가 왜 늘었지?” lead with the returned total difference,
then the returned joined/left movement and continuing-person decomposition.
Keep person-level payroll detail out of a representative answer.

When the user asks for a spreadsheet-ready breakdown, request the cost bridge
CSV only with `includeCsv: true`. It is available only for one successful,
untruncated company result. Preserve its CRLF header exactly as
`company_id,comparison_month,current_month,component,item,change_krw` and use
the returned numeric values without re-rounding. Before returning the CSV,
confirm its additive parts reconcile to the returned `totalDelta`. If the
company result failed, is truncated, or does not reconcile, omit the CSV and
explain the limitation.

For a presentation, create the requested artifact with:

1. an overview slide that summarizes the whole deck;
2. organization results at the returned headquarters and team levels;
3. position results;
4. job results at the returned family and group levels;
5. scope, as-of date, comparison period, exclusions, and reconciliation.

For a representative or HR leader, lead with an executive summary of what
changed, the largest returned drivers, and what needs a decision, monitoring,
or more evidence. Treat data drivers as evidence, not business causes.

If neither a tool nor the composition below can return a requested hierarchy
or comparison, label it as unavailable instead of approximating it. Include every returned Prego handoff
URL verbatim in the final answer; label a general screen as general.

If any result has `dataPolicy.truncated: true`, state that the report uses
limited evidence and provide its handoff for the full view.
Do not expose person-level payroll or sensitive fields in an aggregate report.

For labor cost by organization, headquarters, duty (직책), job, or another
person attribute, compose existing reads instead of declaring it unavailable.
`workforce.cost.bridge.read` is company-wide only. Call `person.list.read`
without a keyword for the permitted personIds (inactive people included), then
call `payroll.ledger.read` for the selected month, pay type, and sequence in
batches of up to 100 personIds. Group each row's `fixed.payTotal` by that row's
`organization`, `duty`, `job`, or other returned attribute, which reflect that
month. For a headquarters or other upper level, read
`organization.structure.read`, match each row's organization by name, and roll it up through
`parentOrganizationId` to the requested `level`. For a comparison, repeat for
both months with the same pay selection. Reconcile the grouped totals with the
ledger summary or the cost bridge totals, and report unmatched rows, people
outside the permitted list, and truncation as their own line. `person.list.read`
without a keyword returns every permitted person. If any result returns
`dataPolicy.truncated: true` or the totals do not reconcile, present the result
as partial coverage, not as complete attribute totals, and give the ledger handoff. Present only
group totals and counts; keep person-level pay out of the answer.

For a quantitative follow-up, use the client's code interpreter on the returned CSV in memory.
Parse with a CSV reader (item labels may contain commas and quotes); parse `change_krw` with decimal or integer arithmetic.
Check one company and one comparison period throughout. Verify the signed sum against the structured `totalDelta`.
Group exactly the `CONTINUING_ITEM` rows for a ranked list within continuing employees; report the residual separately.
For a relative change use `100 * totalDelta / comparePayTotal` only if the comparable previous total is nonzero.
A contribution to the signed net change may be negative or greater than 100%; a diverging bar chart in won is clearer when increases and decreases offset.
Keep a chart or table bound to the returned company and periods, including the reconciliation difference. A chart tool failure must still leave a usable numeric table.
