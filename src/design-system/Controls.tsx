import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Check, Minus, ChevronDown, X } from "lucide-react";
import s from "./controls.module.css";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "text";
  loading?: boolean;
};
export function Button({ variant = "primary", loading, children, disabled, className = "", ...props }: ButtonProps) {
  return <button type="button" {...props} className={`${s.button} ${s[variant]} ${className}`} disabled={disabled || loading} aria-busy={loading || undefined}>{loading && <span className={s.spinner} aria-hidden="true" />}{children}</button>;
}

export function IconButton({ label, children, ...props }: ButtonProps & { label: string }) {
  return <Button variant="secondary" {...props} className={s.iconButton} aria-label={label}>{children}</Button>;
}

type FieldInfo = {
  label: string;
  hint?: string;
  error?: string;
  valid?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
};
type FieldAttrs = { id: string; "aria-describedby"?: string; "aria-invalid"?: true };
function Field({ label, hint, error, valid, leading, trailing, children }: FieldInfo & { children: (props: FieldAttrs) => ReactNode }) {
  const id = useId();
  return <div className={s.field}>
    <label htmlFor={id}>{label}</label>
    <div className={s.fieldBox} data-state={error ? "error" : valid ? "valid" : undefined}>
      {leading && <span aria-hidden="true">{leading}</span>}
      {children({ id, "aria-describedby": error || hint ? id + "-help" : undefined, "aria-invalid": error ? true : undefined })}
      {(trailing || valid) && <span aria-hidden="true">{trailing || <Check size={18} />}</span>}
    </div>
    {(error || hint) && <small id={id + "-help"} className={error ? s.error : undefined}>{error || hint}</small>}
  </div>;
}
export function Input({ label, hint, error, valid, leading, trailing, ...props }: FieldInfo & Omit<InputHTMLAttributes<HTMLInputElement>, "id">) {
  return <Field {...{ label, hint, error, valid, leading, trailing }}>{attrs => <input {...props} {...attrs} />}</Field>;
}
export function Textarea({ label, hint, error, valid, leading, trailing, ...props }: FieldInfo & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id">) {
  return <Field {...{ label, hint, error, valid, leading, trailing }}>{attrs => <textarea rows={3} {...props} {...attrs} />}</Field>;
}
export function Select({ label, hint, error, valid, leading, trailing, children, ...props }: FieldInfo & Omit<SelectHTMLAttributes<HTMLSelectElement>, "id">) {
  return <Field {...{ label, hint, error, valid, leading }} trailing={trailing || <ChevronDown size={18} />}>{attrs => <select {...props} {...attrs}>{children}</select>}</Field>;
}

type ChoiceProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: string };
type ChoiceDetails = { description?: string; icon?: ReactNode; price?: string };
function Choice({ kind, label, indeterminate, description, icon, price, ...props }: ChoiceProps & ChoiceDetails & {
  kind: "checkbox" | "radio" | "switch"; indeterminate?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = Boolean(indeterminate); }, [indeterminate]);
  return <label className={s.choice} data-kind={kind}>
    <input ref={ref} type={kind === "radio" ? "radio" : "checkbox"} role={kind === "switch" ? "switch" : undefined} {...props} />
    <span className={s.mark} aria-hidden="true">{kind === "checkbox" && (indeterminate ? <Minus size={16}/> : <Check size={16}/>)}</span>
    {icon && <span aria-hidden="true">{icon}</span>}
    <span className={s.choiceCopy}>{label}{description && <small>{description}</small>}</span>
    {price && <strong>{price}</strong>}
  </label>;
}
export const Checkbox = (props: ChoiceProps & { indeterminate?: boolean }) => <Choice kind="checkbox" {...props} />;
export const Radio = (props: ChoiceProps) => <Choice kind="radio" {...props} />;
export const Switch = (props: ChoiceProps) => <Choice kind="switch" {...props} />;

export function SegmentedControl({ label, options, value, onChange }: {
  label: string; options: string[]; value: string; onChange: (option: string) => void;
}) {
  const name = useId();
  return <div role="group" aria-label={label} className={s.segmented}>{options.map(option => <label key={option}>
    <input type="radio" name={name} checked={value === option} onChange={() => onChange(option)} /><span>{option}</span>
  </label>)}</div>;
}

export function PromoCodeInput({ value, onChange, onApply, error, valid }: {
  value: string; onChange: (code: string) => void; onApply: () => void; error?: string; valid?: boolean;
}) {
  return <div className={s.promoInput}><Input label="Промокод" value={value} onChange={e => onChange(e.target.value)} error={error} valid={valid} />
    <Button variant="secondary" onClick={onApply} disabled={!value.trim()}>Применить</Button></div>;
}

export function CategoryTab({ selected, children, ...props }: ButtonProps & { selected: boolean }) {
  return <Button variant="secondary" aria-pressed={selected} {...props} className={s.category}>{children}</Button>;
}
export function ProductOption(props: ChoiceProps & ChoiceDetails) {
  return <div className={s.option}><Choice kind="radio" {...props} /></div>;
}
export function ProductBadge({ children }: { children: ReactNode }) {
  return <span className={s.badge}>{children}</span>;
}
export function SectionHeading({ children, id }: { children: ReactNode; id?: string }) {
  return <h2 id={id} className={s.heading}>{children}</h2>;
}

// The native top layer handles inert background, keyboard focus and Escape.
function Overlay({ title, children, onClose, sheet }: { title: string; children: ReactNode; onClose: () => void; sheet?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current!;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  return <dialog ref={ref} className={sheet ? s.sheet : s.modal} data-glass="overlay" aria-labelledby={titleId} onCancel={onClose}>
    <header><h2 id={titleId}>{title}</h2><IconButton label="Закрыть окно" onClick={onClose}><X size={20} /></IconButton></header>{children}</dialog>;
}
type OverlayProps = Omit<Parameters<typeof Overlay>[0], "sheet">;
export const Modal = (props: OverlayProps) => <Overlay {...props} />;
export const BottomSheet = (props: OverlayProps) => <Overlay {...props} sheet />;

export function Toast({ message, error = false }: { message: string; error?: boolean }) {
  return <div role={error ? "alert" : "status"} className={message ? s.toast : undefined} data-error={error}>{message}</div>;
}
export function Skeleton({ label = "Загрузка" }: { label?: string }) {
  return <div role="status" aria-label={label} aria-busy="true" className={s.skeleton}><span /><span /></div>;
}
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return <div className={s.empty}><h3>{title}</h3>{children}</div>;
}
