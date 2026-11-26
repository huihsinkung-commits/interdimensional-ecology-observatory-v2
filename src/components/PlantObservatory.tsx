
// AI 協助：ChatGPT
// 使用既有 WorldContext，不另外建立世界環境資料

import { useState } from 'react'
import { useWorld } from '../context/WorldContext'

import {
  PLANTS,
  calculatePlantSuitability,
  plantCondition,
} from '../data/plantData'

import {
  getPlants,
  PLANT_PARAMETERS,
} from '../simulation/plantEngine'

import {
  getEcosystemMetrics,
  FOOD_WEB,
} from '../simulation/ecosystemEngine'

import './PlantObservatory.css'

export default function PlantObservatory() {

  const { world, branches, activeBranchId } = useWorld()

  const [sortByScore, setSortByScore] = useState(false)

  const env = world.environment
  const ecosystem = getEcosystemMetrics(world)

  const populations = getPlants(world)

  const totalPlants = populations.reduce(
    (sum, plant) => sum + plant.population, 0
  )

  const extinctCount = populations.filter(
    plant => plant.population === 0
  ).length

  const statusLabels = {
    stable: '族群穩定',
    growing: '繁殖成長',
    declining: '族群衰退',
    extinct: '已滅絕',
  }

  const branch = branches.find(
    item => item.id === activeBranchId
  )

  const observations = PLANTS.map(plant => ({
    ...plant,
    score: calculatePlantSuitability(plant, env),
    population: populations.find(
      item => item.id === plant.id
    )?.population ?? 0,
    previousPopulation: populations.find(
      item => item.id === plant.id
    )?.previousPopulation ?? 0,
    status: populations.find(
      item => item.id === plant.id
    )?.status ?? 'extinct' as const,
  }))

  const displayed = sortByScore
    ? [...observations].sort((a, b) => b.score - a.score)
    : observations

  const average = Math.round(
    observations.reduce(
      (sum, plant) => sum + plant.score, 0
    ) / observations.length
  )

  const suitableCount = observations.filter(
    plant => plant.score >= 70
  ).length

  return (
    <section className="botany-lab">

      <header className="botany-header">
        <p className="botany-kicker">
          INTERDIMENSIONAL BOTANY LAB
        </p>
        <h2>🌱 異界植物研究所</h2>
        <p>
          探索植物與環境的關係，
          觀察不同世界的生態適應條件。
        </p>
        <div className="botany-world">
          🌐 {branch?.name ?? world.info.name}
          {' ・ '}
          第 {world.info.time} 天
        </div>
      </header>

      <section className="botany-ecosystem">

        <span className="botany-ecosystem-label">
          ECOSYSTEM MONITOR
        </span>

        <h2>生態循環觀測中心</h2>

        <div className="botany-health">

          <span>生態系統健康度</span>

          <strong>{ecosystem.health}%</strong>

          <div className="botany-health-track">
            <div style={{
              width: `${ecosystem.health}%`
            }} />
          </div>

          <p>
            {ecosystem.health >= 80
              ? '生態繁榮'
              : ecosystem.health >= 60
                ? '生態穩定'
                : ecosystem.health >= 40
                  ? '生態壓力'
                  : '生態危機'}
          </p>

        </div>

        <div className="botany-eco-grid">

          <article>
            <span>物種存續比例</span>
            <strong>{ecosystem.biodiversity}%</strong>
          </article>

          <article>
            <span>食物安全度</span>
            <strong>{ecosystem.foodSecurity}%</strong>
          </article>

          <article>
            <span>植被豐富度</span>
            <strong>{ecosystem.vegetation}%</strong>
          </article>

          <article>
            <span>預估每日食物供應</span>
            <strong>+{ecosystem.foodSupport}</strong>
          </article>

          <article>
            <span>預估每日能源供應</span>
            <strong>+{ecosystem.energySupport}</strong>
          </article>

          <article>
            <span>預估每日木材供應</span>
            <strong>+{ecosystem.woodSupport}</strong>
          </article>

          <article>
            <span>預估每日保水作用</span>
            <strong>+{ecosystem.waterSupport}</strong>
          </article>

          <article>
            <span>預估每日土壤修復</span>
            <strong>+{ecosystem.soilSupport}</strong>
          </article>

          <article>
            <span>預估每日環境穩定作用</span>
            <strong>+{ecosystem.stabilitySupport}</strong>
          </article>

        </div>

        <h3>異界食物鏈關係</h3>

        <div className="botany-foodweb">

          {FOOD_WEB.map(rule => (

            <article key={rule.name}>

              <div>
                <strong>{rule.name}</strong>
                <small>{rule.type}</small>
              </div>

              <span>←</span>

              <div>
                {[
                  ...rule.plants.map(id =>
                    PLANTS.find(plant => plant.id === id)?.name
                    ?? id
                  ),
                  ...rule.prey,
                ].join('、')}
              </div>

            </article>

          ))}

        </div>

        <p className="botany-eco-note">
          食物鏈箭頭表示食物來源。
          資源供應量為依目前植物數量計算的估計值，
          實際增加量受到每日演化與資源上限影響。
        </p>

      </section>

      <div className="botany-summary">
        <article>
          <span>植物族群總數</span>
          <strong>{totalPlants.toLocaleString()}</strong>
        </article>
        <article>
          <span>已滅絕植物</span>
          <strong>{extinctCount} 種</strong>
        </article>
        <article>
          <span>已登錄植物</span>
          <strong>{PLANTS.length} 種</strong>
        </article>
        <article>
          <span>平均環境適應度</span>
          <strong>{average}%</strong>
        </article>
        <article>
          <span>適合生長的植物</span>
          <strong>{suitableCount} 種</strong>
        </article>
      </div>

      <div className="botany-environment">
        <h3>目前世界環境</h3>

        <div className="botany-environment-grid">
          <span>🌡️ 溫度：{env.temperature.toFixed(1)}°C</span>
          <span>🌧️ 降雨：{env.rainfall.toFixed(1)}</span>
          <span>💧 水資源：{env.water.toFixed(1)}</span>
          <span>🌱 土壤：{env.soilFertility.toFixed(1)}</span>
          <span>⚖️ 穩定度：{env.stability.toFixed(1)}</span>
        </div>
      </div>

      <div className="botany-toolbar">
        <h3>異界植物觀測圖鑑</h3>
        <button
          type="button"
          aria-pressed={sortByScore}
          onClick={() => setSortByScore(value => !value)}
        >
          {sortByScore ? '恢復預設排序' : '依適應度排序'}
        </button>
      </div>

      <div className="botany-grid">

        {displayed.map(plant => (

          <article
            className="botany-card"
            key={plant.id}
            style={{ borderColor: plant.color + '55' }}
          >

            <div
              className="botany-specimen"
              style={{
                background:
                  `radial-gradient(circle, ${plant.color}33, transparent)`
              }}
            >
              <span>{plant.icon}</span>
            </div>

            <div className="botany-card-content">

              <small>{plant.id.toUpperCase()}</small>
              <h3>{plant.name}</h3>
              <p className="botany-scientific">
                {plant.scientificName}
              </p>

              <p>{plant.description}</p>

              <div className="botany-habitat">
                棲地：{plant.habitat}
              </div>

              <div className="botany-score">
                <span>環境適應度</span>
                <strong style={{ color: plant.color }}>
                  {plant.score}%
                </strong>
              </div>

              <div className="botany-track">
                <div style={{
                  width: `${plant.score}%`,
                  background: plant.color,
                }} />
              </div>

              <p style={{ color: plant.color }}>
                觀測判定：{plantCondition(plant.score)}
              </p>

              <div className="botany-population">
                <span>目前族群數量</span>
                <strong>
                  {plant.population.toLocaleString()}
                </strong>

                <div className="botany-population-status">
                  {statusLabels[plant.status]}
                  {' ・ '}
                  最近一次變化：
                  {plant.population - plant.previousPopulation > 0
                    ? '+' : ''}
                  {plant.population - plant.previousPopulation}
                </div>

                <small>
                  基礎承載量：
                  {PLANT_PARAMETERS[plant.id].capacity}
                </small>
              </div>

              <div className="botany-role">
                <strong>生態功能設定</strong>
                <p>{plant.ecologicalRole}</p>
              </div>

              <div className="botany-preferences">
                <span>適宜溫度 {plant.temperature}°C</span>
                <span>適宜水資源 {plant.water}</span>
                <span>適宜肥沃度 {plant.fertility}</span>
                <span>適宜穩定度 {plant.stability}</span>
              </div>

            </div>
          </article>
        ))}

      </div>

      <footer className="botany-note">
        研究備註：植物族群會隨世界時間自主繁殖或衰退。
        植物、生物與環境已建立每日生態循環機制。
        所有植物及數值皆為虛構模擬。
      </footer>

    </section>
  )
}
