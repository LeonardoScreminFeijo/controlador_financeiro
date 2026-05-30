import { createClient } from '@/lib/supabase/server'
import { SupabaseCategoryRepository } from '@/infrastructure/repositories/supabase-category.repository'
import { PdfImporter } from '@/components/importar/pdf-importer'

export default async function ImportarPage() {
  const supabase   = await createClient()
  const catRepo    = new SupabaseCategoryRepository(supabase)
  const categories = await catRepo.findAll()

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#0F1117] tracking-tight">Importar PDF</h1>
        <p className="text-sm text-[#0F1117]/40 mt-1">Upload de extratos bancários — os gastos são extraídos e categorizados automaticamente</p>
      </div>

      <div className="max-w-4xl">
        <PdfImporter categories={categories} />
      </div>
    </div>
  )
}
