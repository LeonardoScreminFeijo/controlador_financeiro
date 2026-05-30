import { redirect } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { SidebarNav } from '@/components/layout/sidebar-nav'
import { signOut } from '@/app/actions/auth'

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const firstName = user.email?.split('@')[0] ?? 'Usuário'

  return (
    <div className="min-h-screen flex bg-[#FAFAF9]">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 flex flex-col border-r border-[#0F1117]/8 bg-white">
        {/* Logo */}
        <div className="px-5 py-6 border-b border-[#0F1117]/8">
          <span className="text-[#0F1117] text-sm font-bold tracking-tight">
            Controlador
          </span>
          <span className="text-[#10B981] text-sm font-bold tracking-tight">
            {' '}Financeiro
          </span>
        </div>

        {/* Nav */}
        <div className="flex-1 px-3 py-4">
          <SidebarNav />
        </div>

        {/* User + logout */}
        <div className="px-5 py-4 border-t border-[#0F1117]/8">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#0F1117] truncate capitalize">
                {firstName}
              </p>
              <p className="text-xs text-[#0F1117]/35 truncate">{user.email}</p>
            </div>
            <form action={signOut}>
              <button
                type="submit"
                title="Sair"
                className="ml-2 p-1.5 text-[#0F1117]/30 hover:text-[#0F1117] hover:bg-[#0F1117]/5 rounded-md transition-colors"
              >
                <LogOut size={14} />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <main className="flex-1 min-w-0 overflow-auto">
        {children}
      </main>
    </div>
  )
}
