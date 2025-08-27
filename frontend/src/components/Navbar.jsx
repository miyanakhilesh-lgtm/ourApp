import { notify } from '../services/notify'
import ThemeToggle from './ThemeToggle.jsx'
import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { OWNER_EMAIL } from '../config/owner';
import { auth, logout } from '../services/store';

export default function Navbar() {
  const u = auth.me();
  const notifCount = u ? notify.unreadCount(u.email) : 0;
  const nav = useNavigate();
  const loc = useLocation();
  React.useEffect(() => {
    // Persist last recruiter path for restore after login
    if (loc.pathname.startsWith('/recruiter/')) {
      try { localStorage.setItem('hhh_last_recruiter_path', loc.pathname + (loc.search || '')); } catch(e){}
    }
  }, [loc.pathname, loc.search]);

  React.useEffect(() => {
    // Keyboard shortcuts for employer: g j, g p
    let last = null; let t = 0;
    function handler(e){
      if (!auth.me() || auth.me().role !== 'employer') return;
      const now = Date.now();
      if (now - t > 1200) { last = null; }
      const k = (e.key||'').toLowerCase();
      if (k === 'g'){ last='g'; t=now; return; }
      if (last==='g' && (k==='j' || k==='p')){
        e.preventDefault();
        if (k==='j') nav('/recruiter/my-jobs'); else nav('/recruiter/post-job');
        last=null; return;
      }
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [nav]);

  const link = (to, label) => {
    const active = loc.pathname === to || loc.pathname.startsWith(to + (to.endsWith('/')?'':'/'));
    return <Link to={to} className={"btn-ghost" + (active?" active":"")} style={{marginRight:8}}>{label}</Link>;
  };

  return (
    <header className="nav" role="navigation" aria-label="Primary" style={{position:'sticky', top:0, zIndex:1000, background:'rgba(12,18,32,0.85)', backdropFilter:'saturate(180%) blur(8px)', borderBottom:'1px solid rgba(255,255,255,0.06)'}}>
      <div className="container-p" style={{display:'flex', alignItems:'center', height:56, gap:12, justifyContent:'space-between'}}>
        <div style={{display:'flex', alignItems:'center', gap:8, flexWrap:'wrap'}}>
          <Link to="/" className="btn-ghost">HireHorizonHub</Link>

          {/* Candidate nav */}
          {u?.role === 'candidate' && (
            <>
              {link('/candidate/dashboard','Dashboard')}
              {link('/jobs','Search')}
              {link('/candidate/applications','Applications')}
              {link('/candidate/saved','Saved')}
              {link('/candidate/alerts','Alerts')}{link('/messages','Messages')}
              {link('/candidate/analytics','Analytics')}
              {link('/candidate/profile','Profile')}
              {link('/community','Community')}
            </>
          )}

          {/* Employer/Recruiter nav */}
          {u?.role === 'employer' && (
            <>
              {link('/recruiter/my-jobs','My Jobs')}{link('/recruiter/post-job','Post a Job')}
              {link('/recruiter/pipeline','Pipeline')}
              {link('/recruiter/analytics','Analytics')}
              {link('/recruiter/candidates','Candidates')}
              {link('/recruiter/schedule','Schedule')}
              {link('/recruiter/settings','Settings')}{link('/messages','Messages')}
              {link('/community','Community')}
            </>
          )}

          {/* Public nav (not logged-in) */}
          {!u && (
            <>
              {link('/jobs','Browse Jobs')}
              {link('/community','Community')}
            </>
          )}
        </div>

        <div style={{display:'flex', alignItems:'center', gap:8}}>
          {u ? (
            <>
              <span className="btn-ghost" style={{opacity:0.8}}>{u.name || 'User'} <span style={{opacity:0.6}}>· {u.role}</span></span>
              <ThemeToggle className="hide-sm" />
              <Link to="/notifications" className="btn-ghost" aria-label="Notifications">🔔{notifCount>0 && <span style={{marginLeft:6, background:'#ef4444', color:'#fff', padding:'0 6px', borderRadius:999, fontSize:12}}>{notifCount}</span>}</Link>
              <button className="btn-ghost" onClick={()=>{ logout(); nav('/'); }}>Logout</button>
            </>
          ) : (<>
              <ThemeToggle className="hide-sm" />
              <Link to="/notifications" className="btn-ghost" aria-label="Notifications">🔔{notifCount>0 && <span style={{marginLeft:6, background:'#ef4444', color:'#fff', padding:'0 6px', borderRadius:999, fontSize:12}}>{notifCount}</span>}</Link>
              <Link to="/login" className="btn-ghost">Login</Link>
              <Link to="/signup" className="btn">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
