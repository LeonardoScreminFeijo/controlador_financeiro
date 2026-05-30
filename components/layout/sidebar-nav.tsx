'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  ArrowLeftRight,
  Upload,
  Tag,
  BarChart2,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/dashboard',  label: 'Dashboard',   icon: LayoutDashboard },
  { href: '/transacoes', label: 'Transações',   icon: ArrowLeftRight  },
  { href: '/importar',   label: 'Importar PDF', icon: Upload           },
  { href: '/categorias', label: 'Categorias',   icon: Tag             },
  { href: '/relatorios', label: 'Relatórios',   icon: BarChart2       },
] as const

export function SidebarNav() {
  const pathname = usePathname()

  return (
    <nav className="flex flex-col gap-1">
      {navItems.map(({ href, label, icon: Icon }) => {
        const active = pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors',
              active
                ? 'bg-[#10B981]/10 text-[#10B981] font-medium'
                : 'text-[#0F1117]/50 hover:text-[#0F1117] hover:bg-[#0F1117]/5'
            )}
          >
            <Icon size={16} strokeWidth={active ? 2 : 1.5} />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
