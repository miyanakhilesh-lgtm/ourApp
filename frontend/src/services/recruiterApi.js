import { read, write, auth } from './store'

// Local storage keys.  Jobs and applications are cached client side so that
// existing pages can synchronously read from the local store.  When a
// mutation occurs the backend is updated and the local cache is refreshed.
const JOBS_KEY = 'hh_jobs'
const APPS_KEY = 'hh_apps'

// Base path for API calls.  When running via `npm run dev` the Vite
// development server proxies `/api` to the backend (see `vite.config.js`).  In
// production you may set `VITE_API_BASE_URL` to point directly at your API.
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

/**
 * Helper to retrieve the current bearer token from the stored user.  Tokens
 * are returned by the backend on login/register and persisted via the
 * `auth.login()` helper.  If no token exists the backend will reject
 * protected requests.
 */
function getToken() {
  try {
    const user = read('hh_user', null)
    return user && user.token
  } catch (e) {
    return null
  }
}

/**
 * Issue an API request to the backend.  Does not throw on network errors; it
 * returns a promise that rejects with the response body on error status.
 * @param {string} method HTTP method
 * @param {string} path Path relative to API base (e.g. `/jobs`)
 * @param {Object} [body] Body to JSON stringify
 */
async function api(method, path, body) {
  const headers = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) headers['Authorization'] = `Bearer ${token}`
  const opts = { method, headers }
  if (body !== undefined) opts.body = JSON.stringify(body)
  const res = await fetch(`${API_BASE}${path}`, opts)
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const error = (data && data.error) || res.statusText
    throw new Error(error)
  }
  return data
}

