---
name: prego-attendance
description: "Carry Prego attendance setup through to payroll: create or change a work policy, assign it to people, run the monthly time aggregation, and check the payroll source; add company days off and grant leave with a preview first. Use for 근무제 만들고 적용, 월 집계, 쉬는 날 추가, 연차 부여 requests that span several steps."
---

# Prego attendance

Apply `$prego-interpretation`.
Each step below is a separate command with its own state. Run only the steps the
user asked for, read back each one, and report the states separately.

## Work policy to payroll

1. **Policy.** Read `attendance.setup.policy.read` for the company's current work
   policies. Create a new policy when the user asks to make one; change an
   existing policy only when the user names it. Use `attendance.setup.policy.update`, preserving fields the user did not ask to
   change. A policy may be shared by several companies; state that scope before
   changing it. Read the saved policy back.
2. **Assignment.** For named employees, read each one's `PERSON_STATE` on
   `attendance.setup.assignment.read` at the effective date as the preview of what
   changes, then apply with
   `attendance.setup.assignment.update` `DIRECT_APPLY_PERSON` from that date, keeping the
   leave policy the state shows. For an organization or group, preview
   a new rule with `attendance.setup.assignment.read` `PREVIEW_DRAFT` (no `ruleId`, which only replaces an existing
   rule), then save it and run `APPLY`. Read the assignment back and report the
   effective date and period. A saved policy is not an applied assignment.
3. **Monthly aggregation.** Read `attendance.run.monthly-closing.read` for the month.
   On request, run the aggregation with `attendance.run.monthly-closing.update` and
   read its result. Aggregation and closing lock are different actions; do not
   lock a month the user did not ask to lock.
4. **Payroll source.** For “급여에도 반영됐어?”, read
   `payroll.run.prepare-readiness.read` for the matching attribution month and report
   whether the attendance source is reflected, as returned. An aggregated month
   is not proof that payroll preparation picked it up.

## Days off and leave grants

Adding a company day off with `attendance.setup.policy.update` changes the policy
from its effective date. Attendance already judged for past dates is not
recalculated by that change; say so when the user asks whether records changed,
and read the affected day's records if they ask about a specific person.

For a leave grant, read `attendance.run.leave-ledger.read` and run the grant preview
first. Show who receives how many days from which base date. Execute with
`attendance.run.leave-ledger.update` only after the user asks to proceed (a
request to preview and then run already asks; run right after reporting a
preview without errors), with the
same company and base date as the preview, then read the ledger back and report
any person whose result differs from the preview. If the preview has nothing new
to grant, say so with each row's returned status and reason (already granted,
retired, no accrual, missing data), not a single assumed cause, and report the
existing grant result and ledger you read for the same company and base date.

## Approval templates

Editing an attendance approval template (`attendance.setup.approval-template.update`)
changes the form future requests use. It does not approve or reject any
employee's request.
