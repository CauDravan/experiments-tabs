import { useMemo, useRef, useState } from 'react'
import Papa from 'papaparse'

type CsvRow = Record<string, string>
type RoundSummary = { round: string; matches: number; valid: number }

const roundColumns = [
  { round: 'Round 1', prefix: 'R1' },
  { round: 'Round 2', prefix: 'R2' },
  { round: 'Round 3', prefix: 'R3' },
  { round: 'Round 4', prefix: 'R4' },
]

function App() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState<CsvRow[]>([])
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('overview')

  const summaries = useMemo<RoundSummary[]>(() => roundColumns.map(({ round, prefix }) => {
    const keys = Object.keys(rows[0] ?? {})
    const matchCount = rows.filter((row) => keys.some((key) => key.startsWith(prefix) && row[key]?.trim())).length
    const statusKey = keys.find((key) => key.toLowerCase() === `${prefix.toLowerCase()}status`)
    const valid = statusKey
      ? rows.filter((row) => row[statusKey]?.trim() && !/void|invalid|crash/i.test(row[statusKey])).length
      : matchCount
    return { round, matches: matchCount, valid }
  }), [rows])

  const totalMatches = summaries.reduce((sum, item) => sum + item.matches, 0)

  function handleFile(file?: File) {
    if (!file) return
    setError('')
    setFileName(file.name)
    Papa.parse<CsvRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: ({ data, errors: parseErrors }) => {
        if (parseErrors.length) setError(parseErrors[0].message)
        setRows(data.filter((row) => Object.values(row).some((value) => String(value ?? '').trim())))
      },
      error: (parseError) => setError(parseError.message),
    })
  }

  function resetImport() {
    setRows([])
    setFileName('')
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#">
          <span className="brand-mark">⚔</span>
          <span><strong>Experiments</strong><small>TABS · SOLO UNIT</small></span>
        </a>
        <div className="nav-label">WORKSPACE</div>
        <button className={activeTab === 'overview' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('overview')}>▦ <span>Overview</span></button>
        <button className={activeTab === 'tournament' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('tournament')}>♜ <span>Tournament</span></button>
        <button className={activeTab === 'units' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('units')}>♟ <span>Units</span></button>
        <button className={activeTab === 'elo' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('elo')}>↗ <span>Elo rating</span></button>
        <div className="sidebar-bottom">
          <span className="status-dot" /> Local workspace
          <small>CSV stays in this browser</small>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">Experiments <span>/</span> TABS</div>
          <div className="season-pill"><span /> SEASON 01</div>
        </header>

        <div className="content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">TABS · TOURNAMENT TRACKER</p>
              <h1>{activeTab === 'overview' ? 'Tournament overview' : activeTab === 'tournament' ? 'Tournament' : activeTab === 'units' ? 'Units' : 'Elo rating'}</h1>
              <p className="subtitle">Theo dõi hành trình tìm ra unit mạnh nhất trong TABS.</p>
            </div>
            <button className="primary-button" onClick={() => inputRef.current?.click()}>＋ Import CSV</button>
            <input ref={inputRef} className="visually-hidden" type="file" accept=".csv,text/csv" onChange={(event) => handleFile(event.target.files?.[0])} />
          </div>

          <section className="stats-grid">
            <article className="stat-card"><span className="stat-icon lavender">♟</span><span className="stat-label">MATCHES IMPORTED</span><strong>{totalMatches || '—'}</strong><small>{fileName || 'Chưa có dữ liệu CSV'}</small></article>
            <article className="stat-card"><span className="stat-icon mint">⚔</span><span className="stat-label">ROUNDS TRACKED</span><strong>{rows.length ? summaries.filter((item) => item.matches > 0).length : '—'}</strong><small>4 tournament rounds</small></article>
            <article className="stat-card"><span className="stat-icon peach">♜</span><span className="stat-label">UNITS IN ROSTER</span><strong>139</strong><small>132 selected per season</small></article>
            <article className="stat-card"><span className="stat-icon sky">◎</span><span className="stat-label">STARTING ELO</span><strong>1000</strong><small>Persistent across seasons</small></article>
          </section>

          {error && <div className="error-banner">{error}</div>}

          <section className="section-card import-card">
            <div className="section-title-row">
              <div><p className="eyebrow">DATA MANAGEMENT</p><h2>Season data</h2></div>
              {rows.length > 0 && <button className="text-button" onClick={resetImport}>Remove import</button>}
            </div>
            {rows.length === 0 ? (
              <button className="dropzone" onClick={() => inputRef.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); handleFile(event.dataTransfer.files[0]) }}>
                <span className="upload-icon">↑</span>
                <strong>Drop your CSV file here</strong>
                <span>or <u>browse files</u> to import results from Google Sheets</span>
                <small>CSV only · Processed locally in your browser</small>
              </button>
            ) : (
              <div className="import-success"><span className="success-icon">✓</span><div><strong>{fileName}</strong><small>{rows.length} data rows parsed successfully</small></div><span className="success-label">IMPORTED</span></div>
            )}
          </section>

          <section className="section-card rounds-card">
            <div className="section-title-row"><div><p className="eyebrow">SEASON PROGRESS</p><h2>Round breakdown</h2></div><span className="muted-caption">Match records by round</span></div>
            <div className="round-list">
              {summaries.map((item, index) => (
                <div className="round-row" key={item.round}>
                  <span className="round-number">0{index + 1}</span>
                  <div className="round-info"><strong>{item.round}</strong><small>{index === 3 ? 'Full Round Robin · 1 Battle per pair' : 'Random pairing · Best of 5'}</small></div>
                  <div className="round-count"><strong>{item.matches}</strong><small>matches</small></div>
                  <div className="round-track"><span style={{ width: totalMatches ? `${(item.matches / totalMatches) * 100}%` : '0%' }} /></div>
                </div>
              ))}
            </div>
          </section>

          <section className="section-card preview-card">
            <div className="section-title-row"><div><p className="eyebrow">IMPORTED RECORDS</p><h2>Data preview</h2></div><span className="muted-caption">{rows.length ? `Showing ${Math.min(rows.length, 8)} of ${rows.length}` : 'Waiting for CSV import'}</span></div>
            {rows.length ? (
              <div className="table-wrap"><table><thead><tr>{Object.keys(rows[0]).slice(0, 6).map((key) => <th key={key}>{key}</th>)}</tr></thead><tbody>{rows.slice(0, 8).map((row, index) => <tr key={index}>{Object.keys(rows[0]).slice(0, 6).map((key) => <td key={key}>{row[key] || '—'}</td>)}</tr>)}</tbody></table></div>
            ) : <div className="empty-preview">Import the Season 1 CSV to inspect its match records here.</div>}
          </section>
          <footer>Experiments · TABS project <span>Built for careful battles, one unit at a time.</span></footer>
        </div>
      </section>
    </main>
  )
}

export default App
