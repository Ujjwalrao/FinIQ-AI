// src/lib/useMLPrediction.js
import { useEffect, useRef, useState } from "react";

/**
 * Runs an async prediction function whenever `params` changes, debounced so
 * rapid slider drags don't spam the backend with a request per pixel.
 *
 * @param {Function} predictFn - async function(params) => result
 * @param {object} params - plain object of inputs; pass a new object each render
 * @param {number} delayMs - debounce delay
 * @param {boolean} enabled - skip the call entirely when false (e.g. backend known offline)
 */
export function useMLPrediction(predictFn, params, { delayMs = 500, enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const timeoutRef = useRef(null);
  const requestIdRef = useRef(0);

  const paramsKey = JSON.stringify(params);

  const runNow = () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    predictFn(params)
      .then((result) => {
        if (requestId === requestIdRef.current) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (requestId === requestIdRef.current) {
          setError(err.message || "Something went wrong");
          setLoading(false);
        }
      });
  };

  useEffect(() => {
    if (!enabled) return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(runNow, delayMs);
    return () => clearTimeout(timeoutRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey, enabled]);

  return { data, loading, error, retry: runNow };
}
