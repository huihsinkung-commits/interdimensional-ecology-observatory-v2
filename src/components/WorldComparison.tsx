
// AI 協助：ChatGPT
// V5 平行世界比較研究中心

import { useState } from 'react'
import { useWorld } from '../context/WorldContext'

import type { WorldBranch } from '../storage/worldSave'

import {
  compareWorlds,
  compareSpeciesEvolution,
  createComparisonSummary,
  getBranchOrigin,
  type ComparisonRow,
} from '../simulation/comparisonEngine'

import './WorldComparison.css'

function format(value: number | null, unit = '') {

  if (value === null) return '無資料'

  return (
    value.toLocaleString('zh-TW', {
      maximumFractionDigits: 2,
    }) + unit
  )
}

// ======================================================
// 一、通用比較表格
// ======================================================

function ComparisonTable({
  title,
  rows,
  nameA,
  nameB,
  bars = false,
}: {
  title: string
  rows: ComparisonRow[]
  nameA: string
  nameB: string
  bars?: boolean
}) {

  const maximum = Math.max(
    1,
    ...rows.flatMap(item => [
      Math.abs(item.a ?? 0),
      Math.abs(item.b ?? 0),
    ])
  )

  return (
    <section className="wc-section">

      <h3>{title}</h3>

      <div className="wc-table-scroll">

        <table className="wc-table">

          <thead>
            <tr>
              <th>觀測項目</th>
              <th className="wc-a">{nameA}</th>
              <th className="wc-b">{nameB}</th>
              <th>B − A</th>
            </tr>
          </thead>

          <tbody>

            {rows.map(item => {

              const difference =
                item.a === null || item.b === null
                  ? null
                  : Number(
                      (item.b - item.a).toFixed(2)
                    )

              const unit = item.unit === '%'
                ? ' 個百分點'
                : item.unit

              return (
                <tr key={item.id}>

                  <td>{item.label}</td>

                  <td>

                    <strong className="wc-a">
                      {format(item.a, item.unit)}
                    </strong>

                    {item.statusA && (
                      <small>{item.statusA}</small>
                    )}

                    {bars && item.a !== null && (
                      <div className="wc-track">
                        <div
                          className="wc-bar-a"
                          style={{
                            width:
                              `${item.a / maximum * 100}%`,
                          }}
                        />
                      </div>
                    )}

                  </td>

                  <td>

                    <strong className="wc-b">
                      {format(item.b, item.unit)}
                    </strong>

                    {item.statusB && (
                      <small>{item.statusB}</small>
                    )}

                    {bars && item.b !== null && (
                      <div className="wc-track">
                        <div
                          className="wc-bar-b"
                          style={{
                            width:
                              `${item.b / maximum * 100}%`,
                          }}
                        />
                      </div>
                    )}

                  </td>

                  <td>
                    {difference !== null &&
                     difference > 0 ? '+' : ''}
                    {format(difference, unit)}
                  </td>

                </tr>
              )
            })}

          </tbody>

        </table>

      </div>

      {rows.length === 0 && (
        <p>目前沒有可供比較的資料。</p>
      )}

    </section>
  )
}

// ======================================================
// 二、世界基本資料卡
// ======================================================

function WorldCard({
  branch,
  side,
  health,
  plants,
  species,
}: {
  branch: WorldBranch
  side: 'a' | 'b'
  health: number
  plants: number
  species: number
}) {

  return (
    <article className={`wc-world-card wc-world-${side}`}>

      <span className="wc-kicker">
        WORLD {side.toUpperCase()}
      </span>

      <h3>{branch.name}</h3>

      <p>演化第 {branch.world.info.time} 天</p>

      <p>
        狀態：
        {branch.archived
          ? '已封存'
          : branch.world.info.status === 'running'
            ? '運行中'
            : '已暫停'}
      </p>

      <p>來源：{getBranchOrigin(branch)}</p>

      <div className="wc-world-metrics">

        <div>
          <span>環境溫度</span>
          <strong>
            {branch.world.environment.temperature}°C
          </strong>
        </div>

        <div>
          <span>生態健康度</span>
          <strong>{health}%</strong>
        </div>

        <div>
          <span>植物總數</span>
          <strong>{format(plants)}</strong>
        </div>

        <div>
          <span>生物總數</span>
          <strong>{format(species)}</strong>
        </div>

      </div>

    </article>
  )
}

// ======================================================
// 三、平行世界比較主介面
// ======================================================

