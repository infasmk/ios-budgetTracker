import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { formatPaise, type FormatPaiseOptions } from '../../lib/currency';

export function AnimatedMoney({
  paise,
  formatOptions,
  className,
}: {
  paise: number;
  formatOptions?: FormatPaiseOptions;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  const [displayPaise, setDisplayPaise] = useState<number>(paise);
  const currentRef = useRef<number>(paise);

  useEffect(() => {
    if (reducedMotion) {
      currentRef.current = paise;
      return;
    }

    const startVal = currentRef.current;
    const endVal = paise;
    if (startVal === endVal) {
      return;
    }

    const duration = 320;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(startVal + (endVal - startVal) * eased);
      currentRef.current = next;
      setDisplayPaise(next);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        currentRef.current = endVal;
        setDisplayPaise(endVal);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [paise, reducedMotion]);

  const renderedPaise = reducedMotion ? paise : displayPaise;

  return (
    <span className={className}>
      {formatPaise(renderedPaise, formatOptions)}
    </span>
  );
}
