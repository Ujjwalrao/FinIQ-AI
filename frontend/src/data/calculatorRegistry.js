// src/data/calculatorRegistry.js
// Single source of truth for nav structure. Add a calculator here once
// its component exists and it shows up in the sidebar + router automatically.

export const SECTIONS = [
  {
    id: "basic",
    label: "Basic Calculators",
    calculators: [
      { id: "emi", label: "EMI Calculator", path: "/calculator/emi" },
      { id: "sip", label: "SIP Calculator", path: "/calculator/sip" },
      { id: "lumpsum", label: "Lumpsum Calculator", path: "/calculator/lumpsum" },
      { id: "fd-rd", label: "FD / RD Calculator", path: "/calculator/fd-rd" },
      { id: "compound-interest", label: "Compound Interest", path: "/calculator/compound-interest" },
      { id: "simple-interest", label: "Simple Interest", path: "/calculator/simple-interest" },
    ],
  },
  {
    id: "loan",
    label: "Loan Calculators",
    calculators: [
      { id: "home-loan", label: "Home Loan EMI", path: "/calculator/home-loan" },
      { id: "car-loan", label: "Car Loan", path: "/calculator/car-loan" },
      { id: "personal-loan", label: "Personal Loan", path: "/calculator/personal-loan" },
      { id: "loan-eligibility", label: "Loan Eligibility", path: "/calculator/loan-eligibility" },
      { id: "prepayment", label: "Prepayment / Part-payment", path: "/calculator/prepayment" },
    ],
  },
  {
    id: "investment",
    label: "Investment & Retirement",
    calculators: [
      { id: "ppf", label: "PPF Calculator", path: "/calculator/ppf" },
      { id: "nps", label: "NPS Calculator", path: "/calculator/nps" },
      { id: "retirement", label: "Retirement Planning", path: "/calculator/retirement" },
      { id: "goal-investment", label: "Goal-based Investment", path: "/calculator/goal-investment" },
      { id: "cagr", label: "CAGR Calculator", path: "/calculator/cagr" },
    ],
  },
  {
    id: "tax",
    label: "Tax Calculators",
    calculators: [
      { id: "income-tax", label: "Income Tax (Old vs New)", path: "/calculator/income-tax" },
      { id: "hra", label: "HRA Calculator", path: "/calculator/hra" },
      { id: "capital-gains", label: "Capital Gains Tax", path: "/calculator/capital-gains" },
    ],
  },
  {
    id: "other",
    label: "Other Tools",
    calculators: [
      { id: "inflation", label: "Inflation Calculator", path: "/calculator/inflation" },
      { id: "net-worth", label: "Net Worth Calculator", path: "/calculator/net-worth" },
      { id: "currency-converter", label: "Currency Converter", path: "/calculator/currency-converter" },
      { id: "break-even", label: "Break-even Calculator", path: "/calculator/break-even" },
    ],
  },
];

export const ALL_CALCULATORS = SECTIONS.flatMap((s) => s.calculators);
