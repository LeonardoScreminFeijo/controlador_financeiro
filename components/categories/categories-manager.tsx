'use client'

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import type { Category } from '@/domain/entities/category'

const PRESET_COLORS = ['#4CAF50','#2196F3','#9C27B0','#F44336','#FF9800','#E91E63','#00BCD4','#9E9E9E','#FF5722','#607D8B']
const PRESET_ICONS  = ['🛒','🚗','🏠','💊','🎮','👕','📚','💳','✈️','💰','🎵','🏋️','🐾','🎁','🔧']

export function CategoriesManager() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading]       = useState(true)
  const [showForm, setShowForm]     = useState(false)
  const [editTarget, setEditTarget] = useState<Category | null>(null)
  const [deleteId, setDeleteId]     = useState<string | null>(null)
  const [saving, setSaving]         = useState(false)
  const [error, setError]           = useState<string | null>(null)

  // form state
  const [name, setName]         = useState('')
  const [color, setColor]       = useState('#10B981')
  const [icon, setIcon]         = useState('💳')
  const [keywords, setKeywords] = useState('')

  async function loadCategories() {
    setLoading(true)
    try {
      const res = await fetch('/api/categories')
      if (res.ok) setCategories(await res.json())
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadCategories() }, [])

  function openCreate() {
    setEditTarget(null)
    setName(''); setColor('#10B981'); setIcon('💳'); setKeywords('')
    setError(null)
    setShowForm(true)
  }

  function openEdit(cat: Category) {
    setEditTarget(cat)
    setName(cat.name); setColor(cat.color); setIcon(cat.icon)
    setKeywords(cat.keywords.join(', '))
    setError(null)
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditTarget(null)
    setError(null)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) { setError('Informe o nome da categoria'); return }
    setSaving(true)
    setError(null)
    try {
      const payload = {
        name:     name.trim(),
        color,
        icon,
        keywords: keywords.split(',').map(k => k.trim().toLowerCase()).filter(Boolean),
      }
      const url    = editTarget ? `/api/categories/${editTarget.id}` : '/api/categories'
      const method = editTarget ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? 'Erro ao salvar')
      }
      closeForm()
      loadCategories()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    setSaving(true)
    try {
      await fetch(`/api/categories/${id}`, { method: 'DELETE' })
      setDeleteId(null)
      loadCategories()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="flex justify-end mb-6">
        <button
          onClick={openCreate}
          className="h-9 px-4 bg-[#10B981] text-white text-sm font-medium rounded-lg hover:bg-[#059669] transition-colors"
        >
          + Nova categoria
        </button>
      </div>

      {/* Modal form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-xl border border-[#0F1117]/8 w-full max-w-md mx-4 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-[#0F1117]">
                {editTarget ? 'Editar categoria' : 'Nova categoria'}
              </h2>
              <button onClick={closeForm} className="p-1 text-[#0F1117]/30 hover:text-[#0F1117] transition-colors">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="flex gap-3">
                {/* Ícone */}
                <div className="flex-shrink-0">
                  <label className="block text-xs font-medium text-[#0F1117]/60 mb-1">Ícone</label>
                  <div
                    className="w-10 h-10 rounded-lg border border-[#0F1117]/12 flex items-center justify-center text-xl cursor-pointer"
                    style={{ backgroundColor: color + '18' }}
                  >
                    {icon}
                  </div>
                </div>
                {/* Nome */}
                <div className="flex-1">
                  <label className="block text-xs font-medium text-[#0F1117]/60 mb-1">Nome</label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Ex: Alimentação"
                    maxLength={50}
                    className="w-full h-10 px-3 border border-[#0F1117]/12 rounded-lg text-sm focus:outline-none focus:border-[#10B981] transition-colors"
                  />
                </div>
              </div>

              {/* Ícones preset */}
              <div>
                <label className="block text-xs font-medium text-[#0F1117]/60 mb-2">Ícone</label>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_ICONS.map(i => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setIcon(i)}
                      className={`w-8 h-8 rounded-lg text-lg flex items-center justify-center transition-colors ${icon === i ? 'bg-[#10B981]/15 border-2 border-[#10B981]' : 'border border-[#0F1117]/8 hover:bg-[#0F1117]/4'}`}
                    >
                      {i}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cores preset */}
              <div>
                <label className="block text-xs font-medium text-[#0F1117]/60 mb-2">Cor</label>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_COLORS.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-7 h-7 rounded-full transition-transform ${color === c ? 'scale-125 ring-2 ring-offset-1 ring-[#0F1117]/30' : 'hover:scale-110'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              {/* Keywords */}
              <div>
                <label className="block text-xs font-medium text-[#0F1117]/60 mb-1">
                  Palavras-chave <span className="text-[#0F1117]/30">(separadas por vírgula)</span>
                </label>
                <input
                  type="text"
                  value={keywords}
                  onChange={e => setKeywords(e.target.value)}
                  placeholder="mercado, supermercado, ifood..."
                  className="w-full h-10 px-3 border border-[#0F1117]/12 rounded-lg text-sm focus:outline-none focus:border-[#10B981] transition-colors"
                />
              </div>

              {error && (
                <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>
              )}

              <div className="flex gap-2 pt-1">
                <button type="button" onClick={closeForm} className="flex-1 h-10 border border-[#0F1117]/12 rounded-lg text-sm text-[#0F1117]/60 hover:bg-[#0F1117]/4 transition-colors">
                  Cancelar
                </button>
                <button type="submit" disabled={saving} className="flex-1 h-10 bg-[#10B981] rounded-lg text-sm text-white font-medium hover:bg-[#059669] transition-colors disabled:opacity-50">
                  {saving ? 'Salvando...' : editTarget ? 'Salvar' : 'Criar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm delete */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-xl border border-[#0F1117]/8 w-full max-w-sm mx-4 p-6 shadow-xl">
            <h2 className="text-base font-semibold text-[#0F1117] mb-2">Excluir categoria?</h2>
            <p className="text-sm text-[#0F1117]/50 mb-6">As transações vinculadas ficarão sem categoria.</p>
            <div className="flex gap-2">
              <button onClick={() => setDeleteId(null)} className="flex-1 h-10 border border-[#0F1117]/12 rounded-lg text-sm text-[#0F1117]/60 hover:bg-[#0F1117]/4 transition-colors">Cancelar</button>
              <button onClick={() => handleDelete(deleteId)} disabled={saving} className="flex-1 h-10 bg-red-500 rounded-lg text-sm text-white font-medium hover:bg-red-600 transition-colors disabled:opacity-50">
                {saving ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grid de categorias */}
      {loading ? (
        <p className="text-sm text-[#0F1117]/30 text-center py-16">Carregando...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map(cat => (
            <div key={cat.id} className="border border-[#0F1117]/8 rounded-xl p-4 flex items-start gap-3 group">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center text-xl flex-shrink-0"
                style={{ backgroundColor: cat.color + '18' }}
              >
                {cat.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-[#0F1117] text-sm" style={{ color: cat.color }}>{cat.name}</p>
                {cat.keywords.length > 0 ? (
                  <p className="text-xs text-[#0F1117]/35 mt-0.5 truncate">
                    {cat.keywords.slice(0, 5).join(', ')}{cat.keywords.length > 5 ? '...' : ''}
                  </p>
                ) : (
                  <p className="text-xs text-[#0F1117]/20 mt-0.5">Sem palavras-chave</p>
                )}
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => openEdit(cat)} className="p-1.5 rounded-md text-[#0F1117]/30 hover:text-[#0F1117] hover:bg-[#0F1117]/6 transition-colors text-xs">✏️</button>
                <button onClick={() => setDeleteId(cat.id)} className="p-1.5 rounded-md text-[#0F1117]/30 hover:text-red-500 hover:bg-red-50 transition-colors text-xs">🗑️</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
