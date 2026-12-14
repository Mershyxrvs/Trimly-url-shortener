import {useState} from "react";

const useFetch = (cb, defaultOptions) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState(null);

  const fn = async (...args) => {
    setLoading(true);
    setError(null);
    try {
      // If defaultOptions is provided and no args are passed, use it.
      // If args are passed, they take precedence — avoids stale-closure bugs
      // where options captured at mount never update (e.g., dashboard clicks).
      const hasDefault = defaultOptions !== undefined;
      const callArgs = args.length > 0 ? args : hasDefault ? [defaultOptions] : [];
      const response = await cb(...callArgs);
      setData(response);
      setError(null);
    } catch (error) {
      setError(error);
    } finally {
      setLoading(false);
    }
  };

  return {data, loading, error, fn};
};

export default useFetch;
