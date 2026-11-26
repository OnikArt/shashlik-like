import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import s from "./snow.module.css";

const preference = "winter-snow";
function subscribe(callback: () => void) {
  window.addEventListener(preference, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(preference, callback);
    window.removeEventListener("storage", callback);
  };
}
export function useSnowPreference() {
  const enabled = useSyncExternalStore(subscribe, () => localStorage.getItem(preference) !== "off");
  return [enabled, (next: boolean) => {
    localStorage.setItem(preference, next ? "on" : "off");
    window.dispatchEvent(new Event(preference));
  }] as const;
}

const particles = Array.from({ length: 26 }, (_, i) => ({
  left: ((i * 37 + 3) % 99) + "%",
  "--drift": (i % 2 ? -1 : 1) * (7 + i % 19) + "px",
  "--size": (2 + i % 4) + "px",
  animationDuration: (9 + i % 8) + "s",
  animationDelay: -(i * 3.73 % (9 + i % 8)) + "s",
} as CSSProperties));

function SnowLayer({ quiet }: { quiet?: boolean }) {
  const layer = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const change = () => setVisible(!document.hidden);
    change();
    document.addEventListener("visibilitychange", change);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(layer.current!);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", change);
    };
  }, []);
  return <div ref={layer} aria-hidden="true" className={s.snow} data-snow="" data-paused={!visible || !inView} data-quiet={quiet}>
    {particles.slice(0, quiet ? 10 : particles.length).map((style, i) => <i key={i} style={style} />)}
  </div>;
}
export function WinterSnow({ winter, quiet }: { winter: boolean; quiet?: boolean }) {
  const [enabled] = useSnowPreference();
  return winter && enabled ? <SnowLayer quiet={quiet} /> : null;
}
