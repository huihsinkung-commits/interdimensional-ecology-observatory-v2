// AI 協助：ChatGPT

import { useState } from 'react'
import { useWorld } from '../context/WorldContext'

import {
  getObservations,
  getMetricGroups,
  getResearchFindings,
  getOriginText,
  formatValue,
  createExtendedReport,
  createCrossWorldReport,
  type Observation,
  type ResearchMetric,
} from '../simulation/researchEngine'

import { getEcosystemMetrics } from '../simulation/ecosystemEngine'

import './ResearchReportCenter.css'

function downloadReport(name: string, report: string) {

  const blob = new Blob(
    ['\uFEFF', report],
    { type: 'text/markdown;charset=utf-8' }
  )

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = name.replace(/[\\/:*?"<>|]/g, '_') + '.md'

  document.body.appendChild(link)
  link.click()
  link.remove()

  window.setTimeout(
    () => URL.revokeObjectURL(url),
    1000
  )
}

function ObservationChart({
  observations,
  metric,
}: {
  observations: Observation[]
  metric: ResearchMetric
}) {

  const [selectedId, setSelectedId] = useState('current')

  const points = observations.flatMap(point => {
    const value = metric.read(point.world)

    return value === null || !Number.isFinite(value)
      ? []
      : [{ ...point, value }]
  })

  if (!points.length) {
    return (
      <div className="rr-empty">
        目前沒有此指標的實際觀測資料。
      </div>
    )
  }

  const minDay = Math.min(...points.map(p => p.day))
  const maxDay = Math.max(...points.map(p => p.day))

  const minValue = Math.min(
    0, ...points.map(p => p.value)
  )

  const maxValue = Math.max(
    metric.unit === '%' ? 100 : 1,
    ...points.map(p => p.value)
  )

  const x = (day: number) =>
    minDay === maxDay
      ? 380
      : 80 + (day - minDay) /
        (maxDay - minDay) * 620

  const y = (value: number) =>
    235 - (value - minValue) /
      Math.max(1, maxValue - minValue) * 200

  const selected = points.find(
    point => point.id === selectedId
  ) ?? points[points.length - 1]

  const colors: Record<string, string> = {
    auto: '#7db9ef',
    manual: '#79cda1',
    safety: '#dfc17c',
    current: '#c4a5ff',
  }

  const ticks = Array.from(
    { length: 5 },
    (_, i) => minValue +
      (maxValue - minValue) * i / 4
  )

  const dayTicks = [...new Set(
    Array.from({ length: 5 }, (_, i) =>
      Math.round(minDay + (maxDay - minDay) * i / 4)
    )
  )]

  return (
    <div className="rr-chart">
      <h4>{metric.label}・歷史觀測分布</h4>

      <svg
        viewBox="0 0 750 280"
        role="img"
        aria-label={metric.label + '歷史觀測點圖'}
      >
        {ticks.map(value => (
          <g key={value}>
            <line
              x1="80"
              x2="700"
              y1={y(value)}
              y2={y(value)}
              stroke="#ffffff20"
            />
            <text
              x="70"
              y={y(value) + 4}
              textAnchor="end"
              fill="#a9bacb"
              fontSize="12"
            >
              {formatValue(value, metric.unit)}
            </text>
          </g>
        ))}

        {dayTicks.map(day => (
          <text
            key={day}
            x={x(day)}
            y="260"
            textAnchor="middle"
            fill="#a9bacb"
            fontSize="12"
          >
            {day}天
          </text>
        ))}

        {points.map(point => (
          <circle
            key={point.id}
            cx={x(point.day)}
            cy={y(point.value)}
            r={selected.id === point.id ? 8 : 5}
            fill={colors[point.kind] ?? '#ffffff'}
            stroke={selected.id === point.id ? '#fff' : 'none'}
            tabIndex={0}
            role="button"
            aria-label={`${point.name}：${formatValue(
              point.value, metric.unit
            )}`}
            onClick={() => setSelectedId(point.id)}
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                setSelectedId(point.id)
              }
            }}
          >
            <title>
              {point.name}：
              {formatValue(point.value, metric.unit)}
            </title>
          </circle>
        ))}
      </svg>

      <div className="rr-legend">
        <span>🔵 自動節點</span>
        <span>🟢 手動節點</span>
        <span>🟡 安全備份</span>
        <span>🟣 目前狀態</span>
      </div>

      <div className="rr-selected">
        <span>{selected.name}・第 {selected.day} 天</span>
        <strong>
          {formatValue(selected.value, metric.unit)}
        </strong>
      </div>

      <p className="rr-note">
        各點為獨立觀測快照。
        回溯前後資料不直接連線；
        缺少紀錄的數值不補入圖中。
      </p>
    </div>
  )
}

