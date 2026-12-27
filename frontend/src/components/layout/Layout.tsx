import { Activity, Bell, BarChart3, Inbox, LayoutGrid, Radio } from 'lucide-react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import '../../pages/IncidentDesk.css'

const navItems = [
    { path: '/incidents', label: 'Incident desk', icon: Inbox },
    { path: '/dashboard', label: 'Overview', icon: LayoutGrid },
    { path: '/detections', label: 'Detections', icon: Activity },
    { path: '/webhooks', label: 'Webhooks', icon: Bell },
    { path: '/analytics', label: 'Analytics', icon: BarChart3 },
]

export const Layout = () => {
    const { user, logout, loading } = useAuth()
    const location = useLocation()

    if (loading) return <div className="desk-session" role="status">Opening your workspace…</div>
    if (!user) return <Navigate to="/login" state={{ from: location }} replace />

    return (
        <div className="desk-shell">
            <header className="desk-top">
                <Link to="/incidents" className="desk-brand"><Radio size={21} aria-hidden="true" /> Qubic Risk Radar</Link>
                <span>Qubic network</span>
            </header>
            <div className="desk-frame">
                <aside className="desk-sidebar">
                    <nav aria-label="Workspace">
                        {navItems.map(({ path, label, icon: Icon }) => (
                            <NavLink key={path} to={path}><Icon size={17} aria-hidden="true" /> {label}</NavLink>
                        ))}
                    </nav>
                    <div className="desk-account">
                        <span title={user.email}>{user.email}</span>
                        <button type="button" onClick={logout}>Sign out</button>
                    </div>
                </aside>
                <main className="desk-main"><Outlet /></main>
            </div>
        </div>
    )
}
