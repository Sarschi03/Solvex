import avatar from '../assets/profile-avatar.svg'
import { useState } from 'react'
import { NotificationsPanel } from './NotificationsPanel'

type DashboardHeaderProps = {
  isProfile: boolean
  onProfile: () => void
  searchValue: string
  onSearch: (value: string) => void
  searchLabel: string
  profileImage?: string | null
  showSearch?: boolean
}

export function DashboardSearch({ label, placeholder = 'Išči ...', value, onChange }: {
  label: string
  placeholder?: string
  value: string
  onChange: (value: string) => void
}) {
  return <label className="dashboard-global-search">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></svg>
    <input type="search" aria-label={label} placeholder={placeholder} value={value}
      onChange={event => onChange(event.target.value)} />
  </label>
}

export function DashboardHeader({ isProfile, onProfile, searchValue, onSearch, searchLabel, profileImage, showSearch = true }: DashboardHeaderProps) {
  const [notificationsOpen,setNotificationsOpen] = useState(false)
  return (
    <header className="dashboard-topbar">
      {showSearch && <DashboardSearch label={searchLabel} value={searchValue} onChange={onSearch} />}
      <button type="button" className="notification-toggle" aria-label="Obvestila" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(value => !value)}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M9 21h6" /></svg></button>
      {notificationsOpen && <NotificationsPanel />}
      <button className="profile-avatar-button" type="button" aria-label="Odpri profil"
        aria-current={isProfile ? 'page' : undefined}
        title="Profil" onClick={onProfile}>
        <img src={profileImage || avatar} alt="" width="42" height="42" />
      </button>
    </header>
  )
}
