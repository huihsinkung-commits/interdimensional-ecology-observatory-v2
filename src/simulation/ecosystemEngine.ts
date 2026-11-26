import {
  BALANCE,
  populationLoss,
} from './balanceParameters.ts'


// AI 協助：ChatGPT
// 虛構生態循環與食物鏈模擬

import type { WorldState } from '../types/world'
import { getPlants } from './plantEngine.ts'
import { getFoodEfficiency } from './evolutionEngine.ts'

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function round2(value: number) {
  return Math.round(value * 100) / 100
}

// 生物與食物來源設定

export const FOOD_WEB = [
  {
    name: '霧角鹿',
    type: '草食性',
    plants: ['plant-001', 'plant-003'],
    prey: [],
    consumption: 0.035,
  },
  {
    name: '螢羽鳥',
    type: '雜食性',
    plants: ['plant-004', 'plant-002'],
    prey: [],
    consumption: 0.012,
  },
  {
    name: '岩甲獸',
    type: '草食性',
    plants: ['plant-001', 'plant-005'],
    prey: [],
    consumption: 0.045,
  },
  {
    name: '月苔靈',
    type: '植物依存型',
    plants: ['plant-003'],
    prey: [],
    consumption: 0.008,
  },
  {
    name: '赤尾狐',
    type: '肉食性',
    plants: [],
    prey: ['霧角鹿', '螢羽鳥'],
    consumption: 0.025,
  },
]

// 取得生態觀測指標

export function getEcosystemMetrics(world: WorldState) {

  const plants = getPlants(world)

  const population = (id: string) =>
    plants.find(item => item.id === id)?.population ?? 0

  const totalPlants = plants.reduce(
    (sum, item) => sum + item.population, 0
  )

  const livingPlants = plants.filter(
    item => item.population > 0
  ).length

  const livingSpecies = world.species.filter(
    item => item.population > 0
  ).length

  const biodiversity = (
    livingPlants + livingSpecies
  ) / Math.max(1, plants.length + world.species.length) * 100

  const foodSecurity = clamp(
    world.resources.food / 700 * 100,
    0, 100
  )

  const vegetation = clamp(
    totalPlants / 1500 * 100,
    0, 100
  )

  const totalSpecies = world.species.reduce(
    (sum, item) => sum + item.population, 0
  )

  const animalPopulation = clamp(
    totalSpecies / 830 * 100,
    0, 100
  )

  const resourceSecurity = (
    foodSecurity +
    clamp(world.resources.wood / 450 * 100, 0, 100) +
    clamp(world.resources.energy / 300 * 100, 0, 100)
  ) / 3

  // 食物鏈完整性：
  // 同時考量消費者與其食物來源是否仍存在。

  const foodWeb = FOOD_WEB.reduce((sum, rule) => {

    const consumer = world.species.find(
      item => item.name === rule.name
    )

    if (!consumer || consumer.population <= 0) {
      return sum
    }

    const sources = [
      ...rule.plants.map(id => population(id)),
      ...rule.prey.map(name =>
        world.species.find(
          item => item.name === name
        )?.population ?? 0
      ),
    ]

    if (sources.length === 0) return sum + 1

    const availability = sources.reduce(
      (total, value) =>
        total + clamp(value / 30, 0, 1),
      0
    ) / sources.length

    return sum + availability

  }, 0) / Math.max(1, FOOD_WEB.length) * 100

  const weights = BALANCE.health

  const health = Math.round(clamp(
    biodiversity * weights.biodiversity +
    vegetation * weights.vegetation +
    animalPopulation * weights.animalPopulation +
    resourceSecurity * weights.resourceSecurity +
    foodWeb * weights.foodWeb +
    world.environment.stability * weights.stability,
    0, 100
  ))

  return {
    totalPlants,
    livingPlants,
    livingSpecies,
    biodiversity: Math.round(biodiversity),
    foodSecurity: Math.round(foodSecurity),
    vegetation: Math.round(vegetation),
    health,
    animalPopulation: Math.round(animalPopulation),
    resourceSecurity: Math.round(resourceSecurity),
    foodWebIntegrity: Math.round(foodWeb),
    foodSupport: round2(
      population('plant-001') * 0.018 +
      population('plant-003') * 0.008
    ),
    energySupport: round2(
      population('plant-002') * 0.012
    ),
    woodSupport: round2(
      population('plant-005') * 0.025
    ),
    waterSupport: round2(
      population('plant-003') * 0.001
    ),
    soilSupport: round2(
      population('plant-003') * 0.0008
    ),
    stabilitySupport: round2(
      population('plant-005') * 0.004
    ),
  }
}

// 更新生態循環

