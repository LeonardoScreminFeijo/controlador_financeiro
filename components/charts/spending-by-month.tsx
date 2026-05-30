'use client'

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { formatBRL } from '@/domain/entities/transaction'

interface DataItem {
  month: string  // "2026-05"
  total: number  // centavos
}

interface Props {
  data: DataItem[]
}

const MONTH_NAMES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']

function label(month: string) {
  const [, m] = month.split('-')
  return MONTH_NAMES[parseInt(m) - 1] ?? month
}

function CustomTooltip({ active, payload, label: lb }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-[#0F1117]/8 rounded-xl px-3 py-2 shadow-lg">
      <p className="text-xs text-[#0F1117]/50 mb-0.5">{lb}</p>
      <p className="text-sm font-semibold text-[#0F1117]">{formatBRL(payload[0].value)}</p>
    </div>
  )
}

export function SpendingByMonth({ data }: Props) {
  if (!data.length) {
    return (
      <div className="h-64 flex items-center justify-center">
        <p className="text-sm text-[#0F1117]/25">Sem dados para o ano</p>
      </div>
    )
  }

  const chartData = data.map(d => ({ ...d, label: label(d.month) }))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
        <defs>
          <linearGradient id="areaGreen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#10B981" stopOpacity={0.15} />
            <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#0F1117" strokeOpacity={0.05} vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: '#0F111770' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tickFormatter={v => `R$${(v / 100).toLocaleString('pt-BR', { notation: 'compact' })}`}
          tick={{ fontSize: 11, fill: '#0F111770' }}
          axisLine={false}
          tickLine={false}
          width={60}
        />
        <Tooltip content={<CustomTooltip />} />
        <Area
          type="monotone"
          dataKey="total"
          stroke="#10B981"
          strokeWidth={2}
          fill="url(#areaGreen)"
          dot={{ r: 3, fill: '#10B981', strokeWidth: 0 }}
          activeDot={{ r: 5, fill: '#10B981', strokeWidth: 0 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
