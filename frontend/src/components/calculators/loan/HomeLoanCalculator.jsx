// src/components/calculators/loan/HomeLoanCalculator.jsx
import GenericLoanCalculator from "./GenericLoanCalculator";

export default function HomeLoanCalculator() {
  return (
    <GenericLoanCalculator
      title="Home Loan EMI Calculator"
      description="Plan your home loan instalments and see the full interest cost over the loan tenure."
      defaultPrincipal={3500000}
      principalRange={[100000, 50000000, 50000]}
      defaultRate={8.5}
      rateRange={[6, 14]}
      defaultTenureYears={20}
      tenureRange={[1, 30]}
      loanType="home loan"
    />
  );
}
