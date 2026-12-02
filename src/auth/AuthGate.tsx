import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useAuth } from './AuthProvider'

export function AuthGate({ children }: { children: ReactNode }) {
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
      } else {
        await signUp(email.trim(), password)
        setNotice('Tạo tài khoản thành công. Nếu Supabase yêu cầu xác nhận email, hãy kiểm tra hộp thư của bạn nhé.')
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return <div className="auth-loading">Đang kết nối workspace…</div>
  }

  if (!configured) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="auth-brand-mark">⚔</div>
          <p className="eyebrow">EXPERIMENTS · TABS</p>
          <h1>Chưa kết nối Supabase</h1>
          <p className="auth-description">Website đã có phần khởi tạo kết nối. Hãy tạo file <code>.env.local</code> từ mẫu <code>.env.example</code>, sau đó điền Supabase URL và publishable key.</p>
          <p className="auth-help">Không đưa service role key vào frontend hoặc commit file môi trường lên GitHub.</p>
        </section>
      </main>
    )
  }

  if (!user) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="auth-brand-mark">⚔</div>
          <p className="eyebrow">EXPERIMENTS · TABS</p>
          <h1>{mode === 'signin' ? 'Chào mừng trở lại' : 'Tạo tài khoản'}</h1>
          <p className="auth-description">Đăng nhập để xem dữ liệu giải đấu TABS.</p>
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
          <p className="auth-help">Tài khoản mới mặc định có quyền Viewer.</p>
        </section>
      </main>
    )
  }

  return (
    <>
      <div className="auth-userbar">
        <span><strong>{user.email}</strong><small>{role === 'admin' ? 'ADMIN' : 'VIEWER'}</small></span>
        <button type="button" onClick={() => void signOut()}>Đăng xuất</button>
      </div>
      {children}
    </>
  )
}
