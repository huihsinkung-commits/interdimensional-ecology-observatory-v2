// AI 協助：ChatGPT
// 歷史觀測資料分析與研究報告生成

import type { WorldState } from '../types/world'
import type { WorldBranch } from '../storage/worldSave'

import { PLANTS } from '../data/plantData.ts'
import { getEcosystemMetrics } from './ecosystemEngine.ts'
import { getEvolution, EVOLUTION_FIELDS } from './evolutionEngine.ts'
import { createResearchReport } from '../fusion/worldFusion.ts'

export interface Observation {
  id: string
  name: string
  day: number
  kind: string
  createdAt: string
  world: WorldState
}

export interface ResearchMetric {
  id: string
  label: string
  unit: string
  read: (world: WorldState) => number | null
}

export interface MetricGroup {
  label: string
  metrics: ResearchMetric[]
}

export function getObservations(
  branch: WorldBranch
): Observation[] {

  const nodes = branch.historyNodes.map(node => ({
    id: node.id,
    name: node.name,
    day: node.day,
    kind: node.kind,
    createdAt: node.createdAt,
    world: node.world,
  }))

  nodes.sort((a, b) =>
    a.day - b.day ||
    a.createdAt.localeCompare(b.createdAt)
  )

  return [
    ...nodes,
    {
      id: 'current',
      name: '目前世界狀態',
      day: branch.world.info.time,
      kind: 'current',
      createdAt: '',
      world: branch.world,
    },
  ]
}

export function getMetricGroups(
  observations: Observation[]
): MetricGroup[] {

  const species = new Map<string, string>()

  observations.forEach(point => {
    point.world.species.forEach(item => {
      species.set(item.id, item.name)
    })
  })

  return [
    {
      label: '生態健康',
      metrics: [
        {
          id: 'health',
          label: '生態健康度',
          unit: '%',
          read: w => w.plants === undefined
            ? null
            : getEcosystemMetrics(w).health,
        },
        {
          id: 'biodiversity',
          label: '存活類群比例',
          unit: '%',
          read: w => w.plants === undefined
            ? null
            : getEcosystemMetrics(w).biodiversity,
        },
      ],
    },
    {
      label: '環境變遷',
      metrics: [
        {
          id: 'temperature',
          label: '環境溫度',
          unit: '°C',
          read: w => w.environment.temperature,
        },
        {
          id: 'rainfall',
          label: '降雨程度',
          unit: '',
          read: w => w.environment.rainfall,
        },
        {
          id: 'water',
          label: '水資源',
          unit: '',
          read: w => w.environment.water,
        },
        {
          id: 'soil',
          label: '土壤肥沃度',
          unit: '',
          read: w => w.environment.soilFertility,
        },
        {
          id: 'stability',
          label: '環境穩定度',
          unit: '',
          read: w => w.environment.stability,
        },
      ],
    },
    {
      label: '世界資源',
      metrics: [
        {
          id: 'food',
          label: '食物',
          unit: '',
          read: w => w.resources.food,
        },
        {
          id: 'wood',
          label: '木材',
          unit: '',
          read: w => w.resources.wood,
        },
        {
          id: 'minerals',
          label: '礦物',
          unit: '',
          read: w => w.resources.minerals,
        },
        {
          id: 'energy',
          label: '能源',
          unit: '',
          read: w => w.resources.energy,
        },
      ],
    },
    {
      label: '植物族群',
      metrics: [
        {
          id: 'total-plants',
          label: '植物總數',
          unit: '株',
          read: w => w.plants?.reduce(
            (sum, item) => sum + item.population, 0
          ) ?? null,
        },
        ...PLANTS.map(plant => ({
          id: plant.id,
          label: plant.name,
          unit: '株',
          read: (w: WorldState) =>
            w.plants?.find(
              item => item.id === plant.id
            )?.population ?? null,
        })),
      ],
    },
    {
      label: '生物族群',
      metrics: [
        {
          id: 'total-species',
          label: '生物總數',
          unit: '',
          read: w => w.species.reduce(
            (sum, item) => sum + item.population, 0
          ),
        },
        ...Array.from(species.entries()).map(([id, name]) => ({
          id: 'species-' + id,
          label: name,
          unit: '',
          read: (w: WorldState) =>
            w.species.find(item => item.id === id)
              ?.population ?? null,
        })),
      ],
    },
    ...Array.from(species.entries()).map(([id, name]) => ({
      label: name + '・演化能力',
      metrics: EVOLUTION_FIELDS.map(field => ({
        id: id + '-' + field.key,
        label: field.label,
        unit: '%',
        read: (w: WorldState) => {
          const animal = w.species.find(
            item => item.id === id
          )

          // 不將舊版初始設定補值視為歷史紀錄
          if (!animal?.evolution) return null

          return getEvolution(animal)[field.key]
        },
      })),
    })),
    {
      label: '文明發展',
      metrics: [
        {
          id: 'civilization-population',
          label: '文明總人口',
          unit: '人',
          read: w => w.civilizations.reduce(
            (sum, item) => sum + item.population, 0
          ),
        },
      ],
    },
  ]
}

