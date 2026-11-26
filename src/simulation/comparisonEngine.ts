
// AI 協助：ChatGPT
// V5 平行世界唯讀比較分析引擎

import type { WorldBranch } from '../storage/worldSave'
import { PLANTS } from '../data/plantData'
import { getPlants } from './plantEngine'
import { getEcosystemMetrics } from './ecosystemEngine'

import {
  getEvolution,
  getEvolutionGains,
  getEvolutionType,
} from './evolutionEngine'

// ======================================================
// 一、共用比較資料型別
// ======================================================

export interface ComparisonRow {
  id: string
  label: string
  a: number | null
  b: number | null
  unit: string
  statusA?: string
  statusB?: string
}

function row(
  id: string,
  label: string,
  a: number | null,
  b: number | null,
  unit = ''
): ComparisonRow {
  return { id, label, a, b, unit }
}

const STATUS_LABELS: Record<string, string> = {
  stable: '穩定',
  growing: '成長中',
  declining: '衰退中',
  extinct: '已滅絕',
}

const STAGE_LABELS: Record<string, string> = {
  tribal: '部落',
  village: '村落',
  city: '城市',
  kingdom: '王國',
}

function status(value?: string) {
  return value
    ? STATUS_LABELS[value] ?? value
    : '無資料'
}

function stage(value?: string) {
  return value
    ? STAGE_LABELS[value] ?? value
    : '無資料'
}

// ======================================================
// 二、取得世界來源
// ======================================================

export function getBranchOrigin(branch: WorldBranch) {

  if (branch.lineage) {
    return branch.lineage.origins.map(origin =>
      `${origin.branchName} ` +
      `${Math.round(origin.weight * 100)}%`
    ).join(' × ')
  }

  if (branch.parentBranchId) {
    return (
      `${branch.parentBranchName ?? branch.parentBranchId}` +
      `・第 ${branch.parentDay ?? 0} 天分支`
    )
  }

  return '原始世界'
}

// ======================================================
// 三、建立兩個世界的比較資料
// ======================================================

export function compareWorlds(
  branchA: WorldBranch,
  branchB: WorldBranch
) {

  const a = branchA.world
  const b = branchB.world

  const ea = a.environment
  const eb = b.environment

  const ra = a.resources
  const rb = b.resources

  const ecoA = getEcosystemMetrics(a)
  const ecoB = getEcosystemMetrics(b)

  const plantsA = getPlants(a)
  const plantsB = getPlants(b)

  const environment = [

    row('temperature', '環境溫度',
      ea.temperature, eb.temperature, '°C'),

    row('rainfall', '降雨程度',
      ea.rainfall, eb.rainfall),

    row('water', '水資源',
      ea.water, eb.water),

    row('soil', '土壤肥沃度',
      ea.soilFertility, eb.soilFertility),

    row('stability', '環境穩定度',
      ea.stability, eb.stability),

  ]

  const resources = [

    row('food', '食物',
      ra.food, rb.food),

    row('wood', '木材',
      ra.wood, rb.wood),

    row('minerals', '礦物',
      ra.minerals, rb.minerals),

    row('energy', '能源',
      ra.energy, rb.energy),

  ]

  const ecology = [

    row('health', '生態健康度',
      ecoA.health, ecoB.health, '%'),

    row('biodiversity', '存活類群比例',
      ecoA.biodiversity, ecoB.biodiversity, '%'),

    row('vegetation', '植被指標',
      ecoA.vegetation, ecoB.vegetation, '%'),

    row('foodSecurity', '食物安全指標',
      ecoA.foodSecurity, ecoB.foodSecurity, '%'),

    row('livingPlants', '存活植物種類',
      ecoA.livingPlants, ecoB.livingPlants, ' 種'),

    row('livingSpecies', '存活生物種類',
      ecoA.livingSpecies, ecoB.livingSpecies, ' 種'),

  ]

  // 植物依照 ID 配對

  const plantIds = [...new Set([
    ...PLANTS.map(item => item.id),
    ...plantsA.map(item => item.id),
    ...plantsB.map(item => item.id),
  ])]

  const plants = plantIds.map(id => {

    const pa = plantsA.find(item => item.id === id)
    const pb = plantsB.find(item => item.id === id)

    const definition = PLANTS.find(
      item => item.id === id
    )

    return {
      ...row(
        id,
        definition
          ? `${definition.icon} ${definition.name}`
          : id,
        pa?.population ?? null,
        pb?.population ?? null
      ),
      statusA: status(pa?.status),
      statusB: status(pb?.status),
    }

  })

  // 生物依照 ID 配對

  const speciesIds = [...new Set([
    ...a.species.map(item => item.id),
    ...b.species.map(item => item.id),
  ])]

  const species = speciesIds.map(id => {

    const sa = a.species.find(item => item.id === id)
    const sb = b.species.find(item => item.id === id)

    return {
      ...row(
        id,
        sa?.name ?? sb?.name ?? id,
        sa?.population ?? null,
        sb?.population ?? null
      ),
      statusA: status(sa?.status),
      statusB: status(sb?.status),
    }

  })

  // 文明依照 ID 配對

  const civilizationIds = [...new Set([
    ...a.civilizations.map(item => item.id),
    ...b.civilizations.map(item => item.id),
  ])]

  const civilizations = civilizationIds.map(id => {

    const ca = a.civilizations.find(
      item => item.id === id
    )

    const cb = b.civilizations.find(
      item => item.id === id
    )

    return {
      id,
      name: ca?.name ?? cb?.name ?? id,
      populationA: ca?.population ?? null,
      populationB: cb?.population ?? null,
      technologyA: ca?.technology ?? null,
      technologyB: cb?.technology ?? null,
      stageA: stage(ca?.stage),
      stageB: stage(cb?.stage),
    }

  })

  return {
    environment,
    resources,
    ecology,
    plants,
    species,
    civilizations,
    totalPlantsA: ecoA.totalPlants,
    totalPlantsB: ecoB.totalPlants,

    totalSpeciesA: a.species.reduce(
      (sum, item) => sum + item.population, 0
    ),

    totalSpeciesB: b.species.reduce(
      (sum, item) => sum + item.population, 0
    ),

    healthA: ecoA.health,
    healthB: ecoB.health,

    dayDifference: Math.abs(
      a.info.time - b.info.time
    ),
  }
}

