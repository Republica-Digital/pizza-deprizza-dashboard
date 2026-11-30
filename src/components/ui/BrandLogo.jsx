export function BrandLogo({ className = '' }) {
  return (
    <img
      src="/brand/pizza-deprizza-logo.png"
      alt="Pizza Deprizza"
      width={201}
      height={60}
      className={`brand-logo ${className}`}
      draggable={false}
    />
  )
}
