// src/components/ai/LoanApprovalWidget.jsx
import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import AIWidget from "../ui/AIWidget";
import { useMLPrediction } from "../../lib/useMLPrediction";
import { predictLoanApproval } from "../../lib/api";
import { formatPercent } from "../../lib/finance";

const EMPLOYMENT_TYPES = [
  { value: "salaried", label: "Salaried" },
  { value: "self_employed", label: "Self-employed" },
  { value: "business", label: "Business owner" },
];

/**
 * Embedded in EMI / Home / Car / Personal loan calculators. Takes the
 * calculator's own principal/rate/tenure as fixed inputs, and asks for just
 * the handful of extra details (income, credit score, employment) needed to
 * estimate approval odds via the backend's Random Forest/XGBoost model.
 */
export default function LoanApprovalWidget({ loanAmount, tenureMonths }) {
  const [monthlyIncome, setMonthlyIncome] = useState(75000);
  const [creditScore, setCreditScore] = useState(720);
  const [employmentType, setEmploymentType] = useState("salaried");
  const [existingEmi, setExistingEmi] = useState(0);

  // Clamp every value the backend validates strictly (gt=0, 300-900, etc.) so a
  // momentarily-empty input field (which becomes 0 via Number("") || 0) never
  // produces a request the API will 422 on. The widget still shows whatever
  // the user is typing; only the payload sent to the model is sanitized.
  const safeMonthlyIncome = Math.max(monthlyIncome, 1);
  const safeCreditScore = Math.min(Math.max(creditScore, 300), 900);
  const safeLoanAmount = Math.max(loanAmount, 1);
  const safeTenureMonths = Math.max(tenureMonths, 1);

  const foir = (existingEmi + (safeLoanAmount / safeTenureMonths) * 1.05) / safeMonthlyIncome;

  const params = {
    age: 32,
    monthlyIncome: safeMonthlyIncome,
    yearsEmployed: 5,
    existingLoans: existingEmi > 0 ? 1 : 0,
    existingEmi: Math.max(existingEmi, 0),
    requestedLoanAmount: safeLoanAmount,
    loanTenureMonths: safeTenureMonths,
    foir: Math.min(Math.max(foir, 0), 3),
    paymentHistoryScore: 0.85,
    creditUtilization: 0.25,
    creditHistoryYears: 5,
    creditScore: safeCreditScore,
    employmentType,
  };

  const { data, loading, error, retry } = useMLPrediction(predictLoanApproval, params, { delayMs: 600 });

  return (
    <AIWidget title="AI Loan Approval Estimate" loading={loading} error={error} onRetry={retry}>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="text-xs text-navy-100/60 mb-1 block">Monthly income</label>
          <input
            type="number"
            value={monthlyIncome}
            onChange={(e) => setMonthlyIncome(Number(e.target.value) || 0)}
            className="fin-num w-full bg-navy-700/50 border border-navy-400/30 rounded-md px-2 py-1.5 text-sm text-white outline-none focus:ring-1 focus:ring-gold/50"
          />
        </div>
        <div>
          <label className="text-xs text-navy-100/60 mb-1 block">Credit score</label>
          <input
            type="number"
            value={creditScore}
            min={300}
            max={900}
            onChange={(e) => setCreditScore(Number(e.target.value) || 0)}
            className="fin-num w-full bg-navy-700/50 border border-navy-400/30 rounded-md px-2 py-1.5 text-sm text-white outline-none focus:ring-1 focus:ring-gold/50"
          />
        </div>
        <div className="col-span-2">
          <label className="text-xs text-navy-100/60 mb-1 block">Employment type</label>
          <select
            value={employmentType}
            onChange={(e) => setEmploymentType(e.target.value)}
            className="w-full bg-navy-700/50 border border-navy-400/30 rounded-md px-2 py-1.5 text-sm text-white outline-none focus:ring-1 focus:ring-gold/50"
          >
            {EMPLOYMENT_TYPES.map((t) => (
              <option key={t.value} value={t.value} className="text-navy-900">
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {data && (
        <div className="flex items-center gap-3 bg-white/10 rounded-lg p-3">
          {data.approved ? (
            <CheckCircle2 size={28} className="text-growth flex-shrink-0" />
          ) : (
            <XCircle size={28} className="text-loss flex-shrink-0" />
          )}
          <div>
            <p className="font-semibold text-sm">{data.approved ? "Likely to be approved" : "May face rejection"}</p>
            <p className="text-xs text-navy-100/70">
              {formatPercent(data.approval_probability * 100)} estimated approval probability
            </p>
          </div>
        </div>
      )}
      <p className="text-xs text-navy-100/40 mt-3">
        Estimate from a model trained on synthetic data — not a real lending decision.
      </p>
    </AIWidget>
  );
}
