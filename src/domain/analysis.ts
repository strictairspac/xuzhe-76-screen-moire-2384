import type { Finding, Item, Parameters, PlotPath, Result } from '../core/types'

const radians = (degrees: number) => degrees * Math.PI / 180
const axis = (degrees: number) => ((degrees % 180) + 180) % 180
const millimeters = (number: number) => `${Number(number.toFixed(3))} mm`
type Vector = { x: number; y: number }

function frequency(lpi: number, lineAngle: number): Vector {
  const normal = radians(lineAngle + 90)
  return { x: lpi * Math.cos(normal) / 25.4, y: lpi * Math.sin(normal) / 25.4 }
}

function fringes(normal: Vector, period: number): Result['plot']['layout'] {
  const width = Math.min(96, Math.max(8, 8 * period))
  const height = width * .52
  const strength = Math.hypot(normal.x, normal.y)
  const x = normal.x / strength
  const y = -normal.y / strength
  const extent = (Math.abs(x * width) + Math.abs(y * height)) / 2
  const paths: PlotPath[] = []
  // Draw the constant-phase contours and clip each line to the sample card.
  const stride = Math.max(1, Math.ceil(2 * extent / period / 50))
  for (let step = -Math.floor(extent / period / stride); step <= Math.floor(extent / period / stride); step++) {
    const shift = period * step * stride
    const lineX = width / 2 + x * shift
    const lineY = height / 2 + y * shift
    const intersections: [number, number][] = []
    if (Math.abs(y) > 1e-10) {
      for (const edgeX of [0, width]) {
        const atY = lineY + (lineX - edgeX) * x / y
        if (atY >= 0 && atY <= height) intersections.push([edgeX, atY])
      }
    }
    if (Math.abs(x) > 1e-10) {
      for (const edgeY of [0, height]) {
        const atX = lineX + (lineY - edgeY) * y / x
        if (atX >= 0 && atX <= width) intersections.push([atX, edgeY])
      }
    }
    const [first, second] = intersections
    if (first && second) paths.push({ points: [first, second], tone: 'warn' })
  }
  return { width, height, paths }
}

export function evaluate(items: Item[], p: Parameters): Result {
  const rotation = Number(p.rotate)
  const limit = Number(p.limit)
  const plot: Result['plot'] = { title: '最宽干涉条纹方向', unit: 'mm', variant: 'bars', marks: [] }
  if (!(Number.isFinite(rotation) && Number.isFinite(limit) && limit > 0)) {
    return { headline: '请核对角度与检查范围', summary: '装夹修正须是有效角度，粗条纹门槛须大于零。', metrics: [], findings: [], plot }
  }
  const findings: Finding[] = []
  let checked = 0
  let coarse = 0
  let aligned = 0
  let widest = 0
  let widestNormal: Vector | undefined
  for (const item of items) {
    const { values } = item
    const aLpi = Number(values.baseLpi)
    const bLpi = Number(values.overlayLpi)
    const aAngle = axis(Number(values.baseAngle))
    const bAngle = axis(Number(values.overlayAngle) + rotation)
    if (!(aLpi > 0 && bLpi > 0 && Number.isFinite(aLpi + bLpi + aAngle + bAngle))) {
      findings.push({ id: item.id, title: item.name, detail: '两版线数须为正，角度须可换算。', value: '重新量版', tone: 'warn' })
      continue
    }
    checked++
    const a = frequency(aLpi, aAngle)
    const b = frequency(bLpi, bAngle)
    if (a.x * b.x + a.y * b.y < 0) {
      b.x *= -1
      b.y *= -1
    }
    const normal = { x: a.x - b.x, y: a.y - b.y }
    const difference = Math.hypot(normal.x, normal.y)
    if (difference < 1e-10) {
      aligned++
      findings.push({ id: item.id, title: item.name, detail: '两版基波向量重合，没有可分辨的差频周期。', value: '基波同向同密度', tone: 'neutral' })
      continue
    }
    const period = 1 / difference
    const line = axis(Math.atan2(normal.y, normal.x) * 180 / Math.PI + 90)
    const weak = period >= limit
    if (weak) coarse++
    if (period > widest) {
      widest = period
      widestNormal = normal
    }
    findings.push({
      id: item.id, title: item.name, detail: `实际版角 ${aAngle.toFixed(1)}° / ${bAngle.toFixed(1)}°，差频 ${difference.toFixed(3)} 周期/mm，条纹沿 ${line.toFixed(1)}° 延伸。`,
      value: millimeters(period), tone: weak ? 'warn' : 'good', pitch: period,
    })
    plot.marks.push({ label: item.name, value: period, limit, group: item.group })
  }
  return {
    headline: !checked ? '等待有效版对' : coarse ? `${coarse} 对粗条纹需拉样` : aligned ? '粗条纹未超线，含同频版对' : '版对条纹均小于拉样门槛',
    summary: widestNormal ? '图中按条纹方向摆放等相位线。间距过密时仅绘制抽样线；数值仍按原差频给出。' : '先填写两版网线角与网线密度，再检查差频或重合情况。',
    metrics: [
      { label: '待拉样版对', value: `${coarse} / ${checked}`, detail: `间距达到 ${millimeters(limit)}` },
      { label: '最大条纹间距', value: widest ? millimeters(widest) : '—', detail: '仅含有非零差频的版对' },
      { label: '向量重合', value: `${aligned} 对`, detail: '同向同密度，差频为零' },
    ],
    findings,
    plot: widestNormal ? { ...plot, layout: fringes(widestNormal, widest) } : plot,
  }
}
