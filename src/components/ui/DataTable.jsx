import { motion } from 'framer-motion'
import { useState } from 'react'
import { Pagination } from './Pagination'

export function DataTable({ columns = [], data = [], emptyMessage = 'Sin datos disponibles', pageSize = 8 }) {
  const [page, setPage] = useState(0)
  if (!data?.length) {
    return (
      <div className="glass-card rounded-2xl py-10 text-center">
        <p className="text-white/45 text-sm">{emptyMessage}</p>
      </div>
    )
  }

  const pageCount = Math.ceil(data.length / pageSize)
  const visiblePage = Math.min(page, pageCount - 1)
  const firstRow = visiblePage * pageSize
  return (
    <div className="glass-card rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/10 bg-white/5">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-3 py-2.5 text-sm font-bold text-white/75 ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.slice(firstRow, firstRow + pageSize).map((row, idx) => (
              <motion.tr
                key={firstRow + idx}
                data-insight-anchor={`table-row-${[row.id,row.plaza,row.objetivo,row.metrica,row.competidor,row.nombre_campana,row[columns[0]?.key]].filter(value=>typeof value==='string').join('|').slice(0,160)}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
                className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3 text-white/85 ${
                      col.align === 'right' ? 'text-right font-mono' : ''
                    } ${col.bold ? 'font-semibold' : ''}`}
                  >
                    {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '-')}
                  </td>
                ))}
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={visiblePage} pageCount={pageCount} onChange={setPage} label="Páginas de la tabla" total={data.length} />
    </div>
  )
}
