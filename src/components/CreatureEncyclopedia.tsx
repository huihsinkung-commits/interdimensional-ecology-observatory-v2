import { useState } from 'react'
import { useWorld } from '../context/WorldContext'
import {
  getEvolution,
  getEvolutionType,
  getEvolutionSummary,
  getSurvivalFactors,
  getSpeciesProfile,
  getEvolutionGains,
} from '../simulation/evolutionEngine'

import './CreatureEncyclopedia.css'

type Filter = 'all' | 'stable' | 'growing' | 'declining' | 'extinct'
type Sort = 'population' | 'name' | 'temperature'

const CREATURE_ICONS: Record<string, string> = {
  '霧角鹿': '🦌',
  '螢羽鳥': '🕊️',
  '岩甲獸': '🦔',
  '月苔靈': '🌱',
  '赤尾狐': '🦊',
}

export default function CreatureEncyclopedia() {
  const { world } = useWorld()
  const [selectedId, setSelectedId] = useState('')
  const [query, setQuery] = useState('')
  const [filter] = useState<Filter>('all')
  const [sort] = useState<Sort>('population')

  const species = world.species
  const selected = species.find(item => item.id === selectedId) ?? species[0]

  const traits = selected
    ? getEvolution(selected)
    : null

  const survival = selected
    ? getSurvivalFactors(
        selected,
        world.environment,
        Math.max(0, Math.min(1, world.resources.food / 500))
      )
    : null

  const profile = selected
    ? getSpeciesProfile(selected)
    : null

  const gains = selected
    ? getEvolutionGains(selected)
    : []

  const statusLabels = {
    stable: '族群穩定',
    growing: '繁殖成長',
    declining: '族群衰退',
    extinct: '已滅絕',
  }

  const filtered = species
    .filter(item =>
      item.name.includes(query.trim()) &&
      (filter === 'all' || item.status === filter)
    )
    .sort((a, b) => {
      if (sort === 'name') {
        return a.name.localeCompare(b.name, 'zh-TW')
      }
      if (sort === 'temperature') {
        return a.preferredTemperature - b.preferredTemperature
      }
      return b.population - a.population
    })

  return (
    <section className="creature-book">
      <header className="creature-heading">
        <div>
          <h2>異界生物圖鑑</h2>
          <p>探索生命如何回應世界的變化</p>
        </div>
      </header>
      <div className="creature-summary">
        <span>物種數量：{species.length}</span>
        <span>已滅絕：{species.filter(item => item.population <= 0).length}</span>
      </div>
      <div className="creature-filters">
        <input
          placeholder="搜尋生物名稱"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </div>
      <div className="creature-grid">
        {filtered.map(item => (
          <button
            type="button"
            key={item.id}
            className={selected?.id === item.id ? 'creature-card active' : 'creature-card'}
            onClick={() => setSelectedId(item.id)}
          >
            <span className="creature-icon">{CREATURE_ICONS[item.name] ?? '✨'}</span>
            <strong>{item.name}</strong>
            <span>族群：{Math.round(item.population)}</span>
            <small className="creature-evolution-tag">
              {getEvolutionType(getEvolution(item), item.id)}
            </small>
          </button>
        ))}
      </div>

      {selected && traits && survival && (

        <section className="evolution-panel">

          <span className="evolution-kicker">
            SPECIES EVOLUTION MONITOR V4.1
          </span>

          <div className="evolution-heading">

            <span className="evolution-icon">
              {CREATURE_ICONS[selected.name] ?? '✨'}
            </span>

            <div>
              <h2>{selected.name}</h2>
              <p>{getEvolutionType(traits, selected.id)}</p>
            </div>

          </div>

          <div className="evolution-grid">

            <article>
              <span>目前族群數量</span>
              <strong>
                {selected.population.toLocaleString()}
              </strong>
            </article>

            <article>
              <span>生存狀態</span>
              <strong>
                {statusLabels[selected.status]}
              </strong>
            </article>

            <article>
              <span>演化累積值</span>
              <strong>{traits.experience}</strong>
            </article>

            <article>
              <span>原始適應溫度</span>
              <strong>
                {selected.preferredTemperature}°C
              </strong>
            </article>

            <article>
              <span>目前環境溫度</span>
              <strong>
                {world.environment.temperature}°C
              </strong>
            </article>

            <article>
              <span>目前溫度適應度</span>
              <strong>
                {Math.round(survival.temperatureFactor * 100)}%
              </strong>
            </article>

          </div>

          {profile && (
            <div className="evolution-profile">
              <h3>物種先天特性</h3>
              <p>{profile.description}</p>
              <strong>
                演化速度倍率：{profile.speed.toFixed(1)}×
              </strong>
            </div>
          )}

          <h3>物種演化能力</h3>

          <div className="evolution-legend">
            <span>
              <i style={{ background: '#528bce' }} />
              先天能力
            </span>
            <span>
              <i style={{ background: '#79cda1' }} />
              後天演化增幅
            </span>
          </div>

          <div className="evolution-traits">

            {gains.map(field => (

              <div key={field.key}>

                <div className="evolution-trait-label">

                  <span>{field.label}</span>

                  <strong>
                    {field.current.toFixed(1)}%
                    <small className="evolution-gain">
                      +{field.gained.toFixed(1)}
                    </small>
                  </strong>

                </div>

                <div className="evolution-track evolution-split">

                  <div style={{
                    width: `${field.baseline}%`,
                    background: '#528bce',
                  }} />

                  <div style={{
                    width: `${field.gained}%`,
                    background: '#79cda1',
                  }} />

                </div>

                <div className="evolution-trait-detail">
                  <span>
                    先天能力：{field.baseline}%
                  </span>
                  <span>
                    後天增幅：+{field.gained.toFixed(1)}
                  </span>
                </div>

              </div>

            ))}

          </div>

          <div className="evolution-observation">

            <h3>演化觀測摘要</h3>

            <p>{getEvolutionSummary(traits, selected.id)}</p>

            {selected.population === 0 && (
              <p>
                此物種已滅絕，演化能力不再累積。
              </p>
            )}

            <p>
              目前世界時間：第 {world.info.time} 天
            </p>

          </div>

          <p className="evolution-note">
            本系統採用虛構的族群長期適應模型，
            不代表真實遺傳與自然選擇機制。
          </p>

        </section>

      )}

    </section>
  )
}
