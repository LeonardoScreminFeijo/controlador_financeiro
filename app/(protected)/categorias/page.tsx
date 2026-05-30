import { CategoriesManager } from '@/components/categories/categories-manager'

export default function CategoriasPage() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#0F1117] tracking-tight">Categorias</h1>
        <p className="text-sm text-[#0F1117]/40 mt-1">Gerenciar categorias e palavras-chave</p>
      </div>

      <CategoriesManager />
    </div>
  )
}
