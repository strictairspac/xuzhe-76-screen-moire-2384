import type { Handoff } from './types'
import { voucherCsv } from './voucher'
import { meta } from './workspace'

export function exportHandoff(handoff?: Handoff) {
  if (!handoff) return
  // 凭证只含外发版号、条纹间距、编号范围三栏；版对原名、刻号和内部签注留在版房。
  const text = voucherCsv(handoff.voucher)
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const anchor = Object.assign(document.createElement('a'), {
    href: url,
    download: meta.slug + '-' + handoff.runId.slice(0, 8) + '.csv',
  })
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
