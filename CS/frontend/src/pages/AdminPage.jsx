import { useState, useEffect } from 'react'
import axios from 'axios'
import Layout from '../components/Layout'
import { FiShield, FiBarChart2, FiDownload, FiUserPlus, FiTrash2, FiSearch } from 'react-icons/fi'

function Tab({ label, active, onClick, icon }) {
    return <button className={`tab-btn ${active ? 'active' : ''}`} onClick={onClick}>{icon} {label}</button>
}

function ConfirmModal({ student, onCancel, onConfirm }) {
    if (!student) return null
    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div className="modal-box" onClick={e => e.stopPropagation()}>
                <div style={{ textAlign: 'center', marginBottom: 18 }}>
                    <div style={{ fontSize: 40, marginBottom: 10 }}>🗑️</div>
                    <h5 style={{ fontWeight: 800, color: 'var(--danger)' }}>Remove Student?</h5>
                    <p style={{ color: 'var(--text-sec)', fontSize: 13 }}>This permanently deletes the student's profile, photos, and attendance records.</p>
                </div>
                <div style={{ background: 'rgba(255,255,255,.04)', borderRadius: 10, padding: 14, marginBottom: 18, textAlign: 'center' }}>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>{student[1]}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4 }}>Enrollment: {student[0]}</div>
                    <span className="badge badge-danger" style={{ marginTop: 8, display: 'inline-block' }}>{student[4]} training photos</span>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                    <button className="btn btn-outline" onClick={onCancel} style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
                    <button className="btn btn-primary" onClick={() => onConfirm(student[0])} style={{ flex: 1, justifyContent: 'center', background: 'linear-gradient(135deg,#dc2626,#ef4444)' }}><FiTrash2 /> Confirm Remove</button>
                </div>
            </div>
        </div>
    )
}

