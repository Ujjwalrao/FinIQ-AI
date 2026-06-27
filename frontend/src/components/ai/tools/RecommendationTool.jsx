// src/components/ai/tools/RecommendationTool.jsx
import { useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import { getRecommendations } from "../../../lib/api";
import { formatPercent } from "../../../lib/finance";

const RISK_PROFILES = ["Conservative", "Moderate", "Aggressive"];

const RISK_BADGE_COLOR = {
  "Very Low": "bg-steel-light/20 text-steel",
  Low: "bg-steel-light/20 text-steel",
  Moderate: "bg-gold-light text-gold-dark",
  "Moderately High": "bg-gold-light text-gold-dark",
  High: "bg-loss-light text-loss",
  "Very High": "bg-loss-light text-loss",
};

export default function RecommendationTool() {
  const [riskProfile, setRiskProfile] = useState("Moderate");
  const [userId, setUserId] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleRecommend() {
    setLoading(true);
    setError(null);
    try {
      const res = await getRecommendations({ userId, riskProfile, topN: 6 });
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
        Hybrid recommender: blends your stated risk profile (content-based) with patterns from similar users'
        ratings (collaborative filtering) to suggest funds from a 12-fund catalog.
      </p>

      <div className="flex flex-wrap items-end gap-4 mb-6">
        <div>
          <label className="text-sm font-medium text-navy-600 mb-2 block">Risk Profile</label>
          <div className="flex gap-2">
            {RISK_PROFILES.map((r) => (
              <button
                key={r}
                onClick={() => setRiskProfile(r)}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  riskProfile === r ? "bg-navy-900 text-white border-navy-900" : "bg-white text-navy-600 border-navy-100 hover:bg-navy-50"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-navy-600 mb-2 block">Sample User ID</label>
          <input
            type="number"
            value={userId}
            min={0}
            max={499}
            onChange={(e) => setUserId(Number(e.target.value) || 0)}
            className="fin-num w-28 rounded-lg border border-navy-100 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold/50"
          />
        </div>
        <button
          onClick={handleRecommend}
          disabled={loading}
          className="px-5 py-2.5 rounded-lg bg-gold text-navy-900 font-semibold text-sm hover:bg-gold-dark transition-colors disabled:opacity-60 flex items-center gap-2"
        >
          {loading && <Loader2 size={14} className="animate-spin" />}
          Get Recommendations
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 text-sm text-loss mb-4">
          <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {result.recommendations.map((fund) => (
            <div key={fund.fund_id} className="bg-white rounded-xl2 border border-navy-50 shadow-card p-5">
              <div className="flex items-start justify-between mb-2">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${RISK_BADGE_COLOR[fund.risk] || "bg-navy-50 text-navy-600"}`}>
                  {fund.risk}
                </span>
                <span className="text-xs text-navy-400">{fund.category}</span>
              </div>
              <h4 className="font-semibold text-navy-900 mb-3">{fund.name}</h4>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-navy-400">Avg. CAGR</p>
                  <p className="fin-num text-lg font-semibold text-growth-dark">{formatPercent(fund.avg_cagr)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-navy-400">Match score</p>
                  <p className="fin-num text-sm font-medium text-navy-900">{(fund.recommendation_score * 100).toFixed(0)}%</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
