---
name: prego-payroll
description: "Run Prego payroll work end to end: progress and remaining work, pre-confirmation review of a pay run, pay-change explanations, allowance or deduction policy setup with formula validation, and mid-year settlement or severance cases. Use for 급여 진행·검토·수당 설정·중도정산·퇴직금 requests, not workforce headcount reports."
---

# Prego payroll

The workflow and interpretation rules for this work are maintained on the Prego
server. Before the first Prego tool call for this work, call `prego_work_guide`
with `topic: "payroll"` and follow the guide it returns for the rest of the
conversation. It matches the tools connected right now, so do not work from
memory of an earlier guide.

## Pre-confirmation review script

When the guide asks you to compare this month's and last month's ledgers in a
code-enabled host, set `PREGO_SCRIPT_DIR` to the absolute path of the `scripts`
directory next to this `SKILL.md` and pipe both ledger results to
`python3 "$PREGO_SCRIPT_DIR/payroll-ledger-review.py"` as
`{"previous":{"arguments":<business arguments>,"result":<tool result JSON>},"current":{...}}`.
Keep the inputs inside the user's authorized client.
