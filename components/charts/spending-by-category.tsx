'use client'

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { formatBRL } from '@/domain/entities/transaction'

interface DataItem {
  name: string
  total: number
  color: string
  icon: string
}

interface Props {
  data: DataItem[]
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: DataItem }> }) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  return (
    <div className="bg-white border border-[#0F1117]/8 rounded-xl px-3 py-2 shadow-lg">
      <p className="text-xs text-[#0F1117]/50 mb-0.5">{item.icon} {item.name}</p>
      <p className="text-sm font-semibold text-[#0F1117]">{formatBRL(item.total)}</p>
    </div>
  )
}

function CustomLegend({ payload }: { payload?: Array<{ value: string; color: string }> }) {
  if (!payload) return null
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 justify-center mt-2">
      {payload.map((entry, i) => (
        <li key={i} className="flex items-center gap-1.5 text-xs text-[#0F1117]/60">
          <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: entry.color }} />
          {entry.value}
        </li>
      ))}
    </ul>
  )
}

export function SpendingByCategory({ data }: Props) {
  if (!data.length) {
    return (
      <div className="h-64 flex items-center justify-center">
        <p className="text-sm text-[#0F1117]/25">Sem dados para o período</p>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={data}
          dataKey="total"
          nameKey="name"
          cx="50%"
          cy="45%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={2}
          strokeWidth={0}
        >
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend content={<CustomLegend />} />
      </PieChart>
    </ResponsiveContainer>
  )
}
