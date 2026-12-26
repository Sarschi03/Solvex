type DashboardIconName = 'home' | 'plants' | 'services' | 'history' | 'information' | 'arrow' | 'logout'
  | 'inbox' | 'team' | 'report' | 'calendar' | 'box' | 'planning' | 'chart' | 'controls' | 'alert'

export function DashboardIcon({ name }: { name: DashboardIconName }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {name === 'inbox' && <path d="M3 13 6 4h12l3 9v7H3Zm0 0h5l2 3h4l2-3h5" />}
      {name === 'team' && <><circle cx="9" cy="8" r="4" /><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8m2 3q4 1 4 6" /></>}
      {name === 'report' && <path d="M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6m-6 4h4" />}
      {name === 'calendar' && <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4M17 3v4M3 11h18" /></>}
      {name === 'box' && <path d="m12 2 9 5v10l-9 5-9-5V7Zm0 20V12l9-5m-9 5L3 7m4.5-2.5 9 5" />}
      {name === 'planning' && <path d="M3 4v16h18M7 6h6m-3 5h8m-4 5h7" />}
      {name === 'chart' && <path d="M5 20v-7m7 7V4m7 16V9" strokeWidth="3" />}
      {name === 'controls' && <><path d="M3 7h3m5 0h10M3 17h10m5 0h3" /><circle cx="8.5" cy="7" r="2.5" /><circle cx="15.5" cy="17" r="2.5" /></>}
      {name === 'alert' && <path d="M12 3 2 21h20ZM12 10v4m0 3h.01" />}
      {name === 'home' && <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" /></>}
      {name === 'plants' && <><path d="m5 6-2 12h18L19 6ZM4 12h16M9 6 8 18M15 6l1 12M12 18v3M8 21h8" /></>}
      {name === 'services' && <><path d="m14 6 4-4a6 6 0 0 1-7 8L4 20a2 2 0 0 1-3-3l10-7a6 6 0 0 1 8-7l-4 4" /></>}
      {name === 'history' && <><path d="M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l3 2" /></>}
      {name === 'information' && <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7h.01" /></>}
      {name === 'arrow' && <path d="M5 12h14m-5-5 5 5-5 5" />}
      {name === 'logout' && <path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M14 8l4 4-4 4M8 12h13" />}
    </svg>
  )
}