export default function ResearchReportCenter() {

  const { branches, activeBranchId } = useWorld()

  const [branchId, setBranchId] = useState('')
  const [compareId, setCompareId] = useState('')
  const [groupIndex, setGroupIndex] = useState(0)
  const [metricIndex, setMetricIndex] = useState(0)

  const branch = branches.find(b => b.id === branchId)
    ?? branches.find(b => b.id === activeBranchId)
    ?? branches[0]

  const otherBranches = branches.filter(
    b => b.id !== branch.id
  )

  const compareBranch = otherBranches.find(
    b => b.id === compareId
  ) ?? otherBranches[0]

  const observations = getObservations(branch)
  const groups = getMetricGroups(observations)

  const group = groups[groupIndex] ?? groups[0]
  const metric = group.metrics[metricIndex] ?? group.metrics[0]

  const world = branch.world

  const eco = world.plants === undefined
    ? null
    : getEcosystemMetrics(world)

  const findings = getResearchFindings(branch)

  const cards = [
    ['世界日期', `第 ${world.info.time} 天`],
    ['歷史觀測節點', `${branch.historyNodes.length} 筆`],
    ['生態健康度', eco ? `${eco.health}%` : '未記錄'],
    ['存活動植物類群',
      eco
        ? `${eco.livingPlants + eco.livingSpecies} / ${
            (world.plants?.length ?? 0) + world.species.length
          }`
        : '未記錄'
    ],
    ['植物總數', eco ? formatValue(eco.totalPlants, ' 株') : '未記錄'],
    ['生物總數', formatValue(
      world.species.reduce((sum, s) => sum + s.population, 0)
    )],
  ]

  return (
    <section className="rr-center">

      <header className="rr-header">
        <p>INTERDIMENSIONAL RESEARCH REPORT V6</p>
        <h2>世界演化研究報告中心</h2>
        <span>觀測、分析、記錄與研究成果匯出</span>
      </header>

      <label className="rr-field">
        研究世界
        <select
          value={branch.id}
          onChange={event => {
            setBranchId(event.target.value)
            setGroupIndex(0)
            setMetricIndex(0)
          }}
        >
          {branches.map(item => (
            <option key={item.id} value={item.id}>
              {item.name}{item.archived ? '（已封存）' : ''}
            </option>
          ))}
        </select>
      </label>

      <div className="rr-origin">
        世界來源：{getOriginText(branch)}
      </div>

      <div className="rr-grid">
        {cards.map(([label, value]) => (
          <article key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </div>

      <h3>歷史演化觀測</h3>

      <div className="rr-select-grid">

        <label className="rr-field">
          研究類別
          <select
            value={groups.indexOf(group)}
            onChange={event => {
              setGroupIndex(Number(event.target.value))
              setMetricIndex(0)
            }}
          >
            {groups.map((item, index) => (
              <option key={item.label} value={index}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="rr-field">
          觀測指標
          <select
            value={group.metrics.indexOf(metric)}
            onChange={event =>
              setMetricIndex(Number(event.target.value))
            }
          >
            {group.metrics.map((item, index) => (
              <option key={item.id} value={index}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

      </div>

      {branch.historyNodes.length === 0 && (
        <p className="rr-note">
          尚無歷史節點。目前僅能呈現世界當下狀態。
          可推進世界時間或建立手動歷史節點。
        </p>
      )}

      <ObservationChart
        key={branch.id + metric.id}
        observations={observations}
        metric={metric}
      />

      <details className="rr-details">
        <summary>查看完整觀測數值</summary>

        <div className="rr-table-wrap">
          <table>
            <thead>
              <tr>
                <th>世界日期</th>
                <th>節點名稱</th>
                <th>{metric.label}</th>
              </tr>
            </thead>
            <tbody>
              {observations.map(point => (
                <tr key={point.id}>
                  <td>第 {point.day} 天</td>
                  <td>{point.name}</td>
                  <td>
                    {formatValue(
                      metric.read(point.world),
                      metric.unit
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <h3>重大研究發現</h3>

      <div className="rr-findings">
        {findings.map((item, index) => (
          <article key={index}>
            <span>◈</span>
            <p>{item}</p>
          </article>
        ))}
      </div>

      <h3>研究成果匯出</h3>

      <button
        className="rr-download"
        type="button"
        onClick={() => downloadReport(
          branch.name + '_世界研究報告',
          createExtendedReport(branch, branches)
        )}
      >
        ↓ 下載完整世界研究報告（Markdown）
      </button>

      <div className="rr-export">

        <h4>平行世界比較研究報告</h4>

        {compareBranch ? (
          <>
            <label className="rr-field">
              比較對象
              <select
                value={compareBranch.id}
                onChange={event =>
                  setCompareId(event.target.value)
                }
              >
                {otherBranches.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <p className="rr-note">
              {branch.name}（第 {world.info.time} 天）
              × {compareBranch.name}
              （第 {compareBranch.world.info.time} 天）
            </p>

            {world.info.time !== compareBranch.world.info.time && (
              <p className="rr-note">
                注意：兩世界演化天數不同。
              </p>
            )}

            <button
              className="rr-download"
              type="button"
              onClick={() => downloadReport(
                branch.name + '_' +
                compareBranch.name + '_比較研究報告',
                createCrossWorldReport(branch, compareBranch)
              )}
            >
              ↓ 下載平行世界比較研究報告
            </button>
          </>
        ) : (
          <p className="rr-note">
            建立第二個世界後，即可匯出比較報告。
          </p>
        )}

      </div>

      <footer className="rr-note">
        研究報告為唯讀分析，不修改任何世界資料。
        所有數值均屬虛構遊戲模擬。
      </footer>

    </section>
  )
}
