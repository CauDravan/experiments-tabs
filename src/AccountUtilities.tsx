import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { useAuth } from './auth/AuthProvider'
import { useLocale } from './i18n'

type Report = { id: string; category: string; subject: string; description: string; status: string; admin_note: string | null; created_at: string; user_id: string }

export function AccountUtilities() {
  const { user, role } = useAuth()
  const { locale } = useLocale()
  const vi = locale === 'vi'
  const [reports, setReports] = useState<Report[]>([])
  const [allReports, setAllReports] = useState<Report[]>([])
  const [category, setCategory] = useState('other')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [favorites, setFavorites] = useState<{unit_id:number; unit:{name:string}|null}[]>([])
  const [units, setUnits] = useState<{id:number;name:string}[]>([])

  async function load() {
    if (!supabase || !user) return
    const [fav, unit, own, admin] = await Promise.all([
      (supabase as any).from('user_favorites').select('unit_id, unit:units(name)').eq('user_id', user.id).order('created_at', {ascending:false}),
      supabase.from('units').select('id,name').order('name'),
      (supabase as any).from('data_reports').select('id,category,subject,description,status,admin_note,created_at,user_id').eq('user_id', user.id).order('created_at',{ascending:false}),
      role === 'admin' ? (supabase as any).from('data_reports').select('id,category,subject,description,status,admin_note,created_at,user_id').order('created_at',{ascending:false}) : Promise.resolve({data:[],error:null})
    ])
    if (fav.error || unit.error || own.error || admin.error) { setError(vi?'Không thể tải tiện ích tài khoản.':'Unable to load account tools.'); return }
    setFavorites((fav.data ?? []) as unknown as typeof favorites)
    setUnits(unit.data ?? [])
    setReports((own.data ?? []) as Report[])
    setAllReports((admin.data ?? []) as Report[])
  }
  useEffect(() => { void load() }, [user?.id, role, locale])
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!supabase || !user) return
    setBusy(true); setError(''); setMessage('')
    const { error } = await (supabase as any).from('data_reports').insert({user_id:user.id,category,subject:subject.trim(),description:description.trim()})
    if (error) setError(error.message)
    else { setSubject(''); setDescription(''); setMessage(vi?'Đã gửi báo cáo. Cảm ơn bạn!':'Report submitted. Thank you!'); await load() }
    setBusy(false)
  }
  async function updateReport(id:string,status:string) {
    if (!supabase) return
    const {error}=await (supabase as any).from('data_reports').update({status,reviewed_by:user?.id,reviewed_at:new Date().toISOString()}).eq('id',id)
    if(error) setError(error.message); else await load()
  }
  async function removeFavorite(id:number) {
    if(!supabase || !user) return
    const {error}=await (supabase as any).from('user_favorites').delete().eq('user_id',user.id).eq('unit_id',id)
    if(error) setError(error.message); else await load()
  }
  async function deleteReport(id:string) {
    if(!supabase || role!=='admin') return
    const prompt = vi ? 'Xoá vĩnh viễn báo cáo này? Thao tác không thể hoàn tác.' : 'Permanently delete this report? This cannot be undone.'
    if(!window.confirm(prompt)) return
    const {error}=await (supabase as any).from('data_reports').delete().eq('id',id)
    if(error) setError(error.message); else await load()
  }
  async function addFavorite(id:number) {
    if(!supabase || !user) return
    const {error}=await (supabase as any).from('user_favorites').insert({user_id:user.id,unit_id:id})
    if(error && error.code!=='23505') setError(error.message); else await load()
  }
  if(!user || !supabase) return null
  const categoryLabels:Record<string,string>={unit_data:vi?'Dữ liệu Unit':'Unit data',match_result:vi?'Kết quả Match':'Match result',elo_rating:vi?'Điểm Elo':'Elo rating',title_achievement:vi?'Danh hiệu & thành tích':'Titles & achievements',other:vi?'Khác':'Other'}
  const statusLabels:Record<string,string>={submitted:vi?'Đã gửi':'Submitted',reviewing:vi?'Đang xem xét':'Reviewing',resolved:vi?'Đã xử lý':'Resolved',declined:vi?'Không chấp nhận':'Declined'}
  return <div className="account-tools">
    <section className="section-card"><div className="section-title-row"><div><p className="eyebrow">PERSONAL</p><h2>{vi?'Unit yêu thích':'My Favorites'}</h2></div><span className="muted-caption">{favorites.length}</span></div>
      {favorites.length ? <div className="favorite-list">{favorites.map(f=><div className="favorite-row" key={f.unit_id}><span>{f.unit?.name ?? `Unit #${f.unit_id}`}</span><button className="text-button" onClick={()=>void removeFavorite(f.unit_id)}>{vi?'Bỏ yêu thích':'Remove'}</button></div>)}</div> : <p className="section-note">{vi?'Chưa có Unit yêu thích. Bạn có thể thêm từ hồ sơ Unit.':'No favorites yet. Add Units from their profile.'}</p>}
      <label className="form-label">{vi?'Thêm Unit yêu thích':'Add a favorite Unit'}</label><select className="filter-select" defaultValue="" onChange={e=>{if(e.target.value) void addFavorite(Number(e.target.value));e.target.value=''}}><option value="">{vi?'Chọn Unit…':'Choose a Unit…'}</option>{units.filter(u=>!favorites.some(f=>f.unit_id===u.id)).map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select>
    </section>
    <section className="section-card"><div className="section-title-row"><div><p className="eyebrow">COMMUNITY</p><h2>{vi?'Báo cáo dữ liệu':'Data Reports'}</h2></div></div>
      <form className="auth-form" onSubmit={submit}><label>{vi?'Loại vấn đề':'Issue type'}</label><select className="filter-select" value={category} onChange={e=>setCategory(e.target.value)}>{Object.entries(categoryLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><label>{vi?'Tiêu đề / tham chiếu':'Subject / reference'}</label><input value={subject} maxLength={120} onChange={e=>setSubject(e.target.value)} required/><label>{vi?'Mô tả (10–2000 ký tự)':'Description (10–2000 characters)'}</label><textarea className="report-description-input" value={description} minLength={10} maxLength={2000} rows={4} onChange={e=>setDescription(e.target.value)} placeholder={vi?"Mô tả chi tiết vấn đề…":"Describe the issue in detail…"} required/><button className="auth-submit" disabled={busy}>{busy?(vi?'Đang gửi…':'Submitting…'):(vi?'Gửi báo cáo':'Submit report')}</button></form>
      {message&&<p className="auth-notice">{message}</p>}{error&&<p className="auth-error">{error}</p>}
      <h3>{vi?'Báo cáo của bạn':'Your reports'}</h3>{reports.length?reports.map(r=><article className="report-row" key={r.id}><div><strong>{r.subject}</strong><p>{r.description}</p><small>{categoryLabels[r.category]} · {statusLabels[r.status]}</small>{r.admin_note&&<p>{vi?'Ghi chú Admin:':'Admin note:'} {r.admin_note}</p>}</div></article>):<p className="section-note">{vi?'Bạn chưa gửi báo cáo nào.':'You have not submitted any reports.'}</p>}
    </section>
    {role==='admin'&&<section className="section-card"><div className="section-title-row"><div><p className="eyebrow">ADMIN</p><h2>{vi?'Hàng đợi báo cáo':'Report review queue'}</h2></div><span className="muted-caption">{allReports.length}</span></div>{allReports.map(r=><article className="report-row" key={r.id}><div><strong>{r.subject}</strong><p>{r.description}</p><small>{r.category} · {r.status} · {r.user_id}</small><div className="award-actions">{(['reviewing','resolved','declined'] as const).map(s=><button key={s} className="secondary-button" onClick={()=>void updateReport(r.id,s)}>{statusLabels[s]}</button>)}<button className="text-button report-delete-button" onClick={()=>void deleteReport(r.id)}>{vi?'Xoá báo cáo':'Delete report'}</button></div></div></article>)}</section>}
  </div>
}

export function FavoriteUnitButton({ unitId }: {unitId:number}) {
  const {user}=useAuth(); const {locale}=useLocale(); const [saved,setSaved]=useState(false); const [busy,setBusy]=useState(false)
  useEffect(()=>{let live=true; if(supabase&&user) void (supabase as any).from('user_favorites').select('unit_id').eq('user_id',user.id).eq('unit_id',unitId).maybeSingle().then(({data}: {data: unknown})=>{if(live)setSaved(!!data)}); else setSaved(false); return()=>{live=false}},[user?.id,unitId])
  if(!user||!supabase)return null
  return <button className="secondary-button" disabled={busy} onClick={async()=>{setBusy(true);const q=saved?(supabase as any).from('user_favorites').delete().eq('user_id',user.id).eq('unit_id',unitId):(supabase as any).from('user_favorites').insert({user_id:user.id,unit_id:unitId});const {error}=await q;if(!error)setSaved(!saved);setBusy(false)}}>{saved?'★':'☆'} {saved?(locale==='vi'?'Đã yêu thích':'Favorited'):(locale==='vi'?'Thêm yêu thích':'Add favorite')}</button>
}


export function FavoriteCount({ unitId }: {unitId:number}) {
  const {locale}=useLocale()
  const [count,setCount]=useState<number|null>(null)
  useEffect(()=>{
    let live=true
    if(!supabase){setCount(0);return}
    void (supabase as any).rpc('get_unit_favorite_count',{p_unit_id:unitId}).then(({data,error}:{data:number|null;error:unknown})=>{
      if(live) setCount(error?0:Number(data??0))
    })
    return()=>{live=false}
  },[unitId])
  return <article className="stat-card"><span className="stat-label">{locale==='vi'?'LƯỢT YÊU THÍCH':'FAVORITES'}</span><strong>{count===null?'—':count}</strong><small>{locale==='vi'?'Lượt yêu thích':'Times favorited'}</small></article>
}
