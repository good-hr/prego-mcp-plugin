import { readFileSync, writeFileSync } from "node:fs";

import { calculateHiringBudget } from "./hiring-budget-core.mjs";

const defaults = ["2026-04", "2026-07"].map(startMonth => ({
  startMonth, endMonth: "2026-12", headcount: 2, annualGrossBasePay: 50000000,
}));

function scenarioFields(input, index) {
  const data = calculateHiringBudget(input);
  const label = index === 0 ? "A" : "B";
  return `<section data-scenario="${label}"><h2>안 ${label}</h2>
  <label>시작월 <input name="start" type="month" value="${data.startMonth}"></label>
  <label>종료월 <input name="end" type="month" value="${data.endMonth}"></label>
  <label>인원 <input name="headcount" type="number" min="1" value="${data.headcount}"></label>
  <label>연 기본급 (원) <input name="annual" type="number" min="1" value="${data.annualGrossBasePay ?? ""}"></label>
  <label>월 기본급 (원) <input name="monthly" type="number" min="1" value="${data.monthlyGrossBasePay ?? ""}"></label>
  <p class="result"></p></section>`;
}

export function hiringBudgetComparisonHtml(scenarios = defaults) {
  if (!Array.isArray(scenarios) || scenarios.length !== 2) throw Error("두 채용안을 입력하세요.");
  const core = readFileSync(new URL("./hiring-budget-core.mjs", import.meta.url), "utf8");
  return String.raw`<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>채용 기본급 비교</title>
<style>
  :root { font-family: system-ui, sans-serif; color: #18212f; background: #f5f7fa; }
  body { margin: 0; padding: 28px; }
  main { max-width: 960px; margin: auto; }
  h1 { margin: 0 0 8px; } p { line-height: 1.55; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 16px; }
  section { background: #fff; padding: 18px; border-radius: 12px; box-shadow: 0 2px 8px #18212f12; }
  label { display: block; font-size: 14px; font-weight: 650; margin: 12px 0 4px; }
  input { box-sizing: border-box; width: 100%; padding: 9px; border: 1px solid #b8c2d1; border-radius: 7px; font: inherit; }
  button { margin: 16px 8px 8px 0; padding: 10px 14px; border: 0; border-radius: 7px; background: #1769e0; color: white; font: inherit; font-weight: 650; cursor: pointer; }
  button.secondary { background: #42526b; } .result { font-weight: 700; font-size: 18px; } .error { color: #b42318; }
  table { border-collapse: collapse; width: 100%; margin-top: 16px; background: white; } th, td { padding: 10px; text-align: right; border-bottom: 1px solid #e4e8ef; } th:first-child, td:first-child { text-align: left; }
  .note { font-size: 13px; color: #526173; }
</style>
<main>
  <h1>채용 기본급 비교</h1>
  <p>입력한 인원·급여·월만으로 계산한 기본급 증분입니다. 저장하거나 Prego 데이터를 조회하지 않습니다.</p>
  <div class="grid">
    ${scenarios.map(scenarioFields).join("\n")}
  </div>
  <button id="calculate">비교 계산</button><button id="download" class="secondary">월별 CSV 내려받기</button><p id="message" class="note"></p>
  <table><thead><tr><th>구분</th><th>기본급 증분</th><th>기간</th></tr></thead><tbody id="summary"></tbody></table>
  <p class="note">월 기본급은 매월 같은 금액으로 계산합니다. 연 기본급은 전체 기간 합계를 한 번만 원 단위 반올림하고 월별 CSV에는 누적 반올림 차이를 배분합니다. 회사 부담금, 퇴직충당, 상여, 연장근무, 세금, 지분, 채용비는 포함하지 않습니다. 이 화면은 MCP Apps가 아닌 로컬 HTML 도구입니다.</p>
</main>
<script type="module">
${core}
const value = (section, name) => section.querySelector('[name="' + name + '"]').value.trim();
const monthText = index => String(Math.floor(index / 12)).padStart(4,"0") + "-" + String(index % 12 + 1).padStart(2,"0");
function calculate(section) {
  const start = value(section,"start");
  const end = value(section,"end");
  const count = Number(value(section,"headcount"));
  const annual = value(section,"annual");
  const monthly = value(section,"monthly");
  const args = {
    startMonth: start, endMonth: end, headcount: count,
    annualGrossBasePay: annual ? Number(annual) : null,
    monthlyGrossBasePay: monthly ? Number(monthly) : null,
  };
  const result = calculateHiringBudget(args);
  return {label:section.dataset.scenario, start, end, count, args,
    months:result.coveredMonths, total:result.incrementalGrossBasePay,
    exclusions:result.exclusions.join("|"), basis:annual ? "annual-scenario-total-half-up" : "monthly"};
}
const fmt = amount => new Intl.NumberFormat("ko-KR").format(amount) + "원";
let latest = [];
function run() { const message = document.querySelector("#message"); try { latest = [...document.querySelectorAll("[data-scenario]")].map(calculate); for (const item of latest) document.querySelector('[data-scenario="' + item.label + '"] .result').textContent = fmt(item.total); const difference = latest[0].total - latest[1].total; document.querySelector("#summary").innerHTML = latest.map(item => "<tr><td>안 " + item.label + "</td><td>" + fmt(item.total) + "</td><td>" + item.start + " ~ " + item.end + " (" + item.months + "개월)</td></tr>").join("") + "<tr><td>차이 A−B</td><td>" + fmt(difference) + "</td><td>기본급 증분</td></tr>"; message.textContent = "계산 결과입니다. 제외 항목은 화면 아래 설명을 확인하세요."; message.className = "note"; } catch (error) { latest=[]; document.querySelectorAll(".result").forEach(node => { node.textContent = ""; }); message.textContent=error.message; message.className="error"; document.querySelector("#summary").innerHTML=""; } }
function csv() { run(); if (!latest.length) return; const rows=["scenario,month,headcount,incrementalGrossBasePay,currency,calculationBasis,exclusions"]; for (const item of latest) {
  let previous = 0;
  for (let i = 0; i < item.months; i++) {
    const month = monthText(monthIndex(item.start) + i);
    const total = calculateHiringBudget({...item.args, endMonth:month}).incrementalGrossBasePay;
    rows.push([item.label,month,item.count,total-previous,"KRW",item.basis,item.exclusions].join(","));
    previous = total;
  }
} const file = new Blob([rows.join("\r\n")+"\r\n"],{type:"text/csv;charset=utf-8"}); const link=Object.assign(document.createElement("a"),{href:URL.createObjectURL(file),download:"hiring-budget-comparison.csv"}); link.click(); URL.revokeObjectURL(link.href); }
document.querySelector("main").addEventListener("input", run);
document.querySelector("#calculate").addEventListener("click",run); document.querySelector("#download").addEventListener("click",csv); run();
</script></html>`;
}

if (import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const outputIndex = process.argv.indexOf("--output");
  const inputIndex = process.argv.indexOf("--scenarios");
  const scenarios = inputIndex < 0 ? undefined : JSON.parse(readFileSync(process.argv[inputIndex+1], "utf8"));
  const html = hiringBudgetComparisonHtml(scenarios);
  if (outputIndex >= 0 && process.argv[outputIndex + 1]) writeFileSync(process.argv[outputIndex + 1], html);
  else process.stdout.write(html);
}
