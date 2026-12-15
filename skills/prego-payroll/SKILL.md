---
name: prego-payroll
description: "Run Prego payroll work end to end: progress and remaining work, pre-confirmation review of a pay run, pay-change explanations, allowance or deduction policy setup with formula validation, and mid-year settlement or severance cases. Use for 급여 진행·검토·수당 설정·중도정산·퇴직금 requests, not workforce headcount reports."
---

# Prego payroll

Apply `$prego-interpretation` and its payroll reference. An employee's question about their own pay follows the
employee self-service rule there, not this workflow.

## Progress and remaining work

For a go/no-go or remaining-work question, read `payroll.run.prepare-readiness.read`
first and wait for its result, then read `payroll.post.checklist.read` for
the same operating month. Do not run these two reads in parallel. The two
capabilities use different month formats:

- `payroll.run.prepare-readiness.read`: `yyyymm` in `YYYYMM`, for example `202608`;
- `payroll.post.checklist.read`: `operatingMonth` in `YYYY-MM`, for example `2026-08`.

Downstream status is month-scoped and does not take a payroll type or sequence.
For other requests, use:

- `payroll.run.prepare-readiness.read` before calculation;
- `payroll.run.history.read` for recorded calculation and final confirmation;
- `payroll.post.banking.read` for transfer-file batch status, not bank payment;
- `payroll.settlement.retirement-status.read` for one employee's retirement-pay case state,
  keeping confirmation, completion, disposition, and freshness separate;
- `payroll.post.checklist.read` for the selected month's Prego payroll-operation checklist;
- `person.list.read` to resolve exactly one permission-visible employee before
  `payroll.run.variance.person.read`.

“이번 달” and “확정 전” mean the attribution month that holds the current
unconfirmed run in `payroll.run.history.read`, normally this calendar month; do
not fall back to an earlier confirmed month. A payroll type whose name matches
the user's word (“월급여”) is the type; otherwise “이번 급여” or a pay question
with no named type means the regular monthly payroll type. When that type has
exactly one sequence for the month, use it and name it. When the user's words still leave several candidates, show them
and ask the user to choose. Do not call a selection-specific tool until the user has
chosen, and do not label a candidate as recommended unless the tool explicitly
returns that meaning. Keep the chosen sequence for the rest of the conversation;
never substitute another sequence. Use only selections and people returned by
discovery tools; if a confirmed selection is not discoverable, stop and label
that evidence unavailable.

For go/no-go answers, present four separate sections: calculation readiness and
its returned blockers; non-blocking data observations; Prego checklist items
without a completion mark; and external states Prego cannot know. A raw missing
count is not a blocker unless readiness returns it as an issue or action item.
Describe an unmarked checklist item only as not marked complete in Prego. A
generated banking file is not proof that a bank paid employees, and the monthly
checklist is not proof that a payroll result was confirmed. If payroll type
selection is still required, never turn a shared checklist's `DONE` state into a
claim that a specific payroll result is confirmed. Preserve each returned
importance when prioritizing; do not put `NORMAL` items under a high-risk
heading solely because their due date passed.

## Pre-confirmation review

For “확정 전에 이상한 사람 없는지 봐줘” first resolve one company, attribution
month, payroll type, and sequence, and report preparation and calculation state.
Then take the run's target people from `person.list.read` and read
`payroll.run.ledger.read` for the current and previous month with the same people,
payroll type, and sequence, in batches of up to 100 people. Compare item
changes, one-sided values, and missing rows, and report the number of people
covered. Show each flagged person's changed items with the previous amount,
the current amount, and the difference; a one-sided value shows the other side
as absent, not zero. A change alone is not a calculation error unless
calculation provenance or an issue record says so. When the user asks why, or
names a person, read `payroll.run.variance.person.read` for each flagged or named
person and explain only from returned item deltas and calculation provenance;
when it returns no basis, say the cause is not confirmed in Prego. Do not
invent a business cause. End with the
`payroll.run.history.read` handoff, where the result is reviewed and confirmed.

