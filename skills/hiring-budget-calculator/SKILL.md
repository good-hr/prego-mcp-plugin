---
name: hiring-budget-calculator
description: "Compare user-supplied gross-base-pay hiring scenarios with a portable formula and CSV result. Use when no approved budget source is available."
---

# Hiring budget calculator

Apply `$prego-interpretation` and any `referenceSkills` returned by Prego.

This skill compares only user-supplied incremental gross base pay. It is a
planning result, not an approved budget, payroll run, offer, employer-cost
estimate, or hiring recommendation. Never infer a proposed hire's pay from an
employee's payroll data.

For a calculation whose start month, end month, headcount, and pay are all
user-supplied, calculate offline: do not call Prego at all. When the user also
asks for an existing headcount baseline, call `prego_capabilities` first to
establish the connected company context and whether `workforce.snapshot.read`
is available; only then call `prego_read` for that baseline. A baseline never
fills the planned hire count or pay.

Ask once for any missing values: start month, comparison end month, headcount,
and either monthly gross base pay or annual gross base pay. Use `YYYY-MM` and
whole KRW inputs. The calculation uses full, inclusive calendar months. It
does not assume a start day.

For an explicit monthly amount, calculate:

`monthly gross base pay × headcount × covered months`

For an annual amount, calculate the full scenario first and round once to the
nearest KRW, half up:

`round half up(annual gross base pay × headcount × covered months ÷ 12)`

This allows common annual figures such as 50,000,000 KRW without silently
rounding every month. Use the packaged deterministic calculator in code-enabled
hosts. The packaged local HTML comparison artifact is separate from MCP Apps
and contains no Prego data or network calls. In other hosts, use this exact
recipe and return a CSV with the columns
`scenario,startMonth,endMonth,coveredMonths,headcount,monthlyGrossBasePay,annualGrossBasePay,incrementalGrossBasePay,currency,exclusions`.
If computation is unavailable, state that the scenario needs calculation and
do not invent a total.

Set `PREGO_SCRIPT_DIR` to the absolute directory obtained by resolving
`../../scripts` from the directory containing this installed `SKILL.md`. Keep
the working directory in the user’s workspace for input and output files.

In a code-enabled host, pipe one JSON scenario to
`node "$PREGO_SCRIPT_DIR/hiring-budget-calculator.mjs" --csv`. To provide an interactive
comparison, generate the self-contained artifact with
`node "$PREGO_SCRIPT_DIR/hiring-budget-comparison-html.mjs" --scenarios scenarios.json --output comparison.html`.

Always state that employer contributions, severance accrual, bonus, overtime,
tax, equity, and recruiting cost are excluded. No approved budget source is
connected, so a request for remaining budget stays unavailable. Do not store a
scenario, create a person, change payroll settings, or start a payroll run.

For a requested comparison, write the two validated scenario inputs as a JSON array in scenarios.json before generating the screen. Omitting --scenarios opens the example comparison. The monthly CSV and the displayed totals use the same calculation as the CLI.
