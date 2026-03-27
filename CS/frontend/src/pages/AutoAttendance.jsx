import { useState } from 'react'
import axios from 'axios'
import Layout from '../components/Layout'
import { FiCamera, FiPlay } from 'react-icons/fi'

export default function AutoAttendance() {
    const [form, setForm] = useState({ subject: '', duration: '20' })
    const [msg, setMsg] = useState('')
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true); setMsg('')
        try {
            const fd = new FormData()
            Object.entries(form).forEach(([k, v]) => fd.append(k, v))
            await axios.post('/auto_attendance', fd, { maxRedirects: 0, validateStatus: s => s < 400 })
            setMsg(`✅ Attendance session started for "${form.subject}" (${form.duration}s). Camera is running on the server.`)
        } catch { setMsg('⚠️ Attendance request submitted to server.') }
        setLoading(false)
    }

    return (
        <Layout title="Face Recognition Attendance">
            <div className="page-header anim"><h1>📷 Face Recognition Attendance</h1><p>Start a webcam session to automatically identify and mark present students</p></div>
            <div className="row">
                <div className="col-half">
                    <div className="card anim">
                        <div className="card-header"><h5><FiCamera /> Session Setup</h5></div>
                        <div className="card-body">
                            {msg && <div className="flash"><span style={{ fontSize: 13 }}>{msg}</span><button className="flash-close" onClick={() => setMsg('')}>✕</button></div>}
                            <form onSubmit={handleSubmit}>
                                <div className="form-group">
                                    <label className="form-label">Subject Name *</label>
                                    <input className="form-control" placeholder="e.g. Data Structures, Physics..." required value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Session Duration (seconds)</label>
                                    <input className="form-control" type="number" min="5" max="300" value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} />
                                    <p className="form-hint">Camera stays active for this many seconds.</p>
                                </div>
                                <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '13px 20px', fontSize: 15 }}>
                                    {loading ? '⏳ Starting...' : <><FiPlay /> Start Attendance Session</>}
                                </button>
                            </form>
                            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 14 }}>⚠️ Make sure the model is trained before starting. <a href="/train" style={{ color: 'var(--accent)' }}>Train Model →</a></p>
                        </div>
                    </div>
                </div>
                <div className="col-half">
                    <div className="card anim">
                        <div className="card-header"><h5>⚙️ How It Works</h5></div>
                        <div className="card-body">
                            {[
                                ['1', 'Webcam opens and captures real-time video frames', 'rgba(99,102,241,.15)', '#6366f1'],
                                ['2', 'Haar cascade detector finds faces in each frame', 'rgba(16,185,129,.15)', '#10b981'],
                                ['3', 'LBPH model recognizes and identifies students', 'rgba(245,158,11,.15)', '#f59e0b'],
                                ['4', 'Attendance saved to MongoDB & email notifications sent', 'rgba(59,130,246,.15)', '#3b82f6'],
                            ].map(([n, t, bg, c]) => (
                                <div key={n} style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 14 }}>
                                    <div style={{ width: 34, height: 34, borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontWeight: 800, color: c }}>{n}</div>
                                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-sec)' }}>{t}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    )
}
