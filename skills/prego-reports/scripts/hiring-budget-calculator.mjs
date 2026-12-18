import { calculateHiringBudget } from "./hiring-budget-core.mjs";
export { calculateHiringBudget };

export function hiringBudgetCsv(scenario, result) {
  const columns = [
    "scenario",
    "startMonth",
    "endMonth",
    "coveredMonths",
    "headcount",
    "monthlyGrossBasePay",
    "annualGrossBasePay",
    "incrementalGrossBasePay",
    "currency",
    "exclusions",
  ];
  const row = [
    /^[\s]*[=+@-]|^[\t\r\n]/.test(scenario) ? "'" + scenario : scenario,
    result.startMonth,
    result.endMonth,
    result.coveredMonths,
    result.headcount,
    result.monthlyGrossBasePay ?? "",
    result.annualGrossBasePay ?? "",
    result.incrementalGrossBasePay,
    result.currency,
    result.exclusions.join("|"),
  ];
  const csvCell = (value) => {
    const text = String(value);
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return `${columns.join(",")}\n${row.map(csvCell).join(",")}\n`;
}

function readStandardInput() {
  const chunks = [];
  return new Promise((resolve, reject) => {
    process.stdin.on("data", (chunk) => chunks.push(chunk));
    process.stdin.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    process.stdin.on("error", reject);
  });
}

async function main() {
  const csv = process.argv.slice(2).includes("--csv");
  const input = JSON.parse(await readStandardInput());
  const scenario = input.scenario ?? "hiring-scenario";
  const result = calculateHiringBudget(input);
  process.stdout.write(csv ? hiringBudgetCsv(scenario, result) : `${JSON.stringify(result)}\n`);
}

if (import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  main().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
