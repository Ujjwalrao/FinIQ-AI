// src/App.jsx
import { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Topbar from "./components/layout/Topbar";
import Sidebar from "./components/layout/Sidebar";
import Home from "./pages/Home";
import AIInsights from "./pages/AIInsights";

// Section A
import EMICalculator from "./components/calculators/basic/EMICalculator";
import SIPCalculator from "./components/calculators/basic/SIPCalculator";
import LumpsumCalculator from "./components/calculators/basic/LumpsumCalculator";
import FDRDCalculator from "./components/calculators/basic/FDRDCalculator";
import CompoundInterestCalculator from "./components/calculators/basic/CompoundInterestCalculator";
import SimpleInterestCalculator from "./components/calculators/basic/SimpleInterestCalculator";

// Section B
import HomeLoanCalculator from "./components/calculators/loan/HomeLoanCalculator";
import CarLoanCalculator from "./components/calculators/loan/CarLoanCalculator";
import PersonalLoanCalculator from "./components/calculators/loan/PersonalLoanCalculator";
import LoanEligibilityCalculator from "./components/calculators/loan/LoanEligibilityCalculator";
import PrepaymentCalculator from "./components/calculators/loan/PrepaymentCalculator";

// Section C
import PPFCalculator from "./components/calculators/investment/PPFCalculator";
import NPSCalculator from "./components/calculators/investment/NPSCalculator";
import RetirementCalculator from "./components/calculators/investment/RetirementCalculator";
import GoalInvestmentCalculator from "./components/calculators/investment/GoalInvestmentCalculator";
import CAGRCalculator from "./components/calculators/investment/CAGRCalculator";

// Section D
import IncomeTaxCalculator from "./components/calculators/tax/IncomeTaxCalculator";
import HRACalculator from "./components/calculators/tax/HRACalculator";
import CapitalGainsCalculator from "./components/calculators/tax/CapitalGainsCalculator";

// Section E
import InflationCalculator from "./components/calculators/other/InflationCalculator";
import NetWorthCalculator from "./components/calculators/other/NetWorthCalculator";
import CurrencyConverter from "./components/calculators/other/CurrencyConverter";
import BreakEvenCalculator from "./components/calculators/other/BreakEvenCalculator";

function App() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Topbar onMenuToggle={() => setIsMobileMenuOpen((v) => !v)} isMenuOpen={isMobileMenuOpen} />
        <div className="flex flex-1">
          {/* Desktop sidebar */}
          <aside className="hidden lg:block w-64 flex-shrink-0 border-r border-navy-50 bg-white sticky top-16 h-[calc(100vh-4rem)]">
            <Sidebar />
          </aside>

          {/* Mobile sidebar overlay */}
          {isMobileMenuOpen && (
            <div className="lg:hidden fixed inset-0 z-20 top-16">
              <div className="absolute inset-0 bg-navy-900/40" onClick={() => setIsMobileMenuOpen(false)} />
              <aside className="absolute left-0 top-0 w-72 h-full bg-white shadow-cardHover overflow-y-auto">
                <Sidebar onNavigate={() => setIsMobileMenuOpen(false)} />
              </aside>
            </div>
          )}

          <main className="flex-1 px-4 md:px-8 py-8 max-w-6xl w-full mx-auto">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/ai-insights" element={<AIInsights />} />

              {/* Section A: Basic */}
              <Route path="/calculator/emi" element={<EMICalculator />} />
              <Route path="/calculator/sip" element={<SIPCalculator />} />
              <Route path="/calculator/lumpsum" element={<LumpsumCalculator />} />
              <Route path="/calculator/fd-rd" element={<FDRDCalculator />} />
              <Route path="/calculator/compound-interest" element={<CompoundInterestCalculator />} />
              <Route path="/calculator/simple-interest" element={<SimpleInterestCalculator />} />

              {/* Section B: Loan */}
              <Route path="/calculator/home-loan" element={<HomeLoanCalculator />} />
              <Route path="/calculator/car-loan" element={<CarLoanCalculator />} />
              <Route path="/calculator/personal-loan" element={<PersonalLoanCalculator />} />
              <Route path="/calculator/loan-eligibility" element={<LoanEligibilityCalculator />} />
              <Route path="/calculator/prepayment" element={<PrepaymentCalculator />} />

              {/* Section C: Investment & Retirement */}
              <Route path="/calculator/ppf" element={<PPFCalculator />} />
              <Route path="/calculator/nps" element={<NPSCalculator />} />
              <Route path="/calculator/retirement" element={<RetirementCalculator />} />
              <Route path="/calculator/goal-investment" element={<GoalInvestmentCalculator />} />
              <Route path="/calculator/cagr" element={<CAGRCalculator />} />

              {/* Section D: Tax */}
              <Route path="/calculator/income-tax" element={<IncomeTaxCalculator />} />
              <Route path="/calculator/hra" element={<HRACalculator />} />
              <Route path="/calculator/capital-gains" element={<CapitalGainsCalculator />} />

              {/* Section E: Other */}
              <Route path="/calculator/inflation" element={<InflationCalculator />} />
              <Route path="/calculator/net-worth" element={<NetWorthCalculator />} />
              <Route path="/calculator/currency-converter" element={<CurrencyConverter />} />
              <Route path="/calculator/break-even" element={<BreakEvenCalculator />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;
