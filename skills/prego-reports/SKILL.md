---
name: prego-reports
description: "Brief leaders and build workforce reports from Prego: executive HR briefings, HR operations checklists and post-change checks, headcount reports or PPTs by organization, position, and job, labor-cost change explanations, and hiring-cost scenario comparisons. Use for '인사 브리핑', '오늘·연말까지 챙길 것', '그룹사 전체는 어때', '조직개편 뒤 문제 없는지', '인원현황 보고서', '인건비가 왜 늘었지', '채용하면 기본급 얼마 늘어'."
---

# Prego reports

The workflow and interpretation rules for this work are maintained on the Prego
server. Before the first Prego tool call for this work, call `prego_work_guide`
with `topic: "reports"` and follow the guide it returns for the rest of the
conversation. It matches the tools connected right now, so do not work from
memory of an earlier guide.

## Hiring-cost scripts

In a code-enabled host, set `PREGO_SCRIPT_DIR` to the absolute path of the
`scripts` directory next to this `SKILL.md`, pipe one JSON scenario to
`node "$PREGO_SCRIPT_DIR/hiring-budget-calculator.mjs" --csv`, and for a
comparison write the scenarios as a JSON array and run
`node "$PREGO_SCRIPT_DIR/hiring-budget-comparison-html.mjs" --scenarios scenarios.json --output comparison.html`.
