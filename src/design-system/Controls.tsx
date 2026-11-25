import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { X } from "lucide-react";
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

type FieldInfo = { label: string; hint?: string; error?: string };
function Field({ label, hint, error, children }: FieldInfo & { children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode }) {
  const id = useId();
  return <div className={s.field}><label htmlFor={id}>{label}</label>{children({ id, "aria-describedby": error || hint ? id + "-help" : undefined, "aria-invalid": error ? true : undefined })}
    {(error || hint) && <small id={id + "-help"} className={error ? s.error : undefined}>{error || hint}</small>}</div>;
}

export function Input({ label, hint, error, ...props }: FieldInfo & Omit<InputHTMLAttributes<HTMLInputElement>, "id">) {
  return <Field {...{ label, hint, error }}>{attrs => <input {...props} {...attrs} />}</Field>;
}
export function Textarea({ label, hint, error, ...props }: FieldInfo & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id">) {
  return <Field {...{ label, hint, error }}>{attrs => <textarea rows={3} {...props} {...attrs} />}</Field>;
}
export function Select({ label, hint, error, children, ...props }: FieldInfo & Omit<SelectHTMLAttributes<HTMLSelectElement>, "id">) {
  return <Field {...{ label, hint, error }}>{attrs => <select {...props} {...attrs}>{children}</select>}</Field>;
}

type ChoiceProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: string };
function Choice({ type, label, ...props }: ChoiceProps & { type: "radio" | "checkbox" }) {
  return <label className={s.choice}><input type={type} {...props} /><span>{label}</span></label>;
}
export const Checkbox = (props: ChoiceProps) => <Choice type="checkbox" {...props} />;
export const Radio = (props: ChoiceProps) => <Choice type="radio" {...props} />;

export function CategoryTab({ selected, children, ...props }: ButtonProps & { selected: boolean }) {
  return <Button variant="secondary" aria-pressed={selected} {...props} className={s.category}>{children}</Button>;
}
export function ProductOption(props: ChoiceProps) {
  return <div className={s.option}><Radio {...props} /></div>;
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
  return <dialog ref={ref} className={sheet ? s.sheet : s.modal} aria-labelledby={titleId} onCancel={onClose}>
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
