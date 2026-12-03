import { useEffect, useMemo, useRef, useState } from 'react'
import Papa from 'papaparse'
import { useAuth } from './auth/AuthProvider'
import { supabase } from './lib/supabase'

type RoundKey = 'Round 1' | 'Round 2' | 'Round 3' | 'Round 4'
type RatingRow = { unit_id: number; rating: number; rated_matches: number; wins: number; draws: number; losses: number; peak_rating: number; is_provisional: boolean }
type MatchRow = {
  round: RoundKey
  idA: string
  unitA: string
  idB: string
  unitB: string
  winA: string
  draw: string
  winB: string
  quantityA: string
  quantityB: string
  winner: string
  status: string
}
const rounds: RoundKey[] = ['Round 1', 'Round 2', 'Round 3', 'Round 4']

function App() {
  const { role, user } = useAuth()
  const canImport = role === 'admin'
  const inputRef = useRef<HTMLInputElement>(null)
  const [fileName, setFileName] = useState('')
  const [matches, setMatches] = useState<MatchRow[]>([])
  const [error, setError] = useState('')
  const [isImporting, setIsImporting] = useState(false)
  const [importMessage, setImportMessage] = useState('')
  const [activeTab, setActiveTab] = useState('overview')
  const [ratingRows, setRatingRows] = useState<RatingRow[]>([])
  const [eloLoading, setEloLoading] = useState(false)
  const [eloMessage, setEloMessage] = useState('')

  const summaries = useMemo(() => rounds.map((round) => {
    const items = matches.filter((match) => match.round === round)
    return { round, matches: items.length, valid: items.filter((match) => !/void|invalid|crash/i.test(match.status)).length }
  }), [matches])
  const totalMatches = matches.length
  async function loadRatings() {
    if (!supabase) return
    const { data, error } = await supabase.from('unit_ratings').select('unit_id,rating,rated_matches,wins,draws,losses,peak_rating,is_provisional').order('rating', { ascending: false })
    if (error) { setEloMessage(error.message); return }
    setRatingRows((data ?? []) as RatingRow[])
  }
  useEffect(() => { if (activeTab === 'elo') void loadRatings() }, [activeTab])
  async function recalculateElo() {
    if (!supabase || role !== 'admin') return
    setEloLoading(true); setEloMessage('')
    const { data, error } = await supabase.rpc('recalculate_match_elo')
    if (error) setEloMessage('Không thể tính Elo: ' + error.message)
    else { setEloMessage('Đã tính lại Elo thành công: ' + JSON.stringify(data)); await loadRatings() }
    setEloLoading(false)
  }

  async function handleFile(file?: File) {
    if (!file) return
    if (!supabase || !user) { setError('Bạn cần đăng nhập để upload CSV.'); return }
    const client = supabase
    if (!file.name.toLowerCase().endsWith('.csv')) { setError('Chỉ chấp nhận file .csv.'); return }
    if (file.size > 10 * 1024 * 1024) { setError('File vượt quá giới hạn 10 MB.'); return }
    setIsImporting(true); setError(''); setImportMessage('')
    Papa.parse<string[]>(file, {
      header: false, skipEmptyLines: false,
      complete: async ({ data, errors: parseErrors }) => {
        try {
          if (parseErrors.length) throw new Error(parseErrors[0].message)
          const rows = data.filter(row => row.some(cell => String(cell ?? '').trim()))
          const headerIndex = rows.findIndex(row => row.some(cell => String(cell).trim().toUpperCase() === 'IDA'))
          if (headerIndex < 0) throw new Error('Không tìm thấy hàng tiêu đề IDA.')
          const expected = ['IDA','UNITA','IDB','UNITB','WINA','DRAW','WINB','QUANTITYA','QUANTITYB','WINNER','STATUS']
          const header = rows[headerIndex]
          for (let roundIndex = 0; roundIndex < 4; roundIndex++) {
            const block = header.slice(roundIndex * 11, roundIndex * 11 + 11).map(v => String(v ?? '').trim().toUpperCase())
            if (block.length !== 11 || expected.some((field, i) => block[i] !== field)) throw new Error('Tiêu đề Round ' + (roundIndex + 1) + ' không đúng định dạng 11 cột.')
          }
          const parsed: MatchRow[] = []; let totalSlots = 0; let invalidSlots = 0
          for (const row of rows.slice(headerIndex + 1)) {
            for (let roundIndex = 0; roundIndex < 4; roundIndex++) {
              const v = row.slice(roundIndex * 11, roundIndex * 11 + 11).map(x => String(x ?? '').trim())
              if (!v.some(Boolean)) continue
              totalSlots++
              const [idA, unitA, idB, unitB, winA, draw, winB, quantityA, quantityB, winner, status] = v
              const numeric = [idA,idB,winA,draw,winB,quantityA,quantityB,winner].every(x => x === '' || /^\d+$/.test(x))
              if (!idA || !unitA || !idB || !unitB || !numeric) { invalidSlots++; continue }
              parsed.push({ round: rounds[roundIndex], idA, unitA, idB, unitB, winA, draw, winB, quantityA, quantityB, winner, status })
            }
          }
          if (!parsed.length) throw new Error('Không tìm thấy match record hợp lệ trong CSV.')
          if (invalidSlots) throw new Error('Có ' + invalidSlots + ' dòng trận không hợp lệ. Chưa upload để tránh lưu file lỗi.')
          const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
          const storagePath = user.id + '/' + Date.now() + '-' + safeName
          const { error: uploadError } = await client.storage.from('csv-imports').upload(storagePath, file, { contentType: 'text/csv', upsert: false })
          if (uploadError) throw uploadError
          const { error: logError } = await client.from('csv_imports').insert({ imported_by: user.id, file_name: file.name, storage_path: storagePath, status: 'uploaded', total_rows: totalSlots, valid_rows: parsed.length, error_rows: invalidSlots })
          if (logError) { await client.storage.from('csv-imports').remove([storagePath]); throw logError }
          setMatches(parsed); setFileName(file.name)
          setImportMessage('Đã upload file gốc và lưu lịch sử import. ' + parsed.length + ' match records đã được kiểm tra; dữ liệu trận chưa ghi vào bảng matches.')
        } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không thể import CSV.') }
        finally { setIsImporting(false) }
      },
      error: e => { setError(e.message); setIsImporting(false) },
    })
  }
  function resetImport() {
    setMatches([])
    setFileName('')
    setError('')
    setImportMessage('')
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
        <div className="sidebar-bottom"><span className="status-dot" /> Cloud workspace<small>Original CSV stored privately</small></div>
      </aside>

      <section className="main-panel">
        <header className="topbar"><div className="breadcrumb">Experiments <span>/</span> TABS</div><div className="season-pill"><span /> SEASON 01</div></header>
        <div className="content">
          <div className="page-heading">
            <div><p className="eyebrow">TABS · TOURNAMENT TRACKER</p><h1>{activeTab === 'overview' ? 'Tournament overview' : activeTab === 'tournament' ? 'Tournament' : activeTab === 'units' ? 'Units' : 'Elo rating'}</h1><p className="subtitle">Theo dõi hành trình tìm ra unit mạnh nhất trong TABS.</p></div>
            {canImport && <button className="primary-button" disabled={isImporting} onClick={() => inputRef.current?.click()}>{isImporting ? 'Uploading…' : '＋ Import CSV'}</button>}
            {canImport && <input ref={inputRef} className="visually-hidden" type="file" accept=".csv,text/csv" onChange={(event) => handleFile(event.target.files?.[0])} />}
          </div>

          {activeTab === 'elo' && (
            <section className="section-card">
              <div className="section-title-row"><div><p className="eyebrow">MATCH-BASED · ROUND UPDATE</p><h2>Elo leaderboard</h2></div>
                {canImport && <button className="primary-button" disabled={eloLoading} onClick={recalculateElo}>{eloLoading ? 'Calculating…' : '↻ Recalculate Elo'}</button>}
              </div>
              <p className="subtitle">K = 32 nếu một trong hai Unit có dưới 20 Match Elo hợp lệ trước Round; nếu cả hai đủ 20, K = 20. Rating cập nhật đồng thời cuối mỗi Round.</p>
              {eloMessage && <div className="import-success"><small>{eloMessage}</small></div>}
              <div className="table-wrap"><table><thead><tr><th>#</th><th>Unit ID</th><th>Elo</th><th>Matches</th><th>W-D-L</th><th>Peak</th><th>Status</th></tr></thead><tbody>
                {ratingRows.map((row,index)=><tr key={row.unit_id}><td>{index+1}</td><td>{row.unit_id}</td><td>{Number(row.rating).toFixed(2)}</td><td>{row.rated_matches}</td><td>{row.wins}-{row.draws}-{row.losses}</td><td>{Number(row.peak_rating).toFixed(2)}</td><td>{row.is_provisional ? 'Provisional' : 'Established'}</td></tr>)}
              </tbody></table></div>
              {!ratingRows.length && <div className="empty-preview">Chưa có rating. Admin có thể chạy Recalculate Elo sau khi kiểm tra dữ liệu.</div>}
            </section>
          )}
          <section className="stats-grid">
            <article className="stat-card"><span className="stat-icon lavender">♟</span><span className="stat-label">MATCHES IMPORTED</span><strong>{totalMatches || '—'}</strong><small>{fileName || 'Chưa có dữ liệu CSV'}</small></article>
            <article className="stat-card"><span className="stat-icon mint">⚔</span><span className="stat-label">ROUNDS TRACKED</span><strong>{matches.length ? summaries.filter((item) => item.matches > 0).length : '—'}</strong><small>4 tournament rounds</small></article>
            <article className="stat-card"><span className="stat-icon peach">♜</span><span className="stat-label">UNITS IN ROSTER</span><strong>139</strong><small>132 selected per season</small></article>
            <article className="stat-card"><span className="stat-icon sky">◎</span><span className="stat-label">STARTING ELO</span><strong>1000</strong><small>Persistent across seasons</small></article>
          </section>

          {error && <div className="error-banner">{error}</div>}
          {importMessage && <div className="import-success"><span className="success-icon">✓</span><div><strong>Upload thành công</strong><small>{importMessage}</small></div></div>}

          <section className="section-card import-card">
            <div className="section-title-row"><div><p className="eyebrow">DATA MANAGEMENT</p><h2>Season data</h2></div>{canImport && matches.length > 0 && <button className="text-button" onClick={resetImport}>Clear preview</button>}</div>
            {matches.length === 0 ? (
              canImport ? (
                <button className="dropzone" onClick={() => inputRef.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); handleFile(event.dataTransfer.files[0]) }}>
                  <span className="upload-icon">↑</span><strong>Drop your CSV file here</strong><span>or <u>browse files</u> to import results from Google Sheets</span><small>CSV only · Private Supabase Storage · Max 10 MB</small>
                </button>
              ) : (
                <div className="empty-preview">Bạn đang có quyền Viewer. Chỉ Admin mới có thể import hoặc thay đổi dữ liệu.</div>
              )
            ) : (
              <div className="import-success"><span className="success-icon">✓</span><div><strong>{fileName}</strong><small>{matches.length} match records validated and uploaded to private storage</small></div><span className="success-label">IMPORTED</span></div>
            )}
          </section>

          <section className="section-card rounds-card">
            <div className="section-title-row"><div><p className="eyebrow">SEASON PROGRESS</p><h2>Round breakdown</h2></div><span className="muted-caption">Match records by round</span></div>
            <div className="round-list">{summaries.map((item, index) => (
              <div className="round-row" key={item.round}><span className="round-number">0{index + 1}</span><div className="round-info"><strong>{item.round}</strong><small>{index === 3 ? 'Full Round Robin · 1 Battle per pair' : 'Random pairing · Best of 5'}</small></div><div className="round-count"><strong>{item.matches}</strong><small>matches</small></div><div className="round-track"><span style={{ width: totalMatches ? `${(item.matches / totalMatches) * 100}%` : '0%' }} /></div>
              </div>
            ))}</div>
          </section>

          <section className="section-card preview-card">
            <div className="section-title-row"><div><p className="eyebrow">IMPORTED RECORDS</p><h2>Data preview</h2></div><span className="muted-caption">{matches.length ? `Showing ${Math.min(matches.length, 8)} of ${matches.length}` : 'Waiting for CSV import'}</span></div>
            {matches.length ? (
              <div className="table-wrap"><table><thead><tr>{['round','unitA','unitB','winA','draw','winB','winner','status'].map((key) => <th key={key}>{key}</th>)}</tr></thead><tbody>{matches.slice(0, 8).map((match, index) => <tr key={index}>{[match.round,match.unitA,match.unitB,match.winA,match.draw,match.winB,match.winner,match.status].map((value, cell) => <td key={cell}>{value || '—'}</td>)}</tr>)}</tbody></table></div>
            ) : <div className="empty-preview">Import the Season 1 CSV to inspect its match records here.</div>}
          </section>
          <footer>Experiments · TABS project <span>Built for careful battles, one unit at a time.</span></footer>
        </div>
      </section>
    </main>
  )
}
export default App