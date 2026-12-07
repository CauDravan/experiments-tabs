import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
import { useAuth } from './auth/AuthProvider'
import { parseTournamentCsv, type CsvPreview } from './lib/csvImport'
import { TitleManagement, UnitAwardsPanel } from './TitleSystem'
import { AuthPanel } from './auth/AuthGate'
import { FavoriteUnitButton, FavoriteCount } from './AccountUtilities'
import { LocalizedTree, useLocale } from './i18n'

type Season = { id: string; name: string; season_number: number; status: string }
type Unit = { id: number; name: string; metadata: { cost?: number } }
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
  peak_rating: number | null
  is_provisional: boolean
}
type EloHistory = { id: string; unit_id: number; season_id: string; round_id: string; rating_before: number; rating_after: number; delta: number; total_rated_matches: number; created_at: string; season?: { name: string; season_number: number } | null; round?: { name: string; round_number: number } | null }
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
  round: { id: string; name: string; round_number: number; season_id: string; season: { name: string; season_number: number } | null }
  elo: { counted: boolean; delta_a: number; delta_b: number; rating_a_before: number; rating_b_before: number } | null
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
type Tab = 'overview' | 'tournament' | 'units' | 'experiment' | 'elo' | 'titles' | 'imports' | 'about' | 'account'

const number = (value: number | null | undefined) => Number(value ?? 0)
const ratingText = (value: number) => String(Math.round(number(value)))
const deltaText = (value: number) => number(value).toFixed(2)

async function fetchAllEloHistory() {
  if (!supabase) return { data: [] as EloHistory[], error: null }
  const pageSize = 1000
  const rows: EloHistory[] = []
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('elo_history')
      .select('id,unit_id,season_id,round_id,rating_before,rating_after,delta,total_rated_matches,created_at,season:seasons(name,season_number),round:rounds(name,round_number)')
      .order('created_at', { ascending: true })
      .order('id', { ascending: true })
      .range(from, from + pageSize - 1)
    if (error) return { data: null, error }
    const page = (data ?? []) as unknown as EloHistory[]
    rows.push(...page)
    if (page.length < pageSize) break
  }
  return { data: rows, error: null }
}

