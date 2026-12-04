import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'

type Season = { id: string; name: string; season_number: number; status: string }
type Unit = { id: number; name: string }
type PlacementRow = { unit_id: number; placement: number | null }
type Review = { season_id: string; status: 'draft' | 'confirmed'; notes: string | null; confirmed_at: string | null }
type TitleRow = { unit_id: number; title_code: 'CM' | 'UM' | 'FM' | 'TM'; achieved_season_id: string; achieved_placement: number; awarded_at: string; season?: { name: string } | null }
type AchievementRow = { id: string; unit_id: number; season_id: string; achievement_code: string; placement: number; awarded_at: string; season?: { name: string } | null; unit?: { name: string } | null }
type TitleHistoryRow = { id: string; unit_id: number; season_id: string; title_code: string; previous_title_code: string | null; is_upgrade: boolean; placement: number; awarded_at: string; season?: { name: string } | null }

const titleNames: Record<string, string> = {
  CM: 'Candidate Master',
  UM: 'Unit Master',
  FM: 'Faction Master',
  TM: 'TABS Master',
}
const achievementNames: Record<string, string> = {
  champion: 'Champion',
  runner_up: 'Runner-up',
  third_place: 'Third Place',
  final_list: 'Final List',
}

export function UnitAwardsPanel({ unitId }: { unitId: number }) {
  const [title, setTitle] = useState<TitleRow | null>(null)
  const [history, setHistory] = useState<TitleHistoryRow[]>([])
  const [achievements, setAchievements] = useState<AchievementRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    async function load() {
      if (!supabase) return
      setLoading(true)
      setError('')
      const db = supabase as any
      const [titleResult, historyResult, achievementResult] = await Promise.all([
        db.from('unit_titles').select('unit_id,title_code,achieved_season_id,achieved_placement,awarded_at,season:seasons(name)').eq('unit_id', unitId).maybeSingle(),
        db.from('unit_title_history').select('id,unit_id,season_id,title_code,previous_title_code,is_upgrade,placement,awarded_at,season:seasons(name)').eq('unit_id', unitId).order('awarded_at', { ascending: false }),
        db.from('unit_achievements').select('id,unit_id,season_id,achievement_code,placement,awarded_at,season:seasons(name)').eq('unit_id', unitId).order('awarded_at', { ascending: false }),
      ])
      if (!alive) return
      const firstError = titleResult.error || historyResult.error || achievementResult.error
      if (firstError) setError(firstError.message)
      setTitle(titleResult.data ?? null)
      setHistory(historyResult.data ?? [])
      setAchievements(achievementResult.data ?? [])
      setLoading(false)
    }
    void load()
    return () => { alive = false }
  }, [unitId])

  return <section className="awards-profile-section">
    <div className="section-title-row"><div><p className="eyebrow">TITLES & ACHIEVEMENTS</p><h2>Titles & Achievements</h2></div>{title ? <span className={`title-badge title-${title.title_code.toLowerCase()}`}>{title.title_code}</span> : <span className="status-tag provisional">No confirmed awards yet</span>}</div>
    {loading ? <div className="loading-panel">Đang tải danh hiệu và thành tích…</div> : error ? <div className="error-banner">{error}</div> : <>
      {title ? <div className="current-title-card">
        <div><span className="eyebrow">CURRENT TITLE · HIGHEST EVER</span><h3>{titleNames[title.title_code]} <span>{title.title_code}</span></h3><p>{title.season?.name ?? 'Season'} · Placement #{title.achieved_placement}</p></div>
        <span className={`title-emblem title-${title.title_code.toLowerCase()}`}>✦</span>
      </div> : <div className="empty-preview">No confirmed awards yet.</div>}
      <div className="awards-subgrid">
        <div><h3>Title history</h3>{history.length ? <div className="award-history-list">{history.map((item) => <div className="award-history-row" key={item.id}><span className={`title-badge title-${item.title_code.toLowerCase()}`}>{item.title_code}</span><div><strong>{titleNames[item.title_code] ?? item.title_code}</strong><small>{item.season?.name ?? 'Season'} · Placement #{item.placement}</small></div><span className={item.is_upgrade ? 'delta-positive' : 'muted-caption'}>{item.is_upgrade ? 'UPGRADE' : 'RETAINED'}</span></div>)}</div> : <p className="section-note">No confirmed awards yet.</p>}</div>
        <div><h3>Tournament achievements</h3>{achievements.length ? <div className="award-history-list">{achievements.map((item) => <div className="award-history-row" key={item.id}><span className="achievement-medal">★</span><div><strong>{achievementNames[item.achievement_code] ?? item.achievement_code}</strong><small>{item.season?.name ?? 'Season'} · Placement #{item.placement}</small></div></div>)}</div> : <p className="section-note">No confirmed awards yet.</p>}</div>
      </div>
    </>}
  </section>
}

export function TitleManagement({ seasons, seasonId, units, role }: {
  seasons: Season[]
  seasonId: string
  units: Unit[]
  role: string | null
}) {
  const [managementSeasonId, setManagementSeasonId] = useState(seasonId)
  const [review, setReview] = useState<Review | null>(null)
  const [placements, setPlacements] = useState<PlacementRow[]>([])
  const [allTimeTitles, setAllTimeTitles] = useState<TitleRow[]>([])
  const [seasonUnitIds, setSeasonUnitIds] = useState<number[]>([])
  const [roundFourPoints, setRoundFourPoints] = useState<Record<number, number>>({})
  const [allAchievements, setAllAchievements] = useState<AchievementRow[]>([])
  const [addUnitId, setAddUnitId] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const currentSeason = seasons.find((season) => season.id === managementSeasonId)
  const isAdmin = role === 'admin'
  const isConfirmed = review?.status === 'confirmed'
  const unitById = useMemo(() => new Map(units.map((unit) => [unit.id, unit.name])), [units])
  const includedIds = useMemo(() => new Set(placements.map((row) => row.unit_id)), [placements])
  const availableUnits = units.filter((unit) => seasonUnitIds.includes(unit.id) && !includedIds.has(unit.id))

  async function loadAwards() {
    if (!supabase || !managementSeasonId) return
    setLoading(true)
    setError('')
    const db = supabase as any
    const [reviewResult, placementResult, titleResult, achievementResult, roundResult, seasonUnitsResult] = await Promise.all([
      isAdmin ? db.from('season_award_reviews').select('season_id,status,notes,confirmed_at').eq('season_id', managementSeasonId).maybeSingle() : Promise.resolve({ data: null, error: null }),
      isAdmin ? db.from('season_final_placements').select('unit_id,placement').eq('season_id', managementSeasonId).order('placement') : Promise.resolve({ data: [], error: null }),
      db.from('unit_titles').select('unit_id,title_code,achieved_season_id,achieved_placement,awarded_at,season:seasons(name)').order('awarded_at', { ascending: false }),
      db.from('unit_achievements').select('id,unit_id,season_id,achievement_code,placement,awarded_at,season:seasons(name),unit:units(name)').order('awarded_at', { ascending: false }),
      isAdmin ? db.from('rounds').select('id').eq('season_id', managementSeasonId).eq('round_number', 4).maybeSingle() : Promise.resolve({ data: null, error: null }),
      isAdmin ? db.from('season_units').select('unit_id').eq('season_id', managementSeasonId) : Promise.resolve({ data: [], error: null }),
    ])
    if (reviewResult.error || placementResult.error || titleResult.error || achievementResult.error || roundResult.error || seasonUnitsResult.error) {
      setError((reviewResult.error || placementResult.error || titleResult.error || achievementResult.error || roundResult.error || seasonUnitsResult.error).message)
      setLoading(false)
      return
    }
    setSeasonUnitIds((seasonUnitsResult.data ?? []).map((row: { unit_id: number }) => row.unit_id))
    const reviewData = reviewResult.data as Review | null
    setReview(reviewData)
    setNotes(reviewData?.notes ?? '')
    setAllTimeTitles((titleResult.data ?? []) as TitleRow[])
    setAllAchievements((achievementResult.data ?? []) as AchievementRow[])
    const savedRows = (placementResult.data ?? []) as PlacementRow[]
    if (roundResult.data?.id) {
      const { data: matchRows, error: matchError } = await db.from('matches').select('unit_a_id,unit_b_id,win_a,draw,win_b,status').eq('round_id', roundResult.data.id)
      if (matchError) setError(matchError.message)
      else {
        const typedMatches = (matchRows ?? []) as { unit_a_id: number; unit_b_id: number; win_a: number; draw: number; win_b: number; status: string }[]
        const points = new Map<number, number>()
        for (const match of typedMatches) {
          if (['void', 'pending', 'continue'].includes(match.status.toLowerCase())) continue
          points.set(match.unit_a_id, (points.get(match.unit_a_id) ?? 0) + match.win_a + match.draw * 0.5)
          points.set(match.unit_b_id, (points.get(match.unit_b_id) ?? 0) + match.win_b + match.draw * 0.5)
        }
        const ids = [...points.keys()]
        const sortedScores = [...points.values()].sort((a, b) => b - a)
        const rankFor = (score: number) => 1 + sortedScores.filter((other) => other > score).length
        const pointRecord: Record<number, number> = {}
        for (const [unitId, score] of points) pointRecord[unitId] = score
        setRoundFourPoints(pointRecord)
        if (!savedRows.length) setPlacements(ids.map((unit_id) => ({ unit_id, placement: rankFor(points.get(unit_id) ?? 0) })))
      }
    } else {
      setRoundFourPoints({})
      if (!savedRows.length) setPlacements([])
    }
    if (savedRows.length) setPlacements(savedRows)
    setLoading(false)
  }

  useEffect(() => { void loadAwards() }, [managementSeasonId, role])

  async function saveDraft() {
    if (!supabase || !isAdmin || !managementSeasonId || isConfirmed) return false
    if (!placements.length) { setError('Final List chưa có Unit nào.'); return false }
    if (placements.some((row) => !Number.isInteger(row.placement) || (row.placement ?? 0) < 1)) {
      setError('Hãy nhập thứ hạng hợp lệ (số nguyên từ 1 trở lên) cho tất cả Unit trong Final List.')
      return false
    }
    setSaving(true); setError(''); setMessage('')
    const db = supabase as any
    const { error: reviewError } = await db.from('season_award_reviews').upsert({ season_id: managementSeasonId, status: 'draft', notes }, { onConflict: 'season_id' })
    if (reviewError) { setError(reviewError.message); setSaving(false); return false }
    const { error: deleteError } = await db.from('season_final_placements').delete().eq('season_id', managementSeasonId)
    if (deleteError) { setError(deleteError.message); setSaving(false); return false }
    const rows = placements.map((row) => ({ season_id: managementSeasonId, unit_id: row.unit_id, placement: row.placement }))
    const { error: insertError } = await db.from('season_final_placements').insert(rows)
    if (insertError) { setError(insertError.message); setSaving(false); return false }
    setMessage('Đã lưu bản nháp Final List và thứ hạng.')
    setSaving(false)
    await loadAwards()
    return true
  }

  async function confirmAwards() {
    if (!supabase || !isAdmin || !currentSeason || currentSeason.status !== 'completed' || isConfirmed) return
    const ok = await saveDraft()
    if (!ok) return
    setSaving(true); setError(''); setMessage('')
    const { data, error: confirmError } = await (supabase as any).rpc('confirm_season_awards', { p_season_id: managementSeasonId, p_notes: notes || null })
    if (confirmError) setError(confirmError.message)
    else {
      const result = data as { units_awarded?: number; titles_upgraded?: number }
      setMessage(`Đã xác nhận thành tích cho ${result.units_awarded ?? placements.length} Unit; ${result.titles_upgraded ?? 0} Title được cấp hoặc nâng cấp.`)
      await loadAwards()
    }
    setSaving(false)
  }

  function updatePlacement(unitId: number, value: string) {
    setPlacements((current) => current.map((row) => row.unit_id === unitId ? { ...row, placement: value === '' ? null : Number(value) } : row))
  }

  return <div className="title-system-page">
    {isAdmin && <>
    <section className="section-card">
      <div className="section-title-row"><div><p className="eyebrow">TOURNAMENT HONOURS</p><h2>Title & Achievement System</h2></div><span className={isConfirmed ? 'status-tag established' : 'status-tag provisional'}>{isConfirmed ? 'Officially confirmed' : 'Awaiting confirmation'}</span></div>
      <p className="section-note">Title chỉ đến từ Tournament, không đến từ Elo. Mỗi Unit giữ một Title cao nhất từng đạt; Title chỉ nâng cấp theo CM → UM → FM → TM. Achievements được lưu riêng theo từng Season.</p>
      <div className="title-rank-grid">
        {(['TM','FM','UM','CM'] as const).map((code) => <div className={`title-rank-card title-${code.toLowerCase()}`} key={code}><strong>{code}</strong><span>{titleNames[code]}</span><small>{code === 'TM' ? 'Top 1' : code === 'FM' ? 'Top 2' : code === 'UM' ? 'Top 3' : 'Other Final List Units'}</small></div>)}
      </div>
    </section>

    <section className="section-card">
      <div className="section-title-row"><div><p className="eyebrow">ADMIN WORKFLOW</p><h2>Review Season Final List</h2></div><span className="muted-caption">{currentSeason?.name ?? 'No Season selected'} · {currentSeason?.status ?? ''}</span></div>
      {loading ? <div className="loading-panel">Đang tải Final List…</div> : error ? <div className="error-banner">{error}</div> : <>
        {review?.status === 'confirmed' ? <div className="import-notice">Season này đã được xác nhận ngày {review.confirmed_at ? new Date(review.confirmed_at).toLocaleString() : '—'}. Kết quả đã khóa để bảo vệ lịch sử danh hiệu.</div> : <div className="csv-warning">Final List được gợi ý từ các Unit xuất hiện trong Round 4. Placement ban đầu được tính theo tổng điểm Battle (Win = 1, Draw = 0,5, Loss = 0); các Unit đồng điểm tự động có shared placement. Admin vẫn cần rà soát danh sách, bổ sung Unit nhận Bye nếu thiếu và kiểm tra thứ hạng trước khi xác nhận.</div>}
        <div className="award-editor-toolbar">
          <label className="field-label">Review Season
            <select value={managementSeasonId} onChange={(event) => setManagementSeasonId(event.target.value)}>
              {seasons.map((season) => <option key={season.id} value={season.id}>{season.name}</option>)}
            </select>
          </label>
          <label className="field-label">Add Unit to Final List
            <select value={addUnitId} onChange={(event) => setAddUnitId(event.target.value)} disabled={!isAdmin || isConfirmed || !availableUnits.length}>
              <option value="">Choose a Season Unit…</option>
              {availableUnits.map((unit) => <option key={unit.id} value={unit.id}>{unit.name} · ID {unit.id}</option>)}
            </select>
          </label>
          <button className="secondary-button" disabled={!isAdmin || isConfirmed || !addUnitId} onClick={() => { setPlacements((rows) => [...rows, { unit_id: Number(addUnitId), placement: null }]); setAddUnitId('') }}>Add Unit</button>
        </div>
        <div className="table-wrap"><table><thead><tr><th>UNIT</th><th>R4 POINTS</th><th>PLACEMENT</th><th>AWARD</th>{isAdmin && !isConfirmed && <th />}</tr></thead><tbody>
          {placements.slice().sort((a,b) => (a.placement ?? 9999) - (b.placement ?? 9999) || a.unit_id - b.unit_id).map((row) => <tr key={row.unit_id}><td><strong>{unitById.get(row.unit_id) ?? `Unit #${row.unit_id}`}</strong><small className="sub-cell">ID {row.unit_id}</small></td><td>{roundFourPoints[row.unit_id] === undefined ? '—' : roundFourPoints[row.unit_id].toFixed(1)}</td><td>{isAdmin && !isConfirmed ? <input className="placement-input" type="number" min="1" step="1" value={row.placement ?? ''} placeholder="#" onChange={(event) => updatePlacement(row.unit_id, event.target.value)} /> : row.placement ? `#${row.placement}` : '—'}</td><td>{row.placement === null ? 'Pending' : row.placement === 1 ? 'TM · TABS Master' : row.placement === 2 ? 'FM · Faction Master' : row.placement === 3 ? 'UM · Unit Master' : 'CM · Candidate Master'}</td>{isAdmin && !isConfirmed && <td><button className="text-button danger-text" onClick={() => setPlacements((rows) => rows.filter((entry) => entry.unit_id !== row.unit_id))}>Remove</button></td>}</tr>)}
        </tbody></table></div>
        {!placements.length && <div className="empty-preview">Không tìm thấy Match Round 4 để gợi ý Final List. Bạn có thể thêm Unit thủ công.</div>}
        <label className="field-label award-notes-label">Admin notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} disabled={!isAdmin || isConfirmed} placeholder="Ghi chú xác nhận, shared placements hoặc trường hợp Bye…" rows={2}/></label>
        {message && <div className="import-notice">{message}</div>}
        {error && <div className="error-banner">{error}</div>}
        {isAdmin && !isConfirmed && <div className="award-actions"><button className="secondary-button" disabled={saving} onClick={() => void saveDraft()}>{saving ? 'Saving…' : 'Save draft'}</button><button className="primary-button" disabled={saving || currentSeason?.status !== 'completed' || !placements.length} onClick={() => void confirmAwards()}>{saving ? 'Confirming…' : 'Confirm Final List & Award Titles'}</button></div>}
        {!isAdmin && <p className="table-footnote">Viewer có thể xem danh hiệu và kết quả đã xác nhận, nhưng không thể sửa hoặc xác nhận Final List.</p>}
        {isAdmin && currentSeason?.status !== 'completed' && <p className="table-footnote">Chỉ Season có trạng thái completed mới được xác nhận danh hiệu.</p>}
      </>}
    </section>
    </>}

    <section className="section-card">
      <div className="section-title-row"><div><p className="eyebrow">GLOBAL TITLE HOLDERS</p><h2>Current Titles</h2></div><span className="muted-caption">{allTimeTitles.length} Units</span></div>
      {allTimeTitles.length ? <div className="title-holder-grid">{allTimeTitles.map((item) => <div className="title-holder-card" key={item.unit_id}><span className={`title-badge title-${item.title_code.toLowerCase()}`}>{item.title_code}</span><div><strong>{unitById.get(item.unit_id) ?? `Unit #${item.unit_id}`}</strong><small>{titleNames[item.title_code]} · {item.season?.name ?? 'Season'}</small></div></div>)}</div> : <div className="empty-preview">Chưa có Unit nào được phong Title chính thức.</div>}
    </section>

    <section className="section-card">
      <div className="section-title-row"><div><p className="eyebrow">PERMANENT RECORDS</p><h2>Tournament Achievements</h2></div><span className="muted-caption">{allAchievements.length} Records</span></div>
      {allAchievements.length ? <div className="table-wrap"><table><thead><tr><th>UNIT</th><th>ACHIEVEMENT</th><th>SEASON</th><th>PLACEMENT</th></tr></thead><tbody>{allAchievements.map((item) => <tr key={item.id}><td><strong>{item.unit?.name ?? unitById.get(item.unit_id) ?? `Unit #${item.unit_id}`}</strong></td><td>{achievementNames[item.achievement_code] ?? item.achievement_code}</td><td>{item.season?.name ?? 'Season'}</td><td>#{item.placement}</td></tr>)}</tbody></table></div> : <div className="empty-preview">Achievements sẽ xuất hiện tại đây sau khi Admin xác nhận một Season.</div>}
    </section>
  </div>
}
