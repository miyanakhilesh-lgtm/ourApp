import RouteMeta from './components/RouteMeta.jsx'
import React, { Suspense, lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import { OWNER_EMAIL } from './config/owner'
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

// Candidate pages
const Home = lazy(() => import('./pages/Home.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Signup = lazy(() => import('./pages/Signup.jsx'));
const CandidateDashboard = lazy(() => import('./pages/CandidateDashboard.jsx'));
const CandidateApplications = lazy(() => import('./pages/CandidateApplications.jsx'));
const CandidateSaved = lazy(() => import('./pages/CandidateSaved.jsx'));
const CandidateAlerts = lazy(() => import('./pages/CandidateAlerts.jsx'));
const CandidateAnalytics = lazy(() => import('./pages/CandidateAnalytics.jsx'));
const CandidateProfile = lazy(() => import('./pages/CandidateProfile.jsx'));
const CandidateBooking = lazy(() => import('./pages/CandidateBooking.jsx'));

// Recruiter / employer pages
const RecruiterJobsRollup = lazy(() => import('./pages/RecruiterJobsRollup.jsx'));
const RecruiterPipeline = lazy(() => import('./pages/RecruiterPipeline.jsx'));
const RecruiterAnalyticsPro = lazy(() => import('./pages/RecruiterAnalyticsPro.jsx'));
const RecruiterSettings = lazy(() => import('./pages/RecruiterSettings.jsx'));
const RecruiterCandidates = lazy(() => import('./pages/RecruiterCandidates.jsx'));
const RecruiterSchedule = lazy(() => import('./pages/RecruiterSchedule.jsx'));
const RecruiterMyJobs = lazy(() => import('./pages/RecruiterMyJobs.jsx'));
const RecruiterPostJob = lazy(() => import('./pages/RecruiterPostJob.jsx'));
const Notifications = lazy(() => import('./pages/Notifications.jsx'));
const EmployerDashboard = lazy(() => import('./pages/EmployerDashboard.jsx'));

// Admin & misc
const AdminDashboard = lazy(() => import('./pages/AdminDashboard.jsx'));
const AdminGlossary = lazy(() => import('./pages/AdminGlossary.jsx'));
const JobSearch = lazy(() => import('./pages/JobSearch.jsx'));
const Community = lazy(() => import('./pages/Community.jsx'));
const Messages = lazy(() => import('./pages/Messages.jsx'));
const JobPreview = lazy(() => import('./pages/JobPreview.jsx'));

import { auth } from './services/store'
import { ToastProvider } from './components/Toast.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

function RequireRole({ role, children }){
  const u = auth.me()
  if(!u) return <Navigate to="/login" replace />
  // effective role: non-owner 'admin' is treated as 'employer'
  const effRole = (u.role === 'admin' && u.email !== OWNER_EMAIL) ? 'employer' : u.role
  const ok = Array.isArray(role) ? role.includes(effRole) : effRole === role
  return ok ? children : <Navigate to="/" replace />
}

export default function App(){
  return (
    <ToastProvider>
        <ErrorBoundary>
          <Navbar />
          <div className="container-p">
          <RouteMeta />
          <div id="app-health" style={{position:'absolute',left:-9999,top:-9999}}>ok</div>
            <Suspense fallback={<div style={{padding:'24px'}}>Loading…</div>}>
            <Routes>
              {/* Public */}
              <Route path="/notifications" element={<RequireRole role={['candidate','employer','admin']}><Notifications /></RequireRole>} />
              <Route path="/404" element={<NotFound />} />
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/jobs" element={<JobSearch />} />
              <Route path="/community" element={<Community />} />

              {/* Candidate */}
              <Route path="/candidate/dashboard" element={<RequireRole role="candidate"><CandidateDashboard /></RequireRole>} />
              <Route path="/candidate/applications" element={<RequireRole role="candidate"><CandidateApplications /></RequireRole>} />
              <Route path="/candidate/saved" element={<RequireRole role="candidate"><CandidateSaved /></RequireRole>} />
              <Route path="/candidate/alerts" element={<RequireRole role="candidate"><CandidateAlerts /></RequireRole>} />
              <Route path="/candidate/analytics" element={<RequireRole role="candidate"><CandidateAnalytics /></RequireRole>} />
              <Route path="/candidate/profile" element={<RequireRole role="candidate"><CandidateProfile /></RequireRole>} />
              <Route path="/candidate/booking" element={<RequireRole role="candidate"><CandidateBooking /></RequireRole>} />

              {/* Recruiter / Employer */}
              <Route path="/recruiter/jobs-rollup" element={<RequireRole role="employer"><RecruiterJobsRollup /></RequireRole>} />
              <Route path="/recruiter/pipeline" element={<RequireRole role="employer"><RecruiterPipeline /></RequireRole>} />
              <Route path="/recruiter/analytics" element={<RequireRole role="employer"><RecruiterAnalyticsPro /></RequireRole>} />
              <Route path="/recruiter/settings" element={<RequireRole role="employer"><RecruiterSettings /></RequireRole>} />
              <Route path="/recruiter/candidates" element={<RequireRole role="employer"><RecruiterCandidates /></RequireRole>} />
              <Route path="/recruiter/schedule" element={<RequireRole role="employer"><RecruiterSchedule /></RequireRole>} />
              <Route path="/recruiter/my-jobs" element={<RequireRole role="employer"><RecruiterMyJobs /></RequireRole>} />
              <Route path="/recruiter/post-job" element={<RequireRole role="employer"><RecruiterPostJob /></RequireRole>} />

              <Route path="/employer" element={<RequireRole role="employer"><EmployerDashboard /></RequireRole>} />

              {/* Messaging */
              <Route path="/messages" element={<RequireRole role={['candidate','employer','admin']}><Messages /></RequireRole>} />

              /* Admin */}
              <Route path="/admin/dashboard" element={<RequireRole role="admin"><AdminDashboard /></RequireRole>} />

              {/* Fallback */}
              <Route path="/job/:id" element={<JobPreview />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
          </div>
        </ErrorBoundary>
          </ToastProvider>
  )
}
