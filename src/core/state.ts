import { fields, seedRecords } from '../domain/records'
import { controls } from '../domain/controls'
import { readState, storageKey, writeState } from './storage'
import { evaluate } from '../domain/analysis'
import { issueVoucher } from './voucher'
import { validateFields } from './validation'
import type { Item, Parameters, Role, Snapshot, State } from './types'

export function createWorkspace() {
  let current: State = readState() ?? { items: structuredClone(seedRecords), runs: [], handoffs: [], role: 'operator' }
  const observers = new Set<() => void>()

  // 先读站点存储里的最新状态再合并本次修改：早晚两班各开一页同时签注时，
  // 不再用本页过期的内存状态整体覆盖写入，避免把另一班刚签发的单冲掉。
  function commit(update: (latest: State) => State | string) {
    const next = update(readState() ?? current)
    if (typeof next === 'string') return next
    const error = writeState(next)
    if (!error) {
      current = next
      for (const refresh of observers) refresh()
    }
    return error
  }

  // 另一标签页写入后同步本页状态，两班各自都能看到对方签发的单。
  window.addEventListener('storage', event => {
    if (event.key !== null && event.key !== storageKey) return
    const latest = readState()
    if (!latest) return
    current = latest
    for (const refresh of observers) refresh()
  })

  return {
    state: () => current,
    subscribe(refresh: () => void) {
      observers.add(refresh)
      return () => { observers.delete(refresh) }
    },
    role: (role: Role) => commit(latest => ({ ...latest, role })),
    save(source: Item) {
      if (current.role !== 'operator') return '当前身份仅可查看原始记录。'
      const item = { ...source, name: source.name.trim(), group: source.group.trim(), values: { ...source.values } }
      if (!item.name || !item.group) return '请填写记录名称和分组。'
      const error = validateFields(fields, item.values)
      if (error) return error
      if (!item.id) return commit(latest => ({ ...latest, items: [...latest.items, { ...item, id: crypto.randomUUID() }] }))
      return commit(latest => ({ ...latest, items: latest.items.map(existing => existing.id === item.id ? item : existing) }))
    },
    remove(id: string) {
      if (current.role !== 'operator') return '当前身份仅可查看原始记录。'
      return commit(latest => ({ ...latest, items: latest.items.filter(item => item.id !== id) }))
    },
    run(parameters: Parameters, scenario: string, selected: string[]) {
      if (current.role === 'reader') return '访客仅可查看已有结论。'
      return commit(latest => {
        const items = latest.items.filter(item => selected.includes(item.id))
        if (!items.length) return '请至少选择一条记录。'
        const error = validateFields(controls, parameters)
        if (error) return error
        try {
          const run: Snapshot = {
            id: crypto.randomUUID(),
            at: new Date().toISOString(),
            scenario,
            parameters: { ...parameters },
            inputs: items.map(item => item.name + ' · ' + item.id),
            result: evaluate(items, parameters),
          }
          return { ...latest, runs: [run, ...latest.runs] }
        } catch {
          return '演算未完成，请检查当前输入和参数。'
        }
      })
    },
    sign(runId: string, note: string) {
      if (current.role !== 'reviewer') return '请切换到复核员后签发。'
      if (!note.trim()) return '请填写交接说明。'
      return commit(latest => {
        const run = latest.runs.find(row => row.id === runId)
        if (!run) return '这份演算记录已经不存在。'
        if (latest.handoffs.some(handoff => handoff.runId === runId)) return '这份记录已签发。'
        // 签发时生成外发版号并把纹距冻结到三位小数，随签发记录一起落库。
        const handoff = { runId, at: new Date().toISOString(), note: note.trim(), voucher: issueVoucher(run) }
        return { ...latest, handoffs: [handoff, ...latest.handoffs] }
      })
    },
  }
}

export const workspace = createWorkspace()