In a code-enabled host, set `PREGO_SCRIPT_DIR` to the absolute directory
obtained by resolving `../../scripts` from the directory containing this
`SKILL.md`, and feed the two ledger results to
`python3 "$PREGO_SCRIPT_DIR/payroll-ledger-review.py"` on stdin as
`{"previous":{"arguments":<business arguments>,"structuredContent":<tool result>},"current":{...}}`.
Keep the inputs inside the user's authorized client.

If the returned capability set cannot cover the requested scope, say which
selection or evidence is missing and hand off to the payroll ledger screen. If
any result has `dataPolicy.truncated: true`, state that the review is based on
limited evidence and give its handoff.

## Execution

For an explicit execution request, discover the matching update capability and
its read sibling. Preserve the selected settlement and current revision;
preparation, calculation, final confirmation, and downstream work are separate
commands, and only the requested stage runs. Poll a returned batch through its
read capability rather than treating acceptance as completion. A final
confirmation request returns `ready_for_review`: it prepares review, does not
confirm, and the user confirms in Prego. After the user says they confirmed,
read the run status and transfer records again. On a blocker or stale version,
read the current state and report the next supported action instead of
bypassing the guard. After a preparation update, read
`payroll.run.prepare-readiness.read` again and report the refreshed state. When the
user asks to confirm with a payment date, finish the calculation first, then
send the final confirmation request with that date and name the returned
`ready_for_review` state and the date. For “송금도 끝?” after the user confirmed, read
`payroll.run.history.read` and `payroll.post.banking.read` again and
answer with the transfer-file state only; Prego cannot show that the bank paid.

A request to calculate after a policy or master-data change refreshes
preparation and then calculates, even when the month already has a result; an
earlier result does not reflect the change. Do not request final confirmation
on a result calculated before the change. When a calculation batch fails
because the input changed after preparation was completed, follow the
returned guidance: reopen and complete preparation again, calculate again, and
read the batch result; a failure is not the end of the requested calculation.

When a person is missing from a run after a master-data change, read the
person's payroll master, adjust the run's targets only on request, refresh
preparation, and then calculate. Check the confirmed source a downstream step
(for example an accounting voucher) needs separately; calculating does not
confirm.

## Allowance and deduction policy

Read `payroll.setup.policy.read` for current payroll types and
`payroll.setup.payment-item.read` for relevant existing items before planning a
change. Reuse an existing item of the same purpose when its scope matches.
Resolve internal IDs from reads, not from the user.

Identify the amount or formula, eligible group, recurring period, effective
start, and payroll type. “With the monthly salary” means its regular payroll
type, even if the allowance is named a bonus; the item's tax classification does
not select the payroll type. Ask only for an unresolved choice that changes the
result, not merely because several types exist. A policy setup does not require
an existing payroll settlement.

Distinguish fixed attribution months from payment dates. “January and September
each year” can use the catalog's numeric payroll-month variable. “The payday
before Lunar New Year and Chuseok” also needs the holiday dates and the payment
rule; do not silently replace it with fixed months. If that calendar condition
is unavailable, explain the gap and offer a concrete supported policy; the gap
does not make the formula unsavable. Market practice supports a recommendation,
not a company decision or legal classification. Preserve existing
classifications unless the request changes them.

A one-time amount (“이번 9월에만”) is not a recurring rule. Still read the
existing item of that purpose and its payroll types first: do not save a
yearly formula or change the recurring item. Pay it in that month's pay run as
a `VARIABLE_ALLOWANCE` change-set item through `payroll.run.prepare.update`
for the named people, and state the year and month you used. Check that month's
pay run first; if it is already confirmed, say the amount cannot reach it and
offer the next open pay run. If the people or the year are missing, ask for
them and, in the same answer, name this path and the pay run it would use. A
pay run read that returns `no_data` means no run exists for that month, not a
permission gap.

