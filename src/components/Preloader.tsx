import { useCallback, useEffect, useRef, useState } from "react";
import { IEEEOpening3D } from "./IEEEOpening3D";

export function Preloader({ onDone }: { onDone: () => void }) {
  const [out, setOut] = useState(false);
  const enteredRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  const handleEnter = useCallback(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    setOut(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    exitTimerRef.current = window.setTimeout(onDone, reduce ? 120 : 900);
  }, [onDone]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const autoTimer = window.setTimeout(handleEnter, reduce ? 260 : 2500);

    return () => {
      document.body.style.overflow = prevOverflow;
      clearTimeout(autoTimer);
      if (exitTimerRef.current !== null) clearTimeout(exitTimerRef.current);
    };
  }, [handleEnter]);

  return (
    <IEEEOpening3D
      isPreloader
      autoEnter
      interactive
      autoOrbit
      isOut={out}
      onEnter={handleEnter}
    />
  );
}
