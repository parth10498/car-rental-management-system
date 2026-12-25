import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { updateAdminPassword, updateAdminProfile } from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { PageMeta } from '../../components/PageMeta'
import { useToast } from '../../components/ToastContext'
import { useAuth } from '../../hooks/useAuth'

export function AdminProfilePage() {
  const { user, refetchUser, logout } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [savingProfile, setSavingProfile] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      await updateAdminProfile({ name, email })
      await refetchUser()
      notify('Profile updated.', 'success')
    } catch (err) {
      notify(extractApiError(err).message, 'error')
    } finally {
      setSavingProfile(false)
    }
  }

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingPassword(true)
    try {
      await updateAdminPassword({
        current_password: currentPassword,
        password,
        password_confirmation: passwordConfirmation,
      })
      setCurrentPassword('')
      setPassword('')
      setPasswordConfirmation('')
      notify('Password updated.', 'success')
    } catch (err) {
      notify(extractApiError(err).message, 'error')
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageMeta title="Profile — Admin" />
      <h1 className="font-serif text-2xl font-bold text-stone-900">Account Profile</h1>

      <form onSubmit={handleProfileSubmit} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-stone-900">Profile Details</h2>
        <div>
          <label htmlFor="prof-name" className="block text-xs font-semibold text-stone-700">Name</label>
          <input id="prof-name" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="prof-email" className="block text-xs font-semibold text-stone-700">Email</label>
          <input id="prof-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <button type="submit" disabled={savingProfile} className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50">
          {savingProfile ? 'Saving...' : 'Update Profile'}
        </button>
      </form>

      <form onSubmit={handlePasswordSubmit} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-stone-900">Change Password</h2>
        <div>
          <label htmlFor="prof-cur-pw" className="block text-xs font-semibold text-stone-700">Current Password</label>
          <input id="prof-cur-pw" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="prof-new-pw" className="block text-xs font-semibold text-stone-700">New Password (min 10 chars, letters &amp; numbers)</label>
          <input id="prof-new-pw" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="prof-conf-pw" className="block text-xs font-semibold text-stone-700">Confirm New Password</label>
          <input id="prof-conf-pw" type="password" required value={passwordConfirmation} onChange={(e) => setPasswordConfirmation(e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <button type="submit" disabled={savingPassword} className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50">
          {savingPassword ? 'Updating...' : 'Update Password'}
        </button>
      </form>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={async () => {
            await logout()
            navigate('/admin/login')
          }}
          className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
        >
          Sign Out
        </button>
      </div>
    </div>
  )
}
