import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CardArt from '../components/CardArt.jsx'
import CardDetail from '../components/CardDetail.jsx'
import { ISSUERS } from '../constants.js'
import { isTravelCard, travelSummary } from '../utils/travelCards.js'
import '../components/ComparisonChart.css'
import './TravelPage.css'

const FILTERS = [
  { key: 'lounge', label: 'Lounge access', test: (s) => s.lounge },
  { key: 'globalEntry', label: 'Global Entry / TSA credit', test: (s) => s.globalEntry },
  { key: 'credits', label: 'Travel credits', test: (s) => s.credits.length > 0 },
  { key: 'partners', label: 'Transfer partners', test: (s) => s.partnerCount > 0 },
  { key: 'noFee', label: '$0 annual fee', test: (s) => s.card.annualFee === 0 },
]

const yesNo = (value) =>
  value ? (
    <span className="travel-yes" aria-label="Yes">✓</span>
  ) : (
    <span className="travel-none" aria-label="Not listed">—</span>
  )

export default function TravelPage({ cards }) {
  const summaries = useMemo(() => cards.filter(isTravelCard).map(travelSummary), [cards])
  const [active, setActive] = useState([])
  const [sort, setSort] = useState('fee-asc')
  const [view, setView] = useState('bank')
  const [selectedId, setSelectedId] = useState(null)
  const detailRef = useRef(null)

  const visible = summaries
    .filter((s) => FILTERS.every((f) => !active.includes(f.key) || f.test(s)))
    .sort((a, b) => {
      const byFee = a.card.annualFee - b.card.annualFee
      return (sort === 'fee-asc' ? byFee : -byFee) || a.card.name.localeCompare(b.card.name)
    })
  const selected = visible.find((s) => s.card.id === selectedId)?.card
  // By bank: one group per issuer, in the sidebar's order, keeping the fee sort inside each.
  const groups =
    view === 'bank'
      ? ISSUERS.map((issuer) => ({
          issuer,
          rows: visible.filter((s) => s.card.issuer === issuer.name),
        })).filter((g) => g.rows.length > 0)
      : [{ issuer: null, rows: visible }]

  const toggle = (key) =>
    setActive((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))

  function select(id) {
    setSelectedId(id)
    // Wait for the detail panel to render before scrolling to it.
    requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const renderRow = (s) => (
    <tr key={s.card.id} className={s.card.id === selectedId ? 'selected' : ''}>
      <th scope="row">
        <button type="button" className="travel-card-button" onClick={() => select(s.card.id)}>
          <CardArt card={s.card} size="sm" />
          <span>{s.card.name}</span>
          {view === 'all' && <em>{s.card.issuer}</em>}
        </button>
      </th>
      <td className="num fee-cell">${s.card.annualFee}</td>
      <td className="travel-rate">
        <span className="rate-badge">{s.bestRate.rate}</span> {s.bestRate.category}
      </td>
      <td>{yesNo(s.lounge)}</td>
      <td>{yesNo(s.globalEntry)}</td>
      <td>{yesNo(s.insurance)}</td>
      <td className="travel-credits">
        {s.credits.length === 0 ? (
          yesNo(false)
        ) : (
          <ul className="chart-mini-list">
            {s.credits.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        )}
      </td>
      <td className="num">{s.partnerCount}</td>
    </tr>
  )

  return (
    <main className="page">
      <header className="travel-intro">
        <p className="eyebrow">Across all issuers</p>
        <h1>Travel cards</h1>
        <p className="lede">
          Every card here earns points or miles and charges no foreign transaction fee. Filter by
          the perks you care about, then pick a card for the full details.
        </p>
      </header>

      <div className="travel-controls">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`travel-filter${active.includes(f.key) ? ' active' : ''}`}
            aria-pressed={active.includes(f.key)}
            onClick={() => toggle(f.key)}
          >
            {f.label}
          </button>
        ))}
        <div className="travel-view">
          <label className="travel-sort">
            View
            <select value={view} onChange={(e) => setView(e.target.value)}>
              <option value="bank">By bank</option>
              <option value="all">All together</option>
            </select>
          </label>
          <label className="travel-sort">
            Annual fee
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="fee-asc">Low to high</option>
              <option value="fee-desc">High to low</option>
            </select>
          </label>
        </div>
      </div>

      <p className="travel-count" aria-live="polite">
        Showing {visible.length} of {summaries.length} travel cards
      </p>

      {visible.length === 0 ? (
        <p className="travel-empty">No card matches all of those filters. Try removing one.</p>
      ) : (
        <div className="chart-scroll">
          <table className="chart-table travel-table">
            <thead>
              <tr>
                <th>Card</th>
                <th>Annual fee</th>
                <th>Top travel rate</th>
                <th>Lounges</th>
                <th>Global Entry / TSA</th>
                <th>Travel insurance</th>
                <th>Travel credits</th>
                <th>Transfer partners</th>
              </tr>
            </thead>
            {groups.map(({ issuer, rows }) => (
              <tbody key={issuer?.slug ?? 'all'}>
                {issuer && (
                  <tr className="travel-group">
                    <th colSpan={8} scope="colgroup">
                      <span>
                        <Link to={`/${issuer.slug}`}>{issuer.name}</Link>
                        <em>
                          {rows.length} travel card{rows.length === 1 ? '' : 's'}
                        </em>
                      </span>
                    </th>
                  </tr>
                )}
                {rows.map(renderRow)}
              </tbody>
            ))}
          </table>
        </div>
      )}

      <p className="travel-legend">
        — means the perk isn't listed in our data, not necessarily that the card lacks it. Open a
        card for amounts, conditions and anything still unconfirmed.
      </p>

      <div ref={detailRef} className="travel-detail">
        {selected && <CardDetail card={selected} />}
      </div>
    </main>
  )
}
