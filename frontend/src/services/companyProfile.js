
// Unified company profile service.
// Reads recruiter company branding/details from localStorage in a resilient way
// and exposes a single shape the rest of the app can use.
import { read, write, auth } from './store'

const KEY_MAIN = 'hh_company__' // we will use KEY_MAIN + email

// Base path for API calls. When running via `npm run dev` the Vite
// development server proxies `/api` to the backend (see `vite.config.js`). In
// production you may set `VITE_API_BASE_URL` to point directly at your API.
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

function parseJSONMaybe(v){
  try{ return JSON.parse(v) }catch(e){ return null }
}

/**
 * Helper to retrieve the current bearer token from the stored user. Tokens
 * are returned by the backend on login/register and persisted via the
 * `auth.login()` helper. If no token exists the backend will reject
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
 * Issue an API request to the backend. Does not throw on network errors; it
 * returns a promise that rejects with the response body on error status.
 * @param {string} method HTTP method
 * @param {string} path Path relative to API base (e.g. `/company/profile`)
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

export async function getCompanyProfile(email) {
  if (!email) return {}
  
  try {
    // Try to fetch from API first
    const profile = await api('GET', '/company/profile')
    
    // Cache the result in localStorage for offline access
    write(KEY_MAIN + email, profile)
    
    return profile
  } catch (error) {
    console.warn('Failed to fetch company profile from API, falling back to localStorage:', error)
    
    // Fallback to localStorage if API fails
    const blob = parseJSONMaybe(localStorage.getItem(KEY_MAIN + email)) 
              || parseJSONMaybe(localStorage.getItem('hhh_company__' + email)) 
              || parseJSONMaybe(localStorage.getItem('hh_company_' + email)) 
              || {}
    
    // 2) Heuristic scan of keys that look like branding/profile for this email
    const out = { ...blob }
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (!k) continue
      const kl = k.toLowerCase()
      if (!kl.includes(email.toLowerCase())) continue
      if (!(kl.includes('company') || kl.includes('branding'))) continue
      const val = localStorage.getItem(k)
      const j = parseJSONMaybe(val)
      if (j && typeof j == 'object') {
        Object.assign(out, j)
        continue
      }
      if (kl.includes('logo')) out.logo = val
      else if (kl.includes('website')) out.website = val
      else if (kl.includes('tagline')) out.tagline = val
      else if (kl.includes('about') || kl.includes('desc')) out.about = val
      else if (kl.includes('name')) out.name = val
      else if (kl.includes('images') || kl.includes('gallery')) {
        const arr = parseJSONMaybe(val); if (Array.isArray(arr)) out.gallery = arr
      }
    }
    
    // 3) Fallback to account/company name if present
    try {
      const me = read('hh_user', null) || {}
      if (me.email === email) {
        if (!out.name && me.company) out.name = me.company
      }
    } catch (e) {}

    return out
  }
}

/**
 * Update company profile via API
 * @param {Object} profileData - The profile data to update
 * @returns {Promise<Object>} - The updated profile
 */
export async function updateCompanyProfile(profileData) {
  try {
    const updatedProfile = await api('PUT', '/company/profile', profileData)
    
    // Update local cache
    const email = auth.me()?.email
    if (email) {
      write(KEY_MAIN + email, updatedProfile)
    }
    
    return updatedProfile
  } catch (error) {
    console.error('Failed to update company profile:', error)
    throw error
  }
}

/**
 * Get company profile by email (public endpoint)
 * @param {string} email - The recruiter's email
 * @returns {Promise<Object>} - The company profile
 */
export async function getCompanyProfileByEmail(email) {
  if (!email) return {}
  
  try {
    return await api('GET', `/company/${email}`)
  } catch (error) {
    console.error('Failed to fetch company profile by email:', error)
    return {}
  }
}

/**
 * Request a presigned S3 PUT URL for direct browser upload
 */
export async function getUploadSignature({ type, mime, bytes }){
  return api('POST', '/company/upload/signature', { type, mime, bytes })
}

/**
 * Delete an image by its S3 key
 */
export async function deleteCompanyImage(key){
  return api('DELETE', `/company/images/${encodeURIComponent(key)}`)
}
