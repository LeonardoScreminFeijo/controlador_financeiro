import { GoogleGenerativeAI } from '@google/generative-ai'
import { logger } from '@/lib/shared/logger'

const CATEGORY_NAMES = [
  'Alimentação', 'Transporte', 'Moradia', 'Saúde',
  'Lazer', 'Vestuário', 'Educação', 'Outros',
] as const

export interface WhatsAppTransaction {
  description: string
  amount: number   // centavos
  category: string
}

function buildPrompt(message: string): string {
  return `Você é um assistente de controle financeiro brasileiro.
Extraia todas as transações financeiras da mensagem abaixo e retorne um JSON válido.

Categorias disponíveis: ${CATEGORY_NAMES.join(', ')}

Regras:
- Extraia TODAS as transações mencionadas (pode haver mais de uma)
- Identifique o estabelecimento/descrição pelo contexto (ex: "Muffato" = supermercado = Alimentação, "Livrarias Curitiba" = Educação)
- Valores no formato brasileiro (vírgula como decimal)
- Se não conseguir identificar um valor claramente, ignore aquela transação
- Não inclua transferências entre contas próprias

Mensagem: "${message.replace(/"/g, "'")}"

Retorne SOMENTE o JSON, sem explicações:
[{"description":"nome do estabelecimento ou descrição","amount":0.00,"category":"nome da categoria"}]`
}

export async function extractTransactionsFromMessage(message: string): Promise<WhatsAppTransaction[]> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    logger.warn('GEMINI_API_KEY ausente — extração WhatsApp ignorada')
    return []
  }

  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })

  try {
    const result = await model.generateContent(buildPrompt(message))
    const text   = result.response.text().trim()

    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (!jsonMatch) throw new Error('Resposta não contém array JSON')

    const parsed = JSON.parse(jsonMatch[0]) as Array<{
      description: string
      amount: number
      category: string
    }>

    if (!Array.isArray(parsed)) throw new Error('Resposta não é array')

    return parsed
      .filter(t => t?.description && typeof t.amount === 'number' && t.amount > 0)
      .map(t => ({
        description: String(t.description).trim().slice(0, 255),
        amount: Math.round(t.amount * 100),
        category: (CATEGORY_NAMES as readonly string[]).includes(t.category)
          ? t.category
          : 'Outros',
      }))
  } catch (err) {
    logger.error('Falha na extração Gemini WhatsApp', { error: String(err) })
    return []
  }
}
