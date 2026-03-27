// Layout.jsx — Sidebar + main chrome for all pages
// Extracted from App.jsx to break circular import dependency

import { NavLink } from 'react-router-dom'
import { FiHome, FiBarChart2, FiCamera, FiGrid, FiEdit3, FiUserPlus, FiUser, FiCpu, FiDownload, FiShield } from 'react-icons/fi'

const navItems = [
    {
        section: 'Overview', links: [
            { to: '/', label: 'Dashboard', icon: <FiHome /> },
            { to: '/analytics', label: 'Analytics', icon: <FiBarChart2 /> },
        ]
    },
    {
        section: 'Attendance', links: [
            { to: '/auto-attendance', label: 'Face Recognition', icon: <FiCamera /> },
            { to: '/qr-attendance', label: 'QR Attendance', icon: <FiGrid /> },
            { to: '/manual-attendance', label: 'Manual Entry', icon: <FiEdit3 /> },
        ]
    },
    {
        section: 'Students', links: [
            { to: '/register', label: 'Register Student', icon: <FiUserPlus /> },
            { to: '/student-portal', label: 'Student Portal', icon: <FiUser /> },
        ]
    },
    {
        section: 'System', links: [
            { to: '/train', label: 'Train Model', icon: <FiCpu /> },
            { to: '/export', label: 'Export CSV', icon: <FiDownload />, external: '/export_attendance' },
            { to: '/admin', label: 'Admin Panel', icon: <FiShield /> },
        ]
    },
]

function Sidebar() {
    const today = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
    return (
        <aside className="sidebar">
            <a className="sidebar-brand" href="/">
                <div className="brand-icon">🎓</div>
                <div>
                    <div className="brand-text">FAMS</div>
                    <div className="brand-sub">Attendance System</div>
                </div>
            </a>
            <nav className="sidebar-nav">
                {navItems.map(section => (
                    <div key={section.section}>
                        <div className="nav-section">{section.section}</div>
                        {section.links.map(link =>
                            link.external ? (
                                <a key={link.to} href={link.external} className="nav-link" target="_blank" rel="noreferrer">
                                    {link.icon}<span>{link.label}</span>
                                </a>
                            ) : (
                                <NavLink
                                    key={link.to}
                                    to={link.to}
                                    end={link.to === '/'}
                                    className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                                >
                                    {link.icon}<span>{link.label}</span>
                                </NavLink>
                            )
                        )}
                    </div>
                ))}
            </nav>
            <div className="sidebar-footer">
                <span>v2.0 React</span>
                <span>{today}</span>
            </div>
        </aside>
    )
}

export default function Layout({ children, title }) {
    return (
        <div style={{ display: 'flex', width: '100%' }}>
            <Sidebar />
            <div className="main-content">
                <div className="topbar">
                    <div className="topbar-title">🎓 {title}</div>
                    <div className="topbar-date">
                        {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                </div>
                <div className="page-body">{children}</div>
            </div>
        </div>
    )
}
