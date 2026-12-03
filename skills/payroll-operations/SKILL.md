---
name: payroll-operations
description: "Review or execute requested Prego payroll preparation, calculation, confirmation, and settlement steps. Use for payroll progress, blockers, remaining work, or pay-change explanations."
---

# Payroll operations

Apply `$prego-interpretation` and the payroll guidance in any `referenceSkills`
returned by Prego reads.

Call `prego_capabilities` and resolve exactly one company from its context. It
is also the permission-filtered catalog: use `prego_read` with `capabilityId`,
`scope`, and capability-specific `arguments`, and never invent an ID or call
one it did not return. For a go/no-go or remaining-work question, read
`payroll.prepare.readiness.read` first and wait for its result, then read
`payroll.downstream.status.read` for the same operating month. Do not run these
two reads in parallel. The two capabilities intentionally use different month
formats:

- `payroll.prepare.readiness.read`: `yyyymm` in `YYYYMM`, for example `202608`;
- `payroll.downstream.status.read`: `operatingMonth` in `YYYY-MM`, for example `2026-08`.

Downstream status is month-scoped and does not take a payroll type or sequence.
For other requests, use:

- `payroll.prepare.readiness.read` before calculation;
- `payroll.run.status.read` for recorded calculation and final confirmation;
- `payroll.banking.batch-status.read` for transfer-file batch status, not bank payment;
- `payroll.retirement.status.read` for one employee's retirement-pay case state,
  keeping confirmation, completion, disposition, and freshness separate;
- `payroll.downstream.status.read` for the selected month's Prego payroll-operation checklist;
- `person.list.read` to resolve exactly one permission-visible employee before
  `payroll.variance.review.read`;
- `payroll.ledger.read` only for an explicit single-month request covering 1–100
  selected employees.

When a pay type or sequence is ambiguous, show the returned candidates and ask
the user to choose. Do not call a selection-specific tool until the user has
chosen, and do not label a candidate as recommended unless the tool explicitly
returns that meaning. Never guess, enumerate, or scan pay sequences or employees.
Use only selections and people returned by discovery tools; if a confirmed
selection is not discoverable, stop and label that evidence unavailable.
Separate blockers, follow-up work, completed Prego records,
and unknown external states. A generated banking file is not proof that a bank
paid employees. The monthly operation checklist is not proof that a payroll
result was confirmed; distinguish default events from linked completion state.
If payroll type selection is still required, never turn a shared checklist's
`DONE` state into a claim that a specific payroll result is confirmed. Say the
selected payroll type's confirmation state is still unknown.
Preserve each returned importance when prioritizing checklist items. Do not put
`NORMAL` items under a high-risk heading solely because their due date passed.
For go/no-go answers, present four separate sections: calculation readiness and
its returned blockers; non-blocking data observations; Prego checklist items
without a completion mark; and external states Prego cannot know. A raw missing
count is not a blocker or required action unless readiness returns it as an
issue or action item. Describe an unmarked checklist item only as not marked
complete in Prego, not as proof that the external task was not done.
Explain a variance only from returned item deltas and
calculation provenance; do not invent a business cause.

For “이번 달 급여대장 검토해줘” first resolve one company, attribution month,
payroll type, and sequence. Report preparation and calculation state before
reviewing payroll results. A person-level amount review needs an explicitly
selected, permission-visible person and `payroll.variance.review.read`; a
single `payroll.ledger.read` request covers only its returned selected people,
up to 100. Do not silently enumerate all employees to turn the request into a
company-wide audit. If the returned capability set cannot provide the requested
review scope, say which selection or evidence is missing and hand off to the
payroll ledger screen.

For a request to “추려줘”, distinguish returned blockers and explicit review
issues from ordinary month-over-month differences. Do not call a changed amount
an error unless calculation provenance or an issue record says so.

For an HR leader, summarize blockers and affected scope. For a payroll operator,
show the exact selection, target, state, and next action. For an explicit execution
request, discover the matching update capability and its read sibling. Preserve
the selected settlement and current revision; preparation, calculation, final
confirmation, and downstream work are separate commands. Poll a returned batch
through its read capability rather than treating acceptance as completion.
For a sensitive final-confirmation request, `payroll.result.confirmation.update`
currently returns `ready_for_review`; it prepares review and neither runs an
automatic confirmation action nor means confirmation is complete.
On a blocker or stale version, read the current state and report the next
supported action instead of bypassing the product guard. Include the returned handoff
for every completed tool call, even in a short answer, but label it as a general
screen when it does not restore the employee or draft state.

If any result has `dataPolicy.truncated: true`, state that the review is based
on limited evidence and provide its handoff for the full view.

## 가상 퇴직일 비교

“6월 말과 7월 말에 그만두면 얼마 차이야?”는 비저장 예상 질문이다. 실제 정산 생성·계산·확정을 호출하지 않는다. 각 안의 마지막 근무일, 계산 기준일, 계속근로일수, 평균임금·통상임금 원천 또는 부족한 입력을 표로 정리한다. 적용 대상인 일반 퇴직금의 세전 비교만 원하는지 먼저 해석하고 DC 적립액·세후 지급액은 별도 원천을 사용한다.

기준이 맞으면 [고용노동부 퇴직금 계산기](https://www.moel.go.kr/retirementpayCal.do)의 입력 의미와 예제를 대조한다. 마지막 근무일과 계산기의 퇴직일은 하루 차이가 있다. 평균임금 산정 제외기간과 계속근로 제외기간도 별도 입력이다. 공신력 있는 계산기에 값을 사용자가 직접 입력하거나, 이미 검증된 계속근로일수와 두 일당이 있을 때만 호스트의 정확한 십진 산술로 세전 예상액을 교차 계산한다. 사용자가 입력하지 않은 미래 임금이나 빈 제외기간을 0으로 간주하지 않는다. 원천이 달라지는 두 날짜는 각각 계산한다. 근거가 부족하면 입력 가능한 항목과 필요한 값까지 건넨다. 외부 계산기에 회사 원장이나 신원정보를 자동 전송하지 않는다.

Set `PREGO_SCRIPT_DIR` to the absolute directory obtained by resolving
`../../scripts` from the directory containing this installed `SKILL.md`. Keep
the working directory in the user’s workspace for input and output files.

For a selected payroll ledger review in a code-enabled host, feed the two permitted
`payroll.ledger.read` results directly to `python3 "$PREGO_SCRIPT_DIR/payroll-ledger-review.py"`
on stdin. Supply `{"previous":{"arguments":<business arguments>,"structuredContent":<tool result>},"current":{...}}`.
Reuse the same explicitly selected people, payroll type and run. Interpret the
returned item keys using the ledger columns. The calculation surfaces changes,
one-sided values, missing rows and the net difference; a change alone does not
prove a payroll error. Keep the inputs inside the user's authorized client.
