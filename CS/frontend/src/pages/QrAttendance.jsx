import { useState } from 'react'
import axios from 'axios'
import Layout from '../components/Layout'
import { FiGrid, FiCheckCircle, FiInfo } from 'react-icons/fi'

export default function QrAttendance() {
    const [genSubject, setGenSubject] = useState('')
    const [markForm, setMarkForm] = useState({ enrollment: '', subject: '', token: '' })
    const [qrSvg, setQrSvg] = useState('')
    const [token, setToken] = useState('')
    const [genLoading, setGenLoading] = useState(false)
    const [markMsg, setMarkMsg] = useState('')
    const [markLoading, setMarkLoading] = useState(false)

    const handleGenerate = async (e) => {
        e.preventDefault()
        setGenLoading(true); setQrSvg(''); setToken('')
        try {
            const fd = new FormData()
            fd.append('action', 'generate'); fd.append('subject', genSubject)
            const r = await axios.post('/qr_attendance', fd, { maxRedirects: 0, validateStatus: s => s < 400 })
            // Extract SVG from HTML response
            const parser = new DOMParser()
            const doc = parser.parseFromString(r.data, 'text/html')
            const svgEl = doc.querySelector('.qr-display svg')
            const tokenEl = doc.querySelector('.qr-token')
            if (svgEl) setQrSvg(svgEl.outerHTML)
            if (tokenEl) setToken(tokenEl.textContent.trim())
        } catch { setToken('Could not generate QR. Make sure Flask is running.') }
        setGenLoading(false)
    }

    const handleMark = async (e) => {
        e.preventDefault()
        setMarkLoading(true); setMarkMsg('')
        try {
            const fd = new FormData()
            fd.append('action', 'mark')
            Object.entries(markForm).forEach(([k, v]) => fd.append(k, v))
            const r = await axios.post('/qr_attendance', fd, { maxRedirects: 0, validateStatus: s => s < 400 })
            const doc = new DOMParser().parseFromString(r.data, 'text/html')
            const flash = doc.querySelector('.flash-msg, .flash')
            setMarkMsg(flash ? flash.textContent.trim() : '✅ Request submitted to server.')
        } catch { setMarkMsg('⚠️ Request submitted.') }
        setMarkLoading(false)
    }

    return (
        <Layout title="QR Code Attendance">
            <div className="page-header anim"><h1>📱 QR Code Attendance</h1><p>Faculty generates a session QR — students enter their enrollment + token to mark attendance</p></div>
            <div className="row">
                {/* FACULTY: Generate QR */}
                <div className="col-half">
                    <div className="card anim">
                        <div className="card-header"><h5><FiGrid /> Faculty — Generate Session QR</h5><span className="badge badge-indigo">For Faculty</span></div>
                        <div className="card-body">
                            <p style={{ color: 'var(--text-sec)', fontSize: 13, marginBottom: 18 }}>Enter the subject name to generate a unique QR code valid for today's session.</p>
                            <form onSubmit={handleGenerate}>
                                <div className="form-group">
                                    <label className="form-label">Subject Name</label>
                                    <input className="form-control" placeholder="e.g. Data Structures, Maths..." required value={genSubject} onChange={e => setGenSubject(e.target.value)} />
                                </div>
                                <button className="btn btn-primary" type="submit" disabled={genLoading} style={{ width: '100%', justifyContent: 'center' }}>
                                    {genLoading ? '⏳ Generating...' : '🔲 Generate QR Code'}
                                </button>
                            </form>
                            {(qrSvg || token) && (
                                <>
                                    <div className="divider" />
                                    <div className="qr-display">
                                        {qrSvg && <div dangerouslySetInnerHTML={{ __html: qrSvg }} />}
                                        <div className="qr-token">{token}</div>
                                        <p style={{ marginTop: 8, fontSize: 11, color: '#64748b' }}>Share this token with students</p>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* STUDENT: Mark Attendance */}
                <div className="col-half">
                    <div className="card anim">
                        <div className="card-header"><h5><FiCheckCircle /> Student — Mark Attendance</h5><span className="badge badge-success">For Students</span></div>
                        <div className="card-body">
                            <p style={{ color: 'var(--text-sec)', fontSize: 13, marginBottom: 18 }}>Get the session token from your faculty's QR, then fill in your details below.</p>
                            {markMsg && <div className="flash"><span style={{ fontSize: 13 }}>{markMsg}</span><button className="flash-close" onClick={() => setMarkMsg('')}>✕</button></div>}
                            <form onSubmit={handleMark}>
                                <div className="form-group">
                                    <label className="form-label">Enrollment Number</label>
                                    <input className="form-control" placeholder="e.g. 2021001" required value={markForm.enrollment} onChange={e => setMarkForm({ ...markForm, enrollment: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Subject Name</label>
                                    <input className="form-control" placeholder="e.g. Data Structures" required value={markForm.subject} onChange={e => setMarkForm({ ...markForm, subject: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Session Token (from QR)</label>
                                    <input className="form-control" placeholder="12-character code" maxLength={12} required style={{ letterSpacing: 3, fontFamily: 'monospace', fontSize: 16 }} value={markForm.token} onChange={e => setMarkForm({ ...markForm, token: e.target.value.toUpperCase() })} />
                                </div>
                                <button className="btn btn-success" type="submit" disabled={markLoading} style={{ width: '100%', justifyContent: 'center' }}>
                                    {markLoading ? '⏳ Marking...' : '✅ Mark My Attendance'}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>

            {/* How it works */}
            <div className="card anim" style={{ marginTop: 20 }}>
                <div className="card-header"><h5><FiInfo /> How QR Attendance Works</h5></div>
                <div className="card-body">
                    <div className="row">
                        {[
                            ['1️⃣', 'Faculty Generates', 'Faculty enters subject → system creates unique daily QR + 12-digit token'],
                            ['2️⃣', 'Students Enter Token', 'Students enter enrollment + subject + token to mark attendance'],
                            ['3️⃣', 'Recorded Instantly', 'Attendance validated, saved to MongoDB, visible in analytics immediately'],
                        ].map(([n, t, d]) => (
                            <div key={n} style={{ flex: '1 1 180px', textAlign: 'center', padding: '0 12px' }}>
                                <div style={{ fontSize: 32, marginBottom: 8 }}>{n}</div>
                                <h6 style={{ fontWeight: 700, marginBottom: 6 }}>{t}</h6>
                                <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{d}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </Layout>
    )
}
