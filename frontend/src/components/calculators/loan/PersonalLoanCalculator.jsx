// src/components/calculators/loan/PersonalLoanCalculator.jsx
import GenericLoanCalculator from "./GenericLoanCalculator";

export default function PersonalLoanCalculator() {
  return (
    <GenericLoanCalculator
      title="Personal Loan Calculator"
      description="Personal loans carry higher rates than secured loans — check the real cost before you borrow."
      defaultPrincipal={300000}
      principalRange={[10000, 4000000, 5000]}
      defaultRate={13}
      rateRange={[9, 28]}
      defaultTenureYears={3}
      tenureRange={[1, 7]}
      loanType="personal loan"
    />
  );
}
