/**
 * GARAGE 1217 · Model Atlas — data only. Independent from the garage/track lab.
 * All cars here show ORIGINAL supplied paint; no livery switching in this app.
 * Numbers come from reports/audit/*.json (three.js / gltf-transform measurements).
 * `yaw` is applied in the viewer so the studio's front-left 3/4 camera sees the nose.
 */
export type Category = '全部' | '家用 SUV' | '豪华轿车' | 'MPV' | '超跑' | '赛车'
export type AtlasCar = {
  id: string
  name: string
  en: string
  cat: Exclude<Category, '全部'>
  year: string
  tagline: string
  colorName: string
  paint: string
  file: string
  bytesMB: number
  tris: number
  materials: number
  textures: number
  dimsMm: string
  source: string
  note?: string
  /** radians; rotates model around Y so the nose is presented to the left-front studio camera */
  yaw: number
  zoom?: number
}

export const atlas: AtlasCar[] = [
  {
    id: 'huajing', name: '华境 S', en: 'HUAJING S', cat: '家用 SUV', year: '14b', tagline: '1216 痛车项目的原创主车。',
    colorName: '羊脂白', paint: '#ecebe6', file: 'models/cars/huajing.glb', bytesMB: 2.39, tris: 326704, materials: 44, textures: 0, dimsMm: '约 5235 × 1999 × 1800',
    source: '1216 项目 · car-mobile.glb', note: '这里只显示原厂白漆，未加载任何痛车贴图。高精度完整版在主站与 1216 项目中。', yaw: 0,
  },
  {
    id: 'aito-m9', name: '问界 M9', en: 'AITO M9', cat: '家用 SUV', year: '2026', tagline: '细腻的车身曲面与浅铜色搭配。',
    colorName: '浅铜 / 米白双色', paint: '#b7a399', file: 'models/cars/aito-m9.glb', bytesMB: 8.47, tris: 206283, materials: 91, textures: 140, dimsMm: '5266 × 2251 × 1842',
    source: 'Sketchfab 下载 · aito-m9-2026', yaw: 0,
  },
  {
    id: 'aito-m7', name: '问界 M7', en: 'AITO M7', cat: '家用 SUV', year: '2022', tagline: '干净的蓝色车身，体量饱满。',
    colorName: '蓝色', paint: '#53708e', file: 'models/cars/aito-m7.glb', bytesMB: 6.18, tris: 151889, materials: 55, textures: 100, dimsMm: '4999 × 2172 × 1740',
    source: 'Sketchfab 下载 · aito-m7-2022', yaw: 0,
  },
  {
    id: 'xiaomi-skynomad', name: '小米 SkyNomad N90', en: 'XIAOMI SKYNOMAD', cat: '家用 SUV', year: '2026', tagline: '方正的大尺寸越野取向 SUV。',
    colorName: '浅蓝金属漆', paint: '#a6bdc8', file: 'models/extras/xiaomi-skynomad.glb', bytesMB: 3.92, tris: 174558, materials: 61, textures: 26, dimsMm: '5286 × 2244 × 2572（含高车顶）',
    source: 'Sketchfab 下载 · xiaomi-skynomad-n90-explorer-2026', yaw: 0, note: '车高约 2.57m（可能含车顶行李件），按原模型保留。',
  },
  {
    id: 'xiaomi-yu7', name: '小米 YU7', en: 'XIAOMI YU7', cat: '家用 SUV', year: '2025', tagline: '圆润低矮的运动化 SUV 轮廓。',
    colorName: '白色', paint: '#e5e5e3', file: 'models/cars/xiaomi-yu7.glb', bytesMB: 2.75, tris: 192067, materials: 30, textures: 20, dimsMm: '4739 × 2027 × 1508',
    source: 'Sketchfab 下载 · 2025-xiaomi-yu7（FBX 转 GLB）', yaw: 0, note: '原模型材质较简单，白色车身上有浅蓝色饰条与偏白的轮圈；网页已统一朝前。',
  },
  {
    id: 'maextro-s800', name: '尊界 S800', en: 'MAEXTRO S800', cat: '豪华轿车', year: '2025', tagline: '双色车身与修长的行政轿车比例。',
    colorName: '黑色 / 米白双色', paint: '#8c8f90', file: 'models/cars/maextro-s800.glb', bytesMB: 8.38, tris: 220935, materials: 94, textures: 153, dimsMm: '5479 × 2229 × 1557',
    source: 'Sketchfab 下载 · maextro-s800-2025', yaw: 0,
  },
  {
    id: 'mercedes-s580', name: '迈巴赫 S 580', en: 'MERCEDES-MAYBACH S', cat: '豪华轿车', year: '2021', tagline: '酒红与香槟金双色的豪华行政轿车。',
    colorName: '酒红 / 香槟金双色', paint: '#5e302c', file: 'models/extras/mercedes-s580.glb', bytesMB: 5.00, tris: 154816, materials: 26, textures: 15, dimsMm: '5527 × 2126 × 1560',
    source: 'Sketchfab 下载 · mercedes-benz-s-580-maybach-w223', yaw: 0, note: '原文件缩放为厘米级，已归一化到真实米制尺度。',
  },
  {
    id: 'maextro-v800', name: '尊界 V800', en: 'MAEXTRO V800', cat: 'MPV', year: '2026', tagline: '黑金双色、气场很足的豪华 MPV。',
    colorName: '黑色 / 香槟金双色', paint: '#262524', file: 'models/cars/maextro-v800.glb', bytesMB: 9.26, tris: 216450, materials: 91, textures: 129, dimsMm: '5495 × 2318 × 1860',
    source: 'Sketchfab 下载 · maextro-v800-2026', yaw: 0,
  },
  {
    id: 'lamborghini-aventador', name: '兰博基尼 Aventador SV', en: 'LAMBORGHINI AVENTADOR', cat: '超跑', year: 'LP750-4 SV', tagline: '低矮楔形车身、红色车漆与大尾翼。',
    colorName: '红色', paint: '#c9382e', file: 'models/extras/lamborghini-aventador.glb', bytesMB: 3.77, tris: 101051, materials: 19, textures: 17, dimsMm: '5043 × 2319 × 1141',
    source: 'Sketchfab 下载 · lamborghini-aventador (lp750-4 sv)', yaw: 0, note: '原文件缩放为厘米级，已归一化到真实米制尺度。',
  },
  {
    id: 'xiaomi-su7-ultra', name: '小米 SU7 Ultra', en: 'XIAOMI SU7 ULTRA', cat: '赛车', year: '赛道套件版', tagline: '黄色车身、黑色闪电拉花与大尺寸尾翼。',
    colorName: '黄色 / 黑色拉花（原模型自带）', paint: '#e5cf6b', file: 'models/extras/xiaomi-su7-ultra.glb', bytesMB: 11.20, tris: 203510, materials: 22, textures: 34, dimsMm: '5345 × 2167 × 1398',
    source: 'Sketchfab 下载 · 2025-xiaomi-su7-ultra', yaw: 0, note: '原车漆/赛车贴膜保持原样；外观比原版略简以换速度。',
  },
  {
    id: 'porsche-992-gt3r', name: '保时捷 911 GT3 R', en: 'PORSCHE 992 GT3 R', cat: '赛车', year: '992 代', tagline: '白色 GT 赛车，带货真价实的空气动力学套件。',
    colorName: '白色', paint: '#eeeeee', file: 'models/extras/porsche-992-gt3r.glb', bytesMB: 4.51, tris: 163380, materials: 30, textures: 29, dimsMm: '5388 × 2315 × 1417',
    source: 'Sketchfab 下载 · porsche-992-gt3-r', yaw: 0, note: '原文件缩放为厘米级，已归一化；原漆极浅白，在浅背景上对比略低但仍可见轮廓。',
  },
  {
    id: 'amg-w14', name: '梅赛德斯-AMG W14', en: 'MERCEDES-AMG W14', cat: '赛车', year: 'F1 2023', tagline: 'F1 单座赛车，黑色空气动力车身与青色饰线。',
    colorName: '黑色 / 青色（原厂涂装）', paint: '#1b1b1d', file: 'models/extras/amg-w14.glb', bytesMB: 2.87, tris: 144583, materials: 33, textures: 27, dimsMm: '5630 × 2012 × 1189',
    source: 'Sketchfab 下载 · amg-w14-s1-wwwvecarzcom', yaw: 0, note: 'F1 开轮赛车，车身极低；轮胎略窄、前翼细节较多。',
  },
]

export const byId = (id: string) => atlas.find((c) => c.id === id) || atlas[0]
export const categories: Category[] = ['全部', '家用 SUV', '豪华轿车', 'MPV', '超跑', '赛车']
export const atlasTotals = { count: atlas.length, modelMB: Math.round(atlas.reduce((s, c) => s + c.bytesMB, 0) * 100) / 100 }
