import { describe, expect, it } from 'vitest'
import { suggestTxs } from './suggest'
import type { Tx, TxType } from './types'

let n = 0
const tx = (type: TxType, date: string, description: string, account_id: string, points: number, cost = 0, group: string | null = null): Tx => ({
  id: String(++n), account_id, category_id: 'c1', type, date, description, points, cost,
  transfer_group_id: group, created_at: `${date}T00:00:${String(n).padStart(2, '0')}Z`,
})

const txs = [
  tx('entrada', '2025-01-10', 'Pagamento da fatura do cartao BB', 'liv', 300),
  tx('entrada', '2025-02-10', 'Pagamento da fatura do cartao BB', 'liv', 450),
  tx('entrada', '2025-03-01', 'Clube Smiles', 'smi', 1000, 39.9),
  tx('transf_saida', '2025-04-01', 'Transferência Livelo', 'liv', 10000, 60, 'g1'),
  tx('transf_entrada', '2025-04-01', 'Transferência Livelo', 'smi', 10000, 75, 'g1'),
  tx('bonus', '2025-04-01', 'Bônus: Transferência Livelo', 'smi', 8000, 0, 'g1'),
]

describe('suggestTxs', () => {
  it('acha por parte da descrição e usa o registro mais recente, sem repetir', () => {
    const r = suggestTxs('Pagamento da fatura', txs, ['liv', 'smi'])
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ mode: 'entrada', account: 'liv', points: 450, category: 'c1', description: 'Pagamento da fatura do cartao BB' })
  })
  it('ignora acentos, aceita palavras soltas e exige ao menos 2 letras', () => {
    expect(suggestTxs('cartão bb', txs, ['liv'])).toHaveLength(1)
    expect(suggestTxs('p', txs, ['liv'])).toHaveLength(0)
  })
  it('monta a transferência completa uma única vez', () => {
    const r = suggestTxs('transferencia', txs, ['liv', 'smi'])
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ mode: 'transferencia', account: 'liv', toAccount: 'smi', points: 10000, pointsIn: 0, bonus: 8000, cost: 15 })
  })
  it('não sugere contas arquivadas', () => {
    expect(suggestTxs('clube', txs, ['liv'])).toHaveLength(0)
  })
})
