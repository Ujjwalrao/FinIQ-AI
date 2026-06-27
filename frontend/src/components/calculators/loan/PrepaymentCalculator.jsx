// src/components/calculators/loan/PrepaymentCalculator.jsx
import { useMemo, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import { calculateEMI, calculatePrepayment, formatINR, formatCompactINR } from "../../../lib/finance";

export default function PrepaymentCalculator() {
  const [principal, setPrincipal] = useState(3000000);
  const [rate, setRate] = useState(8.5);
  const [tenureYears, setTenureYears] = useState(20);
  const [prepaymentAmount, setPrepaymentAmount] = useState(500000);
  const [prepaymentYear, setPrepaymentYear] = useState(3);
  const [mode, setMode] = useState("reduceTenure");

  const tenureMonths = tenureYears * 12;
  const prepaymentMonth = prepaymentYear * 12;

  const result = useMemo(
    () =>
      calculatePrepayment({
        principal,
        annualRatePct: rate,
        tenureMonths,
        prepaymentAmount,
        prepaymentMonth,
        mode,
      }),
    [principal, rate, tenureMonths, prepaymentAmount, prepaymentMonth, mode]
  );

  const originalSchedule = useMemo(() => calculateEMI(principal, rate, tenureMonths).schedule, [principal, rate, tenureMonths]);

  const chartData = useMemo(() => {
    const maxLen = Math.max(originalSchedule.length, result.schedule.length);
    const data = [];
    for (let i = 0; i < maxLen; i += 6) {
      data.push({
        month: i,
        withoutPrepayment: originalSchedule[i] ? originalSchedule[i].balance : 0,
        withPrepayment: result.schedule[i] ? result.schedule[i].balance : 0,
      });
    }
    return data;
  }, [originalSchedule, result.schedule]);

  return (
    <CalculatorShell
      title="Prepayment / Part-payment Calculator"
      description="See exactly how much interest a lump-sum prepayment can save — and whether to shorten your tenure or lower your EMI."
      inputs={
        <>
          <SliderInput label="Outstanding Loan Amount" value={principal} onChange={setPrincipal} min={100000} max={20000000} step={50000} prefix="₹" />
          <SliderInput label="Interest Rate (p.a.)" value={rate} onChange={setRate} min={6} max={16} step={0.05} suffix="%" />
          <SliderInput label="Original Tenure" value={tenureYears} onChange={setTenureYears} min={1} max={30} step={1} suffix=" yrs" />
          <SliderInput label="Prepayment Amount" value={prepaymentAmount} onChange={setPrepaymentAmount} min={10000} max={principal} step={10000} prefix="₹" />
          <SliderInput
            label="Prepayment in Year"
            value={prepaymentYear}
            onChange={setPrepaymentYear}
            min={1}
            max={Math.max(1, tenureYears - 1)}
            step={1}
            suffix=" yr"
          />
          <div className="mb-2">
            <label className="text-sm font-medium text-navy-600 mb-2 block">After Prepayment</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setMode("reduceTenure")}
                className={`py-2 rounded-lg text-sm font-medium border transition-colors ${
                  mode === "reduceTenure" ? "bg-navy-900 text-white border-navy-900" : "bg-white text-navy-600 border-navy-100 hover:bg-navy-50"
                }`}
              >
                Reduce Tenure
              </button>
              <button
                onClick={() => setMode("reduceEMI")}
                className={`py-2 rounded-lg text-sm font-medium border transition-colors ${
                  mode === "reduceEMI" ? "bg-navy-900 text-white border-navy-900" : "bg-white text-navy-600 border-navy-100 hover:bg-navy-50"
                }`}
              >
                Reduce EMI
              </button>
            </div>
          </div>
        </>
      }
      results={
        <>
          <ResultCard label="Interest Saved" value={formatCompactINR(result.interestSaved)} variant="growth" size="lg" />
          {mode === "reduceTenure" ? (
            <ResultCard label="Tenure Reduced By" value={`${Math.floor(result.tenureReducedByMonths / 12)}y ${result.tenureReducedByMonths % 12}m`} variant="primary" />
          ) : (
            <ResultCard label="New EMI" value={formatINR(result.newEmi)} variant="primary" />
          )}
          <ResultCard label="New Total Interest" value={formatCompactINR(result.newTotalInterest)} variant="neutral" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Outstanding Balance Over Time</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
              <XAxis dataKey="month" tickFormatter={(m) => `${Math.round(m / 12)}y`} tick={{ fontSize: 12, fill: "#3D5A80" }} />
              <YAxis tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} width={70} />
              <Tooltip formatter={(value) => formatINR(value)} labelFormatter={(m) => `Month ${m}`} />
              <Legend />
              <Line type="monotone" dataKey="withoutPrepayment" name="Without Prepayment" stroke="#D64545" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="withPrepayment" name="With Prepayment" stroke="#16A06B" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> The original EMI schedule is simulated
          month by month; at your chosen month, the prepayment is applied directly to the outstanding principal. In
          "Reduce Tenure" mode the EMI stays fixed and the loan finishes early; in "Reduce EMI" mode the tenure stays
          fixed and a new, lower EMI is recalculated on the reduced balance.
        </>
      }
    />
  );
}
