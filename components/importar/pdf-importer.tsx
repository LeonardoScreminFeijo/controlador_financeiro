'use client'

import { useState, useRef, useCallback } from 'react'
import { Upload, FileText, CheckCircle, AlertCircle, X, ArrowRight } from 'lucide-react'
import { formatBRL } from '@/domain/entities/transaction'
import type { Category } from '@/domain/entities/category'

// ---------------------------------------------------------------------------
// Tipos

interface PreviewTransaction {
  hash:              string
  date:              string
  description:       string
  amount:            number
  suggestedCategory: string
  categoryId:        string | null
}

interface ParseResponse {
  filename:     string
  bank:         string
  period:       string | null
  transactions: PreviewTransaction[]
}

interface ConfirmResult {
  saved:      number
  duplicates: number
  importId:   string
}

// Cada linha editável pelo usuário antes de confirmar
interface EditableRow extends PreviewTransaction {
  selectedCategoryId: string | null
}

type Step =
  | { name: 'upload' }
  | { name: 'parsing'; filename: string }
  | { name: 'preview'; data: ParseResponse; rows: EditableRow[] }
  | { name: 'saving' }
  | { name: 'done'; result: ConfirmResult; bank: string }
  | { name: 'error'; message: string }

// ---------------------------------------------------------------------------
// Utilitários

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

function isValidPeriod(period: string | null): period is string {
  return !!period && /^\d{4}-\d{2}$/.test(period)
}

function formatPeriod(period: string): string {
  const [y, m] = period.split('-')
  const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
  return `${months[parseInt(m) - 1]} ${y}`
}

// ---------------------------------------------------------------------------
// Sub-componentes

function Dropzone({ onFile }: { onFile: (f: File) => void }) {
  const inputRef   = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDrag(false)
    const file = e.dataTransfer.files[0]
    if (file?.type === 'application/pdf') onFile(file)
  }, [onFile])

  return (
    <div
      className={`
        relative border-2 border-dashed rounded-xl transition-colors cursor-pointer
        ${drag ? 'border-[#0F1117]/40 bg-[#0F1117]/[0.02]' : 'border-[#0F1117]/15 hover:border-[#0F1117]/30'}
      `}
      onDragOver={e => { e.preventDefault(); setDrag(true) }}
      onDragLeave={() => setDrag(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf"
        className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f) }}
      />
      <div className="flex flex-col items-center gap-4 py-20 px-8 select-none">
        <div className="w-12 h-12 rounded-lg border border-[#0F1117]/10 flex items-center justify-center">
          <Upload size={20} className="text-[#0F1117]/30" />
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-[#0F1117]/60">Arraste o PDF aqui ou clique para selecionar</p>
          <p className="text-xs text-[#0F1117]/30 mt-1">Nubank, Itaú, Bradesco, Inter, BB, Santander, Mercado Pago · máx. 10 MB</p>
        </div>
      </div>
    </div>
  )
}

function ParsingState({ filename }: { filename: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-20">
      <div className="w-8 h-8 border-2 border-[#0F1117]/20 border-t-[#0F1117]/60 rounded-full animate-spin" />
      <div className="text-center">
        <p className="text-sm font-medium text-[#0F1117]/70">Analisando extrato</p>
        <p className="text-xs text-[#0F1117]/30 mt-1 font-mono">{filename}</p>
      </div>
    </div>
  )
}

function SavingState() {
  return (
    <div className="flex flex-col items-center gap-4 py-20">
      <div className="w-8 h-8 border-2 border-[#0F1117]/20 border-t-[#0F1117]/60 rounded-full animate-spin" />
      <p className="text-sm font-medium text-[#0F1117]/70">Salvando transações…</p>
    </div>
  )
}

