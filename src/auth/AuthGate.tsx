import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useAuth } from './AuthProvider'
import { LocalizedTree, useLocale } from '../i18n'
import { AccountUtilities } from '../AccountUtilities'

/** Public pages remain accessible without a session. */
export function AuthGate({ children }: { children: ReactNode }) {
  return <>{children}</>
}

export function AuthPanel() {
  const { t } = useLocale()
  const { user, role, loading, configured, signIn, signUp, signOut } = useAuth()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (mode === 'signin') {
        await signIn(email.trim(), password)
        setNotice('Đăng nhập thành công.')
      } else {
        await signUp(email.trim(), password)
        setNotice('Tạo tài khoản thành công. Nếu cần xác nhận email, hãy kiểm tra hộp thư nhé.')
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('ui.auth.genericError'))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <LocalizedTree><div className="loading-panel">Đang kiểm tra tài khoản…</div></LocalizedTree>

  if (!configured) {
    return <LocalizedTree><div className="auth-inline-panel">
      <h2>Chưa kết nối Supabase</h2>
      <p>Hãy kiểm tra Supabase URL và publishable key trong biến môi trường của website.</p>
    </div></LocalizedTree>
  }

  if (user) {
    return <LocalizedTree><div className="auth-inline-panel">
      <p className="eyebrow">SIGNED IN</p>
      <h2>Your account</h2>
      <p>{user.email}</p>
      <span className="status-tag established">{role === 'admin' ? 'ADMIN' : 'VIEWER'}</span>
      <p className="table-footnote">{t('ui.account.createdAt')}: {user.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}</p>
      <AccountUtilities />
      <div className="award-actions">
        <button className="secondary-button" type="button" disabled={busy} onClick={() => void signOut().catch((cause) => setError(cause instanceof Error ? cause.message : t('ui.auth.signOutError')))}>Đăng xuất</button>
      </div>
      {error && <p className="auth-error" role="alert">{error}</p>}
    </div></LocalizedTree>
  }

  return <LocalizedTree><div className="auth-inline-panel">
    <p className="eyebrow">OPTIONAL ACCOUNT</p>
    <h2>{mode === 'signin' ? 'Chào mừng trở lại' : 'Tạo tài khoản'}</h2>
    <p>Không cần tài khoản để xem dữ liệu Tournament và Elo. Đăng nhập nếu bạn có quyền quản lý hoặc muốn sử dụng các tiện ích dành cho tài khoản.</p>
    <form className="auth-form" onSubmit={handleSubmit}>
      <label htmlFor="auth-email">Email</label>
      <input id="auth-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
      <label htmlFor="auth-password">Mật khẩu</label>
      <input id="auth-password" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required />
      {error && <p className="auth-error" role="alert">{error}</p>}
      {notice && <p className="auth-notice" role="status">{notice}</p>}
      <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Đang xử lý…' : mode === 'signin' ? 'Đăng nhập' : 'Tạo tài khoản'}</button>
    </form>
    <button className="auth-switch" type="button" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); setNotice('') }}>
      {mode === 'signin' ? 'Chưa có tài khoản? Đăng ký' : 'Đã có tài khoản? Đăng nhập'}
    </button>
  </div></LocalizedTree>
}
