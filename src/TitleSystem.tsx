import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
import { LocalizedTree } from './i18n'

type Season = { id: string; name: string; season_number: number; status: string }
type Unit = { id: number; name: string }
type PlacementRow = { unit_id: number; placement: number | null }
type AwardCorrection = { id: string; reason: string; before_placements: PlacementRow[]; after_placements: PlacementRow[]; created_at: string }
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
        db.from('unit_title_history').select('id,unit_id,season_id,title_code,previous_title_code,is_upgrade,placement,awarded_at,season:seasons(name)').eq('unit_id', unitId).eq('is_superseded', false).order('awarded_at', { ascending: false }),
        db.from('unit_achievements').select('id,unit_id,season_id,achievement_code,placement,awarded_at,season:seasons(name)').eq('unit_id', unitId).eq('is_superseded', false).order('awarded_at', { ascending: false }),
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

  return <LocalizedTree><section className="awards-profile-section">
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
  </section></LocalizedTree>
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
  const [originalPlacements, setOriginalPlacements] = useState<PlacementRow[]>([])
  const [correctionMode, setCorrectionMode] = useState(false)
  const [correctionReason, setCorrectionReason] = useState('')
  const [correctionLog, setCorrectionLog] = useState<AwardCorrection[]>([])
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
  const canEditPlacements = isAdmin && (!isConfirmed || correctionMode)
  const unitById = useMemo(() => new Map(units.map((unit) => [unit.id, unit.name])), [units])
  const includedIds = useMemo(() => new Set(placements.map((row) => row.unit_id)), [placements])
  const availableUnits = units.filter((unit) => seasonUnitIds.includes(unit.id) && !includedIds.has(unit.id))
  const correctionDiff = useMemo(() => {
    const before = new Map(originalPlacements.map((row) => [row.unit_id, row.placement]))
    const after = new Map(placements.map((row) => [row.unit_id, row.placement]))
    const ids = new Set([...before.keys(), ...after.keys()])
    return [...ids].map((unitId) => ({ unitId, before: before.get(unitId) ?? null, after: after.get(unitId) ?? null }))
      .filter((row) => row.before !== row.after)
      .sort((a, b) => a.unitId - b.unitId)
  }, [originalPlacements, placements])

  async function loadAwards() {
    if (!supabase || !managementSeasonId) return
    setLoading(true)
    setError('')
    const db = supabase as any
    const [reviewResult, placementResult, titleResult, achievementResult, roundResult, seasonUnitsResult, correctionResult] = await Promise.all([
      isAdmin ? db.from('season_award_reviews').select('season_id,status,notes,confirmed_at').eq('season_id', managementSeasonId).maybeSingle() : Promise.resolve({ data: null, error: null }),
      isAdmin ? db.from('season_final_placements').select('unit_id,placement').eq('season_id', managementSeasonId).order('placement') : Promise.resolve({ data: [], error: null }),
      db.from('unit_titles').select('unit_id,title_code,achieved_season_id,achieved_placement,awarded_at,season:seasons(name)').order('awarded_at', { ascending: false }),
      db.from('unit_achievements').select('id,unit_id,season_id,achievement_code,placement,awarded_at,season:seasons(name),unit:units(name)').eq('is_superseded', false).order('awarded_at', { ascending: false }),
      isAdmin ? db.from('rounds').select('id').eq('season_id', managementSeasonId).eq('round_number', 4).maybeSingle() : Promise.resolve({ data: null, error: null }),
      isAdmin ? db.from('season_units').select('unit_id').eq('season_id', managementSeasonId) : Promise.resolve({ data: [], error: null }),
      isAdmin ? db.from('season_award_corrections').select('id,reason,before_placements,after_placements,created_at').eq('season_id', managementSeasonId).order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
    ])
    if (reviewResult.error || placementResult.error || titleResult.error || achievementResult.error || roundResult.error || seasonUnitsResult.error || correctionResult.error) {
      setError((reviewResult.error || placementResult.error || titleResult.error || achievementResult.error || roundResult.error || seasonUnitsResult.error || correctionResult.error).message)
      setLoading(false)
      return
    }
    setSeasonUnitIds((seasonUnitsResult.data ?? []).map((row: { unit_id: number }) => row.unit_id))
    const reviewData = reviewResult.data as Review | null
    setReview(reviewData)
    setNotes(reviewData?.notes ?? '')
    setAllTimeTitles((titleResult.data ?? []) as TitleRow[])
    setAllAchievements((achievementResult.data ?? []) as AchievementRow[])
    setCorrectionLog((correctionResult.data ?? []) as AwardCorrection[])
    setCorrectionMode(false)
    setCorrectionReason('')
    const savedRows = (placementResult.data ?? []) as PlacementRow[]
    setOriginalPlacements(savedRows)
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
    else setOriginalPlacements([])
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

  async function correctAwards() {
    if (!supabase || !isAdmin || !isConfirmed || !correctionMode) return
    if (!correctionReason.trim()) { setError('Correction reason is required.'); return }
    if (!correctionDiff.length) { setError('There are no changes to save.'); return }
    if (placements.some((row) => !Number.isInteger(row.placement) || (row.placement ?? 0) < 1)) {
      setError('Every Unit needs a valid positive integer placement.')
      return
    }
    setSaving(true); setError(''); setMessage('')
    const { data, error: correctionError } = await (supabase as any).rpc('correct_season_awards', {
      p_season_id: managementSeasonId,
      p_placements: placements.map((row) => ({ unit_id: row.unit_id, placement: row.placement })),
      p_reason: correctionReason.trim(),
    })
    if (correctionError) setError(correctionError.message)
    else {
      const result = data as { affected_units?: number }
      setMessage(`Đã cập nhật Final List và tính lại Title cho ${result.affected_units ?? 0} Unit. Audit history đã được lưu.`)
      setCorrectionMode(false)
      setCorrectionReason('')
      await loadAwards()
    }
    setSaving(false)
  }

  function updatePlacement(unitId: number, value: string) {
    setPlacements((current) => current.map((row) => row.unit_id === unitId ? { ...row, placement: value === '' ? null : Number(value) } : row))
  }

  return <LocalizedTree><div className="title-system-page">
    {isAdmin && <>
    <section className="section-card">
      <div className="section-title-row"><div><p className="eyebrow">TOURNAMENT HONOURS</p><h2>Title & Achievement System</h2></div><span className={isConfirmed ? 'status-tag established' : 'status-tag provisional'}>{isConfirmed ? 'Officially confirmed' : 'Awaiting confirmation'}</span></div>
      <p className="section-note">Title chỉ đến từ Tournament, không đến từ Elo. Mỗi Unit giữ một Title cao nhất từng đạt; Title chỉ nâng cấp theo CM → UM → FM → TM. Achievements được lưu riêng theo từng Season.</p>
      <div className="title-rank-grid">
        {(['TM','FM','UM','CM'] as const).map((code) => <div className={`title-rank-card title-${code.toLowerCase()}`} key={code}><strong>{code}</strong><span>{titleNames[code]}</span><small>{code === 'TM' ? 'Top 1' : code === 'FM' ? 'Top 2' : code === 'UM' ? 'Top 3' : 'Other Final List Units'}</small></div>)}
      </div>
    </section>

    <section className="section-card">
      <div className="section-title-row"><div><p className="eyebrow">ADMIN WORKFLOW</p><h2>Review Season Final List</h2></div><div className="award-header-actions"><span className="muted-caption">{currentSeason?.name ?? 'No Season selected'} · {currentSeason?.status ?? ''}</span>{isConfirmed && !correctionMode && <button className="secondary-button" onClick={() => { setCorrectionMode(true); setCorrectionReason(''); setError(''); setMessage('') }}>Correct Awards</button>}</div></div>
      {loading ? <div className="loading-panel">Đang tải Final List…</div> : error ? <div className="error-banner">{error}</div> : <>
        {review?.status === 'confirmed' ? <div className="import-notice">Season này đã được xác nhận ngày {review.confirmed_at ? new Date(review.confirmed_at).toLocaleString() : '—'}. Mọi thay đổi sau xác nhận sẽ được lưu vào audit history.</div> : <div className="csv-warning">Final List được gợi ý từ các Unit xuất hiện trong Round 4. Placement ban đầu được tính theo tổng điểm Battle (Win = 1, Draw = 0,5, Loss = 0); các Unit đồng điểm tự động có shared placement. Admin vẫn cần rà soát danh sách, bổ sung Unit nhận Bye nếu thiếu và kiểm tra thứ hạng trước khi xác nhận.</div>}
        <div className="award-editor-toolbar">
          <label className="field-label">Review Season
            <select value={managementSeasonId} onChange={(event) => setManagementSeasonId(event.target.value)}>
              {seasons.map((season) => <option key={season.id} value={season.id}>{season.name}</option>)}
            </select>
          </label>
          <label className="field-label">Add Unit to Final List
            <select value={addUnitId} onChange={(event) => setAddUnitId(event.target.value)} disabled={!canEditPlacements || !availableUnits.length}>
              <option value="">Choose a Season Unit…</option>
              {availableUnits.map((unit) => <option key={unit.id} value={unit.id}>{unit.name} · ID {unit.id}</option>)}
            </select>
          </label>
          <button className="secondary-button" disabled={!canEditPlacements || !addUnitId} onClick={() => { setPlacements((rows) => [...rows, { unit_id: Number(addUnitId), placement: null }]); setAddUnitId('') }}>Add Unit</button>
        </div>
        <div className="table-wrap"><table><thead><tr><th>UNIT</th><th>R4 POINTS</th><th>PLACEMENT</th><th>AWARD</th>{canEditPlacements && <th />}</tr></thead><tbody>
          {placements.slice().sort((a,b) => (a.placement ?? 9999) - (b.placement ?? 9999) || a.unit_id - b.unit_id).map((row) => <tr key={row.unit_id}><td><strong>{unitById.get(row.unit_id) ?? `Unit #${row.unit_id}`}</strong><small className="sub-cell">ID {row.unit_id}</small></td><td>{roundFourPoints[row.unit_id] === undefined ? '—' : roundFourPoints[row.unit_id].toFixed(1)}</td><td>{canEditPlacements ? <input className="placement-input" type="number" min="1" step="1" value={row.placement ?? ''} placeholder="#" onChange={(event) => updatePlacement(row.unit_id, event.target.value)} /> : row.placement ? `#${row.placement}` : '—'}</td><td>{row.placement === null ? 'Pending' : row.placement === 1 ? 'TM · TABS Master' : row.placement === 2 ? 'FM · Faction Master' : row.placement === 3 ? 'UM · Unit Master' : 'CM · Candidate Master'}</td>{canEditPlacements && <td><button className="text-button danger-text" onClick={() => setPlacements((rows) => rows.filter((entry) => entry.unit_id !== row.unit_id))}>Remove</button></td>}</tr>)}
        </tbody></table></div>
        {!placements.length && <div className="empty-preview">Không tìm thấy Match Round 4 để gợi ý Final List. Bạn có thể thêm Unit thủ công.</div>}
        {!isConfirmed && <label className="field-label award-notes-label">Admin notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} disabled={!isAdmin} placeholder="Ghi chú xác nhận, shared placements hoặc trường hợp Bye…" rows={2}/></label>}
        {correctionMode && <>
          <label className="field-label award-notes-label">Correction reason (required)<textarea value={correctionReason} onChange={(event) => setCorrectionReason(event.target.value)} placeholder="Explain why this confirmed Final List needs correction…" rows={2} /></label>
          <div className="correction-diff-panel"><strong>Before / After preview</strong>{correctionDiff.length ? <div className="table-wrap"><table><thead><tr><th>UNIT</th><th>BEFORE</th><th>AFTER</th></tr></thead><tbody>{correctionDiff.map((row) => <tr key={row.unitId}><td>{unitById.get(row.unitId) ?? `Unit #${row.unitId}`}</td><td>{row.before ? `#${row.before}` : 'Not in Final List'}</td><td>{row.after ? `#${row.after}` : 'Removed'}</td></tr>)}</tbody></table></div> : <p className="table-footnote">No changes yet.</p>}</div>
          <div className="award-actions"><button className="secondary-button" disabled={saving} onClick={() => { setPlacements(originalPlacements); setCorrectionMode(false); setCorrectionReason(''); setError('') }}>Cancel correction</button><button className="primary-button" disabled={saving || !correctionReason.trim() || !correctionDiff.length || placements.some((row) => !Number.isInteger(row.placement) || (row.placement ?? 0) < 1)} onClick={() => void correctAwards()}>{saving ? 'Saving correction…' : 'Confirm correction'}</button></div>
        </>}
        {message && <div className="import-notice">{message}</div>}
        {error && <div className="error-banner">{error}</div>}
        {isAdmin && !isConfirmed && <div className="award-actions"><button className="secondary-button" disabled={saving} onClick={() => void saveDraft()}>{saving ? 'Saving…' : 'Save draft'}</button><button className="primary-button" disabled={saving || currentSeason?.status !== 'completed' || !placements.length} onClick={() => void confirmAwards()}>{saving ? 'Confirming…' : 'Confirm Final List & Award Titles'}</button></div>}
        {!isAdmin && <p className="table-footnote">Viewer có thể xem danh hiệu và kết quả đã xác nhận, nhưng không thể sửa hoặc xác nhận Final List.</p>}
        {isAdmin && currentSeason?.status !== 'completed' && <p className="table-footnote">Chỉ Season có trạng thái completed mới được xác nhận danh hiệu.</p>}
      </>}
    </section>
    {correctionLog.length > 0 && <section className="section-card correction-log-section"><div className="section-title-row"><div><p className="eyebrow">AUDIT TRAIL</p><h2>Correction History</h2></div><span className="muted-caption">{correctionLog.length} records</span></div>{correctionLog.map((item) => <details className="correction-log-item" key={item.id}><summary><strong>{new Date(item.created_at).toLocaleString()}</strong><span>{item.reason}</span></summary><div className="correction-log-snapshots"><div><strong>Before</strong>{item.before_placements.map((row) => <small key={row.unit_id}>{unitById.get(row.unit_id) ?? `Unit #${row.unit_id}`} · #{row.placement}</small>)}</div><div><strong>After</strong>{item.after_placements.map((row) => <small key={row.unit_id}>{unitById.get(row.unit_id) ?? `Unit #${row.unit_id}`} · #{row.placement}</small>)}</div></div></details>)}</section>}
    </>}

    <section className="section-card">
      <div className="section-title-row"><div><p className="eyebrow">GLOBAL TITLE HOLDERS</p><h2>Current Titles</h2></div><span className="muted-caption">{allTimeTitles.length} Units</span></div>
      {allTimeTitles.length ? <div className="title-holder-grid">{allTimeTitles.map((item) => <div className="title-holder-card" key={item.unit_id}><span className={`title-badge title-${item.title_code.toLowerCase()}`}>{item.title_code}</span><div><strong>{unitById.get(item.unit_id) ?? `Unit #${item.unit_id}`}</strong><small>{titleNames[item.title_code]} · {item.season?.name ?? 'Season'}</small></div></div>)}</div> : <div className="empty-preview">Chưa có Unit nào được phong Title chính thức.</div>}
    </section>

    <section className="section-card">
      <div className="section-title-row"><div><p className="eyebrow">PERMANENT RECORDS</p><h2>Tournament Achievements</h2></div><span className="muted-caption">{allAchievements.length} Records</span></div>
      {allAchievements.length ? <div className="table-wrap"><table><thead><tr><th>UNIT</th><th>ACHIEVEMENT</th><th>SEASON</th><th>PLACEMENT</th></tr></thead><tbody>{allAchievements.map((item) => <tr key={item.id}><td><strong>{item.unit?.name ?? unitById.get(item.unit_id) ?? `Unit #${item.unit_id}`}</strong></td><td>{achievementNames[item.achievement_code] ?? item.achievement_code}</td><td>{item.season?.name ?? 'Season'}</td><td>#{item.placement}</td></tr>)}</tbody></table></div> : <div className="empty-preview">Achievements sẽ xuất hiện tại đây sau khi Admin xác nhận một Season.</div>}
    </section>
  </div></LocalizedTree>
}