function DoneState({ result, bank, onReset }: { result: ConfirmResult; bank: string; onReset: () => void }) {
  return (
    <div className="flex flex-col items-center gap-6 py-16">
      <div className="w-12 h-12 rounded-full bg-[#0F1117]/[0.04] flex items-center justify-center">
        <CheckCircle size={24} className="text-[#0F1117]/60" />
      </div>
      <div className="text-center">
        <p className="text-xl font-bold text-[#0F1117] tracking-tight">
          {result.saved} {result.saved === 1 ? 'transação importada' : 'transações importadas'}
        </p>
        <p className="text-sm text-[#0F1117]/40 mt-1">
          {bank}
          {result.duplicates > 0 && ` · ${result.duplicates} duplicata${result.duplicates > 1 ? 's' : ''} ignorada${result.duplicates > 1 ? 's' : ''}`}
        </p>
      </div>
      <div className="flex gap-3">
        <a
          href="/transacoes"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#0F1117] border border-[#0F1117]/15 rounded-lg px-4 py-2 hover:bg-[#0F1117]/[0.03] transition-colors"
        >
          Ver transações <ArrowRight size={14} />
        </a>
        <button
          onClick={onReset}
          className="text-sm text-[#0F1117]/40 hover:text-[#0F1117]/70 transition-colors px-4 py-2"
        >
          Importar outro
        </button>
      </div>
    </div>
  )
}

