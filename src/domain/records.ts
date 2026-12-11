import type { Field, Item } from '../core/types'

export const fields: Field[] = [
  {"key": "baseLpi", "label": "底版网线密度", "type": "number", "unit": "lpi", "min": 1, "max": 600, "step": 0.1},
  {"key": "overlayLpi", "label": "叠版网线密度", "type": "number", "unit": "lpi", "min": 1, "max": 600, "step": 0.1},
  {"key": "baseAngle", "label": "底版网线角", "type": "number", "unit": "°", "min": 0, "max": 180, "step": 0.1},
  {"key": "overlayAngle", "label": "叠版网线角", "type": "number", "unit": "°", "min": 0, "max": 180, "step": 0.1},
]

export const seedRecords: Item[] = [
  {"id": "SM01", "name": "石纹细网", "group": "细节层", "values": {"baseLpi": 120, "overlayLpi": 122, "baseAngle": 10, "overlayAngle": 18}, "note": "量版标记朝左上，输入网线本身的角度。"},
  {"id": "SM02", "name": "瓦红副色网", "group": "细节层", "values": {"baseLpi": 110, "overlayLpi": 111, "baseAngle": 12, "overlayAngle": 22}, "note": "两版采用同批薄墨，条纹强度仍需拉样。"},
  {"id": "SM03", "name": "青灰 × 暖黄", "group": "套色层", "values": {"baseLpi": 96, "overlayLpi": 102, "baseAngle": 15, "overlayAngle": 35}, "note": "黄色版沿同一机台水平基准测量。"},
  {"id": "SM04", "name": "临窗插画底色", "group": "套色层", "values": {"baseLpi": 140, "overlayLpi": 142, "baseAngle": 20, "overlayAngle": 50}, "note": "强调大面积背景的条纹走向。"},
  {"id": "SM05", "name": "墙角阴影叠版", "group": "套色层", "values": {"baseLpi": 100, "overlayLpi": 115, "baseAngle": 80, "overlayAngle": 125}, "note": "两版密度差较大。"},
  {"id": "SM06", "name": "苔绿色密纹章", "group": "标记层", "values": {"baseLpi": 75, "overlayLpi": 84, "baseAngle": 5, "overlayAngle": 155}, "note": "用于检查跨 180° 的无向角处理。"},
]
