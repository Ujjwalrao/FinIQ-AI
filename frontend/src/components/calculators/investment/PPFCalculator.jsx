// src/components/calculators/investment/PPFCalculator.jsx
import { useMemo, useState } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import { calculatePPF, formatINR, formatCompactINR } from "../../../lib/finance";

export default function PPFCalculator() {
  const [annualDeposit, setAnnualDeposit] = useState(150000);
  const [rate, setRate] = useState(7.1);
  const [years, setYears] = useState(15);

  const result = useMemo(() => calculatePPF(annualDeposit, rate, years), [annualDeposit, rate, years]);

  return (
    <CalculatorShell
      title="PPF Calculator"
      description="Public Provident Fund — a government-backed, tax-free 15-year savings scheme."
      inputs={
        <>
          <SliderInput
            label="Annual Deposit"
            value={annualDeposit}
            onChange={setAnnualDeposit}
            min={500}
            max={150000}
            step={500}
            prefix="₹"
            helpText="PPF allows a maximum of ₹1,50,000 per financial year."
          />
          <SliderInput label="Interest Rate (p.a.)" value={rate} onChange={setRate} min={6} max={9} step={0.1} suffix="%" helpText="Set quarterly by the Government of India." />
          <SliderInput label="Tenure" value={years} onChange={setYears} min={15} max={50} step={1} suffix=" yrs" helpText="Minimum lock-in is 15 years; extendable in blocks of 5." />
        </>
      }
      results={
        <>
          <ResultCard label="Maturity Amount" value={formatCompactINR(result.maturityAmount)} variant="primary" size="lg" />
          <ResultCard label="Total Invested" value={formatCompactINR(result.investedAmount)} variant="neutral" />
          <ResultCard label="Interest Earned" value={formatCompactINR(result.interestEarned)} variant="growth" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">PPF Growth</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={result.yearlyGrowth}>
              <defs>
                <linearGradient id="ppfValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#16A06B" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#16A06B" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
              <XAxis dataKey="year" tickFormatter={(y) => `Yr ${y}`} tick={{ fontSize: 12, fill: "#3D5A80" }} />
              <YAxis tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} width={70} />
              <Tooltip formatter={(value) => formatINR(value)} labelFormatter={(y) => `Year ${y}`} />
              <Area type="monotone" dataKey="value" name="Balance" stroke="#16A06B" fill="url(#ppfValue)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> Each year's deposit is added at the start of
          the financial year, then the whole balance compounds annually at the PPF rate. Interest is fully tax-free
          under EEE (Exempt-Exempt-Exempt) status.
        </>
      }
    />
  );
}
