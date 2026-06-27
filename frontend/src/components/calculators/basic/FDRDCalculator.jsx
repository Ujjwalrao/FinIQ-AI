// src/components/calculators/basic/FDRDCalculator.jsx
import { useMemo, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import { calculateFD, calculateRD, formatINR, formatCompactINR } from "../../../lib/finance";

const COLORS = ["#1B4F72", "#16A06B"];

export default function FDRDCalculator() {
  const [mode, setMode] = useState("FD");
  const [amount, setAmount] = useState(100000);
  const [rate, setRate] = useState(7);
  const [years, setYears] = useState(5);

  const result = useMemo(() => {
    if (mode === "FD") return calculateFD(amount, rate, years);
    return calculateRD(amount, rate, years * 12);
  }, [mode, amount, rate, years]);

  const pieData = [
    { name: "Invested", value: result.investedAmount },
    { name: "Interest Earned", value: result.interestEarned },
  ];

  return (
    <CalculatorShell
      title="FD / RD Calculator"
      description="Estimate the maturity value of a Fixed Deposit or Recurring Deposit."
      inputs={
        <>
          <div className="flex rounded-lg border border-navy-100 overflow-hidden mb-5">
            {["FD", "RD"].map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 text-sm font-medium transition-colors ${
                  mode === m ? "bg-navy-900 text-white" : "bg-white text-navy-600 hover:bg-navy-50"
                }`}
              >
                {m === "FD" ? "Fixed Deposit" : "Recurring Deposit"}
              </button>
            ))}
          </div>
          <SliderInput
            label={mode === "FD" ? "Deposit Amount" : "Monthly Deposit"}
            value={amount}
            onChange={setAmount}
            min={mode === "FD" ? 5000 : 500}
            max={mode === "FD" ? 5000000 : 100000}
            step={mode === "FD" ? 5000 : 500}
            prefix="₹"
          />
          <SliderInput label="Interest Rate (p.a.)" value={rate} onChange={setRate} min={3} max={10} step={0.1} suffix="%" />
          <SliderInput label="Tenure" value={years} onChange={setYears} min={1} max={10} step={1} suffix=" yrs" />
        </>
      }
      results={
        <>
          <ResultCard label="Maturity Amount" value={formatCompactINR(result.maturityAmount)} variant="primary" size="lg" />
          <ResultCard label={mode === "FD" ? "Deposited" : "Total Deposited"} value={formatCompactINR(result.investedAmount)} variant="neutral" />
          <ResultCard label="Interest Earned" value={formatCompactINR(result.interestEarned)} variant="growth" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Deposit vs Interest</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={70} outerRadius={100} paddingAngle={2}>
                {pieData.map((entry, idx) => (
                  <Cell key={entry.name} fill={COLORS[idx]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => formatINR(value)} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </>
      }
      notes={
        mode === "FD" ? (
          <>
            <strong className="text-navy-900">How it's calculated:</strong> Maturity Amount = P × (1 + r/n)ⁿᵗ, with
            quarterly compounding (n=4), as used by most Indian banks.
          </>
        ) : (
          <>
            <strong className="text-navy-900">How it's calculated:</strong> Each monthly instalment compounds
            quarterly for its own remaining tenure until maturity — the standard Indian RD formula.
          </>
        )
      }
    />
  );
}
