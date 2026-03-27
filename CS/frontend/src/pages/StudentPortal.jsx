import { useState } from 'react'
import axios from 'axios'
import Layout from '../components/Layout'
import { FiUser, FiSearch } from 'react-icons/fi'

function PctBar({ pct }) {
    const cls = pct >= 75 ? 'progress-good' : pct >= 50 ? 'progress-warning' : 'progress-danger'
    const col = pct >= 75 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444'
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="progress" style={{ flex: 1 }}><div className={`progress-bar ${cls}`} style={{ width: `${pct}%` }} /></div>
            <span style={{ fontSize: 12, fontWeight: 700, color: col, minWidth: 36 }}>{pct}%</span>
        </div>
    )
}

export default function StudentPortal() {
    const [form, setForm] = useState({ enrollment: '', subject: '' })
    const [result, setResult] = useState(null)
    const [loading, setLoading] = useState(false)
    const [err, setErr] = useState('')

    const handleSearch = async (e) => {
        e.preventDefault()
        setLoading(true); setResult(null); setErr('')
        try {
            const fd = new FormData()
            Object.entries(form).forEach(([k, v]) => fd.append(k, v))
            const r = await axios.post('/api/student_portal', fd)
            if (r.data.error) { setErr(r.data.error) } else { setResult(r.data) }
        } catch (ex) {
            setErr(ex.response?.data?.error || 'Could not fetch data. Make sure Flask is running.')
        }
        setLoading(false)
    }

    return (
        <Layout title="Student Portal">
            <div className="page-header anim"><h1>🎓 Student Portal</h1><p>Look up your attendance by entering your enrollment number</p></div>

            <div className="card anim" style={{ maxWidth: 540, marginBottom: 24 }}>
                <div className="card-header"><h5><FiSearch /> Attendance Lookup</h5></div>
                <div className="card-body">
                    <form onSubmit={handleSearch}>
                        <div className="form-group">
                            <label className="form-label">Enrollment Number *</label>
                            <input className="form-control" placeholder="e.g. 2021001" required value={form.enrollment} onChange={e => setForm({ ...form, enrollment: e.target.value })} />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Filter by Subject <span style={{ color: 'var(--text-muted)' }}>(optional)</span></label>
                            <input className="form-control" placeholder="e.g. Mathematics" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} />
                        </div>
                        <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
                            {loading ? '⏳ Searching...' : <><FiSearch /> View My Attendance</>}
                        </button>
                    </form>
                    {err && <p style={{ color: 'var(--danger)', marginTop: 12, fontSize: 13 }}>{err}</p>}
                </div>
            </div>

            {result && (
                <>
                    {/* Student header */}
                    <div className="card anim" style={{ padding: '18px 22px', display: 'flex', alignItems: 'center', gap: 18, marginBottom: 18, flexWrap: 'wrap' }}>
                        <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'linear-gradient(135deg,var(--accent),#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 800, color: '#fff', flexShrink: 0 }}>
                            {result.name?.[0]?.toUpperCase() ?? '?'}
                        </div>
                        <div>
                            <h4 style={{ margin: 0, fontWeight: 800 }}>{result.name}</h4>
                            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 12 }}>Enrollment: {form.enrollment}</p>
                        </div>
                        <a href="/export_attendance" className="btn btn-outline" style={{ marginLeft: 'auto' }}><FiUser /> Download Records</a>
                    </div>

                    {/* Subject stats cards */}
                    {result.subject_stats && Object.keys(result.subject_stats).length > 0 && (
                        <div className="row" style={{ marginBottom: 18 }}>
                            {Object.entries(result.subject_stats).map(([sub, st]) => (
                                <div key={sub} className="col-third">
                                    <div className="card anim" style={{ padding: 18 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                                            <span style={{ fontWeight: 700, fontSize: 13 }}>{sub}</span>
                                            <span style={{ fontWeight: 800, fontSize: 16, color: st.pct >= 75 ? '#10b981' : st.pct >= 50 ? '#f59e0b' : '#ef4444' }}>{st.pct}%</span>
                                        </div>
                                        <PctBar pct={st.pct} />
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                                            <span>{st.attended} attended</span><span>{st.total} total</span>
                                        </div>
                                        {st.pct < 75 && <div style={{ marginTop: 8, padding: '5px 9px', background: 'rgba(239,68,68,.12)', borderRadius: 7, fontSize: 11, color: 'var(--danger)' }}>⚠️ Below 75% requirement</div>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Records table */}
                    {result.records?.length > 0 ? (
                        <div className="card anim">
                            <div className="card-header">
                                <h5>📋 Attendance History</h5>
                                <span className="badge badge-indigo">{result.records.length} records</span>
                            </div>
                            <div className="card-body-flush">
                                <table className="table">
                                    <thead><tr><th>#</th><th>Subject</th><th>Date</th><th>Time</th><th>Method</th></tr></thead>
                                    <tbody>
                                        {result.records.map((r, i) => (
                                            <tr key={i}>
                                                <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                                                <td><span className="badge badge-indigo">{r.subject}</span></td>
                                                <td>{r.date}</td>
                                                <td>{r.time}</td>
                                                <td><span className={`badge ${r.type === 'Auto' ? 'badge-success' : 'badge-warning'}`}>{r.type === 'Auto' ? '🤖 Face Recognition' : '✏️ Manual'}</span></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                            <div style={{ fontSize: 40 }}>📅</div>
                            <p style={{ marginTop: 10 }}>No attendance records found.</p>
                        </div>
                    )}
                </>
            )}
        </Layout>
    )
}
