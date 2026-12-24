import { useId, type ReactNode } from "react"

interface Props<T> {
  legend: string
  options: readonly { value: T; label: string; art?: ReactNode }[]
  value: T
  onChange(value: T): void
  className?: string
}

/** Opciones con dibujo. Son radios de verdad: las flechas del teclado funcionan solas. */
export function Choices<T extends string | null>({ legend, options, value, onChange, className = "" }: Props<T>) {
  const name = useId()
  return (
    <fieldset className="album-field">
      <legend>{legend}</legend>
      <div className={`album-choices ${className}`}>
        {options.map((option) => (
          <label key={option.value ?? "none"} className="album-choice">
            <input type="radio" name={name} checked={option.value === value} onChange={() => onChange(option.value)} />
            {option.art}
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
