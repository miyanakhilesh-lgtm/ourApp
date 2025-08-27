import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login, authenticateAccount } from '../services/store'
// Determine API base for authentication calls.  When running under Vite the
// proxy is configured in vite.config.js; in production VITE_API_BASE_URL may
// be defined in a `.env` file.
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

export default function Login(){
  const nav = useNavigate()
  const [email,setEmail]=useState('')
  const [password, setPassword] = useState('')

  async function submit(e) {
    e.preventDefault()
    // First try authenticating against the backend.  If the request fails
    // (network error or 4xx/5xx) fall back to the local demo store.
    let loggedIn = null
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data && data.error ? data.error : 'Login failed')
      }
      // data = { token, user: { id, email, role, name, company } }
      const { token, user } = data
      loggedIn = login({
        role: user.role,
        email: user.email,
        name: user.name,
        company: user.company,
        token,
      })
    } catch (err) {
      // Fallback to local authentication for demo accounts
      const acc = authenticateAccount({ email, password })
      if (!acc) {
        alert(err.message || 'Invalid email or password')
        return
      }
      loggedIn = login({ role: acc.role, email: acc.email, name: acc.name, company: acc.company })
    }
    const u = loggedIn
    // Smart redirect
    if (u.role === 'employer') {
      try {
        const last = localStorage.getItem('hhh_last_recruiter_path')
        nav(last && last.startsWith('/recruiter/') ? last : '/recruiter/my-jobs')
      } catch (e) {
        nav('/recruiter/my-jobs')
      }
    } else if (u.role === 'admin') {
      nav('/admin')
    } else {
      nav('/candidate/dashboard')
    }
  }

  return <div className="container-p" style={{padding:'48px 0'}}>
    <div className="card" style={{padding:24, maxWidth:560, margin:'0 auto'}}>
      <div className="h2">Login</div>
      <form onSubmit={submit} style={{display:'grid', gap:8, marginTop:12}}>
        <input className="input" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input className="input" type="password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} />
        <button className="btn" type="submit">Login</button>
      </form>
      <div style={{marginTop:8}}><a className="btn-ghost" onClick={()=>nav('/signup')}>Create an account</a></div>
    </div>
  </div>
}
