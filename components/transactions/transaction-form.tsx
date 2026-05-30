'use client'

import { useState } from 'react'
import type { Category } from '@/domain/entities/category'
import type { Transaction } from '@/domain/entities/transaction'
import { toCents } from '@/domain/entities/transaction'

interface Props {
  categories: Category[]
  initial?: Transaction
  onSuccess: () => void
  onCancel: () => void
}

export function TransactionForm({ categories, initial, onSuccess, onCancel }: Props) {
  const isEdit = !!initial

  const [amount, setAmount]           = useState(initial ? String(initial.amount / 100) : '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [categoryId, setCategoryId]   = useState(initial?.categoryId ?? '')
  const [date, setDate]               = useState(initial?.date ?? new Date().toISOString().slice(0, 10))
  const [loading, setLoading]         = useState(false)
  const [error, setError]             = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const amountNum = parseFloat(amount.replace(',', '.'))
    if (isNaN(amountNum) || amountNum <= 0) {
      setError('Informe um valor válido')
      return
    }

    setLoading(true)
    try {
      const payload = {
        amount:      toCents(amountNum),
        description: description.trim(),
        categoryId:  categoryId || null,
        date,
        source:      'manual' as const,
      }

      const url    = isEdit ? `/api/transactions/${initial!.id}` : '/api/transactions'
      const method = isEdit ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? 'Erro ao salvar transação')
      }

      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-[#0F1117]/60 mb-1">Valor (R$)</label>
          <input
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="0,00"
            required
            className="w-full h-10 px-3 border border-[#0F1117]/12 rounded-lg text-sm focus:outline-none focus:border-[#10B981] transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#0F1117]/60 mb-1">Data</label>
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            required
            className="w-full h-10 px-3 border border-[#0F1117]/12 rounded-lg text-sm focus:outline-none focus:border-[#10B981] transition-colors"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#0F1117]/60 mb-1">Descrição</label>
        <input
          type="text"
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Ex: Mercado, Uber, Aluguel..."
          required
          maxLength={255}
          className="w-full h-10 px-3 border border-[#0F1117]/12 rounded-lg text-sm focus:outline-none focus:border-[#10B981] transition-colors"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-[#0F1117]/60 mb-1">Categoria</label>
        <select
          value={categoryId}
          onChange={e => setCategoryId(e.target.value)}
          className="w-full h-10 px-3 border border-[#0F1117]/12 rounded-lg text-sm focus:outline-none focus:border-[#10B981] transition-colors bg-white"
        >
          <option value="">Sem categoria</option>
          {categories.map(c => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 h-10 border border-[#0F1117]/12 rounded-lg text-sm text-[#0F1117]/60 hover:bg-[#0F1117]/4 transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 h-10 bg-[#10B981] rounded-lg text-sm text-white font-medium hover:bg-[#059669] transition-colors disabled:opacity-50"
        >
          {loading ? 'Salvando...' : isEdit ? 'Salvar' : 'Adicionar'}
        </button>
      </div>
    </form>
  )
}
