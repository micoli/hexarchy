interface ChoiceGroupProps<T extends string | number> {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  disabled: boolean
  onPick(value: T): void
}

export const ChoiceGroup = <T extends string | number>({ label, options, value, disabled, onPick }: ChoiceGroupProps<T>) => (
  <div className="stat">
    <span className="label">{label}</span>
    <fieldset className="row" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          className={option.value === value ? 'chip active' : 'chip'}
          disabled={disabled}
          aria-pressed={option.value === value}
          onClick={() => onPick(option.value)}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  </div>
)
