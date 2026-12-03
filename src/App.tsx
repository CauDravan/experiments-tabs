import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
import { useAuth } from './auth/AuthProvider'
import { parseTournamentCsv, type CsvPreview } from './lib/csvImport'
import { TitleManagement, UnitAwardsPanel } from './TitleSystem'

type Season = { id: string; name: string; season_number: number; status: string }
type Unit = { id: number; name: string }
type CurrentTitle = { unit_id: number; title_code: 'CM' | 'UM' | 'FM' | 'TM' }
type SeasonUnit = { unit_id: number; status: string }
type Round = { id: string; round_number: number; name: string; format: string | null; status: string }
type Match = {
  id: string
  round_id: string
  unit_a_id: number
  unit_b_id: number
  win_a: number
  draw: number
  win_b: number
  quantity_a: number | null
  quantity_b: number | null
  result: number | null
  pass_id: number | null
  winner_unit_id: number | null
  status: string
  source_row: number | null
  notes: string | null
}
type Rating = {
  unit_id: number
  rating: number
  rated_matches: number
  wins: number
  draws: number
  losses: number
  peak_rating: number
  is_provisional: boolean
}
type EloHistory = { id: string; unit_id: number; season_id: string; round_id: string; rating_before: number; rating_after: number; delta: number; total_rated_matches: number; created_at: string; season?: { name: string } | null; round?: { name: string; round_number: number } | null }
type UnitMatchHistory = {
  id: string
  round_id: string
  unit_a_id: number
  unit_b_id: number
  win_a: number
  draw: number
  win_b: number
  winner_unit_id: number | null
  status: string
  created_at: string
  round: { id: string; name: string; round_number: number; season_id: string; season: { name: string } | null }
  elo: { counted: boolean; delta_a: number; delta_b: number } | null
}
type CsvImport = {
  id: string
  file_name: string
  status: string
  total_rows: number
  valid_rows: number
  error_rows: number
  storage_path: string | null
  created_at: string
}
type UnresolvedRecord = { id: string; import_id: string; round_number: number; source_row: number; reason: string; raw_data: Record<string, string> }
type Tab = 'overview' | 'tournament' | 'units' | 'elo' | 'titles' | 'imports'

