import { useCallback, useEffect, useRef, useState } from 'react';

export function useToast(durationMs = 4200) {
  const [toast, setToast] = useState('');
  const timerRef = useRef(null);

  const showToast = useCallback(
    (msg) => {
      setToast(msg);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setToast('');
      }, durationMs);
    },
    [durationMs]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { toast, showToast };
}