// ======================================================
// 四、比較特定物種的演化能力
// ======================================================

export function compareSpeciesEvolution(
  branchA: WorldBranch,
  branchB: WorldBranch,
  speciesId: string
) {

  const sa = branchA.world.species.find(
    item => item.id === speciesId
  )

  const sb = branchB.world.species.find(
    item => item.id === speciesId
  )

  if (!sa || !sb) return null

  const ea = getEvolution(sa)
  const eb = getEvolution(sb)

  const gainsA = getEvolutionGains(sa)
  const gainsB = getEvolutionGains(sb)

  const traits = gainsA.map(field => {

    const other = gainsB.find(
      item => item.key === field.key
    )!

    return {
      ...row(
        field.key,
        field.label,
        field.current,
        other.current,
        '%'
      ),

      baselineA: field.baseline,
      baselineB: other.baseline,

      gainA: field.gained,
      gainB: other.gained,
    }

  })

  return {
    name: sa.name,
    traits,

    typeA: getEvolutionType(ea, sa.id),
    typeB: getEvolutionType(eb, sb.id),

    experienceA: ea.experience,
    experienceB: eb.experience,

    populationA: sa.population,
    populationB: sb.population,
  }
}

// ======================================================
// 五、自動產生研究差異摘要
// ======================================================

export function createComparisonSummary(
  branchA: WorldBranch,
  branchB: WorldBranch
): string[] {

  const data = compareWorlds(branchA, branchB)

  const lines: string[] = []

  if (data.dayDifference > 0) {

    lines.push(
      `兩個世界的演化天數相差 ` +
      `${data.dayDifference} 天，` +
      `比較結果可能受到時間差異影響。`
    )

  } else {

    lines.push(
      '兩個世界目前位於相同的世界天數，' +
      '但不代表具有完全相同的演化歷程。'
    )
  }

  const describe = (
    label: string,
    a: number,
    b: number,
    unit = ''
  ) => {

    const difference = Number(
      Math.abs(a - b).toFixed(2)
    )

    if (difference === 0) {
      return `兩個世界的${label}相同。`
    }

    const higher = a > b
      ? branchA.name
      : branchB.name

    return (
      `${higher}的${label}較高，` +
      `差距為 ${difference}${unit}。`
    )
  }

  lines.push(
    describe(
      '環境溫度',
      branchA.world.environment.temperature,
      branchB.world.environment.temperature,
      '°C'
    )
  )

  lines.push(
    describe(
      '生態健康度',
      data.healthA,
      data.healthB,
      ' 個百分點'
    )
  )

  lines.push(
    describe(
      '植物總數',
      data.totalPlantsA,
      data.totalPlantsB
    )
  )

  lines.push(
    describe(
      '生物總數',
      data.totalSpeciesA,
      data.totalSpeciesB
    )
  )

  const differences = data.species
    .filter(item => item.a !== null && item.b !== null)
    .sort((x, y) =>
      Math.abs(y.a! - y.b!) -
      Math.abs(x.a! - x.b!)
    )

  const largest = differences[0]

  if (
    largest &&
    largest.a !== largest.b
  ) {

    lines.push(
      `共同物種中，${largest.label}的族群差異最大，` +
      `兩個世界相差 ` +
      `${Math.abs(largest.a! - largest.b!)} 個個體。`
    )
  }

  const differentTypes = data.species.flatMap(item => {

    const evolution = compareSpeciesEvolution(
      branchA, branchB, item.id
    )

    if (!evolution) return []

    if (evolution.typeA === evolution.typeB) return []

    return [
      `${evolution.name}：` +
      `${branchA.name}為${evolution.typeA}，` +
      `${branchB.name}為${evolution.typeB}。`
    ]
  })

  lines.push(...differentTypes)

  if (!branchA.world.plants || !branchB.world.plants) {

    lines.push(
      '至少一個世界缺少舊版植物紀錄，' +
      '植物資料採用既有初始設定補足。'
    )
  }

  lines.push(
    '以上為目前世界狀態的描述性比較，' +
    '不能直接判定單一環境因素造成演化差異。'
  )

  return lines
}
