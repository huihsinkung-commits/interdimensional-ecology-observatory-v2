
// AI 協助：ChatGPT
// 虛構植物設定與簡化遊戲適應度模型

import type { Environment } from '../types/world'

export interface PlantDefinition {
  id: string
  name: string
  scientificName: string
  icon: string
  habitat: string
  description: string
  ecologicalRole: string
  temperature: number
  water: number
  fertility: number
  stability: number
  color: string
}

export const PLANTS: PlantDefinition[] = [
  {
    id: 'plant-001',
    name: '星光蕨',
    scientificName: 'Astral Fern',
    icon: '🌿',
    habitat: '潮濕森林',
    description: '夜間會散發藍綠色微光的異界蕨類。',
    ecologicalRole: '提供基礎食物與小型生物棲地。',
    temperature: 22,
    water: 85,
    fertility: 70,
    stability: 65,
    color: '#60d9b5',
  },
  {
    id: 'plant-002',
    name: '赤晶花',
    scientificName: 'Crimson Crystal Bloom',
    icon: '🌺',
    habitat: '高溫乾燥地區',
    description: '花瓣具有晶體結構，能儲存環境能量。',
    ecologicalRole: '提供特殊能源。',
    temperature: 36,
    water: 25,
    fertility: 40,
    stability: 55,
    color: '#ff8585',
  },
  {
    id: 'plant-003',
    name: '月光苔',
    scientificName: 'Lunar Moss',
    icon: '🍀',
    habitat: '低溫潮濕地區',
    description: '在低溫環境形成銀藍色的苔蘚群落。',
    ecologicalRole: '保留水分並改善土壤環境。',
    temperature: 12,
    water: 90,
    fertility: 55,
    stability: 70,
    color: '#a5b4fc',
  },
  {
    id: 'plant-004',
    name: '浮空藤',
    scientificName: 'Aether Vine',
    icon: '🍃',
    habitat: '穩定的浮空島嶼',
    description: '能沿著異界能量流向空中延伸的藤蔓。',
    ecologicalRole: '提供飛行生物的棲息空間。',
    temperature: 24,
    water: 60,
    fertility: 65,
    stability: 95,
    color: '#c4a5ff',
  },
  {
    id: 'plant-005',
    name: '生命古樹',
    scientificName: 'Ancient Life Tree',
    icon: '🌳',
    habitat: '高肥沃度森林',
    description: '具有漫長生命週期的巨型異界樹木。',
    ecologicalRole: '維持生態平衡與森林結構。',
    temperature: 23,
    water: 75,
    fertility: 95,
    stability: 90,
    color: '#e7cf83',
  },
]

// 將適應程度限制於 0 至 100
function clamp(value: number) {
  return Math.max(0, Math.min(100, value))
}

// 根據既有世界環境計算植物適應度
export function calculatePlantSuitability(
  plant: PlantDefinition,
  env: Environment
): number {

  const temperatureScore = clamp(
    100 - Math.abs(env.temperature - plant.temperature) * 3
  )

  const waterScore = clamp(
    100 - Math.abs(env.water - plant.water)
  )

  const fertilityScore = clamp(
    100 - Math.abs(env.soilFertility - plant.fertility)
  )

  const stabilityScore = clamp(
    100 - Math.abs(env.stability - plant.stability)
  )

  return Math.round(
    temperatureScore * 0.35 +
    waterScore * 0.30 +
    fertilityScore * 0.20 +
    stabilityScore * 0.15
  )
}

export function plantCondition(score: number): string {
  if (score >= 85) return '極佳'
  if (score >= 70) return '良好'
  if (score >= 50) return '適應中'
  if (score >= 30) return '環境壓力'
  return '生存危機'
}
