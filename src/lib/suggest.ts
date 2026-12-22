import type { Tx, TxType } from './types'
import { normText } from './format'

/** Registro antigo que pode preencher o formulário de um novo (a data não é copiada). */
export interface Suggestion {
  key: string
  mode: 'entrada' | 'saida' | 'transferencia'
  type: TxType
  account: string
  toAccount: string
  description: string
  category: string
  points: number
  pointsIn: number
  bonus: number
  /** Custo da entrada ou, na transferência, o custo extra. */
  cost: number
}

const newest = (a: Tx, b: Tx) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)

function fromTx(tx: Tx, all: Tx[]): Suggestion | null {
  const base = { description: tx.description, category: tx.category_id ?? '', toAccount: '', pointsIn: 0, bonus: 0, cost: 0 }
  if (tx.transfer_group_id) {
    const group = all.filter((t) => t.transfer_group_id === tx.transfer_group_id)
    const out = group.find((t) => t.type === 'transf_saida')
    const into = group.find((t) => t.type === 'transf_entrada')
    if (!out || !into) return null
    return {
      ...base, key: '', mode: 'transferencia', type: 'transf_saida', description: out.description, category: out.category_id ?? '',
      account: out.account_id, toAccount: into.account_id, points: out.points,
      pointsIn: into.points === out.points ? 0 : into.points,
      bonus: group.find((t) => t.type === 'bonus')?.points ?? 0,
      cost: Math.max(0, Math.round((into.cost - out.cost) * 100) / 100),
    }
  }
  return {
    ...base, key: '', mode: tx.type === 'saida' ? 'saida' : 'entrada', type: tx.type,
    account: tx.account_id, points: tx.points, cost: tx.type === 'saida' ? 0 : tx.cost,
  }
}

/**
 * Busca registros cuja descrição contém todas as palavras digitadas. Mostra um por
 * descrição + conta(s) + tipo, sempre o mais recente.
 */
export function suggestTxs(query: string, txs: Tx[], accountIds: string[], limit = 4): Suggestion[] {
  const words = normText(query).split(/\s+/).filter(Boolean)
  if (words.join('').length < 2) return []
  const seen = new Set<string>()
  const out: Suggestion[] = []
  for (const tx of [...txs].sort(newest)) {
    const desc = normText(tx.description)
    if (!desc || !words.every((w) => desc.includes(w))) continue
    const s = fromTx(tx, txs)
    if (!s || !accountIds.includes(s.account) || (s.mode === 'transferencia' && !accountIds.includes(s.toAccount))) continue
    s.key = [normText(s.description), s.mode, s.account, s.toAccount].join('|')
    if (seen.has(s.key)) continue
    seen.add(s.key)
    out.push(s)
    if (out.length === limit) break
  }
  return out
}
