import { useEffect, useId, useRef, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import s from "./controls.module.css";

export function Dropdown({ label, children, icon, open, onOpen, align = "start" }: {
  label: string; align?: "start" | "end"; children: ReactNode; icon?: ReactNode; open: boolean; onOpen: (value: boolean) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) onOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, onOpen]);
  return <div ref={ref} className={s.disclosure} data-align={align} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) onOpen(false); }}
    onKeyDown={e => { if (e.key === "Escape" && open) { onOpen(false); ref.current?.querySelector("button")?.focus(); } }}>
    <button type="button" aria-label={label} aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => onOpen(!open)}>
      {icon || <>{label}<ChevronDown size={15}/></>}
    </button>
    {open && <div id={id} className={s.popover} data-glass="overlay" onClick={e => { if ((e.target as Element).closest("a")) onOpen(false); }}>{children}</div>}
  </div>;
}