export function applyEcosystem(world: WorldState): WorldState {

  // 建立獨立資料，避免修改其他平行世界

  const next: WorldState = {
    ...world,
    environment: { ...world.environment },
    resources: { ...world.resources },
    plants: getPlants(world).map(item => ({ ...item })),
    species: world.species.map(item => ({ ...item })),
  }

  const plants = next.plants!

  // 記錄攝食前的植物狀態

  const availablePlants = new Map(
    plants.map(item => [item.id, item.population])
  )

  const availableSpecies = new Map(
    next.species.map(item => [item.name, item.population])
  )

  const plantLoss = new Map<string, number>()
  const preyLoss = new Map<string, number>()
  const foodFactors = new Map<string, number>()

  // ======================================================
  // 草食、雜食與捕食需求
  // ======================================================

  const requests: {
    consumer: string
    target: string
    kind: 'plant' | 'prey'
    amount: number
  }[] = []

  for (const animal of next.species) {

    if (animal.population <= 0) continue

    const rule = FOOD_WEB.find(
      item => item.name === animal.name
    )

    if (!rule) continue

    const demand =
      animal.population *
      rule.consumption *
      (1 - getFoodEfficiency(animal) * 0.3)

    for (const id of rule.plants) {
      requests.push({
        consumer: animal.name,
        target: id,
        kind: 'plant',
        amount: demand / rule.plants.length,
      })
    }

    for (const name of rule.prey) {
      requests.push({
        consumer: animal.name,
        target: name,
        kind: 'prey',
        amount: demand / rule.prey.length,
      })
    }
  }

  // 同一食物來源由所有消費者共同分配

  const totalRequests = new Map<string, number>()

  for (const request of requests) {

    const key = `${request.kind}:${request.target}`

    totalRequests.set(
      key,
      (totalRequests.get(key) ?? 0) + request.amount
    )
  }

  const requested = new Map<string, number>()
  const received = new Map<string, number>()

  for (const request of requests) {

    const key = `${request.kind}:${request.target}`

    const available = request.kind === 'plant'
      ? availablePlants.get(request.target) ?? 0
      : availableSpecies.get(request.target) ?? 0

    const total = totalRequests.get(key) ?? 0

    const harvestRate = request.kind === 'plant'
      ? BALANCE.feeding.plantHarvestRate
      : BALANCE.feeding.preyHarvestRate

    const densityFactor = clamp(
      available / BALANCE.feeding.lowDensityThreshold,
      0, 1
    )

    const harvestable =
      available * harvestRate * densityFactor

    const factor = total > 0
      ? clamp(harvestable / total, 0, 1)
      : 1

    const consumed = request.amount * factor

    requested.set(
      request.consumer,
      (requested.get(request.consumer) ?? 0) +
      request.amount
    )

    received.set(
      request.consumer,
      (received.get(request.consumer) ?? 0) +
      consumed
    )

    const losses = request.kind === 'plant'
      ? plantLoss
      : preyLoss

    losses.set(
      request.target,
      (losses.get(request.target) ?? 0) + consumed
    )
  }

  for (const [name, demand] of requested) {

    foodFactors.set(
      name,
      demand > 0
        ? clamp((received.get(name) ?? 0) / demand, 0, 1)
        : 1
    )
  }

  // ======================================================
  // 植物攝食損失
  // ======================================================

  next.plants = plants.map(plant => {

    const loss = Math.round(
      plantLoss.get(plant.id) ?? 0
    )

    const population = Math.max(
      0, plant.population - loss
    )

    let status: typeof plant.status = 'stable'

    if (population === 0) {
      status = 'extinct'
    } else if (population > plant.previousPopulation) {
      status = 'growing'
    } else if (population < plant.previousPopulation) {
      status = 'declining'
    }

    return {
      ...plant,
      population,
      status,
    }
  })

  // ======================================================
  // 生物食物不足與捕食損失
  // ======================================================

  const habitat = clamp(
    (availablePlants.get('plant-004') ?? 0) / 100,
    0, 1
  )

  next.species = next.species.map(animal => {

    if (animal.population <= 0) {
      return { ...animal, population: 0, status: 'extinct' }
    }

    const foodFactor = foodFactors.get(animal.name) ?? 1

    const starvation = populationLoss(
      animal.population,
      animal.population *
      (1 - foodFactor) *
      BALANCE.species.starvationRate *
      (1 - getFoodEfficiency(animal) * 0.25),
      foodFactor <
        BALANCE.species.severeFoodThreshold
    )

    const predation = Math.round(
      preyLoss.get(animal.name) ?? 0
    )

    // 浮空藤不足時，螢羽鳥受到棲地壓力

    const habitatLoss = animal.name === '螢羽鳥'
      ? Math.round(
          animal.population * (1 - habitat) * 0.008
        )
      : 0

    const population = Math.max(
      0,
      animal.population -
      starvation -
      predation -
      habitatLoss
    )

    let status = animal.status

    if (population === 0) {
      status = 'extinct'
    } else if (population < animal.population) {
      status = 'declining'
    }

    return {
      ...animal,
      population,
      status,
    }
  })

  // ======================================================
  // 植物對自然環境與資源的回饋
  // ======================================================

  const metrics = getEcosystemMetrics(next)

  next.resources.food = round2(clamp(
    next.resources.food + metrics.foodSupport,
    0, 2000
  ))

  next.resources.energy = round2(clamp(
    next.resources.energy + metrics.energySupport,
    0, 1000
  ))

  next.resources.wood = round2(clamp(
    next.resources.wood + metrics.woodSupport,
    0, 1500
  ))

  next.environment.water = round2(clamp(
    next.environment.water + metrics.waterSupport,
    0, 100
  ))

  next.environment.soilFertility = round2(clamp(
    next.environment.soilFertility + metrics.soilSupport,
    0, 100
  ))

  next.environment.stability = round2(clamp(
    next.environment.stability + metrics.stabilitySupport,
    0, 100
  ))

  return next
}
