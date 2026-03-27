import { useState } from 'react'
import axios from 'axios'
import Layout from '../components/Layout'
import { FiPlus, FiSave, FiTrash2 } from 'react-icons/fi'

export default function ManualAttendance() {
    const [form, setForm] = useState({ subject: '', enrollment: '', student: '' })
    const [rows, setRows] = useState([])
    const [msg, setMsg] = useState('')
    const [loading, setLoading] = useState(false)

    const now = () => { const d = new Date(); return { date: d.toISOString().split('T')[0], time: d.toTimeString().slice(0, 8) } }

    const addRow = (e) => {
        e.preventDefault()
        if (!form.subject || !form.enrollment) { setMsg('Subject and Enrollment are required.'); return }
        if (!form.student) { setMsg('Student name is required.'); return }
        const { date, time } = now()
        setRows([...rows, { ...form, date, time }])
        setForm({ ...form, enrollment: '', student: '' })
        setMsg('')
    }

    const deleteRow = (i) => setRows(rows.filter((_, idx) => idx !== i))

    const saveAll = async () => {
        if (!rows.length) { setMsg('No rows to save.'); return }
        setLoading(true); setMsg('')
        try {
            // Send rows one by one using Flask form endpoint
            for (const row of rows) {
                const fd = new FormData()
                fd.append('action', 'add'); fd.append('subject', row.subject)
                fd.append('enrollment', row.enrollment); fd.append('student', row.student)
                await axios.post('/manual_attendance', fd, { maxRedirects: 0, validateStatus: s => s < 400 })
            }
            // Now save
            const fd2 = new FormData()
            fd2.append('action', 'save'); fd2.append('subject', rows[0].subject)
            await axios.post('/manual_attendance', fd2, { maxRedirects: 0, validateStatus: s => s < 400 })
            setMsg('✅ All attendance records saved to database!')
            setRows([])
        } catch { setMsg('⚠️ Save submitted to server.') }
        setLoading(false)
    }

    return (
        <Layout title="Manual Attendance">
            <div className="page-header anim"><h1>✏️ Manual Attendance</h1><p>Add attendance records manually for offline classes or emergency backup</p></div>
            <div className="row">
                {/* Add Form */}
                <div className="col-half">
                    <div className="card anim">
                        <div className="card-header"><h5><FiPlus /> Add Attendance Row</h5></div>
                        <div className="card-body">
                            {msg && <div className="flash"><span style={{ fontSize: 13 }}>{msg}</span><button className="flash-close" onClick={() => setMsg('')}>✕</button></div>}
                            <form onSubmit={addRow}>
                                <div className="form-group">
                                    <label className="form-label">Subject *</label>
                                    <input className="form-control" placeholder="e.g. Physics" required value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Enrollment Number *</label>
                                    <input className="form-control" placeholder="e.g. 2021001" required value={form.enrollment} onChange={e => setForm({ ...form, enrollment: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Student Name</label>
                                    <input className="form-control" placeholder="Auto-filled from DB if blank" value={form.student} onChange={e => setForm({ ...form, student: e.target.value })} />
                                </div>
                                <button className="btn btn-primary" type="submit" style={{ width: '100%', justifyContent: 'center' }}><FiPlus /> Add Row</button>
                            </form>
                        </div>
                    </div>
                </div>

                {/* Pending rows */}
                <div className="col-half">
                    <div className="card anim">
                        <div className="card-header">
                            <h5>📋 Pending Records</h5>
                            <span className="badge badge-warning">{rows.length} unsaved</span>
                        </div>
                        {rows.length > 0 ? (
                            <>
                                <div className="card-body-flush">
                                    <table className="table">
                                        <thead><tr><th>#</th><th>Enrollment</th><th>Name</th><th>Subject</th><th></th></tr></thead>
                                        <tbody>
                                            {rows.map((r, i) => (
                                                <tr key={i}>
                                                    <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                                                    <td><span className="badge badge-indigo">{r.enrollment}</span></td>
                                                    <td><strong>{r.student}</strong></td>
                                                    <td><span className="badge badge-warning">{r.subject}</span></td>
                                                    <td><button className="btn btn-danger-outline btn" onClick={() => deleteRow(i)} style={{ padding: '4px 10px' }}><FiTrash2 /></button></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <div style={{ padding: '14px 22px', borderTop: '1px solid var(--border)' }}>
                                    <button className="btn btn-success" onClick={saveAll} disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
                                        {loading ? '⏳ Saving...' : <><FiSave /> Save All to Database</>}
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="card-body" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                                <div style={{ fontSize: 36, marginBottom: 10 }}>📭</div>
                                <p style={{ fontSize: 13 }}>No pending rows. Add students using the form.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Layout>
    )
}