export function formatValue(
  value: number | null,
  unit = ''
): string {
  if (value === null || !Number.isFinite(value)) {
    return '未記錄'
  }

  return Number(value.toFixed(2)).toLocaleString('zh-TW') + unit
}

export function getResearchFindings(
  branch: WorldBranch
): string[] {

  const world = branch.world
  const findings: string[] = []

  if (world.plants !== undefined) {
    const eco = getEcosystemMetrics(world)

    findings.push(
      `目前生態健康度為 ${eco.health}%，` +
      `存活植物類群 ${eco.livingPlants} 種，` +
      `存活生物類群 ${eco.livingSpecies} 種。`
    )

    const growing = world.plants.filter(
      item => item.status === 'growing'
    ).length

    const declining = world.plants.filter(
      item => item.status === 'declining'
    ).length

    findings.push(
      `目前有 ${growing} 種植物處於成長狀態，` +
      `${declining} 種處於衰退狀態。`
    )
  } else {
    findings.push('目前世界尚未儲存植物族群資料。')
  }

  const extinct = world.species.filter(
    item => item.population === 0
  )

  findings.push(
    extinct.length
      ? `目前已滅絕生物：${extinct.map(s => s.name).join('、')}。`
      : '目前記錄的生物物種均尚有存活族群。'
  )

  const evolved = world.species
    .filter(item => item.evolution !== undefined)
    .map(item => ({
      name: item.name,
      experience: getEvolution(item).experience,
    }))
    .sort((a, b) => b.experience - a.experience)

  if (evolved.length && evolved[0].experience > 0) {
    findings.push(
      `${evolved[0].name} 的演化累積值最高，` +
      `為 ${formatValue(evolved[0].experience)}。`
    )
  }

  const recorded = branch.historyNodes.filter(
    node => node.world.plants !== undefined
  )

  if (recorded.length) {
    const values = recorded.map(
      node => getEcosystemMetrics(node.world).health
    )

    findings.push(
      `已保存的歷史節點中，生態健康度介於 ` +
      `${Math.min(...values)}% 至 ${Math.max(...values)}%。`
    )
  }

  findings.push(
    '歷史節點可能來自不同回溯歷程，' +
    '以上結果屬描述性觀測，不代表因果關係。'
  )

  return findings
}

export function getOriginText(
  branch: WorldBranch
): string {

  if (branch.parentBranchName) {
    return `繼承自 ${branch.parentBranchName}，` +
      `分支建立於第 ${branch.parentDay ?? '未知'} 天`
  }

  if (branch.lineage) {
    return branch.lineage.origins.map(origin =>
      `${origin.branchName}（${Math.round(origin.weight * 100)}%）`
    ).join(' × ')
  }

  return '原始世界'
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ')
}

