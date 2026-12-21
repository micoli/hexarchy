export type ResourceIconKind = 'ore' | 'crystal' | 'tier' | 'population' | 'time'

const SHAPES: Record<ResourceIconKind, string> = {
  ore: 'M3 17 7 8l5-3 6 3 3 9-5 3H8z',
  crystal: 'M12 2 19 9l-7 13L5 9z M5 9h14 M12 2l-3 7 3 13 3-13z',
  tier: 'M5 18l7-6 7 6 M5 12l7-6 7 6',
  population: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7z',
  time: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
}

interface ResourceIconProps {
  kind: ResourceIconKind
  label: string
}

export const ResourceIcon = ({ kind, label }: ResourceIconProps) => (
  <svg
    className="resource-icon"
    viewBox="0 0 24 24"
    width="18"
    height="18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    role="img"
    aria-label={label}
  >
    <title>{label}</title>
    <path d={SHAPES[kind]} />
  </svg>
)
