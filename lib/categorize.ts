import { GoogleGenerativeAI } from '@google/generative-ai'
import { logger } from '@/lib/shared/logger'

const CATEGORY_NAMES = [
  'Alimentação', 'Transporte', 'Moradia', 'Saúde',
  'Lazer', 'Vestuário', 'Educação', 'Outros',
] as const

export type CategoryName = typeof CATEGORY_NAMES[number]

export interface TransactionInput {
  description: string
  amount: number  // centavos
}

export interface CategorizedTransaction extends TransactionInput {
  suggestedCategory: CategoryName
}

function buildPrompt(items: string): string {
  return `Você é um assistente de controle financeiro brasileiro.
Categorize cada transação abaixo em uma das categorias disponíveis.

Categorias: ${CATEGORY_NAMES.join(', ')}

Regras:
- Mercado, supermercado, açougue, padaria, delivery, ifood, rappi, restaurante, lanchonete → Alimentação
- Uber, 99, gasolina, combustível, posto, estacionamento, metrô, ônibus, passagem, táxi → Transporte
- Aluguel, condomínio, água, luz, energia, internet, gás, iptu, casa → Moradia
- Farmácia, remédio, médico, consulta, exame, hospital, dentista, plano de saúde, drogaria → Saúde
- Cinema, streaming, netflix, spotify, amazon prime, viagem, bar, lazer, jogo, disney → Lazer
- Roupa, calçado, shopping, moda, zara, renner, hering, vestuário → Vestuário
- Curso, livro, escola, faculdade, alura, udemy, material escolar → Educação
- Qualquer outra coisa → Outros

Transações:
${items}

Retorne SOMENTE um array JSON com o mesmo número de objetos, na mesma ordem:
[{"category":"Alimentação"},{"category":"Transporte"}]`
}

export async function categorizeBatch(transactions: TransactionInput[]): Promise<CategorizedTransaction[]> {
  if (transactions.length === 0) return []

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    logger.warn('GEMINI_API_KEY ausente — categorizando como Outros')
    return transactions.map(t => ({ ...t, suggestedCategory: 'Outros' as CategoryName }))
  }

  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })

  const items = transactions.map((t, i) => `${i + 1}. ${t.description}`).join('\n')

  try {
    const result = await model.generateContent(buildPrompt(items))
    const text   = result.response.text().trim()

    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (!jsonMatch) throw new Error('Resposta do Gemini não contém array JSON')

    const parsed = JSON.parse(jsonMatch[0]) as Array<{ category: string }>
    if (!Array.isArray(parsed) || parsed.length !== transactions.length) {
      throw new Error(`Esperado ${transactions.length} itens, recebido ${parsed.length}`)
    }

    return transactions.map((t, i) => ({
      ...t,
      suggestedCategory: (CATEGORY_NAMES as readonly string[]).includes(parsed[i]?.category)
        ? (parsed[i].category as CategoryName)
        : 'Outros',
    }))
  } catch (err) {
    logger.error('Falha na categorização Gemini', { error: String(err), count: transactions.length })
    return transactions.map(t => ({ ...t, suggestedCategory: 'Outros' as CategoryName }))
  }
}
