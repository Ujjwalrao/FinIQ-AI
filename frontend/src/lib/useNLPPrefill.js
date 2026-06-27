// src/lib/useNLPPrefill.js
import { useLocation } from "react-router-dom";

/**
 * Calculators call this once to pick up values the NLP search bar extracted
 * (e.g. "EMI for 30 lakh at 8.5% for 20 years" -> { amounts: [3000000], rate: 8.5, years: 20 }).
 * Returns null if the calculator was opened normally (no NLP context).
 */
export function useNLPPrefill() {
  const location = useLocation();
  return location.state?.nlpSlots || null;
}

/**
 * Convenience: pulls the single most likely "principal" amount out of the
 * amounts_detected array — heuristically the largest one, since rate/years
 * are usually much smaller numbers and get caught separately by the NLP
 * service's percent/year regexes already.
 */
export function pickPrincipalFromSlots(slots) {
  if (!slots?.amounts_detected?.length) return null;
  return Math.max(...slots.amounts_detected);
}
