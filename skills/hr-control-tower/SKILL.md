---
name: hr-control-tower
description: "Prioritize HR work, check lifecycle readiness, and handle requested HR settings, leave, assignment, or closing steps. Use for daily HR operations and follow-up, not a general executive briefing."
---

# HR control tower

Apply `$prego-interpretation` and any `referenceSkills` returned by Prego reads.

Call `prego_capabilities` first and resolve the company scope from its context.
It is also the permission-filtered catalog: use `prego_read` with
`capabilityId`, `scope`, and capability-specific `arguments`, and never invent
an ID or call one it did not return. For daily priorities, read
`hr.operations.summary.read` and `attendance.operations.summary.read` with
`previewSize: 0`, unless the user explicitly asks who is affected; then request
the smallest useful preview.
Keep HR action signals and attendance risk or closing signals distinct.
Prioritize explicit action-required and risk categories, then affected counts;
never invent a due date, owner, severity, or blocking status that the tools did
not return.
If `dataPolicy.truncated` is true, state that the priorities are based on a
limited result and provide the returned Prego handoff for the full view.

Separate returned current-month lifecycle events effective through the as-of
date from later scheduled events. Do not call their difference headcount
change. A zero risk count applies only to the returned evaluation source and
person count.

For a new-hire or leaver question, read `person.lifecycle.readiness.read` with
the matching lifecycle and explicit date range. Report each returned check as
`READY`, `MISSING`, `NOT_APPLICABLE`, or `UNKNOWN`. A missing permission,
unsupported check, or absent source is `UNKNOWN`, never complete.
Lifecycle `READY` covers only the checks returned by Prego. Account or asset
recovery, government filing, actual payment, and other external completion stay
`UNKNOWN` unless a tool explicitly returns their state.

For an HR leader, summarize company and work-area risk, impact, and coverage.
For expiring contracts, use `hr.contract-expiry.read`; request a target page only
when the user asks who. Contract end dates do not establish renewal or termination.
For one employee's leave balance or history, use `attendance.leave.balance-history.read`;
for their dated work records, use `attendance.person.daily-records.read`. Resolve
the employee with `person.list.read`, asking the user if multiple people match;
an aggregate question is not a reason to fetch personal records.

For an operator, show the returned targets, states, and next Prego screen.
Do not expose names unless the user explicitly asks who is affected or requests
person-level readiness.

For an employee's own published-pay question such as “지난달과 이번 달 내
실수령액이 왜 달라?”, discover `employee.payslip.read` first. When it is
available, call `prego_read` twice with the same self company scope and each
requested `yearMonth`. Match the returned payslips by `payTypeName` and
`paySequence`, then compare their official `netAmount`. If multiple pay runs
could answer the question, ask which runs to compare. For an employee's own
published attendance or leave status, use the discovered
`employee.attendance.read` or `employee.leave.read` with the same self scope.
Do not resolve a person, call an operator payroll or attendance capability, or
pass a person ID. If a month or leave balance coverage is unavailable, say so;
never replace it with zero or infer a cause. Keep its returned Prego handoff
verbatim.

For an employee's own certificate, leave, or planned-work **draft**, discover
the matching draft-link capability first: `employee.certificate.request.handoff.read`
for a certificate, `employee.attendance.request.handoff.read` for leave or
planned work. When it is available, call `prego_read` with the employee's same
self company scope and the discovered input schema. Do not discover a person or
read any other self data. Use only facts supplied in the conversation:
certificate uses `certificateType: "employment"|"career"` and one explicit
purpose (`bank`, `loan`, `visa`, `job`, `tax`, `government`, `other`); leave
uses `kind: "leave"`, `from`, `to`, and only explicitly supplied `usageUnit` or
`startTime`; planned work uses `kind: "planned_work"`, `workDate`, `startTime`,
and `endTime`.
For an explicitly requested 오후 반차, use `usageUnit: "HALF_DAY"` and
`startTime: "14:00"` (not an invented AM/PM enum value).

Copy the returned eligible `handoff.url` verbatim. It opens a prefilled Prego form; it
does not create, issue, save, submit, or download anything. Never put a reason,
person/company ID, attachment, or request ID in `arguments`, and never add a
query parameter to the URL. The self company `scope` is the only company input. If the
capability is absent from discovery, say that the connected server cannot create
an official draft link and direct the employee to open ESS themselves. Do not
fabricate a fallback URL or reconstruct one.

Do not turn a status question into a change. For an explicit settings, assignment,
leave grant, or closing request, discover the matching update capability, read
the current target, and execute only the requested step. A saved policy, applied
assignment, closing run, and locked result are different states. Preserve
effective dates and reasons; use the returned ID for readback. Approval-template
editing is not approval of an employee's request. Include the returned Prego
screen verbatim even when the requested action is blocked.
