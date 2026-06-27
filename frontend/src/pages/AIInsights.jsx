// src/pages/AIInsights.jsx
import { useState } from "react";
import { TrendingUp, MessageSquareText, Sparkles as SparklesIcon, PieChart as PieChartIcon, Wallet, Gauge } from "lucide-react";
import PortfolioOptimizerTool from "../components/ai/tools/PortfolioOptimizerTool";
import ForecastingTool from "../components/ai/tools/ForecastingTool";
import SentimentTool from "../components/ai/tools/SentimentTool";
import RecommendationTool from "../components/ai/tools/RecommendationTool";
import CreditScoreTool from "../components/ai/tools/CreditScoreTool";
import ExpensePredictionTool from "../components/ai/tools/ExpensePredictionTool";

const TOOLS = [
  { id: "portfolio", label: "Portfolio Optimizer", icon: PieChartIcon, component: PortfolioOptimizerTool },
  { id: "forecast", label: "Price Forecasting", icon: TrendingUp, component: ForecastingTool },
  { id: "sentiment", label: "Market Sentiment", icon: MessageSquareText, component: SentimentTool },
  { id: "recommend", label: "Fund Recommendations", icon: SparklesIcon, component: RecommendationTool },
  { id: "credit", label: "Credit Score Predictor", icon: Gauge, component: CreditScoreTool },
  { id: "expense", label: "Expense Forecaster", icon: Wallet, component: ExpensePredictionTool },
];

export default function AIInsights() {
  const [activeTool, setActiveTool] = useState(TOOLS[0].id);
  const ActiveComponent = TOOLS.find((t) => t.id === activeTool)?.component;

  return (
    <div className="animate-tickIn">
      <header className="mb-6">
        <p className="text-gold font-mono text-sm tracking-wide uppercase mb-2">6 standalone models</p>
        <h1 className="font-display text-3xl text-navy-900 font-semibold">AI Insights</h1>
        <p className="text-navy-400 mt-1.5 max-w-2xl">
          Beyond the calculators — try the machine learning models powering FinIQ directly: portfolio optimization,
          price forecasting, sentiment analysis, fund recommendations, credit scoring, and expense prediction.
        </p>
      </header>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-1 -mx-1 px-1">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              onClick={() => setActiveTool(tool.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors flex-shrink-0 ${
                isActive ? "bg-navy-900 text-white" : "bg-white text-navy-600 border border-navy-100 hover:bg-navy-50"
              }`}
            >
              <Icon size={15} className={isActive ? "text-gold" : "text-navy-400"} />
              {tool.label}
            </button>
          );
        })}
      </div>

      <div className="bg-canvas">{ActiveComponent && <ActiveComponent />}</div>
    </div>
  );
}
