'use client'

import { useState, useEffect } from 'react'
import { SpendingByCategory } from '@/components/charts/spending-by-category'
import { SpendingByMonth } from '@/components/charts/spending-by-month'
import { formatBRL } from '@/domain/entities/transaction'
import { TrendingDown, Calendar, Tag } from 'lucide-react'

interface CategoryData {
  categoryId: string | null
  total: number
  name: string
  color: string
  icon: string
}

interface DashboardData {
  month: string
  totalMonth: number
  byCategory: CategoryData[]
  byMonth: Array<{ month: string; total: number }>
}

const MONTH_NAMES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

function formatMonthLabel(ym: string) {
  const [year, month] = ym.split('-')
  return `${MONTH_NAMES[parseInt(month) - 1]} ${year}`
}

export function DashboardClient() {
  const [month, setMonth]   = useState(new Date().toISOString().slice(0, 7))
  const [data, setData]     = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/dashboard?month=${month}`)
      .then(r => r.ok ? r.json() : null)
      .then(setData)
      .finally(() => setLoading(false))
  }, [month])

  const topCategory = data?.byCategory?.sort((a, b) => b.total - a.total)[0]

  return (
    <div>
      {/* Seletor de mês */}
      <div className="flex items-center gap-3 mb-8">
        <input
          type="month"
          value={month}
          onChange={e => setMonth(e.target.value)}
          className="h-9 px-3 border border-[#0F1117]/12 rounded-lg text-sm focus:outline-none focus:border-[#10B981] transition-colors"
        />
        {!loading && data && (
          <span className="text-sm text-[#0F1117]/40">
            {formatMonthLabel(data.month)}
          </span>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[0,1,2].map(i => (
            <div key={i} className="border border-[#0F1117]/8 rounded-xl p-5 animate-pulse bg-[#0F1117]/2 h-24" />
          ))}
        </div>
      ) : (
        <>
          {/* Cards de resumo */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="border border-[#0F1117]/8 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg bg-[#10B981]/10 flex items-center justify-center">
                  <TrendingDown size={15} className="text-[#10B981]" />
                </div>
                <span className="text-xs font-medium text-[#0F1117]/40 uppercase tracking-wide">Total do mês</span>
              </div>
              <p className="text-2xl font-bold text-[#0F1117] tabular-nums">
                {formatBRL(data?.totalMonth ?? 0)}
              </p>
            </div>

            <div className="border border-[#0F1117]/8 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg bg-[#0F1117]/5 flex items-center justify-center">
                  <Calendar size={15} className="text-[#0F1117]/40" />
                </div>
                <span className="text-xs font-medium text-[#0F1117]/40 uppercase tracking-wide">Categorias</span>
              </div>
              <p className="text-2xl font-bold text-[#0F1117]">
                {data?.byCategory.length ?? 0}
              </p>
            </div>

            <div className="border border-[#0F1117]/8 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg bg-[#0F1117]/5 flex items-center justify-center">
                  <Tag size={15} className="text-[#0F1117]/40" />
                </div>
                <span className="text-xs font-medium text-[#0F1117]/40 uppercase tracking-wide">Maior gasto</span>
              </div>
              {topCategory ? (
                <div>
                  <p className="text-sm font-semibold text-[#0F1117]">{topCategory.icon} {topCategory.name}</p>
                  <p className="text-lg font-bold tabular-nums" style={{ color: topCategory.color }}>
                    {formatBRL(topCategory.total)}
                  </p>
                </div>
              ) : (
                <p className="text-2xl font-bold text-[#0F1117]/20">—</p>
              )}
            </div>
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-[#0F1117]/8 rounded-xl p-6">
              <h2 className="text-sm font-semibold text-[#0F1117] mb-4">Gastos por categoria</h2>
              <SpendingByCategory data={data?.byCategory ?? []} />
            </div>

            <div className="border border-[#0F1117]/8 rounded-xl p-6">
              <h2 className="text-sm font-semibold text-[#0F1117] mb-4">Evolução mensal</h2>
              <SpendingByMonth data={data?.byMonth ?? []} />
            </div>
          </div>

          {/* Ranking por categoria */}
          {data && data.byCategory.length > 0 && (
            <div className="border border-[#0F1117]/8 rounded-xl p-6 mt-6">
              <h2 className="text-sm font-semibold text-[#0F1117] mb-4">Detalhamento</h2>
              <div className="space-y-3">
                {[...data.byCategory].sort((a, b) => b.total - a.total).map(cat => {
                  const pct = data.totalMonth > 0 ? (cat.total / data.totalMonth) * 100 : 0
                  return (
                    <div key={cat.categoryId ?? 'none'}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm text-[#0F1117]">
                          {cat.icon} {cat.name}
                        </span>
                        <div className="text-right">
                          <span className="text-sm font-semibold text-[#0F1117] tabular-nums">{formatBRL(cat.total)}</span>
                          <span className="text-xs text-[#0F1117]/35 ml-2">{pct.toFixed(0)}%</span>
                        </div>
                      </div>
                      <div className="h-1.5 bg-[#0F1117]/6 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: cat.color }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