Discover `payroll.setup.policy-preview.read` without a formula and use its canonical
variables, functions, and operators exactly. When the user names a month and
payroll type (“12월 월급여”), pass that month, type, and sequence to the
preview. For an edit, pass the existing payment-item ID. An edit keeps the item's current effective start, recurring
period, payroll-type links, and classifications unless the request names them;
do not ask for them. Select only a few permission-visible samples with
`person.list.read`: role-specific rules need target and non-target roles; a
month-only rule needs payment and non-payment months. Report sample errors,
unsupported scenarios, and individual overrides; syntax validity is not proof of
the amount. Never extrapolate samples to company totals, and report samples by
role and amount unless the user asks for identifiers.

For an existing item, explain `beforeAmount`, `candidateAmount`, and
`difference` from the same person's preview, one row per sample you passed:
role, current, proposed, and difference, or why that row is unavailable. A
sample whose returned values are cut off or missing is unavailable; do not fill
it in. Name
the payroll type and sequence the preview actually used; if you passed none,
do not name one. The baseline is a simulation with
current settings, not a paid amount. A missing baseline or difference means the
comparison is unavailable: lead with that, report the returned reason, and never
substitute zero or derive a delta from the catalog. Compare only this item, not
take-home pay or company cost. A review-only request ends with the comparison.

“Set up”, “add”, and “change” are save requests. Once the policy is resolved,
call `payroll.setup.payment-item.create` or `payroll.setup.payment-item.update`; do not end
with a copyable draft. State the concrete change, preserve unrelated fields,
and save the formula, payroll-type links, and effective period together. Read
the saved item back, check those fields, and report months, amounts, payroll
type, and effective start with the returned link. When the existing item
already holds the requested policy, still report its ID, formula, payroll-type
links, and effective start, and preview samples for a payment and a non-payment
month. Saving a policy does not
prepare, calculate, or pay. Deductions use `payroll.setup.deduction-item.read`
and `payroll.setup.deduction-item.create` or `payroll.setup.deduction-item.update`; the
payment preview does not simulate deductions.

## Mid-year settlement and severance

A leaver's mid-year tax settlement and severance pay are separate cases; when
the user asks about one, say that the other is a separate case. Resolve
the person with `person.list.read` and the termination date with
`person.lifecycle.readiness.read` first, then handle each case with its own
capability (`payroll.settlement.midyear.read`/`.update`,
`payroll.settlement.retirement.read`/`.update`) and report each case's state
separately; one case's success is not the leaver's completion. If the requested
case does not exist yet, create it with `CREATE_CASE` from the HR termination
date; a severance case needs a severance target, so when the read returns none,
register one with `ADD_TARGET` first. Then run the requested steps (source
preparation, calculation) and read back each. A request to proceed runs
`CREATE_SOURCE` and `CALCULATE` for every requested case even when a result
exists; if the response's `semantics.outcome` says the existing result came
back, report that. Calculate every kind whose source you prepared (for example
both social insurance and income tax). The payroll link needs a confirmed
case: link and read it back only when the read shows the case confirmed;
otherwise say the link follows confirmation on the review screen. Take required inputs such as the case version or tax
policy version from the reads and the update schema's field descriptions; do
not ask the user for a value the schema tells you how to derive. When service
is under one year, say that statutory severance requires one year of continuous
service and report what the calculation returned. Final
confirmation or reopening is handed off to the review screen that opens the case, with the case version you
read named in the answer. If the source changed after calculation, read every
open case's freshness (both mid-year and severance) and say the earlier
calculation is out of date. When a case needs recalculation, or the user says
the source changed while freshness still reads current, prepare that case's
source again, calculate, and read freshness back; the new source captures the
change. Reopen only through the supported action. Report the calculation basis the read
returns (service days, daily wage, benefit, tax, net payment).

For “6월 말과 7월 말에 그만두면 얼마 차이야?”, do not create, calculate, or
confirm a case. Tabulate each option's last working day, calculation base date,
continuous service days, and average or ordinary wage source or the missing
input. Cross-check against the [고용노동부 퇴직금 계산기](https://www.moel.go.kr/retirementpayCal.do)
input meanings: its 퇴직일 is the day after the last working day, and excluded
periods are separate inputs. Compute a gross estimate only from verified service
days and daily wages with exact decimal arithmetic; never treat missing future
wages or exclusion periods as zero, and never send company data to the external
calculator.
