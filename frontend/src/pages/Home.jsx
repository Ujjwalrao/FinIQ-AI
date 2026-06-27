// src/pages/Home.jsx
import { Link } from "react-router-dom";
import { SECTIONS } from "../data/calculatorRegistry";
import { ArrowRight, Sparkles } from "lucide-react";

export default function Home() {
  return (
    <div>
      <section className="mb-10">
        <p className="text-gold font-mono text-sm tracking-wide uppercase mb-3">20 calculators · 10 ML models</p>
        <h1 className="font-display text-4xl md:text-5xl font-semibold text-navy-900 leading-tight max-w-2xl">
          Run the numbers before <span className="text-steel">life runs them for you.</span>
        </h1>
        <p className="text-navy-400 mt-4 max-w-xl text-lg">
          EMI, SIP, tax, retirement, net worth — FinIQ turns every money decision into a clear,
          visual answer in seconds.
        </p>
      </section>

      <Link
        to="/ai-insights"
        className="block mb-8 bg-gradient-to-r from-navy-900 to-navy-700 rounded-xl2 p-6 text-white relative overflow-hidden group hover:shadow-cardHover transition-shadow"
      >
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <span className="flex items-center justify-center w-12 h-12 rounded-xl bg-gold/20 flex-shrink-0">
              <Sparkles size={22} className="text-gold" />
            </span>
            <div>
              <h2 className="font-display text-xl font-semibold mb-1">Try the AI Insights toolkit</h2>
              <p className="text-navy-100/70 text-sm max-w-md">
                Portfolio optimization, price forecasting, sentiment analysis, fund recommendations, credit scoring,
                and expense prediction — six ML models, ready to try.
              </p>
            </div>
          </div>
          <ArrowRight size={20} className="text-gold flex-shrink-0 group-hover:translate-x-1 transition-transform" />
        </div>
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {SECTIONS.map((section) => (
          <div key={section.id} className="bg-white rounded-xl2 border border-navy-50 shadow-card p-6">
            <h2 className="font-display text-lg font-semibold text-navy-900 mb-4">{section.label}</h2>
            <ul className="flex flex-col gap-1">
              {section.calculators.map((calc) => (
                <li key={calc.id}>
                  <Link
                    to={calc.path}
                    className="flex items-center justify-between py-2 px-2 -mx-2 rounded-lg text-sm text-navy-600 hover:bg-navy-50 hover:text-navy-900 transition-colors group"
                  >
                    <span>{calc.label}</span>
                    <ArrowRight size={14} className="text-navy-400 opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