export default function WorldComparison() {

  const { branches, activeBranchId } = useWorld()

  const [idA, setIdA] = useState(activeBranchId)
  const [idB, setIdB] = useState(
    branches.find(
      item => item.id !== activeBranchId
    )?.id ?? ''
  )

  const [speciesId, setSpeciesId] = useState('')

  const [tab, setTab] = useState<
    'environment' |
    'population' |
    'evolution' |
    'civilization'
  >('environment')

  // 若世界不存在，安全回到可用世界

  const a =
    branches.find(item => item.id === idA) ??
    branches[0]

  const b =
    branches.find(
      item => item.id === idB && item.id !== a?.id
    ) ??
    branches.find(item => item.id !== a?.id)

  if (!a || !b) {

    return (
      <section className="wc-center">

        <p className="wc-kicker">
          INTERDIMENSIONAL COMPARISON CENTER
        </p>

        <h2>平行世界比較研究中心</h2>

        <div className="wc-notice">
          目前至少需要兩個世界才能進行比較。
          請先透過平行世界管理功能建立新的分支。
        </div>

      </section>
    )
  }

  const data = compareWorlds(a, b)

  const summary = createComparisonSummary(a, b)

  const commonSpecies = data.species.filter(
    item => item.a !== null && item.b !== null
  )

  const selectedSpecies =
    commonSpecies.find(item => item.id === speciesId) ??
    commonSpecies[0]

  const evolution = selectedSpecies
    ? compareSpeciesEvolution(
        a, b, selectedSpecies.id
      )
    : null

  const tabs = [
    { id: 'environment', label: '環境與資源' },
    { id: 'population', label: '植物與生物' },
    { id: 'evolution', label: '物種演化' },
    { id: 'civilization', label: '文明發展' },
  ] as const

  return (
    <section className="wc-center">

      <header className="wc-header">

        <p className="wc-kicker">
          INTERDIMENSIONAL COMPARISON CENTER
        </p>

        <h2>平行世界比較研究中心</h2>

        <p>
          選擇兩個不同世界，
          比較環境、生態、族群與演化結果。
        </p>

      </header>

      <div className="wc-selectors">

        <label>
          <span className="wc-a">世界 A</span>

          <select
            value={a.id}
            onChange={event =>
              setIdA(event.target.value)
            }
          >

            {branches.map(branch => (
              <option
                key={branch.id}
                value={branch.id}
                disabled={branch.id === b.id}
              >
                {branch.name}
                {branch.archived ? '（已封存）' : ''}
              </option>
            ))}

          </select>
        </label>

        <button
          type="button"
          className="wc-swap"
          onClick={() => {
            setIdA(b.id)
            setIdB(a.id)
          }}
        >
          ⇄ 交換
        </button>

        <label>
          <span className="wc-b">世界 B</span>

          <select
            value={b.id}
            onChange={event =>
              setIdB(event.target.value)
            }
          >

            {branches.map(branch => (
              <option
                key={branch.id}
                value={branch.id}
                disabled={branch.id === a.id}
              >
                {branch.name}
                {branch.archived ? '（已封存）' : ''}
              </option>
            ))}

          </select>
        </label>

      </div>

      <div className="wc-world-grid">

        <WorldCard
          branch={a}
          side="a"
          health={data.healthA}
          plants={data.totalPlantsA}
          species={data.totalSpeciesA}
        />

        <WorldCard
          branch={b}
          side="b"
          health={data.healthB}
          plants={data.totalPlantsB}
          species={data.totalSpeciesB}
        />

      </div>

      {data.dayDifference > 0 && (
        <div className="wc-notice">
          ⚠ 世界時間相差 {data.dayDifference} 天。
          請注意演化時間可能影響比較結果。
        </div>
      )}

      {(!a.world.plants || !b.world.plants) && (
        <div className="wc-notice">
          部分舊版世界缺少植物紀錄，
          目前以初始植物設定補足。
        </div>
      )}

      <div className="wc-tabs">

        {tabs.map(item => (
          <button
            type="button"
            key={item.id}
            aria-pressed={tab === item.id}
            className={
              tab === item.id ? 'wc-tab-active' : ''
            }
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}

      </div>

      {/* 環境、資源與生態健康 */}

      {tab === 'environment' && (

        <>

          <ComparisonTable
            title="環境條件比較"
            rows={data.environment}
            nameA={a.name}
            nameB={b.name}
          />

          <ComparisonTable
            title="世界資源比較"
            rows={data.resources}
            nameA={a.name}
            nameB={b.name}
            bars
          />

          <ComparisonTable
            title="生態健康指標比較"
            rows={data.ecology}
            nameA={a.name}
            nameB={b.name}
          />

          <p className="wc-footnote">
            存活類群比例為遊戲中的簡化多樣性指標，
            不等同真實生態學的多樣性指數。
          </p>

        </>
      )}

      {/* 植物與生物族群 */}

      {tab === 'population' && (

        <>

          <ComparisonTable
            title="植物族群比較"
            rows={data.plants}
            nameA={a.name}
            nameB={b.name}
            bars
          />

          <ComparisonTable
            title="生物族群比較"
            rows={data.species}
            nameA={a.name}
            nameB={b.name}
            bars
          />

        </>
      )}

      {/* 物種演化比較 */}

      {tab === 'evolution' && (

        <section className="wc-section">

          <h3>物種演化能力比較</h3>

          {commonSpecies.length > 0 ? (

            <label className="wc-species-select">

              選擇共同物種

              <select
                value={selectedSpecies?.id ?? ''}
                onChange={event =>
                  setSpeciesId(event.target.value)
                }
              >

                {commonSpecies.map(item => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.label}
                  </option>
                ))}

              </select>

            </label>

          ) : (
            <p>兩個世界沒有共同物種資料。</p>
          )}

          {evolution && (

            <>

              <div className="wc-world-grid">

                <article className="wc-type-card wc-world-a">

                  <span className="wc-a">{a.name}</span>

                  <h3>{evolution.typeA}</h3>

                  <p>
                    演化累積值：
                    {format(evolution.experienceA)}
                  </p>

                  <p>
                    族群數量：
                    {format(evolution.populationA)}
                  </p>

                </article>

                <article className="wc-type-card wc-world-b">

                  <span className="wc-b">{b.name}</span>

                  <h3>{evolution.typeB}</h3>

                  <p>
                    演化累積值：
                    {format(evolution.experienceB)}
                  </p>

                  <p>
                    族群數量：
                    {format(evolution.populationB)}
                  </p>

                </article>

              </div>

              {evolution.traits.map(item => (

                <div
                  key={item.id}
                  className="wc-trait"
                >

                  <h4>{item.label}</h4>

                  <div className="wc-trait-line">

                    <span className="wc-a">A</span>

                    <div className="wc-track">

                      <div
                        className="wc-bar-a"
                        style={{
                          width: `${item.a ?? 0}%`,
                        }}
                      />

                    </div>

                    <strong>
                      {format(item.a, '%')}
                    </strong>

                  </div>

                  <small>
                    先天：{item.baselineA}%｜
                    後天：+{item.gainA.toFixed(1)}
                  </small>

                  <div className="wc-trait-line">

                    <span className="wc-b">B</span>

                    <div className="wc-track">

                      <div
                        className="wc-bar-b"
                        style={{
                          width: `${item.b ?? 0}%`,
                        }}
                      />

                    </div>

                    <strong>
                      {format(item.b, '%')}
                    </strong>

                  </div>

                  <small>
                    先天：{item.baselineB}%｜
                    後天：+{item.gainB.toFixed(1)}
                  </small>

                </div>

              ))}

              <p className="wc-footnote">
                舊版演化資料依照 V4.1 相容規則呈現；
                已滅絕物種仍可查看最後保留的能力資料。
              </p>

            </>
          )}

        </section>
      )}

      {/* 文明發展比較 */}

      {tab === 'civilization' && (

        <section className="wc-section">

          <h3>文明發展比較</h3>

          {data.civilizations.map(item => (

            <article
              key={item.id}
              className="wc-civilization"
            >

              <h4>{item.name}</h4>

              <div className="wc-world-grid">

                <div className="wc-type-card wc-world-a">

                  <strong className="wc-a">
                    {a.name}
                  </strong>

                  <p>
                    人口：{format(item.populationA)}
                  </p>

                  <p>階段：{item.stageA}</p>

                  <p>
                    科技：{format(item.technologyA)}
                  </p>

                </div>

                <div className="wc-type-card wc-world-b">

                  <strong className="wc-b">
                    {b.name}
                  </strong>

                  <p>
                    人口：{format(item.populationB)}
                  </p>

                  <p>階段：{item.stageB}</p>

                  <p>
                    科技：{format(item.technologyB)}
                  </p>

                </div>

              </div>

            </article>

          ))}

          {data.civilizations.length === 0 && (
            <p>目前沒有文明資料。</p>
          )}

        </section>
      )}

      {/* 自動研究摘要 */}

      <section className="wc-summary">

        <p className="wc-kicker">
          COMPARATIVE RESEARCH FINDINGS
        </p>

        <h3>研究差異摘要</h3>

        <ol>

          {summary.map((line, index) => (
            <li key={index}>{line}</li>
          ))}

        </ol>

      </section>

      <footer className="wc-footnote">

        比較研究為唯讀觀測功能，
        不會修改來源世界、推進時間或變更存檔。
        所有數值皆為虛構遊戲模型。

      </footer>

    </section>
  )
}