function ErrorState({ message, onReset }: { message: string; onReset: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16">
      <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center">
        <AlertCircle size={24} className="text-red-400" />
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-[#0F1117]/70">Falha na importação</p>
        <p className="text-xs text-[#0F1117]/40 mt-1 max-w-xs">{message}</p>
      </div>
      <button
        onClick={onReset}
        className="text-sm font-medium text-[#0F1117] border border-[#0F1117]/15 rounded-lg px-4 py-2 hover:bg-[#0F1117]/[0.03] transition-colors"
      >
        Tentar novamente
      </button>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Preview table

function PreviewTable({
  data,
  rows,
  categories,
  onRowChange,
  onConfirm,
  onCancel,
}: {
  data:         ParseResponse
  rows:         EditableRow[]
  categories:   Category[]
  onRowChange:  (hash: string, categoryId: string | null) => void
  onConfirm:    () => void
  onCancel:     () => void
}) {
  const total = rows.reduce((acc, r) => acc + r.amount, 0)

  return (
    <div className="flex flex-col gap-6">
      {/* Cabeçalho do extrato */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <FileText size={16} className="text-[#0F1117]/30" />
            <span className="text-sm font-medium text-[#0F1117]">{data.bank}</span>
            {isValidPeriod(data.period) && (
              <span className="text-xs text-[#0F1117]/40 bg-[#0F1117]/[0.04] px-2 py-0.5 rounded-full">
                {formatPeriod(data.period)}
              </span>
            )}
          </div>
          <p className="text-xs text-[#0F1117]/30 mt-0.5 font-mono">{data.filename}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-[#0F1117]/30">Total do extrato</p>
          <p className="text-sm font-bold text-[#0F1117]">{formatBRL(total)}</p>
        </div>
      </div>

      {/* Tabela */}
      {rows.length === 0 ? (
        <div className="border border-[#0F1117]/08 rounded-xl py-16 text-center">
          <p className="text-sm text-[#0F1117]/30">Nenhuma transação encontrada neste extrato.</p>
          <p className="text-xs text-[#0F1117]/20 mt-1">O banco pode não ser suportado ou o formato é diferente.</p>
        </div>
      ) : (
        <div className="border border-[#0F1117]/08 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#0F1117]/08 bg-[#0F1117]/[0.02]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-[#0F1117]/40 w-24">Data</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[#0F1117]/40">Descrição</th>
                  <th className="text-right py-3 px-4 text-xs font-medium text-[#0F1117]/40 w-28">Valor</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[#0F1117]/40 w-40">Categoria</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr
                    key={row.hash}
                    className={`border-b border-[#0F1117]/[0.04] last:border-0 ${idx % 2 === 0 ? '' : 'bg-[#0F1117]/[0.01]'}`}
                  >
                    <td className="py-3 px-4 text-[#0F1117]/40 font-mono text-xs tabular-nums">
                      {formatDate(row.date)}
                    </td>
                    <td className="py-3 px-4 text-[#0F1117]/80 max-w-xs truncate">
                      {row.description}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#0F1117]">
                      {formatBRL(row.amount)}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={row.selectedCategoryId ?? ''}
                        onChange={e => onRowChange(row.hash, e.target.value || null)}
                        className="w-full text-xs text-[#0F1117]/70 bg-transparent border border-[#0F1117]/10 rounded-md px-2 py-1.5 focus:outline-none focus:border-[#0F1117]/30 transition-colors"
                      >
                        <option value="">— sem categoria</option>
                        {categories.map(cat => (
                          <option key={cat.id} value={cat.id}>
                            {cat.icon} {cat.name}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Ações */}
      <div className="flex items-center justify-between">
        <button
          onClick={onCancel}
          className="flex items-center gap-1.5 text-sm text-[#0F1117]/40 hover:text-[#0F1117]/70 transition-colors"
        >
          <X size={14} /> Cancelar
        </button>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#0F1117]/30">
            {rows.length} {rows.length === 1 ? 'transação' : 'transações'}
          </span>
          <button
            onClick={onConfirm}
            disabled={rows.length === 0}
            className="text-sm font-medium text-white bg-[#0F1117] rounded-lg px-5 py-2 hover:bg-[#0F1117]/80 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            Confirmar importação
          </button>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Componente principal

export function PdfImporter({ categories }: { categories: Category[] }) {
  const [step, setStep] = useState<Step>({ name: 'upload' })

  async function handleFile(file: File) {
    setStep({ name: 'parsing', filename: file.name })

    const form = new FormData()
    form.append('file', file)

    const res = await fetch('/api/import-pdf', { method: 'POST', body: form })
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      setStep({ name: 'error', message: body.error ?? 'Erro ao processar o PDF' })
      return
    }

    const data: ParseResponse = await res.json()
    const rows: EditableRow[] = data.transactions.map(t => ({
      ...t,
      selectedCategoryId: t.categoryId,
    }))

    setStep({ name: 'preview', data, rows })
  }

  function handleRowChange(hash: string, categoryId: string | null) {
    if (step.name !== 'preview') return
    const rows = step.rows.map(r => r.hash === hash ? { ...r, selectedCategoryId: categoryId } : r)
    setStep({ ...step, rows })
  }

  async function handleConfirm() {
    if (step.name !== 'preview') return
    setStep({ name: 'saving' })

    const { data, rows } = step
    const body = {
      filename:     data.filename,
      bank:         data.bank,
      period:       data.period,
      transactions: rows.map(r => ({
        date:        r.date,
        description: r.description,
        amount:      r.amount,
        categoryId:  r.selectedCategoryId,
      })),
    }

    const res = await fetch('/api/import-pdf', {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(body),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      setStep({ name: 'error', message: err.error ?? 'Erro ao salvar transações' })
      return
    }

    const result: ConfirmResult = await res.json()
    setStep({ name: 'done', result, bank: data.bank })
  }

  function reset() {
    setStep({ name: 'upload' })
  }

  switch (step.name) {
    case 'upload':  return <Dropzone onFile={handleFile} />
    case 'parsing': return <ParsingState filename={step.filename} />
    case 'saving':  return <SavingState />
    case 'done':    return <DoneState result={step.result} bank={step.bank} onReset={reset} />
    case 'error':   return <ErrorState message={step.message} onReset={reset} />
    case 'preview':
      return (
        <PreviewTable
          data={step.data}
          rows={step.rows}
          categories={categories}
          onRowChange={handleRowChange}
          onConfirm={handleConfirm}
          onCancel={reset}
        />
      )
  }
}
