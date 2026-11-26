
// AI 協助：ChatGPT
// V6.1 虛構世界生態平衡參數
// 以下數值為遊戲設計參數，並非科學預測。

export const BALANCE = {

  civilization: {
    baseCapacity: 2200,
    growthRate: 0.025,
    shortageRate: 0.045,
    crowdingRate: 0.035,
  },

  species: {
    defaultCapacity: 500,
    crowdingRate: 0.055,
    starvationRate: 0.12,
    severeFoodThreshold: 0.25,
  },

  feeding: {
    plantHarvestRate: 0.035,
    preyHarvestRate: 0.025,
    lowDensityThreshold: 30,
  },

  evolution: {
    foodBonus: 0.35,
    foodEvolutionSpeed: 0.65,
  },

  health: {
    biodiversity: 0.20,
    vegetation: 0.15,
    animalPopulation: 0.20,
    resourceSecurity: 0.20,
    foodWeb: 0.15,
    stability: 0.10,
  },

} as const

export const SPECIES_CAPACITY: Record<string, number> = {
  'sp-001': 450,
  'sp-002': 650,
  'sp-003': 300,
  'sp-004': 850,
  'sp-005': 180,
}

// 嚴重且持續的壓力不能因整數取整而完全消失。
// 僅在呼叫端確認嚴重壓力時使用最低損失。

export function populationLoss(
  population: number,
  rawLoss: number,
  severePressure = false
): number {

  if (population <= 0 || rawLoss <= 0) return 0

  const loss = Math.round(rawLoss)

  return Math.min(
    population,
    severePressure ? Math.max(1, loss) : loss
  )
}
