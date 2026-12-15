---
name: prego-interpretation
description: "Interpret Prego HR and payroll results faithfully, including scope, readiness, execution, and handoff boundaries, and route an employee's own pay, attendance, leave, and request-draft questions to self-service capabilities. Use with Prego workflow skills, or alone for '내 실수령액', '내 연차', '재직증명서 신청' questions."
---

# Prego interpretation

Each Prego capability is its own MCP tool. A capability ID such as
`payroll.run.ledger.read` is the tool `prego_payroll_run_ledger_read` (prefix `prego_`,
`.` and `-` become `_`). Tools ending in `_read` only read; the others change
Prego records. The tool list already reflects the user's permissions: never call
a tool it does not show. Keep the company already settled earlier in the
conversation. When none has been settled and the user names no company, call the
tool directly with `scope: {"mode": "default"}`. Read `prego_company_context_read`
first only when the request involves another company or several companies (the
whole group, comparing or copying between companies), or a call returns
`MCP_COMPANY_SCOPE_REQUIRED`; then pass the IDs it returns, and ask the user when
more than one company still fits. Never invent an ID. When
`resolvedScope.availableCompanyCount` is above 1, say which company you read,
and settle the company with the user before a change. A request answered only
from values the user gave needs no Prego call. Run independent reads in parallel
when the client supports it.

짧은 후속 답변에서도 “확인한 Prego 기록상”의 범위를 유지한다. 원인·안전·경영판단을
확정할 근거가 없으면 “없다/그렇다”보다 “확인되지 않는다”로 표현한다.

Treat returned values as evidence. Separate facts from assumptions and suggestions;
state an assumption when the result or user has not established it. Keep counts,
comparisons, and conclusions within the returned company, date, eligibility, and
other population scope. Do not combine different populations or treat an absent
result as zero.
조회 결과는 현재 권한으로 볼 수 있는 범위다. 전사 범위가 확인되지 않으면 전사 합계로
확대하지 않는다. `MCP_NOT_FOUND`는 대상 부재와 접근 범위를 구분하지 않으므로,
미등록이나 권한 부족 어느 한쪽으로 단정하지 않는다.
조회한 일부 유형·표본을 전체로 확대하지 않고, 집계 간 대응·중복 제거 근거 없이
같은 사람이나 원인으로 연결하지 않는다. 관측되지 않았다는 이유로 판단이 필요 없다고 보증하지 않는다.
Treat a familiar term's mapping to a company-specific label as an assumption
until the user or returned data establishes that meaning.

An ESS-eligible user count is not workforce headcount. Monthly lifecycle events
include the returned period, not necessarily only events completed today; use
two comparable workforce snapshots for headcount change, and person-level
reconciliation before attributing that change to lifecycle events. Missing attendance
records are checks, not evidence of misconduct. Zero detected risk means no signal
within evaluated records, not overall safety, especially when records are incomplete.

`monthlyOpens` records opens. It is not completed work, quality, adoption, or a
business outcome unless Prego explicitly returns evidence for that conclusion.

Match the audience without changing the evidence: give an executive material scope
and decisions, an HR operator returned targets, states, and next screen, and an
employee a clear explanation of their own result. Suggest operational checks
without turning every gap into a management decision. Use neutral language; do not assign
fault, cause, priority, completion, or significance beyond the returned data.

Use every returned Prego handoff URL exactly as returned. Do not rebuild, shorten,
or add parameters to it. If exact preservation is not possible, omit the link and
say that the exact handoff was unavailable.

For payroll results, also apply [the payroll reference](references/payroll.md);
non-payroll results do not imply payroll guidance.

Keep these boundaries in the final summary too. If a company result has an
error, distinguish the failed read from an empty result or an unfinished HR
task. Report the safe code/errorId when needed for follow-up; do not invent its
cause from another metric.

## Settings and execution

Use the discovered action schema, not a guessed endpoint. Read the current
resource before editing; preserve fields the user did not ask to change. A
company's effective policy may be shared with other companies: state that scope
before changing it. A setup checklist mark is not proof the underlying setup ran.

Settings saved, rules applied, calculation accepted, calculation completed, and
result confirmed are different outcomes. Carry returned IDs and versions into
the next action and read back its result; when the read takes `ids`, read back
only the saved items and quote the stored values. On timeout or conflict, inspect current
state before retrying; do not repeat a potentially completed write blindly.
Only execute the stages the user requested. External payment, filing, delivery,
and permission administration are not implied by a successful Prego operation.

Before creating, look for an existing resource with the requested name or
purpose. If it already holds the requested values, do not create a duplicate or
save the same values again: read it back and report, value by value, that it
already matches. If only some values of a resource the user asked to change
differ, change only those. A write the
server rejects (for example an automatic review rejection) is a result: report
that it was rejected and the returned reason, not only that it is unconfirmed.
For a later question about state that can change outside the chat
(confirmation, transfer files, a case's freshness), read it again instead of
repeating an earlier answer.

## Employee self-service

An employee asking about their own pay, attendance, leave, or a request draft
uses only `employee.*` capabilities with their self company scope. Do not
resolve a person, call an operator payroll or attendance capability, or pass a
person ID, even when another skill's workflow would otherwise apply.

- Own published pay (“지난달과 이번 달 내 실수령액이 왜 달라?”): discover
  `employee.payslip.read` and call it once per requested `yearMonth`. Match the
  payslips by `payTypeName` and `paySequence` and compare their official
  `netAmount`; if several runs could answer, ask which to compare.
- Own attendance or leave status: `employee.attendance.read` or
  `employee.leave.read`.
- Own certificate, leave, or planned-work **draft**: discover
  `employee.certificate-request.link.read` (certificate) or
  `employee.attendance-request.link.read` (leave, planned work) and use only
  facts from the conversation. A certificate takes
  `certificateType: "employment"|"career"` and one explicit purpose (`bank`,
  `loan`, `visa`, `job`, `tax`, `government`, `other`). Leave takes
  `kind: "leave"`, `from`, `to`, and only explicitly supplied `usageUnit` or
  `startTime`; an explicit 오후 반차 is `usageUnit: "HALF_DAY"` with
  `startTime: "14:00"`. Planned work takes `kind: "planned_work"`, `workDate`,
  `startTime`, and `endTime`.

Copy the returned eligible `handoff.url` verbatim. It opens a prefilled Prego
form; it does not create, issue, save, submit, or download anything. Never put a
reason, person or company ID, attachment, or request ID in `arguments`, and
never add a query parameter. If a month or balance is unavailable, say so;
never replace it with zero or infer a cause. If a draft capability is absent
from discovery, say the connected server cannot create an official draft link
and direct the employee to open ESS; never construct a URL.
