import type { Field, Scenario } from '../core/types'

export const controls: Field[] = [
  {"key": "rotate", "label": "叠版装夹修正", "type": "number", "unit": "°", "min": -90, "max": 90, "step": 0.1},
  {"key": "limit", "label": "粗条纹检查门槛", "type": "number", "unit": "mm", "min": 0.01, "max": 100, "step": 0.01},
]

export const scenarios: Scenario[] = [
  {"name": "原装版角", "description": "保持测得版角，将间距达到 4 mm 的版对列入拉样。", "values": {"rotate": 0, "limit": 4}},
  {"name": "反向补偿", "description": "叠版统一回转 8°，复核过度补偿时的粗条纹。", "values": {"rotate": -8, "limit": 4}},
  {"name": "再错角拉样", "description": "将叠版统一转 9°，提高对 2.5 mm 间距的敏感度。", "values": {"rotate": 9, "limit": 2.5}},
]
