// src/components/ai/tools/SentimentTool.jsx
import { useState } from "react";
import { Loader2, AlertCircle, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { predictSentimentBatch } from "../../../lib/api";

const SAMPLE_HEADLINES = `Sensex surges 800 points as IT stocks rally on strong earnings
RBI keeps repo rate unchanged, markets cheer policy stability
Markets tumble as inflation fears grip investors
Rupee hits all-time low against dollar, RBI intervenes
Nifty consolidates near record highs in range-bound session`;

const SENTIMENT_STYLES = {
  positive: { icon: TrendingUp, color: "text-growth-dark", bg: "bg-growth-light" },
  negative: { icon: TrendingDown, color: "text-loss", bg: "bg-loss-light" },
  neutral: { icon: Minus, color: "text-navy-400", bg: "bg-navy-50" },
};

export default function SentimentTool() {
  const [text, setText] = useState(SAMPLE_HEADLINES);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleAnalyze() {
    const headlines = text.split("\n").map((h) => h.trim()).filter(Boolean);
    if (headlines.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const res = await predictSentimentBatch(headlines);
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const OverallIcon = result ? SENTIMENT_STYLES[result.overall_sentiment]?.icon || Minus : null;

  return (
    <div>
      <p className="text-navy-400 mb-6">
        Paste one or more news headlines (one per line) to gauge market sentiment — built on VADER with a
        finance-specific vocabulary boost (rally, crash, surge, plunge, etc.) calibrated for financial language.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
        <div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            className="w-full rounded-xl2 border border-navy-100 p-4 text-sm outline-none focus:ring-2 focus:ring-gold/50 font-sans resize-none"
            placeholder="One headline per line..."
          />
          <button
            onClick={handleAnalyze}
            disabled={loading}
            className="mt-3 px-5 py-2.5 rounded-lg bg-gold text-navy-900 font-semibold text-sm hover:bg-gold-dark transition-colors disabled:opacity-60 flex items-center gap-2"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            Analyze Sentiment
          </button>

          {error && (
            <div className="flex items-start gap-2 mt-3 text-sm text-loss">
              <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="mt-5 flex flex-col gap-2">
              {result.results.map((r, idx) => {
                const style = SENTIMENT_STYLES[r.sentiment] || SENTIMENT_STYLES.neutral;
                const Icon = style.icon;
                return (
                  <div key={idx} className={`flex items-start gap-3 p-3 rounded-lg ${style.bg}`}>
                    <Icon size={16} className={`mt-0.5 flex-shrink-0 ${style.color}`} />
                    <div className="flex-1">
                      <p className="text-sm text-navy-900">{text.split("\n").filter(Boolean)[idx]}</p>
                      <p className={`text-xs font-medium ${style.color} mt-0.5 capitalize`}>
                        {r.sentiment} ({r.compound_score > 0 ? "+" : ""}{r.compound_score})
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {result && (
          <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-6 h-fit">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Overall Mood</h3>
            <div className="flex items-center gap-3">
              <span className={`flex items-center justify-center w-12 h-12 rounded-full ${SENTIMENT_STYLES[result.overall_sentiment]?.bg}`}>
                <OverallIcon size={22} className={SENTIMENT_STYLES[result.overall_sentiment]?.color} />
              </span>
              <div>
                <p className="font-display text-xl font-semibold text-navy-900 capitalize">{result.overall_sentiment}</p>
                <p className="text-xs text-navy-400">Avg score: {result.overall_score}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
