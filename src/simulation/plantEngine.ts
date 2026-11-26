
// AI 協助：ChatGPT
// 虛構植物族群演化模型

import type {
  Environment,
  PlantPopulation,
  WorldState,
} from '../types/world'

import {
  PLANTS,
  calculatePlantSuitability,
} from '../data/plantData.ts'

// 植物族群模擬參數
export const PLANT_PARAMETERS: Record<
  string,
  {
    initial: number
    capacity: number
    growthRate: number
  }
> = {
  'plant-001': {
    initial: 180,
    capacity: 1200,
    growthRate: 0.08,
  },
  'plant-002': {
    initial: 80,
    capacity: 600,
    growthRate: 0.075,
  },
  'plant-003': {
    initial: 320,
    capacity: 2000,
    growthRate: 0.10,
  },
  'plant-004': {
    initial: 100,
    capacity: 800,
    growthRate: 0.06,
  },
  'plant-005': {
    initial: 25,
    capacity: 200,
    growthRate: 0.035,
  },
}

// 建立初始植物族群
export function createInitialPlants(): PlantPopulation[] {
  return PLANTS.map(plant => ({
    id: plant.id,
    population: PLANT_PARAMETERS[plant.id].initial,
    previousPopulation: PLANT_PARAMETERS[plant.id].initial,
    status: 'stable',
  }))
}

// 舊版世界缺少植物資料時使用初始設定
export function getPlants(
  world: WorldState
): PlantPopulation[] {
  return world.plants ?? createInitialPlants()
}

// 計算植物的下一日族群
export function advancePlants(
  populations: PlantPopulation[],
  environment: Environment
): PlantPopulation[] {

  return populations.map(current => {

    const plant = PLANTS.find(
      item => item.id === current.id
    )

    const parameters = PLANT_PARAMETERS[current.id]

    if (!plant || !parameters) {
      return { ...current }
    }

    // 滅絕後不會自行復活
    if (current.population <= 0) {
      return {
        ...current,
        population: 0,
        previousPopulation: 0,
        status: 'extinct',
      }
    }

    const suitability =
      calculatePlantSuitability(plant, environment) / 100

    // 環境越差，實際承載量越低
    const capacity = Math.max(
      1,
      Math.round(
        parameters.capacity *
        (0.15 + suitability * 0.85)
      )
    )

    // 繁殖受到適應度與族群密度影響
    const growth =
      parameters.growthRate *
      suitability *
      Math.max(
        0,
        1 - current.population / capacity
      )

    // 環境壓力
    const stress =
      Math.max(0, 0.70 - suitability) * 0.16

    // 超過承載量時產生競爭壓力
    const crowding =
      Math.max(
        0,
        current.population / capacity - 1
      ) * 0.08

    const growthRate = growth - stress - crowding

    const rawChange =
      current.population * growthRate

    // 避免小族群因整數四捨五入而永遠不變
    let change = Math.round(rawChange)

    if (change === 0 && growthRate < -0.005) {
      change = -1
    }

    if (change === 0 && growthRate > 0.015) {
      change = 1
    }

    const population = Math.max(
      0,
      current.population + change
    )

    let status: PlantPopulation['status'] = 'stable'

    if (population === 0) {
      status = 'extinct'
    } else if (population > current.population) {
      status = 'growing'
    } else if (population < current.population) {
      status = 'declining'
    }

    return {
      ...current,
      previousPopulation: current.population,
      population,
      status,
    }
  })
}

// 世界融合：依照來源權重計算植物族群
export function fusePlants(
  worldA: WorldState,
  worldB: WorldState,
  weightA: number
): PlantPopulation[] {

  const plantsA = getPlants(worldA)
  const plantsB = getPlants(worldB)

  return PLANTS.map(plant => {

    const a = plantsA.find(
      item => item.id === plant.id
    )?.population ?? 0

    const b = plantsB.find(
      item => item.id === plant.id
    )?.population ?? 0

    const population = Math.max(
      0,
      Math.round(a * weightA + b * (1 - weightA))
    )

    return {
      id: plant.id,
      population,
      previousPopulation: population,
      status: population === 0 ? 'extinct' : 'stable',
    }
  })
}
