import { DashboardClient } from '@/components/dashboard/dashboard-client'

export default function DashboardPage() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#0F1117] tracking-tight">Dashboard</h1>
        <p className="text-sm text-[#0F1117]/40 mt-1">Visão geral do mês</p>
      </div>

      <DashboardClient />
    </div>
  )
}
