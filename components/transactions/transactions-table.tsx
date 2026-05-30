'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import { formatBRL } from '@/domain/entities/transaction'
import type { Transaction } from '@/domain/entities/transaction'
import type { Category } from '@/domain/entities/category'
import { TransactionForm } from './transaction-form'

interface PaginatedResult {
  data: Transaction[]
  total: number
  page: number
  limit: number
  totalPages: number
}

const SOURCE_LABELS: Record<string, string> = {
  manual:     'Manual',
  whatsapp:   'WhatsApp',
  pdf_upload: 'PDF',
}

export function TransactionsTable() {
  const [result, setResult]           = useState<PaginatedResult | null>(null)
  const [categories, setCategories]   = useState<Category[]>([])
  const [page, setPage]               = useState(1)
  const [month, setMonth]             = useState(new Date().toISOString().slice(0, 7))
  const [categoryId, setCategoryId]   = useState('')
  const [loading, setLoading]         = useState(true)
  const [showForm, setShowForm]       = useState(false)
  const [editTarget, setEditTarget]   = useState<Transaction | null>(null)
  const [deleteId, setDeleteId]       = useState<string | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const categoryMap = Object.fromEntries(categories.map(c => [c.id, c]))

  const fetchTransactions = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20', month })
      if (categoryId) params.set('categoryId', categoryId)
      const res = await fetch(`/api/transactions?${params}`)
      if (res.ok) setResult(await res.json())
    } finally {
      setLoading(false)
    }
  }, [page, month, categoryId])

  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(setCategories)
  }, [])

  useEffect(() => {
    fetchTransactions()
  }, [fetchTransactions])

  async function handleDelete(id: string) {
    setDeleteLoading(true)
    try {
      const res = await fetch(`/api/transactions/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setDeleteId(null)
        fetchTransactions()
      }
    } finally {
      setDeleteLoading(false)
    }
  }

  function openEdit(tx: Transaction) {
    setEditTarget(tx)
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditTarget(null)
  }

  return (
    <div>
      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <input
          type="month"
          value={month}
          onChange={e => { setMonth(e.target.value); setPage(1) }}
          className="h-9 px-3 border border-[#0F1117]/12 rounded-lg text-sm focus:outline-none focus:border-[#10B981] transition-colors"
        />
        <select
          value={categoryId}
          onChange={e => { setCategoryId(e.target.value); setPage(1) }}
          className="h-9 px-3 border border-[#0F1117]/12 rounded-lg text-sm focus:outline-none focus:border-[#10B981] transition-colors bg-white"
        >
          <option value="">Todas as categorias</option>
          {categories.map(c => (
            <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
          ))}
        </select>

        <div className="ml-auto">
          <button
            onClick={() => { setEditTarget(null); setShowForm(true) }}
            className="flex items-center gap-2 h-9 px-4 bg-[#10B981] text-white text-sm font-medium rounded-lg hover:bg-[#059669] transition-colors"
          >
            <Plus size={16} />
            Nova transação
          </button>
        </div>
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-xl border border-[#0F1117]/8 w-full max-w-md mx-4 p-6 shadow-xl">
            <h2 className="text-base font-semibold text-[#0F1117] mb-5">
              {editTarget ? 'Editar transação' : 'Nova transação'}
            </h2>
            <TransactionForm
              categories={categories}
              initial={editTarget ?? undefined}
              onSuccess={() => { closeForm(); fetchTransactions() }}
              onCancel={closeForm}
            />
          </div>
        </div>
      )}

      {/* Confirm delete */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-xl border border-[#0F1117]/8 w-full max-w-sm mx-4 p-6 shadow-xl">
            <h2 className="text-base font-semibold text-[#0F1117] mb-2">Excluir transação?</h2>
            <p className="text-sm text-[#0F1117]/50 mb-6">Esta ação não pode ser desfeita.</p>
            <div className="flex gap-2">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 h-10 border border-[#0F1117]/12 rounded-lg text-sm text-[#0F1117]/60 hover:bg-[#0F1117]/4 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDelete(deleteId)}
                disabled={deleteLoading}
                className="flex-1 h-10 bg-red-500 rounded-lg text-sm text-white font-medium hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                {deleteLoading ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tabela */}
      <div className="border border-[#0F1117]/8 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-16 text-center text-sm text-[#0F1117]/30">Carregando...</div>
        ) : !result || result.data.length === 0 ? (
          <div className="p-16 text-center">
            <p className="text-sm text-[#0F1117]/30">Nenhuma transação encontrada</p>
            <p className="text-xs text-[#0F1117]/20 mt-1">Adicione sua primeira transação clicando no botão acima</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#0F1117]/8 bg-[#FAFAF9]">
                <th className="text-left px-4 py-3 text-xs font-medium text-[#0F1117]/40 uppercase tracking-wide">Data</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-[#0F1117]/40 uppercase tracking-wide">Descrição</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-[#0F1117]/40 uppercase tracking-wide">Categoria</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-[#0F1117]/40 uppercase tracking-wide">Origem</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-[#0F1117]/40 uppercase tracking-wide">Valor</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {result.data.map((tx, i) => {
                const cat = tx.categoryId ? categoryMap[tx.categoryId] : null
                return (
                  <tr
                    key={tx.id}
                    className={`border-b border-[#0F1117]/5 last:border-0 hover:bg-[#0F1117]/2 transition-colors ${i % 2 === 0 ? '' : 'bg-[#FAFAF9]/50'}`}
                  >
                    <td className="px-4 py-3 text-[#0F1117]/50 tabular-nums">
                      {new Date(tx.date + 'T00:00:00').toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-4 py-3 text-[#0F1117] font-medium max-w-[220px] truncate">
                      {tx.description}
                    </td>
                    <td className="px-4 py-3">
                      {cat ? (
                        <span className="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full border" style={{ borderColor: cat.color + '40', color: cat.color, backgroundColor: cat.color + '12' }}>
                          {cat.icon} {cat.name}
                        </span>
                      ) : (
                        <span className="text-[#0F1117]/25 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#0F1117]/40 text-xs">
                      {SOURCE_LABELS[tx.source] ?? tx.source}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#0F1117]">
                      {formatBRL(tx.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(tx)}
                          className="p-1.5 rounded-md text-[#0F1117]/30 hover:text-[#0F1117] hover:bg-[#0F1117]/6 transition-colors"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => setDeleteId(tx.id)}
                          className="p-1.5 rounded-md text-[#0F1117]/30 hover:text-red-500 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Paginação */}
      {result && result.totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <span className="text-xs text-[#0F1117]/40">
            {result.total} transações · página {result.page} de {result.totalPages}
          </span>
          <div className="flex gap-1">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 rounded-lg border border-[#0F1117]/8 text-[#0F1117]/40 hover:text-[#0F1117] disabled:opacity-30 transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => setPage(p => Math.min(result.totalPages, p + 1))}
              disabled={page === result.totalPages}
              className="p-2 rounded-lg border border-[#0F1117]/8 text-[#0F1117]/40 hover:text-[#0F1117] disabled:opacity-30 transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