export function createExtendedReport(
  branch: WorldBranch,
  branches: WorldBranch[]
): string {

  const observations = getObservations(branch)
  const groups = getMetricGroups(observations)

  const lines = [
    createResearchReport(branch, branches),
    '',
    '## 八、V6 世界研究總覽',
    `- 世界來源：${getOriginText(branch)}`,
    `- 目前世界日期：第 ${branch.world.info.time} 天`,
    `- 保存歷史節點：${branch.historyNodes.length} 筆`,
    `- 目前事件紀錄：${branch.history.length} 筆`,
    '',
    '## 九、重大研究發現',
    ...getResearchFindings(branch).map(item => '- ' + item),
    '',
    '## 十、歷史觀測資料',
    '',
    '各列為獨立觀測快照，不保證屬於同一演化歷程。',
    '未記錄的資料不以零或初始值取代。',
    '舊版演化數值依 V4.1 相容規則轉換。',
    '',
  ]

  for (const group of groups) {
    lines.push(
      '### ' + group.label,
      '',
      '| 天數 | 節點 | 類型 | ' +
        group.metrics.map(m => escapeCell(m.label)).join(' | ') +
        ' |',
      '|---:|---|---|' +
        group.metrics.map(() => '---:').join('|') + '|'
    )

    for (const point of observations) {
      lines.push(
        `| ${point.day} | ${escapeCell(point.name)} | ${point.kind} | ` +
        group.metrics.map(metric =>
          formatValue(metric.read(point.world), metric.unit)
        ).join(' | ') + ' |'
      )
    }

    lines.push('')
  }

  lines.push(
    '## 十一、研究限制',
    '- 歷史節點並非完整每日紀錄。',
    '- 平行分支可能繼承來源世界的歷史節點。',
    '- 回溯前後的觀測資料可能屬於不同演化歷程。',
    '- 生態指標為依目前模型重新計算的結果。',
    '- 所有數值均屬虛構遊戲模擬。',
    '',
    'AI 協助：ChatGPT'
  )

  return lines.join('\n')
}

export function createCrossWorldReport(
  a: WorldBranch,
  b: WorldBranch
): string {

  if (a.id === b.id) {
    throw new Error('必須選擇兩個不同世界')
  }

  const observations = [
    ...getObservations(a),
    ...getObservations(b),
  ]

  const groups = getMetricGroups(observations)

  const lines = [
    '# 平行世界比較研究報告',
    '',
    `- 世界 A：${a.name}（第 ${a.world.info.time} 天）`,
    `- 世界 B：${b.name}（第 ${b.world.info.time} 天）`,
    `- A 世界來源：${getOriginText(a)}`,
    `- B 世界來源：${getOriginText(b)}`,
    '',
    a.world.info.time !== b.world.info.time
      ? '注意：兩世界的演化天數不同。'
      : '兩世界目前具有相同世界天數。',
    '',
  ]

  for (const group of groups) {
    lines.push(
      '## ' + group.label,
      '',
      '| 指標 | 世界 A | 世界 B | B − A |',
      '|---|---:|---:|---:|'
    )

    for (const metric of group.metrics) {
      const av = metric.read(a.world)
      const bv = metric.read(b.world)

      const difference =
        av === null || bv === null
          ? null
          : bv - av

      lines.push(
        `| ${metric.label} | ` +
        `${formatValue(av, metric.unit)} | ` +
        `${formatValue(bv, metric.unit)} | ` +
        `${formatValue(
          difference,
          metric.unit === '%' ? ' 個百分點' : metric.unit
        )} |`
      )
    }

    lines.push('')
  }

  lines.push(
    '## 世界 A 研究發現',
    ...getResearchFindings(a).map(item => '- ' + item),
    '',
    '## 世界 B 研究發現',
    ...getResearchFindings(b).map(item => '- ' + item),
    '',
    '## 研究限制',
    '本報告比較兩世界當下狀態，不代表因果關係。',
    '未記錄資料不以零或初始設定取代。',
    '所有數值均為虛構遊戲模擬。',
    '',
    'AI 協助：ChatGPT'
  )

  return lines.join('\n')
}
