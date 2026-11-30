export function BrandLogo({ className = '', compact = false }) {
  return (
    <img
      src={compact ? '/favicon.ico?v=deprizza' : '/brand/pizza-deprizza-logo.png'}
      alt="Pizza Deprizza"
      width={compact ? 48 : 201}
      height={compact ? 48 : 60}
      className={`brand-logo ${className}`}
      draggable={false}
    />
  )
}

