import { useState } from 'react'
import axios from 'axios'
import Layout from '../components/Layout'
import { FiCpu, FiPlay } from 'react-icons/fi'

export default function Train() {
    const [msg, setMsg] = useState('')
    const [loading, setLoading] = useState(false)

    const handleTrain = async () => {
        setLoading(true); setMsg('')
        try {
            const fd = new FormData()
            await axios.post('/train', fd, { maxRedirects: 0, validateStatus: s => s < 400 })
            setMsg('✅ Model training started! Check the Flask server console for progress.')
        } catch { setMsg('⚠️ Training request sent to server.') }
        setLoading(false)
    }

    return (
        <Layout title="Train AI Model">
            <div className="page-header anim"><h1>🤖 Train AI Model</h1><p>Build the LBPH face recognition model from registered face samples</p></div>
            <div className="row">
                <div className="col-half">
                    <div className="card anim" style={{ textAlign: 'center', padding: 32 }}>
                        <div className="feature-icon" style={{ background: 'rgba(99,102,241,.15)', margin: '0 auto 18px' }}>
                            <span style={{ color: 'var(--accent)', fontSize: 28 }}><FiCpu /></span>
                        </div>
                        <h5 style={{ fontWeight: 800, marginBottom: 8 }}>LBPH Face Recognition</h5>
                        <p style={{ color: 'var(--text-sec)', fontSize: 13, marginBottom: 24, maxWidth: 280, margin: '0 auto 24px' }}>
                            Local Binary Pattern Histogram analyzes texture patterns to create a robust facial signature for each student.
                        </p>
                        {msg && <div className="flash" style={{ textAlign: 'left', marginBottom: 16 }}><span style={{ fontSize: 13 }}>{msg}</span><button className="flash-close" onClick={() => setMsg('')}>✕</button></div>}
                        <button className="btn btn-primary" onClick={handleTrain} disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '14px 20px', fontSize: 15 }}>
                            {loading ? '⏳ Training...' : <><FiPlay /> Start Training</>}
                        </button>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 14 }}>Training may take 10–60 seconds depending on number of students.</p>
                    </div>
                </div>
                <div className="col-half">
                    <div className="card anim">
                        <div className="card-header"><h5>📋 When to Retrain</h5></div>
                        <div className="card-body">
                            {['After registering new students', 'After removing a student', 'When recognition accuracy drops', 'After adding more training images'].map(tip => (
                                <div key={tip} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 14 }}>
                                    <div style={{ width: 26, height: 26, borderRadius: 8, background: 'rgba(16,185,129,.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 13 }}>✅</div>
                                    <p style={{ margin: 0, fontSize: 13, color: 'var(--text-sec)' }}>{tip}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    )
}
