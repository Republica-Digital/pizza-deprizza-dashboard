export function Pagination({ page, pageCount, onChange, label, total }) {
  if (pageCount <= 1) return null

  return (
    <nav className="dashboard-pagination" aria-label={label}>
      <button type="button" disabled={page === 0} onClick={() => onChange(page - 1)}>Anterior</button>
      <span aria-live="polite">{page + 1} de {pageCount}{total != null ? ` · ${total} registros` : ''}</span>
      <button type="button" disabled={page + 1 >= pageCount} onClick={() => onChange(page + 1)}>Siguiente</button>
    </nav>
  )
}
