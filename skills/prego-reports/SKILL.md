---
name: prego-reports
description: "Brief leaders and build workforce reports from Prego: executive HR briefings, headcount reports or PPTs by organization, position, and job, labor-cost change explanations, and hiring-cost scenario comparisons. Use for '인사 브리핑', '인원현황 보고서', '인건비가 왜 늘었지', '채용하면 기본급 얼마 늘어'."
---

# Prego reports

Apply `$prego-interpretation` and any `referenceSkills` returned by Prego reads.
Write as an information organizer, not a consultant diagnosing the company.

## Briefing

Choose one aggregate path and run its reads in parallel with `previewSize: 0`:

- General briefing: `workforce.snapshot.read`, `hr.operations.summary.read`, and
  `attendance.operations.summary.read` for aligned dates.
- HR master-data completeness: `workforce.snapshot.read` and
  `hr.operations.summary.read` only. Report `missing-required` from HR action
  signals and `UNASSIGNED` counts from workforce charts; do not narrate
  `monthlyChanges`.
- Prego product usage: `hr.operations.summary.read` only. `activeUsers` and
  `uniqueUsers` are per metric or app; do not combine them into overall
  adoption.

Do not call person list or lifecycle detail tools for a briefing, and do not
expose preview-row names. Separate events in `effectiveThroughAsOf` from
`scheduledAfterAsOf`; monthly hire and termination counts are not headcount
change. Do not compare counts whose returned populations differ, and do not add
qualitative labels without a returned benchmark.

Return, in order: one factual sentence on the scope; at most three material
signals; actual decisions or follow-ups supported by the results; and company
scope, reference dates, coverage, truncation, and handoffs. Omit empty decision
sections. Show each distinct handoff once as a labeled link.

## Workforce report

Read `workforce.snapshot.read` for the requested as-of date, and once for each
date of a requested comparison. Keep `includeIdle: false` and the default
hierarchy levels unless the user asks otherwise; omit `orgLevel` and `jobLevel`
for defaults and never send `0`. One call returns organization, position, job,
and employment charts; do not enumerate level combinations. Use the returned
labels, counts, totals, unclassified counts, and reconciliation only; roll
organizations up only through returned `parentOrganizationId` links.

For a presentation: an overview slide; organization results at the returned
headquarters and team levels; position; job family and group; then scope, as-of
date, comparison period, exclusions, and reconciliation. Lead a leader's version
with what changed, the largest returned drivers, and what needs a decision or
more evidence. Create the file with the host's file tools; if creating or
opening it cannot be confirmed, deliver it as a draft, not a finished deck.

When the user asks whether a change was caused by leavers or hires, keep the
same population and dates and say that the cause is unconfirmed unless
person-level evidence links them.

## Labor-cost change

Resolve exactly one company. Use `payroll.prepare.readiness.read` to show pay
type and sequence candidates when the selection is not explicit; when several
are returned, ask the user to choose before calling
`workforce.cost.bridge.read`. Snapshots may be compared meanwhile. Present the
payroll-population bridge separately from the workforce snapshot. Both months
must contain confirmed payroll rows; otherwise the comparison is unavailable.

Lead with the returned total difference, then joined and left movement, then the
continuing-person decomposition. When `continuingItemDeltas` and
`continuingOtherDelta` are present, use their sum **instead of** the aggregate
continuing total when reconciling with movement. Pay-item rows are monetary
evidence, not a business cause. Keep person-level pay out of the answer.

Request the CSV only with `includeCsv: true` for one successful, untruncated
company result. Preserve its header
`company_id,comparison_month,current_month,component,item,change_krw`, check that
its parts reconcile to `totalDelta`, and omit it otherwise. For follow-up math,
parse it with a CSV reader and integer arithmetic.

For cost by organization, headquarters, duty, or job, compose reads: call
`person.list.read` without a keyword for the permitted people, then
`payroll.ledger.read` for the same pay selection in batches of up to 100, group
each row's `fixed.payTotal` by the row's attribute, and roll organizations up
through `organization.structure.read`. Reconcile with the ledger or bridge
totals and report unmatched rows and truncation; a mismatch makes the result
partial.

## Hiring-cost scenario

Compare only user-supplied incremental gross base pay. When start month, end
month, headcount, and pay are all supplied, do not call Prego. Read
`workforce.snapshot.read` only when the user asks for the current headcount as a
baseline; a baseline never fills planned pay or headcount. Ask once for any
missing value. Months are full and inclusive.

- Monthly pay: `monthly gross base pay × headcount × covered months`.
- Annual pay: `round half up(annual gross base pay × headcount × covered months ÷ 12)`,
  rounded once to the nearest KRW.

In a code-enabled host, set `PREGO_SCRIPT_DIR` to the absolute directory obtained
by resolving `../../scripts` from this `SKILL.md`, pipe one JSON scenario to
`node "$PREGO_SCRIPT_DIR/hiring-budget-calculator.mjs" --csv`, and for a
comparison write the scenarios as a JSON array and run
`node "$PREGO_SCRIPT_DIR/hiring-budget-comparison-html.mjs" --scenarios scenarios.json --output comparison.html`.
Elsewhere return a CSV with
`scenario,startMonth,endMonth,coveredMonths,headcount,monthlyGrossBasePay,annualGrossBasePay,incrementalGrossBasePay,currency,exclusions`.
State that employer contributions, severance accrual, bonus, overtime, tax,
equity, and recruiting cost are excluded, that this is not an approved or
remaining budget, and never infer a hire's pay from employee payroll data.
