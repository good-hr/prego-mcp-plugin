---
name: prego-reports
description: "Brief leaders and build workforce reports from Prego: executive HR briefings, HR operations checklists and post-change checks, headcount reports or PPTs by organization, position, and job, labor-cost change explanations, and hiring-cost scenario comparisons. Use for '인사 브리핑', '오늘·연말까지 챙길 것', '그룹사 전체는 어때', '조직개편 뒤 문제 없는지', '인원현황 보고서', '인건비가 왜 늘었지', '채용하면 기본급 얼마 늘어'."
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

## Operations check

For "what should HR handle", "is everything ready", or "anything wrong after
the change", collect signals yourself instead of asking which area to check:

- Checklist through a date: `hr.operations.summary.read` for each month in
  range, `hr.contract-expiry.read` for the next month,
  `attendance.operations.summary.read`, `attendance.leave-promotion.read`,
  `payroll.prepare.readiness.read` for every returned payroll type, and
  `payroll.downstream.status.read`. Order by deadline, report leave-promotion
  notice status and passed deadlines, and name areas you did not read.
- Hires and leavers: `person.lifecycle.readiness.read` from the earliest open
  case through the end of the company's current month, the latest date the tool
  accepts. Report every case it returns, and say with the date that hires or
  leavers scheduled after the last day of this month (for example “12월 31일
  이후”) are outside what Prego returns.
- After an organization change: `organization.structure.read` and
  `workforce.snapshot.read`, then `person.list.read`. Report all three checks,
  each with its result, and write "없음" for a check that finds nothing:
  active organizations without a leader, people whose primary organization is
  inactive (match their organization names to the organization list), and
  people with no organization. Hand fixes to the Prego screen; change nothing.
- Group-wide: read with `scope.mode: all` and report each company as success,
  forbidden, failed, or empty; never turn partial coverage into a group
  conclusion. A follow-up about one company re-reads only that company.

## Workforce report

Read `workforce.snapshot.read` for the requested as-of date, and once for each
date of a requested comparison. Keep `includeIdle: false` and the default
hierarchy levels unless the user asks otherwise; omit `orgLevel` and `jobLevel`
for defaults and never send `0`. The one exception is a level the user
names: for teams as well as headquarters (“본부·팀별”), read once more with
`orgLevel` one deeper than the returned default level; for job families or
groups (“직군별”), read once more with `jobLevel` one shallower than the returned default (one
deeper when the default is 1).
The response does not name levels: if both reads return the same groups, say
the company's job structure has no separate family level and use the returned
jobs as they are, without calling them 직군. For teams, roll teams up to headquarters through
`parentOrganizationId`, and name any headquarters with no team below it. One call returns organization, position, job,
and employment charts; do not enumerate level combinations. Use the returned
labels, counts, totals, unclassified counts, and reconciliation only; roll
organizations up only through returned `parentOrganizationId` links.

For a presentation: an overview slide; organization results at the returned
headquarters and team levels; position; job family and group; then scope, as-of
date, comparison period, exclusions, and reconciliation. Lead a leader's version
with what changed, the largest returned drivers, and what needs a decision or
more evidence. Create the file with the host's file tools, then check it:
list the file with its size and reopen it (for a `.pptx`, list its slide
entries). Call it finished only when that check succeeds and say what you
checked; otherwise deliver it as a draft, not a finished deck.

When the user asks whether a change was caused by leavers or hires, keep the
same population and dates and say that the cause is unconfirmed unless
person-level evidence links them.

## Labor-cost change

Resolve exactly one company. Read `payroll.prepare.readiness.read` for both
months to find pay type and sequence candidates. A labor-cost question without a
named type covers the company's regular monthly pay: call
`workforce.cost.bridge.read` (or the ledger reads below) once for every regular
monthly type and sequence present in both months, for example both `월급여`
and `월급여10`, and report each and their sum. A regular monthly type or
sequence found in only one month is listed as not comparable, and the sum is
labeled partial. Bonus and other non-monthly types
are left out unless the user asks; say so. Do not stop to ask which type. Snapshots may be compared meanwhile. Present the
payroll-population bridge separately from the workforce snapshot. The bridge
needs confirmed payroll rows in both months; otherwise it is unavailable.

Lead with the returned total difference, then joined and left movement, then the
continuing-person decomposition. When `continuingItemDeltas` and
`continuingOtherDelta` are present, use their sum **instead of** the aggregate
continuing total when reconciling with movement. If the item breakdown comes
back empty, say no item-level change was returned. Pay-item rows are monetary
evidence, not a business cause. Keep person-level pay out of the answer.

Request the CSV only with `includeCsv: true` for one successful, untruncated
company result. Preserve its header
`company_id,comparison_month,current_month,component,item,change_krw`, check that
its parts reconcile to `totalDelta`, and omit it otherwise. For follow-up math,
parse it with a CSV reader and integer arithmetic.

For cost by organization, headquarters, duty, or job, skip the bridge and
compose reads; the ledger also returns a month that is calculated but not yet
confirmed, so label such a month unconfirmed instead of stopping. Call
`person.list.read` without a keyword for the permitted people, then
`payroll.ledger.read` for each selected pay type and sequence in batches of up to 100, group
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

Show the formula with the user's numbers next to each result.

In a code-enabled host, set `PREGO_SCRIPT_DIR` to the absolute directory obtained
by resolving `../../scripts` from this `SKILL.md`, pipe one JSON scenario to
`node "$PREGO_SCRIPT_DIR/hiring-budget-calculator.mjs" --csv`, and for a
comparison write the scenarios as a JSON array and run
`node "$PREGO_SCRIPT_DIR/hiring-budget-comparison-html.mjs" --scenarios scenarios.json --output comparison.html`.
Elsewhere return a CSV with
`scenario,startMonth,endMonth,coveredMonths,headcount,monthlyGrossBasePay,annualGrossBasePay,incrementalGrossBasePay,currency,exclusions`.
When you write the CSV to a file, also put its rows in the answer as a `csv`
code block: the user may not be able to open a local path.
State that employer contributions, severance accrual, bonus, overtime, tax,
equity, and recruiting cost are excluded, that this is not an approved or
remaining budget, and never infer a hire's pay from employee payroll data.
