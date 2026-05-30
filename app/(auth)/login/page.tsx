import { LoginForm } from '@/components/auth/login-form'

export default function LoginPage() {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Painel esquerdo — branding */}
      <div className="hidden lg:flex flex-col justify-between bg-[#0F1117] p-16">
        <div>
          <span className="text-white text-sm font-medium tracking-widest uppercase opacity-50">
            Controlador Financeiro
          </span>
        </div>

        <div>
          <h1 className="text-white text-5xl font-bold leading-tight tracking-tight">
            Seus gastos.
            <br />
            <span className="text-[#10B981]">Sob controle.</span>
          </h1>
          <p className="mt-6 text-white/40 text-base leading-relaxed max-w-xs">
            Registre pelo WhatsApp, importe extratos e visualize tudo em um só lugar.
          </p>
        </div>

        <div className="text-white/20 text-xs">
          Apenas para Leo e sua noiva.
        </div>
      </div>

      {/* Painel direito — formulário */}
      <div className="flex items-center justify-center bg-[#FAFAF9] px-8">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <span className="text-[#0F1117] text-sm font-medium tracking-widest uppercase opacity-40">
              Controlador Financeiro
            </span>
          </div>

          <h2 className="text-[#0F1117] text-3xl font-bold tracking-tight mb-2">
            Entrar
          </h2>
          <p className="text-[#0F1117]/40 text-sm mb-10">
            Use seu email e senha para acessar.
          </p>

          <LoginForm />
        </div>
      </div>
    </div>
  )
}
