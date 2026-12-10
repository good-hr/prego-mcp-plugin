---
name: prego-appointments
description: "Prepare Prego personnel appointments (인사발령) as one appointment plan: reorganizations with new, renamed, moved, or closed organizations together with many employees' transfers, promotions, and duty or position changes on one effective date; validate it and hand execution to Prego. Use for '1월 1일자 인사발령', '정기 인사', '조직개편 발령', '팀 신설하고 사람 옮겨', '승진 발령', '발령 시행해줘', '발령 취소'."
---

# Prego appointments

Apply `$prego-interpretation` and any `referenceSkills` returned by Prego reads.

## Plan

An appointment plan (`person.appointment-plan.*`) holds one effective date,
organization and job changes, and one row per employee. It changes nothing
until it is executed in Prego. Use it for any change that moves people and for
any organization or job change dated after today; `organization.structure.update`
and `job.structure.update` do not move people or take a future date.

Read the current state first: `organization.structure.read`,
`job.structure.read` when jobs change, and `person.list.read` to resolve every
named person to one `personId`. Ask about a name that matches no one or several
people. Read `person.appointment-plan.read` without `planId` and continue an
existing draft for the same date and purpose instead of creating a second one.

Create the plan with `CREATE` (title, effective date) and use only the codes in
its `options` for event type, duty, position, and work region. Pick the event
type from the request: moving someone into another organization, a new one
included, is 조직이동; a higher position is 승진; a duty change is 직책부여 or
직책해제; 조직개편 is only for people whose own organization is closed, split,
or merged, such as people left in an organization the plan closes.

`SAVE` takes the `version` from your last read or save. Send only the rows to
add or change; a row with the same organization, job, or person ID replaces the
stored one, rows you do not send stay, and `remove` lists the IDs to drop. A
version conflict means someone else edited the plan: read it again and redo
the change on top. In a person
row put only the fields that change; omitted fields keep the current value. A
new organization or job needs a code: follow the pattern of the existing codes,
pick one not already used, and state it instead of asking. To move people into an organization created in the same plan, save the
organization row first, read back its `organizationId`, then save the person
rows that use it. A duty change does not make someone the organization's
manager: set `managerChanged` only when the user asks for it.

## Validation

After each save, report `errorCount` and `warningCount` and name the person or
organization of each issue, using the baseline and your reads. An error blocks
execution; a warning does not, but tell the user. Do not clear an error by
guessing a destination, a date, or a person: say what is missing and ask. Change
only the rows the user decided.

Summarize the saved plan as its announcement: effective date, organization
changes before → after, and one row per person with organization, duty, and
position before → after.

## Execution

`PREPARE_EXECUTION` and `PREPARE_CANCEL` change nothing in MCP. Without errors they return
`ready_for_review` and the plan screen: say the plan is ready to execute there,
not that the appointments took effect. When execution is asked for while errors
remain, list them and stop. The save response is the stored plan with fresh
validation; it counts as the read-back.

An executed plan with a future date is a reservation: people move on the
effective date, and today's affiliation, permissions, payroll, and attendance
keep the current values until then. Executed or reserved plans are not edited;
the user cancels or unschedules them in Prego and edits a copy (`CREATE` with
`sourcePlanId`). Hiring, leave, return, and resignation are not part of a plan;
point to employee information instead.
