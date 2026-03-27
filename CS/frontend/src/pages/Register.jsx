import { useState } from 'react'
import axios from 'axios'
import Layout from '../components/Layout'
import { FiCamera } from 'react-icons/fi'

export default function Register() {
    const [form, setForm] = useState({ enrollment: '', name: '', email: '', samples: '70' })
    const [msg, setMsg] = useState('')
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true); setMsg('')
        try {
            const fd = new FormData()
            Object.entries(form).forEach(([k, v]) => fd.append(k, v))
            const r = await axios.post('/register', fd, { maxRedirects: 0, validateStatus: s => s < 400 })
            setMsg('✅ Registration started! Camera is opening on the server. Check status in a moment.')
        } catch (err) {
            setMsg('⚠️ Registration submitted. Camera should open on the server now.')
        }
        setLoading(false)
    }

    return (
        <Layout title="Register Student">
            <div className="page-header anim"><h1>👤 Register Student</h1><p>Capture face samples and add a student to the recognition system</p></div>
            <div className="row">
                <div className="col-half">
                    <div className="card anim">
                        <div className="card-header"><h5><FiCamera /> Registration Form</h5></div>
                        <div className="card-body">
                            {msg && <div className="flash"><span style={{ fontSize: 13 }}>{msg}</span><button className="flash-close" onClick={() => setMsg('')}>✕</button></div>}
                            <form onSubmit={handleSubmit}>
                                <div className="form-group">
                                    <label className="form-label">Enrollment Number *</label>
                                    <input className="form-control" placeholder="e.g. 2021001" required pattern="[0-9]+" value={form.enrollment} onChange={e => setForm({ ...form, enrollment: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Full Name *</label>
                                    <input className="form-control" placeholder="e.g. Ravi Kumar" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Email <span style={{ color: 'var(--text-muted)' }}>(optional)</span></label>
                                    <input className="form-control" type="email" placeholder="student@college.edu" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Training Samples</label>
                                    <input className="form-control" type="number" min="20" max="200" value={form.samples} onChange={e => setForm({ ...form, samples: e.target.value })} />
                                    <p className="form-hint">Higher = better accuracy. Recommended: 70</p>
                                </div>
                                <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
                                    {loading ? '⏳ Starting...' : '📷 Start Registration (Camera Opens)'}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
                <div className="col-half">
                    <div className="card anim">
                        <div className="card-header"><h5>💡 Tips for Best Results</h5></div>
                        <div className="card-body">
                            <ul style={{ color: 'var(--text-sec)', fontSize: 13, lineHeight: 2.2, paddingLeft: 18 }}>
                                <li>Ensure good, even lighting on the face</li>
                                <li>Face the camera directly at eye level</li>
                                <li>Slowly turn left and right during capture</li>
                                <li>Remove glasses or hats if possible</li>
                                <li>70+ samples recommended for high accuracy</li>
                            </ul>
                            <div className="divider" />
                            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>After registration, go to <a href="/train" style={{ color: 'var(--accent)' }}>Train Model</a> to activate the new student for attendance.</p>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    )
}
