// src/components/calculators/loan/CarLoanCalculator.jsx
import GenericLoanCalculator from "./GenericLoanCalculator";

export default function CarLoanCalculator() {
  return (
    <GenericLoanCalculator
      title="Car Loan Calculator"
      description="Estimate your car loan EMI and total interest before you walk into the showroom."
      defaultPrincipal={800000}
      principalRange={[50000, 5000000, 10000]}
      defaultRate={9.5}
      rateRange={[6, 18]}
      defaultTenureYears={5}
      tenureRange={[1, 8]}
      loanType="car loan"
    />
  );
}
