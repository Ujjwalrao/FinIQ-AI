// src/components/calculators/tax/CapitalGainsCalculator.jsx
import { useMemo, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import { calculateCapitalGains, formatINR, formatCompactINR } from "../../../lib/finance";

const ASSET_TYPES = [
  { id: "equity", label: "Equity / Mutual Funds" },
  { id: "property", label: "Property / Real Estate" },
  { id: "debt", label: "Debt Funds / Bonds" },
];

const COLORS = ["#1B4F72", "#D64545"];

export default function CapitalGainsCalculator() {
  const [assetType, setAssetType] = useState("equity");
  const [purchasePrice, setPurchasePrice] = useState(500000);
  const [salePrice, setSalePrice] = useState(800000);
  const [purchaseDate, setPurchaseDate] = useState("2022-01-15");
  const [saleDate, setSaleDate] = useState("2024-06-15");
  const [indexationBenefit, setIndexationBenefit] = useState(false);

  const result = useMemo(
    () =>
      calculateCapitalGains({
        purchasePrice,
        salePrice,
        purchaseDate,
        saleDate,
        assetType,
        indexationBenefit,
      }),
    [purchasePrice, salePrice, purchaseDate, saleDate, assetType, indexationBenefit]
  );

  const pieData = [
    { name: "Net Gain (after exemption)", value: Math.max(0, result.gain - result.exemption) },
    { name: "Tax Payable", value: result.taxAmount || 0 },
  ];

  return (
    <CalculatorShell
      title="Capital Gains Tax Calculator"
      description="Estimate short-term vs long-term capital gains tax on equity, property, or debt instruments."
      inputs={
        <>
          <div className="mb-5">
            <label className="text-sm font-medium text-navy-600 mb-2 block">Asset Type</label>
            <div className="grid grid-cols-1 gap-2">
              {ASSET_TYPES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setAssetType(t.id)}
                  className={`py-2 px-3 rounded-lg text-sm font-medium border text-left transition-colors ${
                    assetType === t.id ? "bg-navy-900 text-white border-navy-900" : "bg-white text-navy-600 border-navy-100 hover:bg-navy-50"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-5">
            <label className="text-sm font-medium text-navy-600 mb-2 block">Purchase Price</label>
            <div className="flex items-center rounded-lg border border-navy-100 bg-white overflow-hidden">
              <span className="px-2 text-sm text-navy-400 bg-navy-50 self-stretch flex items-center">₹</span>
              <input
                type="number"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(Number(e.target.value) || 0)}
                className="fin-num w-full px-2 py-1.5 text-sm outline-none"
              />
            </div>
          </div>

          <div className="mb-5">
            <label className="text-sm font-medium text-navy-600 mb-2 block">Sale Price</label>
            <div className="flex items-center rounded-lg border border-navy-100 bg-white overflow-hidden">
              <span className="px-2 text-sm text-navy-400 bg-navy-50 self-stretch flex items-center">₹</span>
              <input
                type="number"
                value={salePrice}
                onChange={(e) => setSalePrice(Number(e.target.value) || 0)}
                className="fin-num w-full px-2 py-1.5 text-sm outline-none"
              />
            </div>
          </div>

          <div className="mb-5">
            <label className="text-sm font-medium text-navy-600 mb-2 block">Purchase Date</label>
            <input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="w-full rounded-lg border border-navy-100 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-gold/50"
            />
          </div>

          <div className="mb-5">
            <label className="text-sm font-medium text-navy-600 mb-2 block">Sale Date</label>
            <input
              type="date"
              value={saleDate}
              onChange={(e) => setSaleDate(e.target.value)}
              className="w-full rounded-lg border border-navy-100 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-gold/50"
            />
          </div>

          {assetType !== "equity" && result.isLongTerm && (
            <label className="flex items-center gap-2 text-sm text-navy-600 mb-2">
              <input type="checkbox" checked={indexationBenefit} onChange={(e) => setIndexationBenefit(e.target.checked)} className="accent-navy-900" />
              Apply indexation benefit (requires CII values)
            </label>
          )}
        </>
      }
      results={
        <>
          <ResultCard
            label={result.isLongTerm ? "Long-term Gain (LTCG)" : "Short-term Gain (STCG)"}
            value={formatCompactINR(result.gain)}
            variant="primary"
            size="lg"
          />
          <ResultCard label="Holding Period" value={`${result.holdingYears} yrs`} variant="neutral" />
          <ResultCard
            label="Estimated Tax"
            value={result.taxAmount !== null ? formatCompactINR(result.taxAmount) : "At slab rate"}
            variant="loss"
          />
        </>
      }
      chart={
        result.taxAmount !== null && (
          <>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Gain vs Tax</h3>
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
        )
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> Equity held over 1 year is LTCG (12.5% tax
          above ₹1.25L exemption); under 1 year is STCG (20%). Property held over 2 years and debt over 3 years are
          treated as long-term. {result.note && <span className="block mt-1">{result.note}</span>} Rules change
          frequently — verify current rates before filing.
        </>
      }
    />
  );
}
