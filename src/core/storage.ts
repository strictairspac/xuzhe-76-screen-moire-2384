import { meta } from './workspace'
import { issueVoucher } from './voucher'
import type { Snapshot, State } from './types'

export const storageKey = meta.slug + ':workspace:v1'

export function readState(): State | undefined {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (!data || !Array.isArray(data.items) || !Array.isArray(data.runs) || !Array.isArray(data.handoffs)) return
    if (!['operator', 'reviewer', 'reader'].includes(data.role)) return
    // 旧版签发记录没有外发版号：按演算快照补发并立即落库，之后重取、再导出都保持一致。
    let migrated = false
    for (const handoff of data.handoffs) {
      if (handoff && !handoff.voucher) {
        const run = data.runs.find((row: Snapshot) => row.id === handoff.runId)
        handoff.voucher = issueVoucher(run)
        migrated = true
      }
    }
    if (migrated) localStorage.setItem(storageKey, JSON.stringify(data))
    return data
  } catch {
    return undefined
  }
}

export function writeState(state: State) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state))
    return ''
  } catch {
    return '浏览器无法保存本次更改，请释放存储空间后重试，或先导出交接凭证。'
  }
}
