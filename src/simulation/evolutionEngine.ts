import { BALANCE } from './balanceParameters.ts'

// AI 協助：ChatGPT
// V4.1 物種差異化長期適應模型

import type {
  Species,
  Environment,
  EvolutionTraits,
} from '../types/world'

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function round2(value: number) {
  return Math.round(value * 100) / 100
}

// ======================================================
// 一、演化能力欄位
// ======================================================

export const EVOLUTION_FIELDS = [
  {
    key: 'coldResistance',
    label: '耐寒能力',
    color: '#7db9ef',
    type: '寒地適應型',
  },
  {
    key: 'heatResistance',
    label: '耐熱能力',
    color: '#e8a16d',
    type: '炎地適應型',
  },
  {
    key: 'droughtResistance',
    label: '耐旱能力',
    color: '#dfc17c',
    type: '乾地適應型',
  },
  {
    key: 'foodEfficiency',
    label: '食物利用效率',
    color: '#79cda1',
    type: '資源節約型',
  },
  {
    key: 'adaptability',
    label: '環境適應能力',
    color: '#b6a0e9',
    type: '廣域適應型',
  },
] as const

// ======================================================
// 二、五種生物的先天特性
// ======================================================

interface SpeciesProfile {
  coldResistance: number
  heatResistance: number
  droughtResistance: number
  foodEfficiency: number
  adaptability: number
  speed: number
  description: string
}

const PROFILES: Record<string, SpeciesProfile> = {

  'sp-001': {
    coldResistance: 45,
    heatResistance: 20,
    droughtResistance: 25,
    foodEfficiency: 35,
    adaptability: 40,
    speed: 1.0,
    description: '偏好溫涼森林，具有均衡的適應能力。',
  },

  'sp-002': {
    coldResistance: 25,
    heatResistance: 50,
    droughtResistance: 30,
    foodEfficiency: 40,
    adaptability: 60,
    speed: 1.5,
    description: '活動範圍廣，能快速回應環境變化。',
  },

  'sp-003': {
    coldResistance: 35,
    heatResistance: 65,
    droughtResistance: 75,
    foodEfficiency: 25,
    adaptability: 30,
    speed: 0.6,
    description: '具有堅硬外甲，耐熱耐旱，但演化較慢。',
  },

  'sp-004': {
    coldResistance: 70,
    heatResistance: 15,
    droughtResistance: 10,
    foodEfficiency: 65,
    adaptability: 45,
    speed: 1.8,
    description: '偏好寒冷潮濕環境，對缺水較為敏感。',
  },

  'sp-005': {
    coldResistance: 40,
    heatResistance: 45,
    droughtResistance: 50,
    foodEfficiency: 55,
    adaptability: 65,
    speed: 1.2,
    description: '具有較高的資源利用與環境適應能力。',
  },
}

const DEFAULT_PROFILE: SpeciesProfile = {
  coldResistance: 20,
  heatResistance: 20,
  droughtResistance: 20,
  foodEfficiency: 20,
  adaptability: 20,
  speed: 1,
  description: '尚未建立專屬物種特性。',
}

export function getSpeciesProfile(species: Species) {
  return PROFILES[species.id] ?? DEFAULT_PROFILE
}

// ======================================================
// 三、建立先天能力
// ======================================================

export function createInitialEvolution(
  speciesId = ''
): EvolutionTraits {

  const profile = PROFILES[speciesId] ?? DEFAULT_PROFILE

  return {
    modelVersion: 2,
    coldResistance: profile.coldResistance,
    heatResistance: profile.heatResistance,
    droughtResistance: profile.droughtResistance,
    foodEfficiency: profile.foodEfficiency,
    adaptability: profile.adaptability,
    experience: 0,
  }
}

// ======================================================
// 四、舊版演化資料相容轉換
// ======================================================

export function getEvolution(
  species: Species
): EvolutionTraits {

  const baseline = createInitialEvolution(species.id)
  const old = species.evolution

  if (!old) return baseline

  // 已完成 V4.1 轉換的資料不再重複增加

  if (old.modelVersion === 2) {
    return { ...old }
  }

  // V4 原本的初始值為 20
  // 將已累積的能力增幅轉移至新先天能力

  const migrated: EvolutionTraits = {
    ...baseline,
    experience: Math.max(0, old.experience),
  }

  for (const field of EVOLUTION_FIELDS) {

    const gained = Math.max(0, old[field.key] - 20)

    migrated[field.key] = round2(
      clamp(
        baseline[field.key] + gained,
        0, 100
      )
    )
  }

  return migrated
}

// ======================================================
// 五、取得後天演化增幅
// ======================================================

export function getEvolutionGains(species: Species) {

  const baseline = createInitialEvolution(species.id)
  const current = getEvolution(species)

  return EVOLUTION_FIELDS.map(field => ({
    ...field,
    baseline: baseline[field.key],
    current: current[field.key],
    gained: round2(
      Math.max(0, current[field.key] - baseline[field.key])
    ),
  }))
}

// ======================================================
// 六、判斷後天演化型態
// ======================================================

export function getEvolutionType(
  traits: EvolutionTraits,
  speciesId = ''
): string {

  const baseline = createInitialEvolution(speciesId)

  const ranked = [...EVOLUTION_FIELDS].sort(
    (a, b) =>
      (traits[b.key] - baseline[b.key]) -
      (traits[a.key] - baseline[a.key])
  )

  const dominant = ranked[0]

  const gained =
    traits[dominant.key] - baseline[dominant.key]

  // 後天能力增加至少 10 個百分點才形成演化型態

  return gained >= 10
    ? dominant.type
    : '原始型'
}