export const recruiterApi = {
  /**
   * Return a single job by ID.  A synchronous snapshot is returned from
   * localStorage; concurrently a request is dispatched to the backend to
   * refresh the cache.  When `bumpViews` is true the backend will
   * automatically increment the view counter.
   */
  getJob(id, { bumpViews = false } = {}) {
    const all = this.allJobs()
    const j = all.find((x) => x.id === id)
    // Kick off a background fetch to refresh this job
    api('GET', `/jobs/${id}?bumpViews=${bumpViews}`).then((fresh) => {
      if (!fresh || !fresh.id) return
      // Update local cache with the refreshed job
      const list = this.allJobs()
      const idx = list.findIndex((x) => x.id === fresh.id)
      if (idx >= 0) {
        list[idx] = fresh
        write(JOBS_KEY, list)
      } else {
        write(JOBS_KEY, [fresh, ...list])
      }
    }).catch(() => {})
    // Optimistically bump views in local cache if requested
    if (bumpViews && j) {
      const i = all.findIndex((x) => x.id === id)
      all[i] = { ...all[i], views: (all[i].views || 0) + 1 }
      write(JOBS_KEY, all)
    }
    return j || null
  },

  /**
   * Return all jobs.  If the local cache is empty a background request is
   * issued to fetch jobs from the backend.  A seeded demo dataset is used
   * only when both the local cache and server return no jobs.
   */
  allJobs() {
    let jobs = read(JOBS_KEY, []) || []
    // Always attempt to refresh in the background
    api('GET', '/jobs').then((fresh) => {
      if (Array.isArray(fresh) && fresh.length > 0) {
        write(JOBS_KEY, fresh)
      }
    }).catch(() => {})
    // If nothing exists locally provide a few seeded jobs to make the UI
    // usable without a backend running.  These will be replaced once the
    // background request completes successfully.
    if (jobs.length === 0) {
      const now = new Date().toISOString()
      jobs = [
        {
          id: 'j_demo1',
          title: 'Frontend Developer (React)',
          company: 'TechNova Systems',
          location: 'Remote',
          salary: '₹8–12 LPA',
          type: 'Full‑time',
          tags: ['react', 'javascript', 'css'],
          domain: 'engineering',
          functionalArea: 'Frontend Engineering',
          description: 'Build UI features and improve performance.',
          ownerEmail: 'recruiter@technova.co',
          postedAt: now,
          views: 0,
          featured: false
        },
        {
          id: 'j_demo2',
          title: 'Backend Developer (Node.js)',
          company: 'TechNova Systems',
          location: 'Bengaluru',
          salary: '₹10–15 LPA',
          type: 'Full‑time',
          tags: ['node', 'express', 'mongodb'],
          domain: 'engineering',
          functionalArea: 'Backend Engineering',
          description: 'Develop scalable APIs and microservices.',
          ownerEmail: 'recruiter@technova.co',
          postedAt: now,
          views: 0,
          featured: false
        },
        {
          id: 'j_demo3',
          title: 'Data Analyst',
          company: 'DataCraft Analytics',
          location: 'Hyderabad',
          salary: '₹6–9 LPA',
          type: 'Full‑time',
          tags: ['sql', 'python', 'excel'],
          description: 'Analyze data and generate actionable insights.',
          ownerEmail: 'recruiter@datacraft.co',
          postedAt: now,
          views: 0,
          featured: false
        },
        {
          id: 'j_demo4',
          title: 'Marketing Manager',
          company: 'AdTechly',
          location: 'Delhi NCR',
          salary: '₹8–14 LPA',
          type: 'Full‑time',
          tags: ['marketing', 'digital', 'seo'],
          description: 'Lead marketing campaigns and digital strategy.',
          ownerEmail: 'recruiter@adtechly.com',
          postedAt: now,
          views: 0,
          featured: false
        }
      ]
      write(JOBS_KEY, jobs)
    }
    return jobs
  },

  /**
   * Return jobs owned by the current user.  Uses the local cache and does
   * not filter on the server.  This relies on the background refresh in
   * `allJobs()` to keep the cache up to date.
   */
  myJobs() {
    const me = auth.me()
    return this.allJobs().filter((j) => j.ownerEmail === me?.email)
  },

  /**
   * List applications for a given job.  Results are cached locally.  A
   * background request is issued to update the cache whenever this method
   * is called.  This method returns an empty array if no applications are
   * found in the cache.
   */
  applicants(jobId) {
    const apps = read(APPS_KEY, {})
    // Refresh in background
    api('GET', `/applications/job/${jobId}`).then((fresh) => {
      if (!fresh || !Array.isArray(fresh)) return
      const copy = read(APPS_KEY, {})
      copy[jobId] = fresh
      write(APPS_KEY, copy)
    }).catch(() => {})
    return apps[jobId] || []
  },

  /**
   * Update a candidate’s application status for a job.  Immediately updates
   * the local cache and then synchronises the change to the backend.  When
   * the backend succeeds the cache is refreshed.
   */
  setStatus(jobId, email, status) {
    // update history locally
    const histKey = `hh_hist_${jobId}__${email}`
    const apps = read(APPS_KEY, {})
    const arr = apps[jobId] || []
    let prev = 'applied'
    arr.forEach((a) => {
      if (a.email === email) {
        prev = a.status || 'applied'
      }
    })
    const when = new Date().toISOString()
    const hist = read(histKey, []) || []
    hist.push({ when, from: prev, to: status })
    write(histKey, hist)
    apps[jobId] = arr.map((a) => (a.email === email ? { ...a, status } : a))
    write(APPS_KEY, apps)
    // send to server
    api('POST', '/applications/status/by-job', { jobId, email, status }).then(() => {
      // refresh applications cache
      this.applicants(jobId)
    }).catch(() => {})
  },

  /**
   * Create a new job.  The job is inserted at the head of the local list
   * immediately.  Once the server confirms creation the returned job is
   * stored.  If the call fails the optimistic update is reverted.
   */
  createJob(job) {
    const all = this.allJobs()
    write(JOBS_KEY, [job, ...all])
    api('POST', '/jobs', job)
      .then((created) => {
        // replace the optimistic job with the server’s copy
        const list = this.allJobs()
        // remove optimistic entry by id or content match
        const filtered = list.filter((j) => j !== job)
        write(JOBS_KEY, [created, ...filtered])
      })
      .catch(() => {
        // revert optimistic insert on error
        const list = this.allJobs().filter((j) => j !== job)
        write(JOBS_KEY, list)
      })
  },

  /**
   * Update an existing job.  Applies the patch optimistically and sends
   * the update to the server.  When the server responds the local cache
   * entry is replaced with the returned job.  Errors revert the patch.
   */
  updateJob(id, patch) {
    const all = this.allJobs()
    const i = all.findIndex((j) => j.id === id)
    if (i < 0) return
    const prev = { ...all[i] }
    all[i] = { ...all[i], ...patch }
    write(JOBS_KEY, all)
    api('PATCH', `/jobs/${id}`, patch)
      .then((fresh) => {
        const list = this.allJobs()
        const idx = list.findIndex((j) => j.id === id)
        if (idx >= 0) {
          list[idx] = fresh
          write(JOBS_KEY, list)
        }
      })
      .catch(() => {
        // revert on error
        const list = this.allJobs()
        const idx = list.findIndex((j) => j.id === id)
        if (idx >= 0) {
          list[idx] = prev
          write(JOBS_KEY, list)
        }
      })
  },

  /**
   * Delete a job.  Removes it from the local cache immediately and then
   * requests deletion on the server.  If the server fails, the job is
   * restored.
   */
  deleteJob(id) {
    const prev = this.allJobs()
    const next = prev.filter((j) => j.id !== id)
    write(JOBS_KEY, next)
    api('DELETE', `/jobs/${id}`)
      .then(() => {
        // on success nothing to do; applications will be cleaned up on next fetch
      })
      .catch(() => {
        // restore on failure
        write(JOBS_KEY, prev)
      })
  },

  /**
   * Toggle a job’s archived status.  Updates local cache immediately and
   * synchronises the change with the server.  On failure the change is
   * reverted.
   */
  toggleArchive(id) {
    const all = this.allJobs()
    const i = all.findIndex((j) => j.id === id)
    if (i < 0) return
    const prev = { ...all[i] }
    all[i].archived = !all[i].archived
    write(JOBS_KEY, all)
    api('POST', `/jobs/${id}/toggle-archive`)
      .then((fresh) => {
        const list = this.allJobs()
        const idx = list.findIndex((j) => j.id === id)
        if (idx >= 0) {
          list[idx] = fresh
          write(JOBS_KEY, list)
        }
      })
      .catch(() => {
        // revert on error
        const list = this.allJobs()
        const idx = list.findIndex((j) => j.id === id)
        if (idx >= 0) {
          list[idx] = prev
          write(JOBS_KEY, list)
        }
      })
  },

  /**
   * Clone a job.  Immediately inserts the clone into the local cache and
   * requests the clone from the server.  On success the server’s copy
   * replaces the optimistic clone; on failure the clone is removed.
   */
  cloneJob(id) {
    const origList = this.allJobs()
    const orig = origList.find((x) => x.id === id)
    if (!orig) return
    const draft = {
      ...orig,
      id: `draft_${Math.random().toString(36).slice(2, 9)}`,
      postedAt: new Date().toISOString(),
      views: 0,
      featured: false,
      archived: false
    }
    write(JOBS_KEY, [draft, ...origList])
    api('POST', `/jobs/${id}/clone`)
      .then((created) => {
        // remove draft and insert real clone
        const list = this.allJobs().filter((j) => j.id !== draft.id)
        write(JOBS_KEY, [created, ...list])
      })
      .catch(() => {
        // remove draft on error
        const list = this.allJobs().filter((j) => j.id !== draft.id)
        write(JOBS_KEY, list)
      })
  },

  /**
   * Compute a simple relevancy score between a job and a candidate.  A
   * higher score indicates that more tags on the job match the candidate’s
   * skill set.  No server call is necessary.
   */
  computeRelevancy(job, cand) {
    const jt = (job.tags || []).map((s) => s.toLowerCase())
    const cs = (cand.skills || []).map((s) => s.toLowerCase())
    const match = jt.filter((s) => cs.includes(s)).length
    return Math.round((match / Math.max(1, jt.length)) * 100)
  }
}
