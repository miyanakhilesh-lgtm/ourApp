import React, { useState, useEffect } from 'react'
import { auth } from '../services/store'
import { getCompanyProfile, updateCompanyProfile } from '../services/companyProfile'
import { getUploadSignature, deleteCompanyImage } from '../services/companyProfile'

/**
 * Recruiter settings page
 *
 * This simplified settings page focuses on company branding.  Recruiters can
 * upload a company logo which will then be displayed in their dashboard and
 * attached to new job postings.  All plan and credit management has been
 * removed from this demo.
 */
export default function RecruiterSettings() {
  // Resolve the current user's email to scope all company branding data
  const me = auth.me() || {}
  const email = me.email || ''

  // Helper to read a key scoped by recruiter email
  const getKey = (base) => base + '_' + email

  // Company profile state
  const [profile, setProfile] = useState({
    logo: '',
    tagline: '',
    website: '',
    about: '',
    gallery: []
  })
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  // Load company profile on component mount
  useEffect(() => {
    if (email) {
      loadCompanyProfile()
    }
  }, [email])

  /**
   * Load company profile from API
   */
  async function loadCompanyProfile() {
    try {
      setLoading(true)
      const data = await getCompanyProfile(email)
      setProfile({
        logo: data.logo || '',
        tagline: data.tagline || '',
        website: data.website || '',
        about: data.about || '',
        gallery: data.gallery || []
      })
    } catch (error) {
      console.error('Failed to load company profile:', error)
      // Fallback to localStorage if API fails
      const logoSrc = localStorage.getItem(getKey('hh_company_logo')) || ''
      const desc = localStorage.getItem(getKey('hh_company_desc')) || ''
      const tagline = localStorage.getItem(getKey('hh_company_tagline')) || ''
      const website = localStorage.getItem(getKey('hh_company_website')) || ''
      const images = (() => {
        try {
          return JSON.parse(localStorage.getItem(getKey('hh_company_images')) || '[]') || []
        } catch (e) {
          return []
        }
      })()
      
      setProfile({
        logo: logoSrc,
        tagline,
        website,
        about: desc,
        gallery: images
      })
    } finally {
      setLoading(false)
    }
  }

  /**
   * Upload file to S3 using presigned URL
   */
  async function uploadFileToS3(file, type){
    const mime = file.type || 'application/octet-stream'
    const bytes = file.size || 0
    const { key, putUrl, publicUrl } = await getUploadSignature({ type, mime, bytes })
    const res = await fetch(putUrl, { method: 'PUT', body: file, headers: { 'Content-Type': mime } })
    if (!res.ok) throw new Error('Upload failed')
    return { key, url: publicUrl, bytes, mime }
  }

  /**
   * Handle logo upload via S3 presigned PUT
   */
  async function uploadLogo(e) {
    const file = e.target.files && e.target.files[0]
    if (!file) return
    try {
      setUploading(true)
      const { key, url, bytes } = await uploadFileToS3(file, 'logo')
      const asset = { source: 'cloud', url, key, bytes, provider: 's3' }
      setProfile(prev => ({ ...prev, logo: asset }))
    } catch (err) {
      console.error(err)
      alert(err.message || 'Failed to upload logo')
    } finally {
      setUploading(false)
    }
  }

  /**
   * Save the entire profile to the backend via API
   */
  async function saveProfile() {
    if (!email) {
      alert('Please log in to save company information')
      return
    }

    try {
      setSaving(true)
      
      // Prepare profile data for API
      const profileData = {
        logo: profile.logo,
        tagline: profile.tagline,
        website: profile.website,
        about: profile.about,
        gallery: profile.gallery
      }

      // Save to backend via API
      const updatedProfile = await updateCompanyProfile(profileData)
      
      // Update local state with the response
      setProfile({
        logo: updatedProfile.logo || '',
        tagline: updatedProfile.tagline || '',
        website: updatedProfile.website || '',
        about: updatedProfile.about || '',
        gallery: updatedProfile.gallery || []
      })

      // Also update localStorage as backup for legacy
      const logoLocal = typeof profile.logo === 'string' ? profile.logo : ''
      localStorage.setItem(getKey('hh_company_logo'), logoLocal)
      localStorage.setItem(getKey('hh_company_desc'), profile.about)
      localStorage.setItem(getKey('hh_company_tagline'), profile.tagline)
      localStorage.setItem(getKey('hh_company_website'), profile.website)
      const galleryLocal = Array.isArray(profile.gallery) ? profile.gallery.filter(x=>typeof x==='string') : []
      localStorage.setItem(getKey('hh_company_images'), JSON.stringify(galleryLocal))

      alert('Company information saved successfully!')
    } catch (error) {
      console.error('Failed to save company profile:', error)
      alert(error.message || 'Failed to save company information. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  /**
   * Handle additional image uploads via S3 presigned PUT.
   */
  async function uploadImages(e) {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    try {
      setUploading(true)
      const uploaded = []
      for (const file of files) {
        const { key, url, bytes } = await uploadFileToS3(file, 'gallery')
        uploaded.push({ source: 'cloud', url, key, bytes, provider: 's3' })
      }
      const next = [...(profile.gallery||[]), ...uploaded]
      setProfile(prev => ({ ...prev, gallery: next }))
    } catch (err) {
      console.error(err)
      alert(err.message || 'Failed to upload images')
    } finally {
      setUploading(false)
    }
  }

  /**
   * Remove an image from the gallery by its index.  If cloud image, delete via API.
   */
  async function removeImage(idx) {
    const img = profile.gallery[idx]
    const next = profile.gallery.filter((_, i) => i !== idx)
    setProfile(prev => ({ ...prev, gallery: next }))
    if (img && typeof img === 'object' && img.key) {
      try { await deleteCompanyImage(img.key) } catch(e){ /* ignore */ }
    }
  }

  function saveCompanyInfo() { saveProfile() }

  if (loading) {
    return (
      <div className="container-p" style={{ padding: '24px 0' }}>
        <div style={{ textAlign: 'center', padding: '40px 0' }}>Loading company profile...</div>
      </div>
    )
  }

  const renderThumb = (asset) => {
    if (!asset) return null
    if (typeof asset === 'string') return asset
    // On-the-fly transform params can be appended here if supported by your CF setup
    return asset.url
  }

  return (
    <div className="container-p" style={{ padding: '24px 0' }}>
      <h1 className="h2">Recruiter Settings</h1>

      {/* Company branding */}
      <div className="card" style={{ padding: 16, margin: '12px 0' }}>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>Company Branding</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 14, marginBottom: 4 }}>Upload logo:</div>
            <input type="file" accept="image/*" onChange={uploadLogo} disabled={uploading} />
          </div>
          {profile.logo && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <img
                src={typeof profile.logo === 'string' ? profile.logo : renderThumb(profile.logo)}
                alt="Logo preview"
                style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }}
              />
              <div style={{ fontSize: 12, opacity: 0.7, marginTop: 4 }}>Current logo</div>
            </div>
          )}
        </div>
        <p style={{ fontSize: 12, opacity: 0.7, marginTop: 8 }}>
          This logo will appear on your job postings and recruiter dashboard.
        </p>
      </div>

      {/* Additional company info */}
      <div className="card" style={{ padding: 16, margin: '12px 0' }}>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>Company Information</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12 }}>
          <div>
            <div style={{ fontSize: 14, marginBottom: 4 }}>Tagline:</div>
            <input 
              className="input" 
              placeholder="e.g. Empowering innovation" 
              value={profile.tagline} 
              onChange={(e) => setProfile(prev => ({ ...prev, tagline: e.target.value }))} 
            />
          </div>
          <div>
            <div style={{ fontSize: 14, marginBottom: 4 }}>Website:</div>
            <input 
              className="input" 
              placeholder="https://yourcompany.com" 
              value={profile.website} 
              onChange={(e) => setProfile(prev => ({ ...prev, website: e.target.value }))} 
            />
          </div>
          <div>
            <div style={{ fontSize: 14, marginBottom: 4 }}>Description:</div>
            <textarea 
              className="input" 
              rows={4} 
              placeholder="Tell candidates about your company" 
              value={profile.about} 
              onChange={(e) => setProfile(prev => ({ ...prev, about: e.target.value }))} 
            />
          </div>
          <div>
            <div style={{ fontSize: 14, marginBottom: 4 }}>Gallery images:</div>
            <input type="file" accept="image/*" multiple onChange={uploadImages} disabled={uploading} />
            {Array.isArray(profile.gallery) && profile.gallery.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                {profile.gallery.map((img, i) => (
                  <div key={i} style={{ position: 'relative' }}>
                    <img src={typeof img === 'string' ? img : renderThumb(img)} alt={`company-${i}`} style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }} />
                    <button className="btn-ghost" onClick={() => removeImage(i)} style={{ position: 'absolute', top: -8, right: -8, width: 20, height: 20, borderRadius: '50%', fontSize: 10, padding: 0 }}>x</button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <button 
              className="btn" 
              onClick={saveProfile}
              disabled={saving || uploading}
            >
              {saving ? 'Saving...' : (uploading ? 'Uploading...' : 'Save Info')}
            </button>
          </div>
        </div>
        <p style={{ fontSize: 12, opacity: 0.7, marginTop: 8 }}>
          This information will be included with future job postings to give applicants more context about your company.
        </p>
      </div>
    </div>
  )
}