import { TransactionsTable } from '@/components/transactions/transactions-table'

export default function TransacoesPage() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#0F1117] tracking-tight">Transações</h1>
        <p className="text-sm text-[#0F1117]/40 mt-1">Histórico completo de gastos</p>
      </div>

      <TransactionsTable />
    </div>
  )
}