const number = (value: number | null | undefined) => Number(value ?? 0)
const ratingText = (value: number) => number(value).toFixed(2)

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('overview')
  const [seasons, setSeasons] = useState<Season[]>([])
  const [seasonId, setSeasonId] = useState('')
  const [units, setUnits] = useState<Unit[]>([])
  const [unitTitles, setUnitTitles] = useState<CurrentTitle[]>([])
  const [seasonUnits, setSeasonUnits] = useState<SeasonUnit[]>([])
  const [rounds, setRounds] = useState<Round[]>([])
  const [matches, setMatches] = useState<Match[]>([])
  const [ratings, setRatings] = useState<Rating[]>([])
  const [eloHistory, setEloHistory] = useState<EloHistory[]>([])
  const [selectedUnitId, setSelectedUnitId] = useState<number | null>(null)
  const [selectedMatchId, setSelectedMatchId] = useState('')
  const [unitMatchHistory, setUnitMatchHistory] = useState<UnitMatchHistory[]>([])
  const [unitMatchHistoryLoading, setUnitMatchHistoryLoading] = useState(false)
  const [unitMatchHistoryError, setUnitMatchHistoryError] = useState('')
  const [matchHistorySearch, setMatchHistorySearch] = useState('')
  const [matchHistoryLimit, setMatchHistoryLimit] = useState(10)
  const [activeChartPoint, setActiveChartPoint] = useState<number | null>(null)
  const [imports, setImports] = useState<CsvImport[]>([])
  const [unresolvedRecords, setUnresolvedRecords] = useState<UnresolvedRecord[]>([])
  const [selectedImportId, setSelectedImportId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [unitSearch, setUnitSearch] = useState('')
  const [eloSearch, setEloSearch] = useState('')
  const [roundFilter, setRoundFilter] = useState('all')
  const { role } = useAuth()
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [csvPreview, setCsvPreview] = useState<CsvPreview | null>(null)
  const [importing, setImporting] = useState(false)
  const [importMessage, setImportMessage] = useState('')
  const [importError, setImportError] = useState('')

  useEffect(() => {
    let alive = true
    async function load() {
      if (!supabase) {
        setError('Supabase chưa được cấu hình. Hãy kiểm tra biến môi trường của website.')
        setLoading(false)
        return
      }
      setLoading(true)
      setError('')
      const { data: seasonData, error: seasonError } = await supabase
        .from('seasons')
        .select('id,name,season_number,status')
        .order('season_number', { ascending: false })
      if (!alive) return
      if (seasonError) {
        setError('Không thể tải Season: ' + seasonError.message)
        setLoading(false)
        return
      }
      const availableSeasons = (seasonData ?? []) as Season[]
      setSeasons(availableSeasons)
      const activeSeasonId = seasonId || availableSeasons[0]?.id || ''
      if (activeSeasonId && activeSeasonId !== seasonId) setSeasonId(activeSeasonId)
      if (!activeSeasonId) {
        setUnits([]); setSeasonUnits([]); setRounds([]); setMatches([]); setRatings([]); setImports([]); setUnresolvedRecords([])
        setLoading(false)
        return
      }

      const [unitResult, seasonUnitResult, roundResult, ratingResult, historyResult, importResult, unresolvedResult, titleResult] = await Promise.all([
        supabase.from('units').select('id,name').order('name'),
        supabase.from('season_units').select('unit_id,status').eq('season_id', activeSeasonId),
        supabase.from('rounds').select('id,round_number,name,format,status').eq('season_id', activeSeasonId).order('round_number'),
        supabase.from('unit_ratings').select('unit_id,rating,rated_matches,wins,draws,losses,peak_rating,is_provisional').order('rating', { ascending: false }),
        supabase.from('elo_history').select('id,unit_id,season_id,round_id,rating_before,rating_after,delta,total_rated_matches,created_at,season:seasons(name),round:rounds(name,round_number)').order('created_at', { ascending: true }),
        supabase.from('csv_imports').select('id,file_name,status,total_rows,valid_rows,error_rows,storage_path,created_at').eq('season_id', activeSeasonId).order('created_at', { ascending: false }),
        supabase.from('unresolved_records').select('id,import_id,round_number,source_row,reason,raw_data').eq('season_id', activeSeasonId).order('round_number').order('source_row'),
        (supabase as any).from('unit_titles').select('unit_id,title_code'),
      ])
      if (!alive) return
      const firstError = unitResult.error || seasonUnitResult.error || roundResult.error || ratingResult.error || historyResult.error || importResult.error || unresolvedResult.error || titleResult.error
      if (firstError) {
        setError('Không thể tải dữ liệu Season: ' + firstError.message)
        setLoading(false)
        return
      }
      const roundData = (roundResult.data ?? []) as Round[]
      const roundIds = roundData.map((round) => round.id)
      let matchData: Match[] = []
      if (roundIds.length) {
        const { data, error: matchError } = await supabase
          .from('matches')
          .select('id,round_id,unit_a_id,unit_b_id,win_a,draw,win_b,quantity_a,quantity_b,result,pass_id,winner_unit_id,status,source_row,notes')
          .in('round_id', roundIds)
          .order('source_row', { ascending: true, nullsFirst: false })
        if (!alive) return
        if (matchError) {
          setError('Không thể tải Match: ' + matchError.message)
          setLoading(false)
          return
        }
        matchData = (data ?? []) as Match[]
      }
      setUnits((unitResult.data ?? []) as Unit[])
      setUnitTitles((titleResult.data ?? []) as CurrentTitle[])
      setSeasonUnits((seasonUnitResult.data ?? []) as SeasonUnit[])
      setRounds(roundData)
      setMatches(matchData)
      setRatings((ratingResult.data ?? []) as Rating[])
      setEloHistory((historyResult.data ?? []) as EloHistory[])
      setImports((importResult.data ?? []) as CsvImport[])
      setUnresolvedRecords((unresolvedResult.data ?? []) as UnresolvedRecord[])
      setLoading(false)
    }
    void load()
    return () => { alive = false }
  }, [seasonId])


  useEffect(() => {
    setMatchHistorySearch('')
    setMatchHistoryLimit(10)
  }, [selectedUnitId])

  useEffect(() => {
    let alive = true
    async function loadUnitMatchHistory() {
      if (!selectedUnitId || !supabase) {
        setUnitMatchHistory([])
        setUnitMatchHistoryError('')
        return
      }
      setUnitMatchHistoryLoading(true)
      setUnitMatchHistoryError('')
      const { data, error } = await supabase
        .from('matches')
        .select('id,round_id,unit_a_id,unit_b_id,win_a,draw,win_b,winner_unit_id,status,created_at,round:rounds!inner(id,name,round_number,season_id,season:seasons!inner(name)),elo:elo_match_results(counted,delta_a,delta_b)')
        .or(`unit_a_id.eq.${selectedUnitId},unit_b_id.eq.${selectedUnitId}`)
        .order('created_at', { ascending: false })
      if (!alive) return
      if (error) {
        setUnitMatchHistoryError('Không thể tải Match History: ' + error.message)
        setUnitMatchHistory([])
      } else {
        setUnitMatchHistory((data ?? []) as unknown as UnitMatchHistory[])
      }
      setUnitMatchHistoryLoading(false)
    }
    void loadUnitMatchHistory()
    return () => { alive = false }
  }, [selectedUnitId])

  async function inspectCsv(file: File | null) {
    setCsvFile(file); setCsvPreview(null); setImportMessage(''); setImportError('')
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.csv')) { setImportError('Chỉ chấp nhận tệp .csv.'); return }
    if (file.size > 5 * 1024 * 1024) { setImportError('Tệp CSV không được vượt quá 5 MB.'); return }
    const text = await file.text()
    const preview = parseTournamentCsv(text, new Map(units.map((unit) => [unit.id, unit.name])))
    setCsvPreview(preview)
  }

  async function submitCsvImport() {
    if (!supabase || !csvFile || !csvPreview || csvPreview.errors.length || role !== 'admin') return
    setImporting(true); setImportError(''); setImportMessage('')
    let uploadedPath: string | null = null
    try {
      const { data: userData, error: userError } = await supabase.auth.getUser()
      if (userError || !userData.user) throw userError ?? new Error('Không xác định được tài khoản Admin.')

      const safeName = csvFile.name.normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/\.csv$/i, '.csv')
      uploadedPath = `${userData.user.id}/${crypto.randomUUID()}-${safeName}`
      const { error: uploadError } = await supabase.storage.from('csv-imports').upload(uploadedPath, csvFile, {
        contentType: 'text/csv',
        upsert: false,
      })
      if (uploadError) throw uploadError

      const { data, error } = await supabase.rpc('import_tabs_season_with_file', {
        p_file_name: csvFile.name,
        p_storage_path: uploadedPath,
        p_rows: JSON.parse(JSON.stringify(csvPreview.rounds.map((round) => ({
          ...round,
          unresolved_records: csvPreview.unresolvedRecords.filter((record) => record.round_number === round.round_number),
        })))),
      })
      if (error) throw error
      const result = data as { season_name?: string; matches?: number; units?: number; unresolved?: number }
      setImportMessage(`Đã nhập ${result.season_name ?? 'Season mới'}: ${result.matches ?? csvPreview.totalMatches} Match, ${result.units ?? csvPreview.units} Unit, ${result.unresolved ?? csvPreview.unresolvedRecords.length} Unresolved record. CSV gốc đã được lưu vào Storage và Elo đã cập nhật.`)
      setCsvFile(null); setCsvPreview(null)
      window.setTimeout(() => window.location.reload(), 1200)
    } catch (err) {
      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage.from('csv-imports').remove([uploadedPath])
        if (cleanupError) console.error('CSV upload cleanup failed:', cleanupError)
      }
      setImportError(err instanceof Error ? err.message : 'Import thất bại.')
    } finally { setImporting(false) }
  }

  async function attachOriginalCsv(item: CsvImport, file: File) {
    if (!supabase || role !== 'admin') return
    if (file.name !== item.file_name) {
      setImportError(`Tên file phải khớp với bản import: ${item.file_name}`)
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setImportError('Tệp CSV không được vượt quá 5 MB.')
      return
    }
    setImporting(true); setImportError(''); setImportMessage('')
    let uploadedPath: string | null = null
    try {
      const { data: userData, error: userError } = await supabase.auth.getUser()
      if (userError || !userData.user) throw userError ?? new Error('Không xác định được tài khoản Admin.')
      const safeName = file.name.normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/\.csv$/i, '.csv')
      uploadedPath = `${userData.user.id}/${item.id}-${crypto.randomUUID()}-${safeName}`
      const { error: uploadError } = await supabase.storage.from('csv-imports').upload(uploadedPath, file, {
        contentType: 'text/csv',
        upsert: false,
      })
      if (uploadError) throw uploadError
      const { error: updateError } = await supabase.from('csv_imports').update({ storage_path: uploadedPath }).eq('id', item.id)
      if (updateError) throw updateError
      setImports((current) => current.map((entry) => entry.id === item.id ? { ...entry, storage_path: uploadedPath } : entry))
      setImportMessage(`Đã lưu file CSV gốc cho ${item.file_name}.`)
    } catch (err) {
      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage.from('csv-imports').remove([uploadedPath])
        if (cleanupError) console.error('CSV attachment cleanup failed:', cleanupError)
      }
      setImportError(err instanceof Error ? err.message : 'Không thể lưu file CSV gốc.')
    } finally { setImporting(false) }
  }

  async function downloadOriginalCsv(item: CsvImport) {
    if (!supabase || role !== 'admin' || !item.storage_path) return
    const downloadWindow = window.open('about:blank', '_blank')
    try {
      const { data, error } = await supabase.storage.from('csv-imports').createSignedUrl(item.storage_path, 60)
      if (error) throw error
      if (downloadWindow) downloadWindow.location.href = data.signedUrl
      else window.location.href = data.signedUrl
    } catch (err) {
      downloadWindow?.close()
      setImportError(err instanceof Error ? err.message : 'Không thể tải file CSV gốc.')
    }
  }

  const unitById = useMemo(() => new Map(units.map((unit) => [unit.id, unit.name])), [units])
  const ratingById = useMemo(() => new Map(ratings.map((rating) => [rating.unit_id, rating])), [ratings])
  const titleByUnitId = useMemo(() => new Map(unitTitles.map((title) => [title.unit_id, title.title_code])), [unitTitles])
  const roundById = useMemo(() => new Map(rounds.map((round) => [round.id, round])), [rounds])
  const currentSeason = seasons.find((season) => season.id === seasonId)
  const selectedImport = imports.find((item) => item.id === selectedImportId) ?? null
  const selectedUnit = units.find((unit) => unit.id === selectedUnitId) ?? null
  const selectedUnitRating = selectedUnitId === null ? null : ratingById.get(selectedUnitId) ?? null
  const selectedUnitHistory = selectedUnitId === null ? [] : eloHistory.filter((entry) => entry.unit_id === selectedUnitId)
  const selectedMatch = matches.find((match) => match.id === selectedMatchId) ?? null
  const historyValues = selectedUnitHistory.map((entry) => entry.rating_after)
  const historyMin = historyValues.length ? Math.floor((Math.min(...historyValues) - 25) / 50) * 50 : 0
  const historyMax = historyValues.length ? Math.ceil((Math.max(...historyValues) + 25) / 50) * 50 : 1000
  const historyRange = Math.max(50, historyMax - historyMin)
  const historyChartPoints = selectedUnitHistory.map((entry, index) => {
    const x = selectedUnitHistory.length < 2 ? 360 : 72 + index * (624 / (selectedUnitHistory.length - 1))
    const y = 210 - ((entry.rating_after - historyMin) / historyRange) * 176
    return { ...entry, x, y, index }
  })
  const historyPolyline = historyChartPoints.map((point) => `${point.x},${point.y}`).join(' ')
  const historyYTicks = Array.from({ length: 5 }, (_, index) => historyMin + historyRange * (4 - index) / 4)
  const selectedImportUnresolved = unresolvedRecords.filter((record) => record.import_id === selectedImportId)
  const participants = seasonUnits.length
  const countedRatings = ratings.filter((rating) => rating.rated_matches > 0)
  const ratedMatchCount = countedRatings.reduce((sum, rating) => sum + rating.rated_matches, 0) / 2

  const roundSummaries = useMemo(() => rounds.map((round) => {
    const roundMatches = matches.filter((match) => match.round_id === round.id)
    return { ...round, matches: roundMatches.length, adjudicated: roundMatches.filter((match) => match.status.toLowerCase() === 'adjudicated').length }
  }), [rounds, matches])

  const filteredMatches = useMemo(() => matches.filter((match) => roundFilter === 'all' || match.round_id === roundFilter), [matches, roundFilter])
  const filteredUnits = useMemo(() => units.filter((unit) => {
    const query = unitSearch.trim().toLowerCase()
    return !query || unit.name.toLowerCase().includes(query) || String(unit.id).includes(query)
  }), [units, unitSearch])
  const filteredRatings = useMemo(() => ratings.filter((rating) => {
    const name = unitById.get(rating.unit_id) ?? ''
    const query = eloSearch.trim().toLowerCase()
    return !query || name.toLowerCase().includes(query) || String(rating.unit_id).includes(query)
  }), [ratings, eloSearch, unitById])

  const pageTitle: Record<Tab, string> = {
    overview: 'Tournament overview',
    tournament: 'Tournament results',
    units: 'Unit roster',
    elo: 'Elo leaderboard',
    titles: 'Titles & Achievements',
    imports: 'CSV import history',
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
        <button className={activeTab === 'titles' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('titles')}>★ <span>Titles</span></button>
        <button className={activeTab === 'imports' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('imports')}>⇧ <span>Imports</span></button>
        <div className="sidebar-bottom"><span className="status-dot" /> Live database<small>Synced from Supabase</small></div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">Experiments <span>/</span> TABS</div>
          {['overview', 'tournament', 'units'].includes(activeTab) && <label className="season-selector">SEASON
            <select value={seasonId} onChange={(event) => setSeasonId(event.target.value)}>
              {seasons.map((season) => <option key={season.id} value={season.id}>{season.name}</option>)}
            </select>
          </label>}
          {activeTab === 'imports' && <label className="season-selector">TARGET SEASON
            <select value={seasonId} onChange={(event) => setSeasonId(event.target.value)}>
              {seasons.map((season) => <option key={season.id} value={season.id}>{season.name}</option>)}
            </select>
          </label>}
          {activeTab === 'elo' && <span className="scope-indicator">ALL SEASONS</span>}
          {activeTab === 'titles' && <span className="scope-indicator">GLOBAL RECORDS</span>}
        </header>
        <div className="content">
          <div className="page-heading">
            <div><p className="eyebrow">TABS · TOURNAMENT TRACKER</p><h1>{pageTitle[activeTab]}</h1><p className="subtitle">{['overview', 'tournament', 'units'].includes(activeTab) ? (currentSeason ? currentSeason.name + ' · ' + currentSeason.status + ' · Season data' : 'Season-specific data') : activeTab === 'elo' ? 'All-time ratings and history across every Season' : activeTab === 'titles' ? 'Current official Titles and achievements across all Seasons' : (currentSeason ? 'Import destination · ' + currentSeason.name : 'Choose a target Season for imports')}</p></div>
            <span className="live-indicator"><i /> SUPABASE DATA</span>
          </div>

          {error && <div className="error-banner">{error}</div>}
          {loading ? <div className="loading-panel">Đang đồng bộ dữ liệu từ Supabase…</div> : !error && !currentSeason ? <div className="empty-preview">Chưa có Season nào trong database.</div> : (
            <>
              {activeTab === 'overview' && <section className="stats-grid">
                <article className="stat-card"><span className="stat-icon lavender">♜</span><span className="stat-label">MATCHES</span><strong>{matches.length}</strong><small>Official records in this season</small></article>
                <article className="stat-card"><span className="stat-icon mint">◫</span><span className="stat-label">ROUNDS COMPLETED</span><strong>{rounds.filter((round) => round.status === 'completed').length}/{rounds.length}</strong><small>Season progress</small></article>
                <article className="stat-card"><span className="stat-icon peach">♟</span><span className="stat-label">SEASON UNITS</span><strong>{participants}</strong><small>{units.length} units in global roster</small></article>
                <article className="stat-card"><span className="stat-icon sky">◎</span><span className="stat-label">ALL-TIME RATED MATCHES</span><strong>{ratedMatchCount}</strong><small>Continuous Elo across Seasons</small></article>
              </section>}

              {activeTab === 'overview' && <>
                <section className="section-card">
                  <div className="section-title-row"><div><p className="eyebrow">SEASON STRUCTURE</p><h2>Round breakdown</h2></div><span className="muted-caption">{matches.length} official match records</span></div>
                  <div className="round-list">{roundSummaries.map((round) => (
                    <button type="button" className="round-row round-row-button" key={round.id} onClick={() => { setRoundFilter(round.id); setSelectedMatchId(''); setActiveTab('tournament') }} aria-label={`View ${round.name} matches`}>
                      <span className="round-number">0{round.round_number}</span>
                      <div className="round-info"><strong>{round.name}</strong><small>{round.format || 'Tournament round'} · {round.status}</small></div>
                      <div className="round-count"><strong>{round.matches}</strong><small>matches</small></div>
                      <div className="round-track"><span style={{ width: matches.length ? (round.matches / matches.length * 100) + '%' : '0%' }} /></div>
                    </button>
                  ))}</div>
                  <p className="table-footnote">Chọn một Round để mở danh sách Match đã lọc.</p>
                </section>
                <section className="section-card">
                  <div className="section-title-row"><div><p className="eyebrow">MATCH-BASED · ROUND UPDATE</p><h2>Top Elo units</h2></div><button className="text-button" onClick={() => setActiveTab('elo')}>View leaderboard →</button></div>
                  <div className="table-wrap"><table><thead><tr><th>RANK</th><th>UNIT</th><th>RATING</th><th>MATCHES</th><th>W-D-L</th></tr></thead><tbody>
                    {ratings.slice(0, 5).map((rating, index) => <tr key={rating.unit_id}><td>{index + 1}</td><td><button className="table-link" onClick={() => { setSelectedUnitId(rating.unit_id); setActiveTab('units') }}><span className="unit-name-line"><strong>{unitById.get(rating.unit_id) ?? 'Unknown Unit'}</strong><TitleBadge code={titleByUnitId.get(rating.unit_id)} /></span><small className="sub-cell">ID {rating.unit_id}</small></button></td><td className="rating-cell">{ratingText(rating.rating)}</td><td>{rating.rated_matches}</td><td>{rating.wins}-{number(rating.draws)}-{rating.losses}</td></tr>)}
                  </tbody></table></div>
                </section>
                <section className="section-card">
                  <div className="section-title-row"><div><p className="eyebrow">RECENT ACTIVITY</p><h2>Match records preview</h2></div><button className="text-button" onClick={() => setActiveTab('tournament')}>All matches →</button></div>
                  <MatchTable matches={matches.slice(0, 6)} unitById={unitById} titleByUnitId={titleByUnitId} onSelect={(match) => setSelectedMatchId(match.id)} />
                </section>
              </>}

              {activeTab === 'tournament' && <section className="section-card">
                <div className="section-title-row"><div><p className="eyebrow">OFFICIAL TOURNAMENT DATA</p><h2>All match records</h2></div>
                  <select className="filter-select" value={roundFilter} onChange={(event) => setRoundFilter(event.target.value)}><option value="all">All rounds</option>{rounds.map((round) => <option key={round.id} value={round.id}>{round.name}</option>)}</select>
                </div>
                <p className="section-note">Round 1–3 sử dụng BO5. Round 4 là Full Round Robin: mỗi cặp có một Match BO5. Kết quả adjudicated được giữ trong Tournament nhưng không tính Elo.</p>
                <MatchTable matches={filteredMatches} unitById={unitById} titleByUnitId={titleByUnitId} roundById={roundById} showRound onSelect={(match) => setSelectedMatchId(match.id)} />
              </section>}

              {activeTab === 'units' && <>
                {selectedUnit && <section className="section-card detail-card">
                  <div className="section-title-row"><div><p className="eyebrow">UNIT PROFILE · ID {selectedUnit.id}</p><h2>{selectedUnit.name} <TitleBadge code={titleByUnitId.get(selectedUnit.id)} /></h2></div><button className="text-button" onClick={() => setSelectedUnitId(null)}>Close profile ×</button></div>
                  <div className="stats-grid profile-stats">
                    <article className="stat-card"><span className="stat-label">CURRENT ELO</span><strong>{selectedUnitRating ? ratingText(selectedUnitRating.rating) : '1000.00'}</strong><small>{selectedUnitRating?.is_provisional ? 'Provisional' : 'All-time rating'}</small></article>
                    <article className="stat-card"><span className="stat-label">MATCHES</span><strong>{selectedUnitRating?.rated_matches ?? 0}</strong><small>Rated Matches</small></article>
                    <article className="stat-card"><span className="stat-label">W-D-L</span><strong>{selectedUnitRating ? `${selectedUnitRating.wins}-${selectedUnitRating.draws}-${selectedUnitRating.losses}` : '0-0-0'}</strong><small>All-time record</small></article>
                    <article className="stat-card"><span className="stat-label">PEAK ELO</span><strong>{selectedUnitRating ? ratingText(selectedUnitRating.peak_rating) : '—'}</strong><small>Highest recorded rating</small></article>
                  </div>
                  <div className="section-title-row"><div><p className="eyebrow">ELO PROGRESSION</p><h2>Rating history across Seasons</h2></div><span className="muted-caption">{selectedUnitHistory.length} Round updates</span></div>
                  {selectedUnitHistory.length > 0 ? <>
                    <div className="elo-chart">
                      <svg viewBox="0 0 720 270" role="img" aria-label={`Interactive Elo history chart for ${selectedUnit.name}`}>
                        <text x="12" y="15" className="chart-axis-title">ELO</text>
                        {historyYTicks.map((tick, index) => {
                          const y = 34 + index * 44
                          return <g key={index}><line x1="72" y1={y} x2="696" y2={y} className="chart-gridline" /><text x="62" y={y + 4} textAnchor="end" className="chart-axis-label">{Math.round(tick)}</text></g>
                        })}
                        <line x1="72" y1="34" x2="72" y2="210" className="chart-axis-line" />
                        <line x1="72" y1="210" x2="696" y2="210" className="chart-axis-line" />
                        {historyPolyline && <polyline points={historyPolyline} className="chart-line" />}
                        {historyChartPoints.map((point) => <g key={point.id}>
                          <circle cx={point.x} cy={point.y} r={activeChartPoint === point.index ? 7 : 4.5} className={activeChartPoint === point.index ? 'chart-point active' : 'chart-point'} tabIndex={0} role="button" aria-label={`${point.season?.name ?? 'Season'} ${point.round?.name ?? 'Round'}: Elo ${ratingText(point.rating_after)}, change ${point.delta >= 0 ? '+' : ''}${ratingText(point.delta)}`} onMouseEnter={() => setActiveChartPoint(point.index)} onMouseLeave={() => setActiveChartPoint(null)} onFocus={() => setActiveChartPoint(point.index)} onBlur={() => setActiveChartPoint(null)} onClick={() => { setSeasonId(point.season_id); setRoundFilter(point.round_id); setSelectedUnitId(null); setActiveTab('tournament') }} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSeasonId(point.season_id); setRoundFilter(point.round_id); setSelectedUnitId(null); setActiveTab('tournament') } }} />
                          <title>{point.season?.name ?? 'Season'} · {point.round?.name ?? 'Round'} · {ratingText(point.rating_after)} Elo ({point.delta >= 0 ? '+' : ''}{ratingText(point.delta)})</title>
                        </g>)}
                        {historyChartPoints.length > 0 && <g className="chart-x-labels">
                          {historyChartPoints.filter((_, index) => index === 0 || index === historyChartPoints.length - 1 || index % Math.ceil(historyChartPoints.length / 5) === 0).map((point) => <text key={point.id} x={point.x} y="236" textAnchor="middle" className="chart-axis-label">{(point.season?.name ?? 'S?').replace('Season ', 'S')} · R{point.round?.round_number ?? '?'}</text>)}
                        </g>}
                      </svg>
                      {activeChartPoint !== null && historyChartPoints[activeChartPoint] && <div className="chart-tooltip">
                        <strong>{historyChartPoints[activeChartPoint].season?.name ?? 'Season'} · {historyChartPoints[activeChartPoint].round?.name ?? 'Round'}</strong>
                        <span>{ratingText(historyChartPoints[activeChartPoint].rating_before)} → {ratingText(historyChartPoints[activeChartPoint].rating_after)} Elo</span>
                        <b className={historyChartPoints[activeChartPoint].delta >= 0 ? 'delta-positive' : 'delta-negative'}>{historyChartPoints[activeChartPoint].delta >= 0 ? '+' : ''}{ratingText(historyChartPoints[activeChartPoint].delta)}</b>
                      </div>}
                    </div>
                    <div className="chart-legend"><span>Trục X: Season / Round</span><span>Trục Y: Elo</span><span>Chọn điểm để mở Round</span></div>
                  </> : <div className="empty-preview">Chưa có dữ liệu Elo history cho Unit này.</div>}
                  <div className="section-title-row"><div><p className="eyebrow">MATCH HISTORY</p><h2>Opponents across Seasons</h2></div><span className="muted-caption">{unitMatchHistory.length} Matches</span></div>
                  <div className="match-history-toolbar"><input className="search-input" value={matchHistorySearch} onChange={(event) => { setMatchHistorySearch(event.target.value); setMatchHistoryLimit(10) }} placeholder="Search opponent…" aria-label="Search opponents in Match History" /></div>
                  {unitMatchHistoryLoading ? <div className="loading-panel">Đang tải lịch sử Match…</div> : unitMatchHistoryError ? <div className="error-banner">{unitMatchHistoryError}</div> : unitMatchHistory.length ? <div className="match-history-list">
                    {unitMatchHistory.filter((match) => { const opponentId = match.unit_a_id === selectedUnit.id ? match.unit_b_id : match.unit_a_id; return (unitById.get(opponentId) ?? `Unit #${opponentId}`).toLowerCase().includes(matchHistorySearch.trim().toLowerCase()) }).slice(0, matchHistoryLimit).map((match) => {
                      const isA = match.unit_a_id === selectedUnit.id
                      const opponentId = isA ? match.unit_b_id : match.unit_a_id
                      const opponentName = unitById.get(opponentId) ?? `Unit #${opponentId}`
                      const ownScore = isA ? match.win_a : match.win_b
                      const opponentScore = isA ? match.win_b : match.win_a
                      const result = match.winner_unit_id === selectedUnit.id ? 'WIN' : match.winner_unit_id === opponentId ? 'LOSS' : ownScore === opponentScore ? 'DRAW' : 'UNDECIDED'
                      const delta = match.elo?.counted ? (isA ? match.elo.delta_a : match.elo.delta_b) : null
                      return <button type="button" className="match-history-item" key={match.id} onClick={() => { setSeasonId(match.round.season_id); setSelectedMatchId(match.id); setSelectedUnitId(null); setRoundFilter(match.round_id); setActiveTab('tournament') }}>
                        <span className={`match-result-mark ${result.toLowerCase()}`}>{result === 'WIN' ? 'W' : result === 'LOSS' ? 'L' : result === 'DRAW' ? 'D' : '—'}</span>
                        <span className="match-history-opponent"><strong>{opponentName} <TitleBadge code={titleByUnitId.get(opponentId)} /></strong><small>{match.round.season?.name ?? 'Season'} · {match.round.name}</small></span>
                        <span className="match-history-score">{ownScore} – {opponentScore}<small>BO5</small></span>
                        <span className={delta === null ? 'match-history-elo muted-caption' : delta >= 0 ? 'match-history-elo delta-positive' : 'match-history-elo delta-negative'}>{delta === null ? 'Not rated' : `${delta >= 0 ? '+' : ''}${ratingText(delta)}`}</span>
                      </button>
                    })}
                    {(() => { const filteredCount = unitMatchHistory.filter((match) => { const opponentId = match.unit_a_id === selectedUnit.id ? match.unit_b_id : match.unit_a_id; return (unitById.get(opponentId) ?? `Unit #${opponentId}`).toLowerCase().includes(matchHistorySearch.trim().toLowerCase()) }).length; return <div className="match-history-pagination"><span className="muted-caption">Showing {Math.min(matchHistoryLimit, filteredCount)} of {filteredCount} matches</span>{matchHistoryLimit < filteredCount && <button type="button" className="secondary-button" onClick={() => setMatchHistoryLimit((current) => current + 10)}>Load 10 more</button>}</div> })()}
                  </div> : <div className="empty-preview">{matchHistorySearch ? 'No opponents match your search.' : 'Chưa có Match History cho Unit này.'}</div>}
                  <div className="section-title-row"><div><p className="eyebrow">TITLES & ACHIEVEMENTS</p><h2>Competitive record</h2></div><span className="status-tag provisional">Awaiting official confirmation</span></div>
                  <UnitAwardsPanel unitId={selectedUnit.id} />
                </section>}
                <section className="section-card">
                <div className="section-title-row"><div><p className="eyebrow">GLOBAL ROSTER · {units.length} UNITS</p><h2>All units</h2></div><input className="search-input" value={unitSearch} onChange={(event) => setUnitSearch(event.target.value)} placeholder="Search unit name or ID…" /></div>
                <div className="table-wrap"><table><thead><tr><th>ID</th><th>UNIT</th><th>SEASON STATUS</th><th>ELO</th><th>MATCHES</th><th>W-D-L</th></tr></thead><tbody>
                  {filteredUnits.map((unit) => { const rating = ratingById.get(unit.id); const participant = seasonUnits.find((entry) => entry.unit_id === unit.id); return <tr key={unit.id}><td>{unit.id}</td><td><button className="table-link" onClick={() => setSelectedUnitId(unit.id)}><span className="unit-name-line"><strong>{unit.name}</strong><TitleBadge code={titleByUnitId.get(unit.id)} /></span></button></td><td>{participant?.status ?? 'Not selected'}</td><td className="rating-cell">{rating ? ratingText(rating.rating) : '—'}</td><td>{rating?.rated_matches ?? 0}</td><td>{rating ? rating.wins + '-' + number(rating.draws) + '-' + rating.losses : '0-0-0'}</td></tr> })}
                </tbody></table></div>
                <div className="table-footnote">Showing {filteredUnits.length} of {units.length} units.</div>
                </section>
              </>}

              {activeTab === 'titles' && <TitleManagement seasons={seasons} seasonId={seasonId} units={units} role={role} />}

              {activeTab === 'elo' && <section className="section-card">
                <div className="section-title-row"><div><p className="eyebrow">ALL-TIME · MATCH-BASED · ROUND UPDATE · v2</p><h2>Official Elo leaderboard</h2></div><input className="search-input" value={eloSearch} onChange={(event) => setEloSearch(event.target.value)} placeholder="Search unit name or ID…" /></div>
                <p className="section-note">Đây là All-time Elo: rating được giữ liên tục giữa các Season, không reset khi đổi Season. Season selector chỉ lọc dữ liệu Tournament và Import; leaderboard luôn phản ánh rating tích lũy mới nhất. Starting Elo 1000. K = 32 nếu ít nhất một Unit chưa đủ 20 Match; K = 20 khi cả hai đã đủ 20 Match. Rating cập nhật đồng thời cuối mỗi Round. Adjudicated và Continue không được tính Elo.</p>
                <div className="table-wrap"><table><thead><tr><th>RANK</th><th>UNIT</th><th>ELO</th><th>MATCHES</th><th>W-D-L</th><th>PEAK</th><th>STATUS</th></tr></thead><tbody>
                  {filteredRatings.map((rating) => { const rank = ratings.findIndex((entry) => entry.unit_id === rating.unit_id) + 1; return <tr key={rating.unit_id}><td>{rank}</td><td><button className="table-link" onClick={() => { setSelectedUnitId(rating.unit_id); setActiveTab('units') }}><span className="unit-name-line"><strong>{unitById.get(rating.unit_id) ?? 'Unknown Unit'}</strong><TitleBadge code={titleByUnitId.get(rating.unit_id)} /></span><small className="sub-cell">ID {rating.unit_id}</small></button></td><td className="rating-cell">{ratingText(rating.rating)}</td><td>{rating.rated_matches}</td><td>{rating.wins}-{number(rating.draws)}-{rating.losses}</td><td>{ratingText(rating.peak_rating)}</td><td><span className={rating.is_provisional ? 'status-tag provisional' : 'status-tag established'}>{rating.is_provisional ? 'Provisional' : 'Established'}</span></td></tr> })}
                </tbody></table></div>
                <div className="table-footnote">Showing {filteredRatings.length} of {ratings.length} units. Chọn Unit để mở hồ sơ và Elo history xuyên Season.</div>
              </section>}

              {selectedMatch && (activeTab === 'tournament' || activeTab === 'overview') && <section className="section-card detail-card">
                <div className="section-title-row"><div><p className="eyebrow">MATCH DETAIL · BEST OF 5</p><h2>{unitById.get(selectedMatch.unit_a_id) ?? 'Unit A'} vs {unitById.get(selectedMatch.unit_b_id) ?? 'Unit B'}</h2></div><button className="text-button" onClick={() => setSelectedMatchId('')}>Close ×</button></div>
                <div className="match-detail-score"><div><strong>{unitById.get(selectedMatch.unit_a_id) ?? 'Unit A'} <TitleBadge code={titleByUnitId.get(selectedMatch.unit_a_id)} /></strong><span>{selectedMatch.win_a}</span></div><b>—</b><div><strong>{unitById.get(selectedMatch.unit_b_id) ?? 'Unit B'} <TitleBadge code={titleByUnitId.get(selectedMatch.unit_b_id)} /></strong><span>{selectedMatch.win_b}</span></div></div>
                <p className="section-note">Một Match gồm tối đa 5 Battle (BO5). Score ghi số Battle thắng của mỗi bên; Draw: {selectedMatch.draw}. Round: {roundById.get(selectedMatch.round_id)?.name ?? '—'} · Status: {selectedMatch.status}.</p>
                {selectedMatch.notes && <p className="section-note">Notes: {selectedMatch.notes}</p>}
                <p className="table-footnote">Source row: {selectedMatch.source_row ?? '—'} · Winner: {selectedMatch.winner_unit_id ? unitById.get(selectedMatch.winner_unit_id) ?? selectedMatch.winner_unit_id : 'Not recorded'} · Advances: {selectedMatch.pass_id ? unitById.get(selectedMatch.pass_id) ?? selectedMatch.pass_id : 'None'}</p>
              </section>}
              {activeTab === 'imports' && <section className="section-card">
                <div className="section-title-row"><div><p className="eyebrow">SOURCE FILES & AUDIT LOG</p><h2>CSV import history</h2></div><span className="muted-caption">{imports.length} imports</span></div>
                <p className="section-note">Admin chọn CSV theo mẫu TABS. Hệ thống kiểm tra dữ liệu, lưu nguyên file gốc vào bucket riêng tư, sau đó tạo Season và cập nhật Elo trong transaction. Lịch sử import cho phép tải lại file và xem từng unresolved row.</p>
                {role === 'admin' ? <div className="csv-import-panel">
                  <label className="csv-dropzone">
                    <input type="file" accept=".csv,text/csv" onChange={(event) => void inspectCsv(event.target.files?.[0] ?? null)} />
                    <strong>{csvFile ? csvFile.name : 'Chọn tệp CSV Season'}</strong>
                    <span>{csvFile ? `${(csvFile.size / 1024).toFixed(1)} KB · Nhấn để thay file` : 'Chỉ nhận .csv · tối đa 5 MB'}</span>
                  </label>
                  {importError && <div className="error-banner">{importError}</div>}
                  {importMessage && <div className="import-notice">{importMessage}</div>}
                  {csvPreview && <div className="csv-preview">
                    <div className="csv-preview-stats"><span><strong>{csvPreview.rounds.length}</strong> Rounds</span><span><strong>{csvPreview.totalMatches}</strong> Matches</span><span><strong>{csvPreview.units}</strong> Units</span><span><strong>{csvPreview.unresolvedRecords.length}</strong> Unresolved</span></div>
                    {csvPreview.errors.length > 0 ? <div className="csv-validation-errors"><strong>Không thể import — cần sửa {csvPreview.errors.length} lỗi:</strong>{csvPreview.errors.slice(0, 12).map((message, index) => <p key={index}>{message}</p>)}{csvPreview.errors.length > 12 && <small>…và {csvPreview.errors.length - 12} lỗi khác</small>}</div> : <div className="import-notice">Kiểm tra cấu trúc và dữ liệu cơ bản thành công. Có thể import.</div>}
                    {csvPreview.warnings.length > 0 && <div className="csv-warning"><strong>{csvPreview.warnings.length} cảnh báo:</strong> {csvPreview.warnings.slice(0, 3).join(' · ')}{csvPreview.warnings.length > 3 ? ' …' : ''}</div>}
                    <button className="primary-button" disabled={!!csvPreview.errors.length || importing} onClick={() => void submitCsvImport()}>{importing ? 'Đang import…' : 'Import và tạo Season mới'}</button>
                  </div>}
                </div> : <div className="empty-preview">Chỉ Admin mới có quyền import CSV. Tài khoản hiện tại là Viewer.</div>}
                {imports.length ? <div className="table-wrap"><table><thead><tr><th>FILE</th><th>STATUS</th><th>TOTAL</th><th>VALID</th><th>UNRESOLVED</th><th>IMPORTED AT</th><th>ACTIONS</th></tr></thead><tbody>
                  {imports.map((item) => <tr key={item.id}><td><strong>{item.file_name}</strong></td><td><span className="status-tag established">{item.status}</span></td><td>{item.total_rows}</td><td>{item.valid_rows}</td><td>{item.error_rows}</td><td>{new Date(item.created_at).toLocaleString()}</td><td className="import-actions">{item.storage_path ? (role === 'admin' ? <button className="text-button" onClick={() => void downloadOriginalCsv(item)}>Download CSV</button> : <span className="muted-caption">Archived</span>) : role === 'admin' ? <label className="file-action">Attach CSV<input className="visually-hidden" type="file" accept=".csv,text/csv" disabled={importing} onChange={(event) => { const file = event.target.files?.[0]; if (file) void attachOriginalCsv(item, file); event.currentTarget.value = '' }} /></label> : <span className="muted-caption">Not archived</span>}<button className="text-button" onClick={() => setSelectedImportId(selectedImportId === item.id ? '' : item.id)}>{selectedImportId === item.id ? 'Hide details' : 'Details'}</button></td></tr>)}
                </tbody></table></div> : <div className="empty-preview">Chưa có lịch sử import cho Season này.</div>}
                {selectedImport && <section className="import-detail"><div className="section-title-row"><div><p className="eyebrow">IMPORT DETAIL</p><h2>{selectedImport.file_name}</h2></div><span className="muted-caption">{selectedImportUnresolved.length} unresolved rows</span></div><p className="section-note">Audit record: {selectedImport.status} · {selectedImport.valid_rows} valid rows · {selectedImport.error_rows} unresolved rows · {selectedImport.storage_path ? 'Original CSV archived in private Storage.' : 'Original CSV has not been archived yet.'}</p>{selectedImportUnresolved.length ? <div className="table-wrap"><table><thead><tr><th>ROUND</th><th>CSV ROW</th><th>REASON</th><th>IDA</th><th>UNIT A</th><th>IDB</th><th>UNIT B</th><th>STATUS</th></tr></thead><tbody>{selectedImportUnresolved.map((record) => <tr key={record.id}><td>Round {record.round_number}</td><td>{record.source_row}</td><td>{record.reason}</td><td>{record.raw_data?.IDA || '—'}</td><td>{record.raw_data?.UnitA || '—'}</td><td>{record.raw_data?.IDB || '—'}</td><td>{record.raw_data?.UnitB || '—'}</td><td>{record.raw_data?.Status || '—'}</td></tr>)}</tbody></table></div> : <div className="empty-preview">Import này không có unresolved records.</div>}</section>}
              </section>}
            </>
          )}
          <footer>Experiments · TABS project <span>Official data · Supabase workspace</span></footer>
        </div>
      </section>
    </main>
  )
}

