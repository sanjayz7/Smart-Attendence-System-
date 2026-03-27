import { Link } from 'react-router-dom'
import Layout from '../components/Layout'
import { FiUserPlus, FiCpu, FiCamera, FiGrid, FiBarChart2, FiUser, FiEdit3, FiShield } from 'react-icons/fi'

const features = [
    { to: '/register', label: 'Register Student', desc: 'Capture face samples for new students.', icon: <FiUserPlus />, color: 'rgba(99,102,241,.15)', iconColor: '#6366f1', badge: '📷 Camera Required' },
    { to: '/train', label: 'Train AI Model', desc: 'Process images & build LBPH recognition model.', icon: <FiCpu />, color: 'rgba(16,185,129,.15)', iconColor: '#10b981', badge: '⚡ Quick Training' },
    { to: '/auto-attendance', label: 'Face Recognition', desc: 'Webcam session auto-marks present students.', icon: <FiCamera />, color: 'rgba(245,158,11,.15)', iconColor: '#f59e0b', badge: '🤖 Automated' },
    { to: '/qr-attendance', label: 'QR Attendance', desc: 'Faculty generates QR; students scan to mark attendance.', icon: <FiGrid />, color: 'rgba(59,130,246,.15)', iconColor: '#3b82f6', badge: '📱 Contactless' },
    { to: '/analytics', label: 'Analytics & Reports', desc: 'Charts, trends, and at-risk student alerts.', icon: <FiBarChart2 />, color: 'rgba(124,58,237,.15)', iconColor: '#a78bfa', badge: '📊 Live Charts' },
    { to: '/student-portal', label: 'Student Portal', desc: 'Students check own attendance percentage.', icon: <FiUser />, color: 'rgba(239,68,68,.12)', iconColor: '#ef4444', badge: '🎓 Self-Service' },
    { to: '/manual-attendance', label: 'Manual Entry', desc: 'Add attendance manually for offline classes.', icon: <FiEdit3 />, color: 'rgba(245,158,11,.12)', iconColor: '#f59e0b', badge: '' },
    { to: '/admin', label: 'Admin Panel', desc: 'Manage students, records, and system data.', icon: <FiShield />, color: 'rgba(16,185,129,.12)', iconColor: '#10b981', badge: '' },
]

export default function Home() {
    return (
        <Layout title="Dashboard">
            <div className="hero anim">
                <h1>Smart Attendance,<br />Smarter Insights</h1>
                <p>AI face recognition, QR codes, and real-time analytics — all in one platform built for modern colleges.</p>
                <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 32 }}>
                    {['🤖 AI Face Recognition', '📱 QR Code Attendance', '📊 Live Analytics', '✉️ Email Notifications'].map(f => (
                        <div key={f} className="card" style={{ padding: '11px 18px', display: 'flex', gap: 8, alignItems: 'center', borderRadius: 10, cursor: 'default' }}>
                            <span style={{ fontSize: 13, color: 'var(--text-sec)' }}>{f}</span>
                        </div>
                    ))}
                </div>
            </div>
            <div className="feature-cards">
                {features.map(f => (
                    <Link key={f.to} to={f.to} className="feature-card anim">
                        <div className="feature-icon" style={{ background: f.color }}>
                            <span style={{ color: f.iconColor, fontSize: 26 }}>{f.icon}</span>
                        </div>
                        <h3>{f.label}</h3>
                        <p>{f.desc}</p>
                        {f.badge && <span className="badge badge-indigo" style={{ marginTop: 8, display: 'inline-block' }}>{f.badge}</span>}
                    </Link>
                ))}
            </div>
        </Layout>
    )
}
