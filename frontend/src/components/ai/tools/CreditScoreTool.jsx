// src/components/ai/tools/CreditScoreTool.jsx
import { useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import SliderInput from "../../ui/SliderInput";
import { predictCreditScore } from "../../../lib/api";

const BAND_COLOR = {
  Poor: "text-loss",
  Fair: "text-gold-dark",
  Good: "text-steel",
  Excellent: "text-growth-dark",
};

export default function CreditScoreTool() {
  const [age, setAge] = useState(32);
  const [monthlyIncome, setMonthlyIncome] = useState(75000);
  const [yearsEmployed, setYearsEmployed] = useState(6);
  const [existingEmi, setExistingEmi] = useState(12000);
  const [paymentHistoryScore, setPaymentHistoryScore] = useState(90);
  const [creditUtilization, setCreditUtilization] = useState(25);
  const [creditHistoryYears, setCreditHistoryYears] = useState(8);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const foir = monthlyIncome > 0 ? existingEmi / monthlyIncome : 0;

  async function handlePredict() {
    setLoading(true);
    setError(null);
    try {
      const res = await predictCreditScore({
        age: Math.min(Math.max(age, 18), 100),
        monthlyIncome: Math.max(monthlyIncome, 1),
        yearsEmployed: Math.min(Math.max(yearsEmployed, 0), 50),
        existingLoans: existingEmi > 0 ? 1 : 0,
        existingEmi: Math.max(existingEmi, 0),
        foir: Math.min(Math.max(foir, 0), 3),
        paymentHistoryScore: Math.min(Math.max(paymentHistoryScore, 0), 100) / 100,
        creditUtilization: Math.min(Math.max(creditUtilization, 0), 100) / 100,
        creditHistoryYears: Math.min(Math.max(creditHistoryYears, 0), 50),
      });
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="text-navy-400 mb-6">
        Predicts your likely credit score band (Poor / Fair / Good / Excellent) from financial behavior — the same
        kind of inputs CIBIL-style scoring models weigh, trained here on a Random Forest classifier.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
        <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-6 h-fit">
          <SliderInput label="Age" value={age} onChange={setAge} min={21} max={65} step={1} suffix=" yrs" />
          <SliderInput label="Monthly Income" value={monthlyIncome} onChange={setMonthlyIncome} min={15000} max={500000} step={5000} prefix="₹" />
          <SliderInput label="Years Employed" value={yearsEmployed} onChange={setYearsEmployed} min={0} max={35} step={1} suffix=" yrs" />
          <SliderInput label="Existing Monthly EMI" value={existingEmi} onChange={setExistingEmi} min={0} max={200000} step={1000} prefix="₹" />
          <SliderInput label="On-time Payment Rate" value={paymentHistoryScore} onChange={setPaymentHistoryScore} min={0} max={100} step={1} suffix="%" />
          <SliderInput label="Credit Utilization" value={creditUtilization} onChange={setCreditUtilization} min={0} max={100} step={1} suffix="%" />
          <SliderInput label="Credit History" value={creditHistoryYears} onChange={setCreditHistoryYears} min={0} max={30} step={1} suffix=" yrs" />

          <button
            onClick={handlePredict}
            disabled={loading}
            className="w-full mt-2 py-2.5 rounded-lg bg-gold text-navy-900 font-semibold text-sm hover:bg-gold-dark transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            Predict Credit Band
          </button>

          {error && (
            <div className="flex items-start gap-2 mt-3 text-sm text-loss">
              <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div>
          {result ? (
            <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-8 text-center">
              <p className="text-sm text-navy-400 mb-2">Predicted Band</p>
              <p className={`font-display text-5xl font-semibold mb-4 ${BAND_COLOR[result.predicted_band]}`}>
                {result.predicted_band}
              </p>
              <p className="text-sm text-navy-400 mb-6">{(result.confidence * 100).toFixed(0)}% model confidence</p>

              <div className="flex flex-col gap-2 max-w-sm mx-auto">
                {Object.entries(result.class_probabilities)
                  .sort((a, b) => b[1] - a[1])
                  .map(([band, prob]) => (
                    <div key={band} className="flex items-center gap-3">
                      <span className="text-xs w-20 text-left text-navy-600">{band}</span>
                      <div className="flex-1 h-2 bg-navy-50 rounded-full overflow-hidden">
                        <div className="h-full bg-navy-900 rounded-full" style={{ width: `${prob * 100}%` }} />
                      </div>
                      <span className="text-xs fin-num text-navy-400 w-10 text-right">{(prob * 100).toFixed(0)}%</span>
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <div className="bg-navy-50 rounded-xl2 p-8 text-center text-navy-400 text-sm h-full flex items-center justify-center">
              Fill in your details and click Predict to see your estimated credit band.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