export function getEvolutionSummary(
  traits: EvolutionTraits,
  speciesId = ''
): string {

  const baseline = createInitialEvolution(speciesId)

  const ranked = [...EVOLUTION_FIELDS].sort(
    (a, b) =>
      (traits[b.key] - baseline[b.key]) -
      (traits[a.key] - baseline[a.key])
  )

  const dominant = ranked[0]

  const gained = Math.max(
    0,
    traits[dominant.key] - baseline[dominant.key]
  )

  if (gained < 0.01) {
    return '目前尚未累積明顯的後天演化特徵。'
  }

  const type = getEvolutionType(traits, speciesId)

  return (
    `目前演化方向為${type}，` +
    `${dominant.label}較先天能力提升 ` +
    `${gained.toFixed(1)} 個百分點。`
  )
}

// ======================================================
// 七、每日物種演化
// ======================================================

export function advanceEvolution(
  species: Species,
  environment: Environment,
  foodFactor: number
): EvolutionTraits {

  const current = getEvolution(species)
  const profile = getSpeciesProfile(species)

  if (species.population <= 0) {
    return { ...current }
  }

  const coldPressure = clamp(
    (
      species.preferredTemperature -
      environment.temperature - 3
    ) / 20,
    0, 1
  )

  const heatPressure = clamp(
    (
      environment.temperature -
      species.preferredTemperature - 3
    ) / 20,
    0, 1
  )

  const droughtPressure = clamp(
    (50 - environment.water) / 50,
    0, 1
  )

  const foodPressure = clamp(
    1 - foodFactor,
    0, 1
  )

  const instabilityPressure = clamp(
    (70 - environment.stability) / 70,
    0, 1
  )

  // 基礎演化係數提高至 2.0
  // 再乘上各物種專屬的演化速度
  // 無環境壓力時不增加該項能力

  const improve = (
    value: number,
    pressure: number
  ) => round2(clamp(
    value +
    pressure *
    2.0 *
    profile.speed *
    (1 - value / 100),
    0, 100
  ))

  const updated: EvolutionTraits = {
    modelVersion: 2,

    coldResistance: improve(
      current.coldResistance, coldPressure
    ),

    heatResistance: improve(
      current.heatResistance, heatPressure
    ),

    droughtResistance: improve(
      current.droughtResistance, droughtPressure
    ),

    foodEfficiency: improve(
      current.foodEfficiency,
      foodPressure * BALANCE.evolution.foodEvolutionSpeed
    ),

    adaptability: improve(
      current.adaptability, instabilityPressure
    ),

    experience: current.experience,
  }

  const gained = EVOLUTION_FIELDS.reduce(
    (sum, field) =>
      sum + updated[field.key] - current[field.key],
    0
  )

  updated.experience = round2(
    current.experience + Math.max(0, gained)
  )

  return updated
}

// ======================================================
// 八、食物利用效率
// ======================================================

export function getFoodEfficiency(
  species: Species
): number {

  const traits = getEvolution(species)

  return clamp(
    (traits.foodEfficiency - 20) / 80,
    0, 1
  )
}

// ======================================================
// 九、演化能力對生存的實際影響
// ======================================================

export function getSurvivalFactors(
  species: Species,
  environment: Environment,
  foodFactor: number
) {

  const traits = getEvolution(species)

  const temperatureDifference = Math.abs(
    environment.temperature -
    species.preferredTemperature
  )

  const resistance =
    environment.temperature < species.preferredTemperature
      ? traits.coldResistance
      : traits.heatResistance

  const thermalBonus = clamp(
    resistance / 100,
    0, 1
  )

  const temperatureFactor = clamp(
    1 -
    temperatureDifference *
    (1 - thermalBonus * 0.65) / 25,
    0, 1
  )

  const droughtBonus = clamp(
    traits.droughtResistance / 100,
    0, 1
  )

  const adaptabilityBonus = clamp(
    traits.adaptability / 100,
    0, 1
  )

  const effectiveFood = clamp(
    foodFactor * (
      1 +
      (1 - foodFactor) *
      getFoodEfficiency(species) *
      BALANCE.evolution.foodBonus
    ),
    0, 1
  )

  const waterStress =
    Math.max(0, 50 - environment.water) /
    50 * (1 - droughtBonus * 0.7)

  const instabilityStress =
    Math.max(0, 70 - environment.stability) /
    70 * (1 - adaptabilityBonus * 0.7)

  return {
    temperatureFactor,
    effectiveFood,
    waterStress,
    instabilityStress,
  }
}

// ======================================================
// 十、世界融合
// ======================================================

export function fuseEvolution(
  a: Species | undefined,
  b: Species | undefined,
  weightA: number
): EvolutionTraits {

  if (!a && b) return getEvolution(b)
  if (!b && a) return getEvolution(a)

  const first = a
    ? getEvolution(a)
    : createInitialEvolution()

  const second = b
    ? getEvolution(b)
    : createInitialEvolution()

  const w = (x: number, y: number) =>
    round2(x * weightA + y * (1 - weightA))

  return {
    modelVersion: 2,

    coldResistance: w(
      first.coldResistance, second.coldResistance
    ),

    heatResistance: w(
      first.heatResistance, second.heatResistance
    ),

    droughtResistance: w(
      first.droughtResistance, second.droughtResistance
    ),

    foodEfficiency: w(
      first.foodEfficiency, second.foodEfficiency
    ),

    adaptability: w(
      first.adaptability, second.adaptability
    ),

    experience: w(
      first.experience, second.experience
    ),
  }
}
