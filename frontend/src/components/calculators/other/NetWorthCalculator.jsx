// src/components/calculators/other/NetWorthCalculator.jsx
import { useMemo, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import SpendingAnomalyWidget from "../../ai/SpendingAnomalyWidget";
import { calculateNetWorth, formatINR, formatCompactINR } from "../../../lib/finance";

const ASSET_FIELDS = [
  { key: "cash", label: "Cash & Bank Balance" },
  { key: "investments", label: "Stocks, MF, Bonds" },
  { key: "realEstate", label: "Real Estate" },
  { key: "retirement", label: "EPF / PPF / NPS" },
  { key: "gold", label: "Gold & Jewellery" },
  { key: "other", label: "Other Assets" },
];

const LIABILITY_FIELDS = [
  { key: "homeLoan", label: "Home Loan" },
  { key: "carLoan", label: "Car Loan" },
  { key: "personalLoan", label: "Personal Loan" },
  { key: "creditCard", label: "Credit Card Dues" },
  { key: "other", label: "Other Liabilities" },
];

const ASSET_COLORS = ["#16A06B", "#1B4F72", "#E8B339", "#3D5A80", "#0D7A4E", "#2E6B96"];

function NumberField({ label, value, onChange }) {
  return (
    <div className="mb-3">
      <label className="text-xs text-navy-500 mb-1 block">{label}</label>
      <div className="flex items-center rounded-lg border border-navy-100 bg-white overflow-hidden">
        <span className="px-2 text-sm text-navy-400 bg-navy-50 self-stretch flex items-center">₹</span>
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(Number(e.target.value) || 0)}
          className="fin-num w-full px-2 py-1.5 text-sm outline-none"
          min={0}
        />
      </div>
    </div>
  );
}

export default function NetWorthCalculator() {
  const [assets, setAssets] = useState({ cash: 200000, investments: 500000, realEstate: 0, retirement: 300000, gold: 100000, other: 0 });
  const [liabilities, setLiabilities] = useState({ homeLoan: 0, carLoan: 0, personalLoan: 0, creditCard: 0, other: 0 });

  const result = useMemo(() => calculateNetWorth(assets, liabilities), [assets, liabilities]);

  const pieData = result.assetBreakdown.filter((a) => a.value > 0);

  return (
    <CalculatorShell
      title="Net Worth Calculator"
      description="Add up everything you own, subtract everything you owe — your real financial position, in one number."
      inputs={
        <>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-growth-dark mb-3">Assets</h3>
          {ASSET_FIELDS.map((f) => (
            <NumberField key={f.key} label={f.label} value={assets[f.key]} onChange={(v) => setAssets((prev) => ({ ...prev, [f.key]: v }))} />
          ))}
          <h3 className="text-xs font-semibold uppercase tracking-wide text-loss mb-3 mt-5">Liabilities</h3>
          {LIABILITY_FIELDS.map((f) => (
            <NumberField key={f.key} label={f.label} value={liabilities[f.key]} onChange={(v) => setLiabilities((prev) => ({ ...prev, [f.key]: v }))} />
          ))}
        </>
      }
      results={
        <>
          <ResultCard label="Net Worth" value={formatCompactINR(result.netWorth)} variant={result.netWorth >= 0 ? "growth" : "loss"} size="lg" />
          <ResultCard label="Total Assets" value={formatCompactINR(result.totalAssets)} variant="primary" />
          <ResultCard label="Total Liabilities" value={formatCompactINR(result.totalLiabilities)} variant="loss" />
        </>
      }
      chart={
        <>
          {pieData.length > 0 && (
            <>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Asset Allocation</h3>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={70} outerRadius={100} paddingAngle={2}>
                    {pieData.map((entry, idx) => (
                      <Cell key={entry.name} fill={ASSET_COLORS[idx % ASSET_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatINR(value)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </>
          )}
          <div className={pieData.length > 0 ? "mt-6" : ""}>
            <SpendingAnomalyWidget />
          </div>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> Net Worth = Total Assets − Total
          Liabilities. Tracking this number over time — not just once — is what actually shows whether your finances
          are improving.
        </>
      }
    />
  );
}
