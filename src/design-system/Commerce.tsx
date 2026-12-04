import { unitPriceLabel, type SaleProduct } from "./pricing";

export function PriceDisplay({ product, className }: { product: SaleProduct; className?: string }) {
  return <strong className={className}>{unitPriceLabel(product)}</strong>;
}

export function QuantityStepper({
  value,
  step,
  displayValue,
  className = "quantity",
  disabled,
  onChange,
}: {
  value: number;
  step: number;
  displayValue?: string;
  className?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className={className}>
      <button
        type="button"
        disabled={disabled || value <= step}
        onClick={() => onChange(Math.max(value - step, step))}
        aria-label="Уменьшить количество"
      >
        −
      </button>
      <span>{displayValue || value}</span>
      <button
        type="button"
        disabled={disabled || value >= step * 100}
        onClick={() => onChange(Math.min(value + step, step * 100))}
        aria-label="Увеличить количество"
      >
        +
      </button>
    </div>
  );
}
