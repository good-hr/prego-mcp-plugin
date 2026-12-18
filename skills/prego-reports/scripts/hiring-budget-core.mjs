function assertWholeWon(name, value) {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive whole KRW amount`);
  }
}

function assertMonth(name, value) {
  if (typeof value !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    throw new Error(`${name} must use YYYY-MM`);
  }
}

export function monthIndex(value) {
  const [year, month] = value.split("-").map(Number);
  return year * 12 + month - 1;
}

export function calculateHiringBudget({
  startMonth,
  endMonth,
  headcount,
  monthlyGrossBasePay,
  annualGrossBasePay,
}) {
  assertMonth("startMonth", startMonth);
  assertMonth("endMonth", endMonth);
  if (monthIndex(endMonth) < monthIndex(startMonth)) {
    throw new Error("endMonth must not precede startMonth");
  }
  if (!Number.isSafeInteger(headcount) || headcount <= 0) {
    throw new Error("headcount must be a positive integer");
  }
  if ((monthlyGrossBasePay == null) === (annualGrossBasePay == null)) {
    throw new Error("provide exactly one gross-base-pay input");
  }

  const coveredMonths = monthIndex(endMonth) - monthIndex(startMonth) + 1;
  let incrementalGrossBasePay;
  let rounding;
  if (monthlyGrossBasePay != null) {
    assertWholeWon("monthlyGrossBasePay", monthlyGrossBasePay);
    incrementalGrossBasePay = Number(BigInt(monthlyGrossBasePay) * BigInt(headcount) * BigInt(coveredMonths));
    rounding = "none";
  } else {
    assertWholeWon("annualGrossBasePay", annualGrossBasePay);
    const numerator = BigInt(annualGrossBasePay) * BigInt(headcount) * BigInt(coveredMonths);
    incrementalGrossBasePay = Number((numerator + 6n) / 12n);
    rounding = "scenario-total-half-up-to-krw";
  }
  if (!Number.isSafeInteger(incrementalGrossBasePay)) {
    throw new Error("calculation exceeds the safe integer range");
  }
  return {
    startMonth,
    endMonth,
    coveredMonths,
    headcount,
    monthlyGrossBasePay: monthlyGrossBasePay ?? null,
    annualGrossBasePay: annualGrossBasePay ?? null,
    incrementalGrossBasePay,
    currency: "KRW",
    rounding,
    exclusions: [
      "employerContributions",
      "severanceAccrual",
      "bonus",
      "overtime",
      "tax",
      "equity",
      "recruitingCost",
    ],
  };
}