function TitleBadge({ code }: { code?: CurrentTitle['title_code'] }) {
  if (!code) return null
  const names: Record<CurrentTitle['title_code'], string> = { TM: 'TABS Master', FM: 'Faction Master', UM: 'Unit Master', CM: 'Candidate Master' }
  return <span className={`title-badge title-${code.toLowerCase()} title-inline-badge`} title={names[code]} aria-label={names[code]}>{code}</span>
}

function MatchTable({ matches, unitById, titleByUnitId, roundById, showRound = false, onSelect }: {
  matches: Match[]
  unitById: Map<number, string>
  titleByUnitId?: Map<number, CurrentTitle['title_code']>
  roundById?: Map<string, Round>
  showRound?: boolean
  onSelect?: (match: Match) => void
}) {
  return <div className="table-wrap"><table><thead><tr>{showRound && <th>ROUND</th>}<th>UNIT A</th><th>SCORE</th><th>UNIT B</th><th>RESULT</th><th>ADVANCES</th><th>STATUS</th></tr></thead><tbody>
    {matches.map((match) => <tr key={match.id} className={onSelect ? 'clickable-row' : undefined} onClick={() => onSelect?.(match)} tabIndex={onSelect ? 0 : undefined} onKeyDown={(event) => { if (onSelect && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onSelect(match) } }}>
      {showRound && <td>{roundById?.get(match.round_id)?.name ?? '—'}</td>}
      <td><strong>{unitById.get(match.unit_a_id) ?? 'Unknown Unit'} <TitleBadge code={titleByUnitId?.get(match.unit_a_id)} /></strong><small className="sub-cell">ID {match.unit_a_id}{match.quantity_a ? ' · ×' + match.quantity_a : ''}</small></td>
      <td className="match-score">{match.win_a} – {match.draw} – {match.win_b}</td>
      <td><strong>{unitById.get(match.unit_b_id) ?? 'Unknown Unit'} <TitleBadge code={titleByUnitId?.get(match.unit_b_id)} /></strong><small className="sub-cell">ID {match.unit_b_id}{match.quantity_b ? ' · ×' + match.quantity_b : ''}</small></td>
      <td>{match.result === 0 ? `${unitById.get(match.unit_a_id) ?? 'Unit A'} wins` : match.result === 2 ? `${unitById.get(match.unit_b_id) ?? 'Unit B'} wins` : match.result === 1 ? 'Draw' : '—'}</td>
      <td>{match.pass_id ? unitById.get(match.pass_id) ?? `Unit ${match.pass_id}` : 'No advancement'}</td>
      <td><span className={match.status.toLowerCase() === 'adjudicated' ? 'status-tag adjudicated' : 'status-tag established'}>{match.status}</span></td>
    </tr>)}
  </tbody></table>{matches.length === 0 && <div className="empty-preview">Không có Match nào trong bộ lọc này.</div>}</div>
}

export default App