export default function AdminPage() {
    const [creds, setCreds] = useState({ username: '', password: '' })
    const [authed, setAuthed] = useState(false)
    const [dashData, setDashData] = useState(null)
    const [tab, setTab] = useState('students')
    const [search, setSearch] = useState('')
    const [removeTarget, setRemoveTarget] = useState(null)
    const [msg, setMsg] = useState('')
    const [loading, setLoading] = useState(false)

    const login = async (e) => {
        e.preventDefault()
        setLoading(true); setMsg('')
        try {
            const fd = new FormData()
            Object.entries(creds).forEach(([k, v]) => fd.append(k, v))
            const r = await axios.post('/admin', fd, { maxRedirects: 0, validateStatus: s => s < 400 })
            // Try to load dashboard data
            const dr = await axios.get('/api/admin_data')
            setDashData(dr.data); setAuthed(true)
        } catch (err) {
            // If /api/admin_data doesn't exist, still try to show login success
            try {
                const r2 = await axios.post('/admin', new FormData(), { maxRedirects: 0, validateStatus: s => true })
                if (r2.data && !r2.data.includes('login')) { setAuthed(true); setDashData({ students: [], auto: [], manual: [] }) }
                else setMsg('Invalid credentials or Flask not running.')
            } catch { setMsg('Flask server is not reachable.') }
        }
        setLoading(false)
    }

    const removeStudent = async (enrollment) => {
        setRemoveTarget(null)
        const fd = new FormData(); fd.append('enrollment', enrollment)
        await axios.post('/remove_student', fd, { maxRedirects: 0, validateStatus: s => s < 400 })
        setDashData(prev => ({ ...prev, students: (prev.students || []).filter(s => s[0] !== enrollment) }))
        setMsg('✅ Student removed successfully.')
    }

    const filter = (rows) => (rows || []).filter(r => r.join(' ').toLowerCase().includes(search.toLowerCase()))

    if (!authed) return (
        <Layout title="Admin Login">
            <div className="login-wrap anim">
                <div style={{ width: 60, height: 60, borderRadius: 14, background: 'linear-gradient(135deg,var(--accent),#8b5cf6)', margin: '0 auto 18px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26 }}>🛡️</div>
                <h4 style={{ fontWeight: 800, marginBottom: 6 }}>Admin Access</h4>
                <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>Enter credentials to access the admin dashboard</p>
                {msg && <p style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 14 }}>{msg}</p>}
                <form onSubmit={login}>
                    <div className="form-group" style={{ textAlign: 'left' }}>
                        <label className="form-label">Username</label>
                        <input className="form-control" placeholder="admin" required value={creds.username} onChange={e => setCreds({ ...creds, username: e.target.value })} />
                    </div>
                    <div className="form-group" style={{ textAlign: 'left' }}>
                        <label className="form-label">Password</label>
                        <input className="form-control" type="password" placeholder="••••••••" required value={creds.password} onChange={e => setCreds({ ...creds, password: e.target.value })} />
                    </div>
                    <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '13px', marginTop: 8 }}>
                        {loading ? '⏳ Signing in...' : <><FiShield /> Sign In to Admin</>}
                    </button>
                </form>
            </div>
        </Layout>
    )

    const students = filter(dashData?.students)
    const auto = filter(dashData?.auto_attendance || dashData?.auto || [])
    const manual = filter(dashData?.manual_attendance || dashData?.manual || [])

    return (
        <Layout title="Admin Dashboard">
            <div className="page-header anim"><h1>🛡️ Admin Dashboard</h1><p>Manage students, records, and system data</p></div>

            {/* Stats row */}
            <div className="row" style={{ marginBottom: 18 }}>
                {[
                    [students.length, 'Students', 'stat-indigo'],
                    [(dashData?.auto_attendance || []).length, 'Face Records', 'stat-emerald'],
                    [(dashData?.manual_attendance || []).length, 'Manual Records', 'stat-amber'],
                    ['Online', 'System Status', 'stat-sky'],
                ].map(([v, l, c]) => (
                    <div key={l} style={{ flex: '1 1 140px' }}>
                        <div className={`stat-card ${c} anim`}>
                            <div><div className="stat-label">{l}</div><div className="stat-value" style={{ fontSize: 20 }}>{v}</div></div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Quick actions */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }} className="anim">
                <a href="/analytics" className="btn btn-primary"><FiBarChart2 /> Analytics</a>
                <a href="/export_attendance" className="btn btn-success"><FiDownload /> Export CSV</a>
                <a href="/register" className="btn btn-outline"><FiUserPlus /> Add Student</a>
            </div>

            {msg && <div className="flash anim"><span style={{ fontSize: 13 }}>{msg}</span><button className="flash-close" onClick={() => setMsg('')}>✕</button></div>}

            {/* Tabs */}
            <div className="tabs anim">
                <Tab label="Students" active={tab === 'students'} onClick={() => setTab('students')} icon="👥" />
                <Tab label="Face Records" active={tab === 'auto'} onClick={() => setTab('auto')} icon="⚡" />
                <Tab label="Manual Records" active={tab === 'manual'} onClick={() => setTab('manual')} icon="✏️" />
            </div>

            {/* Search */}
            <div className="search-wrap anim" style={{ marginBottom: 16, maxWidth: 280 }}>
                <FiSearch className="search-icon" />
                <input className="form-control" placeholder="Search records..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>

            {/* Students tab */}
            {tab === 'students' && (
                <div className="card anim">
                    <div className="card-body-flush">
                        {students.length > 0 ? (
                            <table className="table">
                                <thead><tr><th>Enrollment</th><th>Name</th><th>Registered</th><th>Time</th><th>Photos</th><th>Actions</th></tr></thead>
                                <tbody>
                                    {students.map(s => (
                                        <tr key={s[0]}>
                                            <td><span className="badge badge-indigo">{s[0]}</span></td>
                                            <td><strong>{s[1]}</strong></td>
                                            <td>{s[2]}</td>
                                            <td>{s[3]}</td>
                                            <td><span className="badge badge-info">📷 {s[4]}</span></td>
                                            <td><button className="btn btn-danger-outline btn" onClick={() => setRemoveTarget(s)}><FiTrash2 /> Remove</button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <div style={{ textAlign: 'center', padding: '50px', color: 'var(--text-muted)' }}>
                                <div style={{ fontSize: 40 }}>👥</div>
                                <p style={{ marginTop: 10 }}>No students found.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Auto tab */}
            {tab === 'auto' && (
                <div className="card anim">
                    <div className="card-body-flush">
                        {auto.length > 0 ? (
                            <table className="table">
                                <thead><tr><th>Enrollment</th><th>Name</th><th>Subject</th><th>Date</th><th>Time</th></tr></thead>
                                <tbody>
                                    {auto.map((r, i) => <tr key={i}><td><span className="badge badge-indigo">{r[0]}</span></td><td><strong>{r[1]}</strong></td><td><span className="badge badge-success">{r[2]}</span></td><td>{r[3]}</td><td>{r[4]}</td></tr>)}
                                </tbody>
                            </table>
                        ) : <div style={{ textAlign: 'center', padding: 50, color: 'var(--text-muted)' }}><div style={{ fontSize: 40 }}>⚡</div><p style={{ marginTop: 10 }}>No auto attendance records.</p></div>}
                    </div>
                </div>
            )}

            {/* Manual tab */}
            {tab === 'manual' && (
                <div className="card anim">
                    <div className="card-body-flush">
                        {manual.length > 0 ? (
                            <table className="table">
                                <thead><tr><th>Enrollment</th><th>Name</th><th>Subject</th><th>Date</th><th>Time</th></tr></thead>
                                <tbody>
                                    {manual.map((r, i) => <tr key={i}><td><span className="badge badge-indigo">{r[0]}</span></td><td><strong>{r[1]}</strong></td><td><span className="badge badge-warning">{r[2]}</span></td><td>{r[3]}</td><td>{r[4]}</td></tr>)}
                                </tbody>
                            </table>
                        ) : <div style={{ textAlign: 'center', padding: 50, color: 'var(--text-muted)' }}><div style={{ fontSize: 40 }}>✏️</div><p style={{ marginTop: 10 }}>No manual attendance records.</p></div>}
                    </div>
                </div>
            )}

            {/* Remove modal */}
            <ConfirmModal student={removeTarget} onCancel={() => setRemoveTarget(null)} onConfirm={removeStudent} />
        </Layout>
    )
}