function App() {
  const { locale, setLocale, t } = useLocale()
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
  const [selectedMatchElo, setSelectedMatchElo] = useState<{ counted: boolean; rating_a_before: number; rating_b_before: number } | null>(null)
  const [unitMatchHistory, setUnitMatchHistory] = useState<UnitMatchHistory[]>([])
  const [unitMatchHistoryLoading, setUnitMatchHistoryLoading] = useState(false)
  const [unitMatchHistoryError, setUnitMatchHistoryError] = useState('')
  const [matchHistorySearch, setMatchHistorySearch] = useState('')
  const [matchHistoryLimit, setMatchHistoryLimit] = useState(10)
  const [activeChartPoint, setActiveChartPoint] = useState<number | null>(null)
  const [progressionMode, setProgressionMode] = useState<'elo' | 'rank'>('elo')
  const [imports, setImports] = useState<CsvImport[]>([])
  const [unresolvedRecords, setUnresolvedRecords] = useState<UnresolvedRecord[]>([])
  const [selectedImportId, setSelectedImportId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [unitSearch, setUnitSearch] = useState('')
  const [eloSearch, setEloSearch] = useState('')
  const [roundFilter, setRoundFilter] = useState('all')
  const { role, user } = useAuth()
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
        setError(t('ui.errors.loadSeason', { message: seasonError.message }))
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
        supabase.from('units').select('id,name,metadata').order('name'),
        supabase.from('season_units').select('unit_id,status').eq('season_id', activeSeasonId),
        supabase.from('rounds').select('id,round_number,name,format,status').eq('season_id', activeSeasonId).order('round_number'),
        supabase.from('unit_ratings').select('unit_id,rating,rated_matches,wins,draws,losses,peak_rating,is_provisional').order('rating', { ascending: false }),
        fetchAllEloHistory(),
        user ? supabase.from('csv_imports').select('id,file_name,status,total_rows,valid_rows,error_rows,storage_path,created_at').eq('season_id', activeSeasonId).order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
        user ? supabase.from('unresolved_records').select('id,import_id,round_number,source_row,reason,raw_data').eq('season_id', activeSeasonId).order('round_number').order('source_row') : Promise.resolve({ data: [], error: null }),
        (supabase as any).from('unit_titles').select('unit_id,title_code'),
      ])
      if (!alive) return
      const firstError = unitResult.error || seasonUnitResult.error || roundResult.error || ratingResult.error || historyResult.error || importResult.error || unresolvedResult.error || titleResult.error
      if (firstError) {
        setError(t('ui.errors.loadSeasonData', { message: firstError.message }))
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
          setError(t('ui.errors.loadMatches', { message: matchError.message }))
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
  }, [seasonId, user?.id])


  useEffect(() => {
    setMatchHistorySearch('')
    setMatchHistoryLimit(10)
  }, [selectedUnitId])

  useEffect(() => {
    let alive = true
    async function loadSelectedMatchElo() {
      setSelectedMatchElo(null)
      if (!selectedMatchId || !supabase) return
      const { data, error } = await supabase
        .from('elo_match_results')
        .select('counted,rating_a_before,rating_b_before')
        .eq('match_id', selectedMatchId)
        .maybeSingle()
      if (!alive) return
      if (error) {
        console.error('Could not load Match Elo details:', error)
        return
      }
      setSelectedMatchElo(data as { counted: boolean; rating_a_before: number; rating_b_before: number } | null)
    }
    void loadSelectedMatchElo()
    return () => { alive = false }
  }, [selectedMatchId])

  useEffect(() => {
    if (selectedUnitId !== null && (activeTab === 'units' || activeTab === 'elo')) {
      document.getElementById('unit-profile')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [selectedUnitId, activeTab])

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
      const pageSize = 1000
      const allMatches: UnitMatchHistory[] = []
      let historyError: { message: string } | null = null
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
          .from('matches')
          .select('id,round_id,unit_a_id,unit_b_id,win_a,draw,win_b,winner_unit_id,status,created_at,round:rounds!inner(id,name,round_number,season_id,season:seasons!inner(name,season_number)),elo:elo_match_results(counted,delta_a,delta_b,rating_a_before,rating_b_before)')
          .or(`unit_a_id.eq.${selectedUnitId},unit_b_id.eq.${selectedUnitId}`)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(from, from + pageSize - 1)
        if (error) { historyError = error; break }
        const page = (data ?? []) as unknown as UnitMatchHistory[]
        allMatches.push(...page)
        if (page.length < pageSize) break
      }
      if (!alive) return
      if (historyError) {
        setUnitMatchHistoryError(t('ui.errors.loadMatchHistory', { message: historyError.message }))
        setUnitMatchHistory([])
      } else {
        setUnitMatchHistory(allMatches.sort((a, b) =>
          (b.round.season?.season_number ?? 0) - (a.round.season?.season_number ?? 0) ||
          b.round.round_number - a.round.round_number ||
          b.created_at.localeCompare(a.created_at) ||
          b.id.localeCompare(a.id)
        ))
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
      setImportMessage(t('ui.import.completed', { season: result.season_name ?? t('ui.labels.newSeason'), matches: result.matches ?? csvPreview.totalMatches, units: result.units ?? csvPreview.units, unresolved: result.unresolved ?? csvPreview.unresolvedRecords.length }))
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
      setImportError(t('ui.import.filenameMismatch', { file: item.file_name }))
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
      setImportMessage(t('ui.import.archived', { file: item.file_name }))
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
  const unitDataById = useMemo(() => new Map(units.map((unit) => [unit.id, unit])), [units])
  const ratingById = useMemo(() => new Map(ratings.map((rating) => [rating.unit_id, rating])), [ratings])
  const titleByUnitId = useMemo(() => new Map(unitTitles.map((title) => [title.unit_id, title.title_code])), [unitTitles])
  const roundById = useMemo(() => new Map(rounds.map((round) => [round.id, round])), [rounds])
  const currentSeason = seasons.find((season) => season.id === seasonId)
  const selectedImport = imports.find((item) => item.id === selectedImportId) ?? null
  const selectedUnit = units.find((unit) => unit.id === selectedUnitId) ?? null
  const selectedUnitRating = selectedUnitId === null ? null : ratingById.get(selectedUnitId) ?? null
  const selectedUnitHistory = selectedUnitId === null ? [] : eloHistory.filter((entry) => entry.unit_id === selectedUnitId).sort((a, b) => (a.season?.season_number ?? 0) - (b.season?.season_number ?? 0) || (a.round?.round_number ?? 0) - (b.round?.round_number ?? 0))
  const selectedMatch = matches.find((match) => match.id === selectedMatchId) ?? null
  const selectedMatchUnitA = selectedMatch ? unitDataById.get(selectedMatch.unit_a_id) : undefined
  const selectedMatchUnitB = selectedMatch ? unitDataById.get(selectedMatch.unit_b_id) : undefined
  const selectedMatchBudgetA = selectedMatch && selectedMatch.quantity_a !== null && typeof selectedMatchUnitA?.metadata?.cost === 'number' ? selectedMatch.quantity_a * selectedMatchUnitA.metadata.cost : null
  const selectedMatchBudgetB = selectedMatch && selectedMatch.quantity_b !== null && typeof selectedMatchUnitB?.metadata?.cost === 'number' ? selectedMatch.quantity_b * selectedMatchUnitB.metadata.cost : null
  const historyRankById = useMemo(() => {
    const chronological = [...eloHistory].sort((a, b) => (a.season?.season_number ?? 0) - (b.season?.season_number ?? 0) || (a.round?.round_number ?? 0) - (b.round?.round_number ?? 0))
    const currentRatings = new Map(units.map((unit) => [unit.id, 1000]))
    const snapshots = new Map<string, Map<number, number>>()
    let activeKey = ''
    let roundEntries: EloHistory[] = []
    const saveSnapshot = () => {
      if (!activeKey) return
      for (const entry of roundEntries) currentRatings.set(entry.unit_id, entry.rating_after)
      const sorted = units.map((unit) => ({ unitId: unit.id, rating: currentRatings.get(unit.id) ?? 1000 })).sort((a, b) => b.rating - a.rating || a.unitId - b.unitId)
      const ranks = new Map<number, number>()
      let rank = 0
      let previousRating: number | null = null
      sorted.forEach((item, index) => {
        if (previousRating === null || item.rating !== previousRating) rank = index + 1
        ranks.set(item.unitId, rank)
        previousRating = item.rating
      })
      snapshots.set(activeKey, ranks)
    }
    for (const entry of chronological) {
      const key = `${entry.season_id}:${entry.round_id}`
      if (activeKey && key !== activeKey) saveSnapshot()
      if (key !== activeKey) { activeKey = key; roundEntries = [] }
      roundEntries.push(entry)
    }
    saveSnapshot()
    return new Map(eloHistory.map((entry) => [entry.id, snapshots.get(`${entry.season_id}:${entry.round_id}`)?.get(entry.unit_id) ?? units.length]))
  }, [eloHistory, units])
  const historyValues = selectedUnitHistory.map((entry) => progressionMode === 'elo' ? entry.rating_after : historyRankById.get(entry.id) ?? units.length)
  const historyMin = progressionMode === 'elo' ? (historyValues.length ? Math.floor((Math.min(...historyValues) - 25) / 50) * 50 : 0) : 1
  const historyMax = progressionMode === 'elo' ? (historyValues.length ? Math.ceil((Math.max(...historyValues) + 25) / 50) * 50 : 1000) : Math.max(1, units.length)
  const historyRange = Math.max(progressionMode === 'elo' ? 50 : 1, historyMax - historyMin)
  const historyChartPoints = selectedUnitHistory.map((entry, index) => {
    const rank = historyRankById.get(entry.id) ?? units.length
    const value = progressionMode === 'elo' ? entry.rating_after : rank
    const x = selectedUnitHistory.length < 2 ? 360 : 72 + index * (624 / (selectedUnitHistory.length - 1))
    const y = progressionMode === 'elo' ? 210 - ((value - historyMin) / historyRange) * 176 : 34 + ((rank - 1) / Math.max(1, units.length - 1)) * 176
    return { ...entry, x, y, index, rank, value }
  })
  const historyPolyline = historyChartPoints.map((point) => `${point.x},${point.y}`).join(' ')
  const historyYTicks = progressionMode === 'elo' ? Array.from({ length: 5 }, (_, index) => historyMin + historyRange * (4 - index) / 4) : Array.from(new Set([1, ...Array.from({ length: Math.floor((units.length - 1) / 25) }, (_, index) => (index + 1) * 25), Math.max(1, units.length)]))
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
  const leaderboardRatings = useMemo(() => ratings.filter((rating) => rating.unit_id !== 85 && rating.unit_id !== 86), [ratings])
  const filteredRatings = useMemo(() => leaderboardRatings.filter((rating) => {
    const name = unitById.get(rating.unit_id) ?? ''
    const query = eloSearch.trim().toLowerCase()
    return !query || name.toLowerCase().includes(query) || String(rating.unit_id).includes(query)
  }), [leaderboardRatings, eloSearch, unitById])

  const pageTitle: Record<Tab, string> = {
    overview: 'Tournament overview',
    tournament: 'Tournament results',
    units: 'Unit roster',
    elo: 'Elo leaderboard',
    titles: 'Titles & Achievements',
    imports: 'CSV import history',
    experiment: 'The Experiment',
    about: 'About Us',
    account: user ? 'Your Account' : 'Sign in / Register',
  }

  return (
    <LocalizedTree>
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#">
          <span className="brand-mark">⚔</span>
          <span><strong>Experiments</strong><small>TABS · SOLO UNIT</small></span>
        </a>
        <div className="nav-group">
          <div className="nav-label">TOURNAMENT</div>
          <button className={activeTab === 'overview' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('overview')}>▦ <span>Overview</span></button>
          <button className={activeTab === 'tournament' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('tournament')}>♜ <span>Results</span></button>
          <button className={activeTab === 'units' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('units')}>♟ <span>Unit Roster</span></button>
        </div>
        <div className="nav-group">
          <div className="nav-label">INFORMATION</div>
          <button className={activeTab === 'experiment' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('experiment')}>◈ <span>Experiment</span></button>
          <button className={activeTab === 'elo' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('elo')}>↗ <span>Elo Ratings</span></button>
        </div>
        <div className="nav-group">
          <div className="nav-label">MANAGEMENT</div>
          <button className={activeTab === 'titles' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('titles')}>★ <span>Titles</span></button>
          {user && <button className={activeTab === 'imports' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('imports')}>⇧ <span>Imports</span></button>}
        </div>
        <div className="nav-group">
          <div className="nav-label">PROJECT</div>
          <button className={activeTab === 'about' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('about')}>ⓘ <span>About Us</span></button>
          <a className="nav-item nav-link" href="https://app.notion.com/p/teamcats/TABS-425ff8c2399b805b8eeefc21dfc3a421" target="_blank" rel="noreferrer">↗ <span>Resources</span></a>
        </div>
        <div className="nav-group">
          <div className="nav-label">ACCOUNT</div>
          <button className={activeTab === 'account' ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab('account')}>♙ <span>{user ? 'Profile' : 'Sign in / Register'}</span></button>
        </div>
        <div className="language-switch" aria-label="Language selector"><span>LANGUAGE</span><button type="button" className={locale === 'en' ? 'active' : ''} aria-pressed={locale === 'en'} onClick={() => setLocale('en')}>EN</button><button type="button" className={locale === 'vi' ? 'active' : ''} aria-pressed={locale === 'vi'} onClick={() => setLocale('vi')}>VI</button></div>
        <div className="sidebar-bottom"><span className="status-dot" /> Live database<small>Synced from Supabase</small></div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">Experiments <span>/</span> TABS</div>
          {user && <div className="account-chip"><span>{user.email}</span><small>{role === 'admin' ? 'ADMIN' : 'VIEWER'}</small></div>}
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
            <div><p className="eyebrow">TABS · TOURNAMENT TRACKER</p><h1>{pageTitle[activeTab]}</h1><p className="subtitle">{['overview', 'tournament', 'units'].includes(activeTab) ? (currentSeason ? `${currentSeason.name} · ${currentSeason.status} · ${t('ui.subtitle.seasonData')}` : t('ui.subtitle.seasonData')) : activeTab === 'elo' ? 'All-time ratings and history across every Season' : activeTab === 'titles' ? 'Current official Titles and achievements across all Seasons' : activeTab === 'imports' ? (currentSeason ? t('ui.subtitle.importDestination', { season: currentSeason.name }) : t('ui.import.chooseTargetSeason')) : activeTab === 'about' ? 'The people behind this project' : activeTab === 'account' ? 'Manage your access to the workspace' : 'A long-running solo battle experiment in TABS'}</p></div>
            <span className="live-indicator"><i /> SUPABASE DATA</span>
          </div>

          {error && <div className="error-banner">{error}</div>}
          {loading ? <div className="loading-panel">Đang đồng bộ dữ liệu từ Supabase…</div> : !error && !currentSeason && ['overview', 'tournament', 'units', 'imports'].includes(activeTab) ? <div className="empty-preview">Chưa có Season nào trong database.</div> : (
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
                    <button type="button" className="round-row round-row-button" key={round.id} onClick={() => { setRoundFilter(round.id); setSelectedMatchId(''); setActiveTab('tournament') }} aria-label={t('ui.round.viewMatches', { round: round.name })}>
                      <span className="round-number">0{round.round_number}</span>
                      <div className="round-info"><strong>{round.name}</strong><small>{round.format || 'Tournament round'} · {round.status}</small></div>
                      <div className="round-count"><strong>{round.matches}</strong><small>matches</small></div>
                      <div className="round-track"><span style={{ width: matches.length ? (round.matches / matches.length * 100) + '%' : '0%' }} /></div>
                    </button>
                  ))}</div>
                  <p className="table-footnote">Chọn một Round để mở danh sách Match đã lọc.</p>
                </section>
                <section className="section-card">
                  <div className="section-title-row"><div><p className="eyebrow">LEADERBOARD</p><h2>Top Elo units</h2></div><button className="text-button" onClick={() => setActiveTab('elo')}>View leaderboard →</button></div>
                  <div className="table-wrap"><table><thead><tr><th>RANK</th><th>UNIT</th><th>RATING</th><th>MATCHES</th><th>W-D-L</th></tr></thead><tbody>
                    {ratings.slice(0, 5).map((rating, index) => <tr key={rating.unit_id}><td>{index + 1}</td><td><button className="table-link" onClick={() => { setSelectedUnitId(rating.unit_id); setActiveTab('elo') }}><span className="unit-name-line"><strong>{unitById.get(rating.unit_id) ?? 'Unknown Unit'}</strong><TitleBadge code={titleByUnitId.get(rating.unit_id)} /></span><small className="sub-cell">ID {rating.unit_id}</small></button></td><td className="rating-cell">{ratingText(rating.rating)}</td><td>{rating.rated_matches}</td><td>{rating.wins}-{number(rating.draws)}-{rating.losses}</td></tr>)}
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
                <MatchTable matches={filteredMatches} unitById={unitById} titleByUnitId={titleByUnitId} roundById={roundById} showRound onSelect={(match) => setSelectedMatchId(match.id)} />
              </section>}

              {selectedUnit && (activeTab === 'units' || activeTab === 'elo') && <section id="unit-profile" className="section-card detail-card">
                  <div className="section-title-row"><div><p className="eyebrow">UNIT PROFILE · ID {selectedUnit.id}</p><h2>{selectedUnit.name} <TitleBadge code={titleByUnitId.get(selectedUnit.id)} /></h2><div className="unit-profile-meta"><FavoriteCount unitId={selectedUnit.id} /></div></div><FavoriteUnitButton unitId={selectedUnit.id} /><button className="text-button" onClick={() => setSelectedUnitId(null)}>Close profile ×</button></div>
                  <div className="section-title-row"><div><p className="eyebrow">OVERVIEW</p><h2>Statistics</h2></div></div>
                  <div className="stats-grid profile-stats">
                    <article className="stat-card"><span className="stat-label">CURRENT ELO</span><strong>{selectedUnitRating ? ratingText(selectedUnitRating.rating) : '1000'}</strong><small>{selectedUnitRating?.is_provisional ? 'Provisional' : 'All-time rating'}</small></article>
                    <article className="stat-card"><span className="stat-label">MATCHES</span><strong>{selectedUnitRating?.rated_matches ?? 0}</strong><small>Rated Matches</small></article>
                    <article className="stat-card"><span className="stat-label">W-D-L</span><strong>{selectedUnitRating ? `${selectedUnitRating.wins}-${selectedUnitRating.draws}-${selectedUnitRating.losses}` : '0-0-0'}</strong><small>All-time record</small></article>
                    <article className="stat-card"><span className="stat-label">PEAK ELO</span><strong>{selectedUnitRating?.peak_rating != null ? ratingText(selectedUnitRating.peak_rating) : '—'}</strong><small>Highest recorded rating</small></article>
                  </div>
                  <UnitAwardsPanel unitId={selectedUnit.id} />
                  <div className="section-title-row elo-progression-heading"><div><p className="eyebrow">ELO PROGRESSION</p><h2>History across Seasons</h2></div><div className="progression-toolbar"><button type="button" className={progressionMode === 'elo' ? 'progression-toggle active' : 'progression-toggle'} onClick={() => setProgressionMode('elo')}>Elo</button><button type="button" className={progressionMode === 'rank' ? 'progression-toggle active' : 'progression-toggle'} onClick={() => setProgressionMode('rank')}>Rank</button><span className="muted-caption">{selectedUnitHistory.length} Round updates</span></div></div>
                  {selectedUnitHistory.length > 0 ? <>
                    <div className="elo-chart">
                      <svg viewBox="0 0 720 270" role="img" aria-label={t('ui.chart.historyAccessibleLabel', { metric: progressionMode === 'elo' ? 'Elo' : t('ui.labels.rank'), unit: selectedUnit.name })}>
                        <text x="12" y="15" className="chart-axis-title">{progressionMode === 'elo' ? 'ELO' : 'RANK'}</text>
                        {historyYTicks.map((tick, index) => {
                          const y = progressionMode === 'elo' ? 34 + index * 44 : 34 + ((tick - 1) / Math.max(1, units.length - 1)) * 176
                          return <g key={index}><line x1="72" y1={y} x2="696" y2={y} className="chart-gridline" /><text x="62" y={y + 4} textAnchor="end" className="chart-axis-label">{Math.round(tick)}</text></g>
                        })}
                        <line x1="72" y1="34" x2="72" y2="210" className="chart-axis-line" />
                        <line x1="72" y1="210" x2="696" y2="210" className="chart-axis-line" />
                        {historyPolyline && <polyline points={historyPolyline} className="chart-line" />}
                        {historyChartPoints.map((point) => <g key={point.id}>
                          <circle cx={point.x} cy={point.y} r={activeChartPoint === point.index ? 7 : 4.5} className={activeChartPoint === point.index ? 'chart-point active' : 'chart-point'} tabIndex={0} role="button" aria-label={t('ui.chart.pointAccessibleLabel', { season: point.season?.name ?? 'Season', round: point.round?.name ?? 'Round', rating: ratingText(point.rating_after), delta: `${point.delta >= 0 ? '+' : ''}${deltaText(point.delta)}` })} onMouseEnter={() => setActiveChartPoint(point.index)} onMouseLeave={() => setActiveChartPoint(null)} onFocus={() => setActiveChartPoint(point.index)} onBlur={() => setActiveChartPoint(null)} onClick={() => { setSeasonId(point.season_id); setRoundFilter(point.round_id); setSelectedUnitId(null); setActiveTab('tournament') }} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSeasonId(point.season_id); setRoundFilter(point.round_id); setSelectedUnitId(null); setActiveTab('tournament') } }} />
                          <title>{point.season?.name ?? 'Season'} · {point.round?.name ?? 'Round'} · {progressionMode === 'elo' ? t('ui.chart.pointEloTitle', { rating: ratingText(point.rating_after) }) : t('ui.chart.pointRankTitle', { rank: point.rank, total: units.length })}</title>
                        </g>)}
                        {historyChartPoints.length > 0 && <g className="chart-x-labels">
                          {Array.from(new Set([0, Math.floor((historyChartPoints.length - 1) / 4), Math.floor((historyChartPoints.length - 1) / 2), Math.floor(3 * (historyChartPoints.length - 1) / 4), historyChartPoints.length - 1])).map((index) => historyChartPoints[index]).filter((point): point is (typeof historyChartPoints)[number] => Boolean(point)).map((point) => <text key={point.id} x={point.x} y="236" textAnchor="middle" className="chart-axis-label">{(point.season?.name ?? 'S?').replace('Season ', 'S')} · R{point.round?.round_number ?? '?'}</text>)}
                        </g>}
                      </svg>
                      {activeChartPoint !== null && historyChartPoints[activeChartPoint] && <div className="chart-tooltip">
                        <strong>{historyChartPoints[activeChartPoint].season?.name ?? 'Season'} · {historyChartPoints[activeChartPoint].round?.name ?? 'Round'}</strong>
                        {progressionMode === 'elo' ? <><span>{ratingText(historyChartPoints[activeChartPoint].rating_before)} → {ratingText(historyChartPoints[activeChartPoint].rating_after)} Elo</span><b className={historyChartPoints[activeChartPoint].delta >= 0 ? 'delta-positive' : 'delta-negative'}>{historyChartPoints[activeChartPoint].delta >= 0 ? '+' : ''}{deltaText(historyChartPoints[activeChartPoint].delta)}</b></> : <b>{t('ui.chart.pointRankTitle', { rank: historyChartPoints[activeChartPoint].rank, total: units.length })}</b>}
                      </div>}
                    </div>
                    <div className="chart-legend"><span>Trục X: Season / Round</span><span>Trục Y: {progressionMode === 'elo' ? 'Elo' : t('ui.elo.rankAmong', { total: units.length })}</span><span>Chọn điểm để mở Round</span></div>
                  </> : <div className="empty-preview">Chưa có dữ liệu Elo history cho Unit này.</div>}
                  <div className="section-title-row match-history-section-heading"><div><p className="eyebrow">MATCH HISTORY</p><h2>Opponents across Seasons</h2></div><span className="muted-caption">{unitMatchHistory.length} Matches</span></div>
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
                      const opponentRatingAtMatch = match.elo?.counted ? (isA ? match.elo.rating_b_before : match.elo.rating_a_before) : null
                      return <button type="button" className="match-history-item" key={match.id} onClick={() => { setSeasonId(match.round.season_id); setSelectedMatchId(match.id); setSelectedUnitId(null); setRoundFilter(match.round_id); setActiveTab('tournament') }}>
                        <span className={`match-result-mark ${result.toLowerCase()}`}>{result === 'WIN' ? 'W' : result === 'LOSS' ? 'L' : result === 'DRAW' ? 'D' : '—'}</span>
                        <span className="match-history-opponent"><strong>{opponentName} <TitleBadge code={titleByUnitId.get(opponentId)} /></strong><small className="match-history-rating">Elo: {opponentRatingAtMatch !== null ? ratingText(opponentRatingAtMatch) : '—'}</small><small>{match.round.season?.name ?? 'Season'} · {match.round.name}</small></span>
                        <span className="match-history-score">{ownScore} – {opponentScore}<small>BO5</small></span>
                        <span className={delta === null ? 'match-history-elo muted-caption' : delta >= 0 ? 'match-history-elo delta-positive' : 'match-history-elo delta-negative'}>{delta === null ? 'Not rated' : `${delta >= 0 ? '+' : '-'}${Math.round(Math.abs(delta))}`}</span>
                      </button>
                    })}
                    {(() => { const filteredCount = unitMatchHistory.filter((match) => { const opponentId = match.unit_a_id === selectedUnit.id ? match.unit_b_id : match.unit_a_id; return (unitById.get(opponentId) ?? `Unit #${opponentId}`).toLowerCase().includes(matchHistorySearch.trim().toLowerCase()) }).length; return <div className="match-history-pagination"><span className="muted-caption">{t('ui.matchHistory.pagination', { shown: Math.min(matchHistoryLimit, filteredCount), total: filteredCount })}</span>{matchHistoryLimit < filteredCount && <button type="button" className="secondary-button" onClick={() => setMatchHistoryLimit((current) => current + 10)}>Load 10 more</button>}</div> })()}
                  </div> : <div className="empty-preview">{matchHistorySearch ? 'No opponents match your search.' : 'Chưa có Match History cho Unit này.'}</div>}

                </section>}

              {activeTab === 'units' && <>
                
                <section className="section-card">
                <div className="section-title-row"><div><p className="eyebrow">GLOBAL ROSTER · {units.length} UNITS</p><h2>All units</h2></div><input className="search-input" value={unitSearch} onChange={(event) => setUnitSearch(event.target.value)} placeholder="Search unit name or ID…" /></div>
                <div className="table-wrap"><table><thead><tr><th>ID</th><th>UNIT</th><th>SEASON STATUS</th><th>ELO</th><th>MATCHES</th><th>W-D-L</th></tr></thead><tbody>
                  {filteredUnits.map((unit) => { const rating = ratingById.get(unit.id); const participant = seasonUnits.find((entry) => entry.unit_id === unit.id); return <tr key={unit.id}><td>{unit.id}</td><td><button className="table-link" onClick={() => setSelectedUnitId(unit.id)}><span className="unit-name-line"><strong>{unit.name}</strong><TitleBadge code={titleByUnitId.get(unit.id)} /></span></button></td><td>{unit.id === 85 || unit.id === 86 ? t('ui.not.eligible') : participant?.status ?? 'not selected'}</td><td className="rating-cell">{rating ? ratingText(rating.rating) : '—'}</td><td>{rating?.rated_matches ?? 0}</td><td>{rating ? rating.wins + '-' + number(rating.draws) + '-' + rating.losses : '0-0-0'}</td></tr> })}
                </tbody></table></div>
                <div className="table-footnote">{t('ui.unitRoster.pagination', { shown: filteredUnits.length, total: units.length })}</div>
                </section>
              </>}

              {activeTab === 'titles' && <TitleManagement seasons={seasons} seasonId={seasonId} units={units} role={user ? role : null} />}

              {activeTab === 'elo' && <section className="section-card">
                <div className="section-title-row"><div><p className="eyebrow">ALL-TIME RATING</p><h2>Official Elo leaderboard</h2></div><input className="search-input" value={eloSearch} onChange={(event) => setEloSearch(event.target.value)} placeholder="Search unit name or ID…" /></div>
                <p className="section-note">All-time Elo tiếp tục tích lũy xuyên suốt các Season.</p>
                <div className="table-wrap"><table><thead><tr><th>RANK</th><th>UNIT</th><th>ELO</th><th>MATCHES</th><th>W-D-L</th><th>PEAK</th><th>STATUS</th></tr></thead><tbody>
                  {filteredRatings.map((rating) => { const rank = leaderboardRatings.findIndex((entry) => entry.unit_id === rating.unit_id) + 1; return <tr key={rating.unit_id}><td>{rank}</td><td><button className="table-link" onClick={() => setSelectedUnitId(rating.unit_id)}><span className="unit-name-line"><strong>{unitById.get(rating.unit_id) ?? 'Unknown Unit'}</strong><TitleBadge code={titleByUnitId.get(rating.unit_id)} /></span><small className="sub-cell">ID {rating.unit_id}</small></button></td><td className="rating-cell">{ratingText(rating.rating)}</td><td>{rating.rated_matches}</td><td>{rating.wins}-{number(rating.draws)}-{rating.losses}</td><td>{rating.peak_rating == null ? '—' : ratingText(rating.peak_rating)}</td><td><span className={rating.is_provisional ? 'status-tag provisional' : 'status-tag established'}>{rating.is_provisional ? 'Provisional' : 'Established'}</span></td></tr> })}
                </tbody></table></div>
                <div className="table-footnote">Showing {filteredRatings.length} of {leaderboardRatings.length} eligible units. Chọn Unit để mở hồ sơ và Elo history xuyên Season.</div>
              </section>}

              {selectedMatch && (activeTab === 'tournament' || activeTab === 'overview') && <section className="section-card detail-card match-detail-card">
                <div className="section-title-row"><div><p className="eyebrow">MATCH DETAIL · {roundById.get(selectedMatch.round_id)?.name ?? 'ROUND'}</p><h2>{unitById.get(selectedMatch.unit_a_id) ?? 'Unit A'} vs {unitById.get(selectedMatch.unit_b_id) ?? 'Unit B'}</h2></div><button className="text-button" onClick={() => setSelectedMatchId('')}>Close ×</button></div>
                <div className="match-detail-score"><div className="match-detail-side"><div className="match-detail-unit-meta"><strong>{unitById.get(selectedMatch.unit_a_id) ?? 'Unit A'} <TitleBadge code={titleByUnitId.get(selectedMatch.unit_a_id)} /></strong><small>Elo: {selectedMatchElo?.counted ? ratingText(selectedMatchElo.rating_a_before) : 'Not rated'}</small><small>Units: {selectedMatch.quantity_a ?? '—'}</small><small>Budget: {selectedMatchBudgetA === null ? '—' : selectedMatchBudgetA.toLocaleString()}</small></div><span>{selectedMatch.win_a}</span></div><b>—</b><div className="match-detail-side"><div className="match-detail-unit-meta"><strong>{unitById.get(selectedMatch.unit_b_id) ?? 'Unit B'} <TitleBadge code={titleByUnitId.get(selectedMatch.unit_b_id)} /></strong><small>Elo: {selectedMatchElo?.counted ? ratingText(selectedMatchElo.rating_b_before) : 'Not rated'}</small><small>Units: {selectedMatch.quantity_b ?? '—'}</small><small>Budget: {selectedMatchBudgetB === null ? '—' : selectedMatchBudgetB.toLocaleString()}</small></div><span>{selectedMatch.win_b}</span></div></div>
                <p className="table-footnote">Draws: {selectedMatch.draw} · Status: {selectedMatch.status}</p>
                {selectedMatch.notes && <p className="section-note">Notes: {selectedMatch.notes}</p>}
              </section>}
              {activeTab === 'experiment' && <section className="section-card info-page-card"><p className="eyebrow">THE EXPERIMENT</p><h2>Finding the strongest solo Unit in TABS</h2><p>TABS Experiments is a long-running project that compares units in Totally Accurate Battle Simulator through controlled solo battles.</p><div className="info-grid"><article><strong>01 · Tournament</strong><p>Each Season runs a structured tournament to determine which Units advance and reach the Final List.</p></article><article><strong>02 · Elo Ratings</strong><p>All-time Elo tracks competitive strength across Seasons without resetting ratings.</p></article><article><strong>03 · Titles & Achievements</strong><p>Official honours are awarded from confirmed Tournament placements, separately from Elo.</p></article></div><p className="table-footnote">The experiment is ongoing. Results are updated as new Seasons are completed.</p></section>}

              {activeTab === 'about' && <section className="section-card info-page-card"><p className="eyebrow">ABOUT THE PROJECT</p><h2>Managed by Team Cats</h2><p>TABS Experiments tracks and records battle experiment results in Totally Accurate Battle Simulator (TABS), including Tournament, Unit Rankings and Elo Ratings.</p><p className="table-footnote">An independent project built around curiosity, competition and careful record-keeping.</p></section>}

              {activeTab === 'account' && <section className="section-card"><AuthPanel /></section>}

              {activeTab === 'imports' && user && <section className="section-card">
                <div className="section-title-row"><div><p className="eyebrow">SOURCE FILES & AUDIT LOG</p><h2>CSV import history</h2></div><span className="muted-caption">{imports.length} imports</span></div>
                <p className="section-note">Admin chọn CSV theo mẫu TABS. Hệ thống kiểm tra dữ liệu, lưu nguyên file gốc vào bucket riêng tư, sau đó tạo Season và cập nhật Elo trong transaction. Lịch sử import cho phép tải lại file và xem từng unresolved row.</p>
                {role === 'admin' ? <div className="csv-import-panel">
                  <label className="csv-dropzone">
                    <input type="file" accept=".csv,text/csv" onChange={(event) => void inspectCsv(event.target.files?.[0] ?? null)} />
                    <strong>{csvFile ? csvFile.name : 'Chọn tệp CSV Season'}</strong>
                    <span>{csvFile ? t('ui.import.fileSizeReplace', { size: (csvFile.size / 1024).toFixed(1) }) : 'Chỉ nhận .csv · tối đa 5 MB'}</span>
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
    </LocalizedTree>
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
  const { t } = useLocale()
  return <LocalizedTree><div className="table-wrap"><table><thead><tr>{showRound && <th>ROUND</th>}<th>UNIT A</th><th>SCORE</th><th>UNIT B</th><th>RESULT</th><th>ADVANCES</th><th>STATUS</th></tr></thead><tbody>
    {matches.map((match) => <tr key={match.id} className={onSelect ? 'clickable-row' : undefined} onClick={() => onSelect?.(match)} tabIndex={onSelect ? 0 : undefined} onKeyDown={(event) => { if (onSelect && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onSelect(match) } }}>
      {showRound && <td>{roundById?.get(match.round_id)?.name ?? '—'}</td>}
      <td><strong>{unitById.get(match.unit_a_id) ?? 'Unknown Unit'} <TitleBadge code={titleByUnitId?.get(match.unit_a_id)} /></strong><small className="sub-cell">ID {match.unit_a_id}{match.quantity_a ? ' · ×' + match.quantity_a : ''}</small></td>
      <td className="match-score">{match.win_a} – {match.draw} – {match.win_b}</td>
      <td><strong>{unitById.get(match.unit_b_id) ?? 'Unknown Unit'} <TitleBadge code={titleByUnitId?.get(match.unit_b_id)} /></strong><small className="sub-cell">ID {match.unit_b_id}{match.quantity_b ? ' · ×' + match.quantity_b : ''}</small></td>
      <td>{match.result === 0 ? t('ui.match.unitWins', { unit: unitById.get(match.unit_a_id) ?? 'Unit A' }) : match.result === 2 ? t('ui.match.unitWins', { unit: unitById.get(match.unit_b_id) ?? 'Unit B' }) : match.result === 1 ? 'Draw' : '—'}</td>
      <td>{match.pass_id ? unitById.get(match.pass_id) ?? `Unit ${match.pass_id}` : 'No advancement'}</td>
      <td><span className={match.status.toLowerCase() === 'adjudicated' ? 'status-tag adjudicated' : 'status-tag established'}>{match.status}</span></td>
    </tr>)}
  </tbody></table>{matches.length === 0 && <div className="empty-preview">Không có Match nào trong bộ lọc này.</div>}</div></LocalizedTree>
}

export default App
