// src/lib/finance.js
// Pure financial formula functions. No React, no side effects.
// Every function returns plain numbers/objects so calculators stay thin.

/** Round to 2 decimals, avoiding floating point noise */
export const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Format a number as Indian Rupee currency string, e.g. ₹12,34,567 */
export function formatINR(amount, decimals = 0) {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "₹0";
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  const fixed = abs.toFixed(decimals);
  const [intPart, decPart] = fixed.split(".");
  let lastThree = intPart.substring(intPart.length - 3);
  const otherNumbers = intPart.substring(0, intPart.length - 3);
  if (otherNumbers !== "") lastThree = "," + lastThree;
  const formattedInt = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + lastThree;
  return `${sign}₹${formattedInt}${decimals > 0 ? "." + decPart : ""}`;
}

/** Compact Indian number words: 1,00,000 -> "1.00 L", 1,00,00,000 -> "1.00 Cr" */
export function formatCompactINR(amount) {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(2)} K`;
  return formatINR(amount);
}

export function formatPercent(n, decimals = 2) {
  return `${n.toFixed(decimals)}%`;
}

// ---------------------------------------------------------------------------
// SECTION A: BASIC CALCULATORS
// ---------------------------------------------------------------------------

/**
 * EMI Calculator
 * EMI = P × r × (1+r)^n / ((1+r)^n - 1)
 * @param principal loan amount
 * @param annualRatePct annual interest rate in %
 * @param tenureMonths tenure in months
 */
export function calculateEMI(principal, annualRatePct, tenureMonths) {
  const P = principal;
  const r = annualRatePct / 12 / 100;
  const n = tenureMonths;
  if (r === 0) {
    const emi = P / n;
    return buildEmiResult(P, emi, n, r);
  }
  const factor = Math.pow(1 + r, n);
  const emi = (P * r * factor) / (factor - 1);
  return buildEmiResult(P, emi, n, r);
}

function buildEmiResult(P, emi, n, r) {
  const schedule = [];
  let balance = P;
  let totalInterest = 0;
  for (let month = 1; month <= n; month++) {
    const interestComponent = balance * r;
    let principalComponent = emi - interestComponent;
    if (month === n) principalComponent = balance; // settle rounding on last month
    balance = Math.max(0, balance - principalComponent);
    totalInterest += interestComponent;
    schedule.push({
      month,
      emi: r2(emi),
      principal: r2(principalComponent),
      interest: r2(interestComponent),
      balance: r2(balance),
    });
  }
  const totalPayment = emi * n;
  return {
    emi: r2(emi),
    totalInterest: r2(totalInterest),
    totalPayment: r2(totalPayment),
    principal: r2(P),
    schedule,
    yearlySchedule: groupScheduleByYear(schedule),
  };
}

function groupScheduleByYear(monthlySchedule) {
  const years = [];
  for (let i = 0; i < monthlySchedule.length; i += 12) {
    const chunk = monthlySchedule.slice(i, i + 12);
    const principal = chunk.reduce((s, m) => s + m.principal, 0);
    const interest = chunk.reduce((s, m) => s + m.interest, 0);
    years.push({
      year: years.length + 1,
      principal: r2(principal),
      interest: r2(interest),
      balance: chunk[chunk.length - 1].balance,
    });
  }
  return years;
}

/**
 * SIP Calculator (ordinary annuity, monthly investment, growing at monthly rate)
 * FV = P × [((1+i)^n - 1) / i] × (1+i)   [annuity-due, since SIP usually invests at start of month]
 */
export function calculateSIP(monthlyInvestment, annualReturnPct, years) {
  const n = years * 12;
  const i = annualReturnPct / 12 / 100;
  const P = monthlyInvestment;
  let futureValue;
  if (i === 0) {
    futureValue = P * n;
  } else {
    futureValue = P * ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
  }
  const investedAmount = P * n;
  const estimatedReturns = futureValue - investedAmount;

  // yearly growth breakdown for chart
  const yearlyGrowth = [];
  for (let y = 1; y <= years; y++) {
    const m = y * 12;
    let fv = i === 0 ? P * m : P * ((Math.pow(1 + i, m) - 1) / i) * (1 + i);
    yearlyGrowth.push({
      year: y,
      invested: r2(P * m),
      value: r2(fv),
    });
  }

  return {
    futureValue: r2(futureValue),
    investedAmount: r2(investedAmount),
    estimatedReturns: r2(estimatedReturns),
    yearlyGrowth,
  };
}

/**
 * Lumpsum Calculator
 * FV = P × (1 + r)^n
 */
export function calculateLumpsum(principal, annualReturnPct, years) {
  const r = annualReturnPct / 100;
  const futureValue = principal * Math.pow(1 + r, years);
  const estimatedReturns = futureValue - principal;

  const yearlyGrowth = [];
  for (let y = 1; y <= years; y++) {
    yearlyGrowth.push({
      year: y,
      invested: r2(principal),
      value: r2(principal * Math.pow(1 + r, y)),
    });
  }

  return {
    futureValue: r2(futureValue),
    investedAmount: r2(principal),
    estimatedReturns: r2(estimatedReturns),
    yearlyGrowth,
  };
}

/**
 * FD / RD Calculator
 * FD: compound interest, compounded quarterly by default (Indian bank convention)
 * RD: monthly deposits compounded quarterly
 */
export function calculateFD(principal, annualRatePct, years, compoundingPerYear = 4) {
  const n = compoundingPerYear;
  const t = years;
  const r = annualRatePct / 100;
  const maturityAmount = principal * Math.pow(1 + r / n, n * t);
  const interestEarned = maturityAmount - principal;
  return {
    maturityAmount: r2(maturityAmount),
    investedAmount: r2(principal),
    interestEarned: r2(interestEarned),
  };
}

export function calculateRD(monthlyDeposit, annualRatePct, months) {
  // Standard Indian RD formula using quarterly compounding approximation per month
  const r = annualRatePct / 100;
  let maturityAmount = 0;
  for (let m = 1; m <= months; m++) {
    const remainingMonths = months - m + 1;
    maturityAmount += monthlyDeposit * Math.pow(1 + r / 4, (4 * remainingMonths) / 12);
  }
  const investedAmount = monthlyDeposit * months;
  return {
    maturityAmount: r2(maturityAmount),
    investedAmount: r2(investedAmount),
    interestEarned: r2(maturityAmount - investedAmount),
  };
}

/**
 * Compound Interest Calculator
 * A = P(1 + r/n)^(nt)
 */
export function calculateCompoundInterest(principal, annualRatePct, years, compoundingPerYear = 1) {
  const r = annualRatePct / 100;
  const amount = principal * Math.pow(1 + r / compoundingPerYear, compoundingPerYear * years);
  const interest = amount - principal;

  const yearlyGrowth = [];
  for (let y = 1; y <= years; y++) {
    yearlyGrowth.push({
      year: y,
      invested: r2(principal),
      value: r2(principal * Math.pow(1 + r / compoundingPerYear, compoundingPerYear * y)),
    });
  }

  return { amount: r2(amount), interest: r2(interest), principal: r2(principal), yearlyGrowth };
}

/**
 * Simple Interest Calculator
 * SI = P × R × T / 100
 */
export function calculateSimpleInterest(principal, annualRatePct, years) {
  const interest = (principal * annualRatePct * years) / 100;
  return {
    interest: r2(interest),
    totalAmount: r2(principal + interest),
    principal: r2(principal),
  };
}

// ---------------------------------------------------------------------------
// SECTION B: LOAN CALCULATORS
// ---------------------------------------------------------------------------

/** Home/Car/Personal Loan all reuse calculateEMI directly. */

/**
 * Loan Eligibility Calculator
 * Based on FOIR (Fixed Obligation to Income Ratio) method commonly used by Indian lenders.
 * Max EMI affordable = (Net monthly income × FOIR%) - existing EMIs
 * Then back-calculate max loan amount for given rate & tenure.
 */
export function calculateLoanEligibility(monthlyIncome, existingEMIs, annualRatePct, tenureMonths, foirPct = 50) {
  const maxEMI = Math.max(0, (monthlyIncome * foirPct) / 100 - existingEMIs);
  const r = annualRatePct / 12 / 100;
  const n = tenureMonths;
  let maxLoanAmount;
  if (r === 0) {
    maxLoanAmount = maxEMI * n;
  } else {
    const factor = Math.pow(1 + r, n);
    maxLoanAmount = (maxEMI * (factor - 1)) / (r * factor);
  }
  return {
    maxEMI: r2(maxEMI),
    maxLoanAmount: r2(maxLoanAmount),
    foirPct,
  };
}

/**
 * Prepayment / Part-payment Calculator
 * Simulates the effect of a one-time or recurring prepayment on an existing EMI loan.
 * mode: "reduceTenure" keeps EMI same and shortens tenure;
 *       "reduceEMI" keeps tenure same and recalculates a lower EMI.
 */
export function calculatePrepayment({
  principal,
  annualRatePct,
  tenureMonths,
  prepaymentAmount,
  prepaymentMonth,
  mode = "reduceTenure",
}) {
  const r = annualRatePct / 12 / 100;
  const originalEmiData = calculateEMI(principal, annualRatePct, tenureMonths);
  const originalEmi = originalEmiData.emi;

  // Simulate month by month, applying the lump-sum prepayment at prepaymentMonth
  let balance = principal;
  let totalInterestPaid = 0;
  let month = 0;
  let currentEmi = originalEmi;
  const schedule = [];

  while (balance > 1 && month < 1200) {
    month++;
    const interestComponent = balance * r;
    let principalComponent = currentEmi - interestComponent;

    if (month === prepaymentMonth) {
      principalComponent += prepaymentAmount;
    }

    if (principalComponent > balance) principalComponent = balance;
    balance = Math.max(0, balance - principalComponent);
    totalInterestPaid += interestComponent;

    schedule.push({ month, balance: r2(balance) });

    if (month === prepaymentMonth && mode === "reduceEMI") {
      const remainingMonths = tenureMonths - prepaymentMonth;
      if (remainingMonths > 0 && balance > 0) {
        const factor = Math.pow(1 + r, remainingMonths);
        currentEmi = r === 0 ? balance / remainingMonths : (balance * r * factor) / (factor - 1);
      }
    }
  }

  const newTenureMonths = month;
  const interestSaved = originalEmiData.totalInterest - totalInterestPaid;
  const tenureReducedByMonths = tenureMonths - newTenureMonths;

  return {
    originalEmi: r2(originalEmi),
    newEmi: r2(currentEmi),
    originalTenureMonths: tenureMonths,
    newTenureMonths,
    tenureReducedByMonths: mode === "reduceTenure" ? tenureReducedByMonths : 0,
    originalTotalInterest: r2(originalEmiData.totalInterest),
    newTotalInterest: r2(totalInterestPaid),
    interestSaved: r2(interestSaved),
    schedule,
  };
}

// ---------------------------------------------------------------------------
// SECTION C: INVESTMENT & RETIREMENT
// ---------------------------------------------------------------------------

/**
 * PPF Calculator (Public Provident Fund)
 * Annual contribution compounded yearly at PPF rate (default 7.1% as per recent govt rate)
 * Deposits assumed to be made at the start of each financial year.
 */
export function calculatePPF(annualDeposit, ratePct, years = 15) {
  const r = ratePct / 100;
  let balance = 0;
  const yearlyGrowth = [];
  for (let y = 1; y <= years; y++) {
    balance = (balance + annualDeposit) * (1 + r);
    yearlyGrowth.push({
      year: y,
      invested: r2(annualDeposit * y),
      value: r2(balance),
    });
  }
  const investedAmount = annualDeposit * years;
  return {
    maturityAmount: r2(balance),
    investedAmount: r2(investedAmount),
    interestEarned: r2(balance - investedAmount),
    yearlyGrowth,
  };
}

/**
 * NPS Calculator (National Pension System)
 * Accumulation phase: monthly contributions compounded at expected annual return till retirement.
 * Then applies mandatory annuitization % to estimate monthly pension.
 */
export function calculateNPS(monthlyContribution, currentAge, retirementAge, expectedReturnPct, annuityPct = 40, annuityRatePct = 6) {
  const years = retirementAge - currentAge;
  const sipResult = calculateSIP(monthlyContribution, expectedReturnPct, years);
  const corpus = sipResult.futureValue;
  const annuityAmount = corpus * (annuityPct / 100);
  const lumpsumWithdrawal = corpus - annuityAmount;
  const monthlyPension = (annuityAmount * (annuityRatePct / 100)) / 12;

  return {
    totalCorpus: r2(corpus),
    investedAmount: sipResult.investedAmount,
    estimatedReturns: sipResult.estimatedReturns,
    lumpsumWithdrawal: r2(lumpsumWithdrawal),
    annuityAmount: r2(annuityAmount),
    monthlyPension: r2(monthlyPension),
    yearlyGrowth: sipResult.yearlyGrowth,
  };
}

/**
 * Retirement Planning Calculator
 * Calculates required retirement corpus using the future value of expenses, adjusted for inflation,
 * and the SIP needed today to reach that corpus.
 */
export function calculateRetirementPlan({
  currentAge,
  retirementAge,
  lifeExpectancy,
  currentMonthlyExpense,
  inflationPct,
  preRetirementReturnPct,
  postRetirementReturnPct,
  currentSavings = 0,
}) {
  const yearsToRetirement = retirementAge - currentAge;
  const yearsInRetirement = lifeExpectancy - retirementAge;
  const inflation = inflationPct / 100;

  // Future monthly expense at retirement, inflation adjusted
  const futureMonthlyExpense = currentMonthlyExpense * Math.pow(1 + inflation, yearsToRetirement);
  const futureAnnualExpense = futureMonthlyExpense * 12;

  // Real rate of return during retirement (post-retirement return adjusted for inflation)
  const postReturn = postRetirementReturnPct / 100;
  const realReturn = (1 + postReturn) / (1 + inflation) - 1;

  // Corpus required = PV of an annuity (expenses) over retirement years at real rate
  let corpusRequired;
  if (Math.abs(realReturn) < 1e-9) {
    corpusRequired = futureAnnualExpense * yearsInRetirement;
  } else {
    corpusRequired = futureAnnualExpense * ((1 - Math.pow(1 + realReturn, -yearsInRetirement)) / realReturn);
  }

  // Future value of current savings at retirement
  const preReturn = preRetirementReturnPct / 100;
  const fvCurrentSavings = currentSavings * Math.pow(1 + preReturn, yearsToRetirement);
  const netCorpusNeeded = Math.max(0, corpusRequired - fvCurrentSavings);

  // Required monthly SIP to reach netCorpusNeeded in yearsToRetirement
  const months = yearsToRetirement * 12;
  const i = preReturn / 12;
  let requiredMonthlySIP;
  if (i === 0) {
    requiredMonthlySIP = netCorpusNeeded / months;
  } else {
    requiredMonthlySIP = netCorpusNeeded / (((Math.pow(1 + i, months) - 1) / i) * (1 + i));
  }

  return {
    futureMonthlyExpense: r2(futureMonthlyExpense),
    corpusRequired: r2(corpusRequired),
    fvCurrentSavings: r2(fvCurrentSavings),
    netCorpusNeeded: r2(netCorpusNeeded),
    requiredMonthlySIP: r2(Math.max(0, requiredMonthlySIP)),
    yearsToRetirement,
    yearsInRetirement,
  };
}

/**
 * Goal-based Investment Calculator
 * Given a future financial goal amount, computes required SIP or lumpsum today.
 */
export function calculateGoalSIP(goalAmount, expectedReturnPct, years, existingLumpsum = 0) {
  const i = expectedReturnPct / 12 / 100;
  const months = years * 12;
  const r = expectedReturnPct / 100;

  const fvOfExisting = existingLumpsum * Math.pow(1 + r, years);
  const remainingGoal = Math.max(0, goalAmount - fvOfExisting);

  let requiredSIP;
  if (i === 0) {
    requiredSIP = remainingGoal / months;
  } else {
    requiredSIP = remainingGoal / (((Math.pow(1 + i, months) - 1) / i) * (1 + i));
  }

  const requiredLumpsumToday = goalAmount / Math.pow(1 + r, years);

  return {
    requiredMonthlySIP: r2(Math.max(0, requiredSIP)),
    requiredLumpsumToday: r2(requiredLumpsumToday),
    fvOfExistingLumpsum: r2(fvOfExisting),
    goalAmount: r2(goalAmount),
  };
}

/**
 * CAGR Calculator
 * CAGR = (FV / PV)^(1/n) - 1
 */
export function calculateCAGR(initialValue, finalValue, years) {
  const cagr = (Math.pow(finalValue / initialValue, 1 / years) - 1) * 100;
  const absoluteReturn = ((finalValue - initialValue) / initialValue) * 100;
  return {
    cagrPct: r2(cagr),
    absoluteReturnPct: r2(absoluteReturn),
    totalGain: r2(finalValue - initialValue),
  };
}

// ---------------------------------------------------------------------------
// SECTION D: TAX CALCULATORS
// ---------------------------------------------------------------------------

/**
 * Income Tax Calculator - New Regime (FY 2024-25 / AY 2025-26 slabs)
 */
export function calculateNewRegimeTax(grossIncome, standardDeduction = 75000) {
  const taxableIncome = Math.max(0, grossIncome - standardDeduction);
  const slabs = [
    { upTo: 300000, rate: 0 },
    { upTo: 700000, rate: 5 },
    { upTo: 1000000, rate: 10 },
    { upTo: 1200000, rate: 15 },
    { upTo: 1500000, rate: 20 },
    { upTo: Infinity, rate: 30 },
  ];
  let tax = 0;
  let lastLimit = 0;
  const breakdown = [];
  for (const slab of slabs) {
    if (taxableIncome > lastLimit) {
      const slabIncome = Math.min(taxableIncome, slab.upTo) - lastLimit;
      const slabTax = (slabIncome * slab.rate) / 100;
      tax += slabTax;
      if (slabIncome > 0) {
        breakdown.push({ range: `${lastLimit}-${slab.upTo === Infinity ? "above" : slab.upTo}`, rate: slab.rate, tax: r2(slabTax) });
      }
    }
    lastLimit = slab.upTo;
  }
  // Section 87A rebate: full rebate if taxable income <= 7,00,000 (new regime)
  let rebate = 0;
  if (taxableIncome <= 700000) {
    rebate = tax;
    tax = 0;
  }
  const cess = tax * 0.04;
  const totalTax = tax + cess;
  return {
    regime: "new",
    taxableIncome: r2(taxableIncome),
    taxBeforeCess: r2(tax),
    rebate: r2(rebate),
    cess: r2(cess),
    totalTax: r2(totalTax),
    breakdown,
    takeHome: r2(grossIncome - totalTax),
  };
}

/**
 * Income Tax Calculator - Old Regime (FY 2024-25)
 * Standard slabs (below 60 yrs). Allows deductions input (80C, 80D, HRA exemption, etc.)
 */
export function calculateOldRegimeTax(grossIncome, totalDeductions = 50000, standardDeduction = 50000) {
  const taxableIncome = Math.max(0, grossIncome - standardDeduction - totalDeductions);
  const slabs = [
    { upTo: 250000, rate: 0 },
    { upTo: 500000, rate: 5 },
    { upTo: 1000000, rate: 20 },
    { upTo: Infinity, rate: 30 },
  ];
  let tax = 0;
  let lastLimit = 0;
  const breakdown = [];
  for (const slab of slabs) {
    if (taxableIncome > lastLimit) {
      const slabIncome = Math.min(taxableIncome, slab.upTo) - lastLimit;
      const slabTax = (slabIncome * slab.rate) / 100;
      tax += slabTax;
      if (slabIncome > 0) {
        breakdown.push({ range: `${lastLimit}-${slab.upTo === Infinity ? "above" : slab.upTo}`, rate: slab.rate, tax: r2(slabTax) });
      }
    }
    lastLimit = slab.upTo;
  }
  // Section 87A rebate: full rebate if taxable income <= 5,00,000 (old regime)
  let rebate = 0;
  if (taxableIncome <= 500000) {
    rebate = tax;
    tax = 0;
  }
  const cess = tax * 0.04;
  const totalTax = tax + cess;
  return {
    regime: "old",
    taxableIncome: r2(taxableIncome),
    taxBeforeCess: r2(tax),
    rebate: r2(rebate),
    cess: r2(cess),
    totalTax: r2(totalTax),
    breakdown,
    takeHome: r2(grossIncome - totalTax),
  };
}

export function compareTaxRegimes(grossIncome, totalDeductions, standardDeductionOld = 50000) {
  const oldRegime = calculateOldRegimeTax(grossIncome, totalDeductions, standardDeductionOld);
  const newRegime = calculateNewRegimeTax(grossIncome);
  const betterRegime = oldRegime.totalTax <= newRegime.totalTax ? "old" : "new";
  const savings = Math.abs(oldRegime.totalTax - newRegime.totalTax);
  return { oldRegime, newRegime, betterRegime, savings: r2(savings) };
}

/**
 * HRA Calculator
 * Exemption = minimum of:
 *   1. Actual HRA received
 *   2. Rent paid - 10% of basic salary
 *   3. 50% of basic (metro) or 40% of basic (non-metro)
 */
export function calculateHRA(basicSalary, hraReceived, rentPaid, isMetro = true) {
  const condition1 = hraReceived;
  const condition2 = Math.max(0, rentPaid - 0.1 * basicSalary);
  const condition3 = basicSalary * (isMetro ? 0.5 : 0.4);
  const exemption = Math.min(condition1, condition2, condition3);
  const taxableHRA = Math.max(0, hraReceived - exemption);
  return {
    exemption: r2(exemption),
    taxableHRA: r2(taxableHRA),
    conditions: {
      actualHRA: r2(condition1),
      rentMinus10PctBasic: r2(condition2),
      pctOfBasic: r2(condition3),
    },
  };
}

/**
 * Capital Gains Tax Calculator
 * Handles equity (STCG 20%/LTCG 12.5% above 1.25L exemption per latest rules) and
 * other assets (debt/property) at slab-rate STCG / 12.5% flat LTCG without indexation,
 * or 20% with indexation for property (simplified toggle).
 */
export function calculateCapitalGains({
  purchasePrice,
  salePrice,
  purchaseDate,
  saleDate,
  assetType = "equity", // "equity" | "debt" | "property"
  indexationBenefit = false,
  costInflationIndexPurchase = null,
  costInflationIndexSale = null,
}) {
  const holdingDays = (new Date(saleDate) - new Date(purchaseDate)) / (1000 * 60 * 60 * 24);
  const holdingYears = holdingDays / 365;

  let isLongTerm;
  if (assetType === "equity") {
    isLongTerm = holdingDays > 365;
  } else if (assetType === "property") {
    isLongTerm = holdingDays > 730; // 24 months
  } else {
    isLongTerm = holdingDays > 1095; // 36 months for debt funds (pre-2023 rule baseline)
  }

  let effectivePurchasePrice = purchasePrice;
  if (indexationBenefit && costInflationIndexPurchase && costInflationIndexSale) {
    effectivePurchasePrice = purchasePrice * (costInflationIndexSale / costInflationIndexPurchase);
  }

  const gain = salePrice - effectivePurchasePrice;
  let taxRate;
  let exemption = 0;

  if (assetType === "equity") {
    if (isLongTerm) {
      taxRate = 12.5;
      exemption = 125000; // LTCG exemption limit on equity (FY24-25 onward)
    } else {
      taxRate = 20;
    }
  } else if (assetType === "property") {
    taxRate = isLongTerm ? (indexationBenefit ? 20 : 12.5) : null; // null = slab rate, handled outside
  } else {
    taxRate = isLongTerm ? 12.5 : null;
  }

  let taxableGain = gain;
  if (assetType === "equity" && isLongTerm) {
    taxableGain = Math.max(0, gain - exemption);
  }

  const taxAmount = taxRate !== null ? (taxableGain * taxRate) / 100 : null;

  return {
    holdingDays: Math.round(holdingDays),
    holdingYears: r2(holdingYears),
    isLongTerm,
    gain: r2(gain),
    exemption: r2(exemption),
    taxableGain: r2(taxableGain),
    taxRate,
    taxAmount: taxAmount !== null ? r2(taxAmount) : null,
    note: taxRate === null ? "Taxed at applicable income tax slab rate (STCG on this asset type)" : null,
  };
}

// ---------------------------------------------------------------------------
// SECTION E: OTHER TOOLS
// ---------------------------------------------------------------------------

/**
 * Inflation Calculator
 * FV = PV × (1 + inflation)^years  (cost of goods in future)
 * Also computes purchasing power erosion of a fixed amount.
 */
export function calculateInflation(currentAmount, inflationPct, years) {
  const futureCost = currentAmount * Math.pow(1 + inflationPct / 100, years);
  const purchasingPowerOfCurrentAmount = currentAmount / Math.pow(1 + inflationPct / 100, years);
  return {
    futureCost: r2(futureCost),
    purchasingPowerErosion: r2(currentAmount - purchasingPowerOfCurrentAmount),
    futureValueOfMoney: r2(purchasingPowerOfCurrentAmount),
  };
}

/**
 * Net Worth Calculator
 * Net Worth = Total Assets - Total Liabilities
 */
export function calculateNetWorth(assets = {}, liabilities = {}) {
  const totalAssets = Object.values(assets).reduce((s, v) => s + (Number(v) || 0), 0);
  const totalLiabilities = Object.values(liabilities).reduce((s, v) => s + (Number(v) || 0), 0);
  const netWorth = totalAssets - totalLiabilities;
  return {
    totalAssets: r2(totalAssets),
    totalLiabilities: r2(totalLiabilities),
    netWorth: r2(netWorth),
    assetBreakdown: Object.entries(assets).map(([k, v]) => ({ name: k, value: Number(v) || 0 })),
    liabilityBreakdown: Object.entries(liabilities).map(([k, v]) => ({ name: k, value: Number(v) || 0 })),
  };
}

/**
 * Break-even Calculator
 * Break-even units = Fixed Costs / (Selling Price per unit - Variable Cost per unit)
 */
export function calculateBreakEven(fixedCosts, sellingPricePerUnit, variableCostPerUnit) {
  const contributionMargin = sellingPricePerUnit - variableCostPerUnit;
  if (contributionMargin <= 0) {
    return { breakEvenUnits: null, breakEvenRevenue: null, contributionMargin: r2(contributionMargin), error: "Selling price must exceed variable cost per unit" };
  }
  const breakEvenUnits = fixedCosts / contributionMargin;
  const breakEvenRevenue = breakEvenUnits * sellingPricePerUnit;
  const contributionMarginRatio = (contributionMargin / sellingPricePerUnit) * 100;
  return {
    breakEvenUnits: r2(breakEvenUnits),
    breakEvenRevenue: r2(breakEvenRevenue),
    contributionMargin: r2(contributionMargin),
    contributionMarginRatio: r2(contributionMarginRatio),
  };
}
