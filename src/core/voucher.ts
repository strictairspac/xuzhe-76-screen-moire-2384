import type { Finding, Snapshot, Voucher, VoucherRow } from './types'

// 外发版号的适用范围定为「本批」：每次签发（每张外发单）一套随机别名，
// 只在签发它的那张单上有效。印台拿到早晚两班两张单时，号段各自独立，
// 从「编号范围」一栏即可看出两张单的号不能直接对照；跨班追查同一对网版
// 由版房凭本地留存的「别名 ↔ 版对」对照表代查，外协无法从版号推出哪些
// 版跨班复用。收单机格式同时支持「两批通用」，本流程不签发该范围。
export const voucherScope: Voucher['scope'] = '本批'

const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

function randomCode(length: number) {
  let code = ''
  for (const value of crypto.getRandomValues(new Uint8Array(length))) code += alphabet[value % alphabet.length]
  return code
}

// 条纹间距以签发时快照里的毫米数为准；旧快照只有「4.523 mm」文本，兼容解析。
export function pitchOf(finding: Finding): number | undefined {
  if (typeof finding.pitch === 'number' && Number.isFinite(finding.pitch)) return finding.pitch
  const match = /^(\d+(?:\.\d+)?) mm$/.exec(finding.value)
  return match ? Number(match[1]) : undefined
}

// 签发时为单上每对网版生成一个本批内唯一的外发版号，纹距冻结到三位小数，
// 一起存入签发记录；之后无论中断恢复后重取还是再导出，都与第一次发出的那份一致。
export function issueVoucher(run: Snapshot | undefined): Voucher {
  const batch = randomCode(4)
  const used = new Set<string>()
  const rows: VoucherRow[] = []
  for (const finding of run?.result.findings ?? []) {
    const pitch = pitchOf(finding)
    if (pitch === undefined) continue
    let alias = ''
    do { alias = batch + '-' + randomCode(6) } while (used.has(alias))
    used.add(alias)
    rows.push({ alias, itemId: finding.id, pitch: pitch.toFixed(3) })
  }
  return { scope: voucherScope, rows }
}

// 收单机只读带表头的三栏：外发版号、条纹间距、编号范围。版对原名、刻号和
// 内部签注留在版房，不进入导出文本。600 对约十几 KB，一次拼完交付下载，
// 从点导出到文件到手远低于 500 ms。
export function voucherCsv(voucher: Voucher): string {
  let text = '\uFEFF外发版号,条纹间距,编号范围'
  for (const row of voucher.rows) text += '\r\n' + row.alias + ',' + row.pitch + ',' + voucher.scope
  return text + '\r\n'
}
