import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, PointElement, LineElement, Tooltip, Legend, Filler } from 'chart.js'
import Layout from '../components/Layout'
import { FiAlertTriangle, FiDownload } from 'react-icons/fi'

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, PointElement, LineElement, Tooltip, Legend, Filler)

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#a78bfa', '#f472b6', '#34d399']
const MUTED = 'rgba(148,163,184,0.2)'

const chartOptions = (type) => ({
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: type === 'doughnut', position: 'bottom', labels: { boxWidth: 12, padding: 10, color: '#94a3b8' } }, tooltip: { mode: 'index' } },
    scales: type === 'doughnut' ? {} : {
        x: { grid: { color: MUTED }, ticks: { color: '#94a3b8' } },
        y: { beginAtZero: true, grid: { color: MUTED }, ticks: { color: '#94a3b8', precision: 0 } }
    }
})

function StatCard({ value, label, cls }) {
    return (
        <div className={`stat-card ${cls} anim`}>
            <div>
                <div className="stat-label">{label}</div>
                <div className="stat-value">{value}</div>
            </div>
        </div>
    )
}

export default function Analytics() {
    const [data, setData] = useState(null)
    const [error, setError] = useState('')
    const [search, setSearch] = useState('')

    useEffect(() => {
        axios.get('/api/stats').then(r => setData(r.data)).catch(() => setError('Could not load analytics. Make sure Flask is running.'))
    }, [])

    if (error) return <Layout title="Analytics"><p style={{ color: 'var(--danger)', marginTop: 40, textAlign: 'center' }}>{error}</p></Layout>
    if (!data) return <Layout title="Analytics"><p style={{ color: 'var(--text-muted)', marginTop: 40, textAlign: 'center' }}>Loading analytics...</p></Layout>

    const barData = {
        labels: data.subjects,
        datasets: [{ label: 'Attendance', data: data.subject_counts, backgroundColor: COLORS.map(c => c + 'cc'), borderColor: COLORS, borderWidth: 1.5, borderRadius: 8 }]
    }
    const donutData = {
        labels: data.subjects,
        datasets: [{ data: data.subject_counts, backgroundColor: COLORS.slice(0, data.subjects.length), borderWidth: 2, borderColor: 'rgba(0,0,0,.3)' }]
    }
    const lineData = {
        labels: data.trend_labels,
        datasets: [{ label: 'Attendance', data: data.trend_data, borderColor: '#6366f1', backgroundColor: 'rgba(99,102,241,.12)', fill: true, tension: .42, pointBackgroundColor: '#6366f1', borderWidth: 2.5 }]
    }

    return (
        <Layout title="Analytics & Reports">
            <div className="page-header anim"><h1>📊 Analytics & Reports</h1><p>Attendance trends, student performance, and at-risk identification</p></div>

            {/* KPI Cards */}
            <div className="row" style={{ marginBottom: 20 }}>
                <div className="col-third"><StatCard value={data.total_students} label="Total Students" cls="stat-indigo" /></div>
                <div className="col-third"><StatCard value={data.total_records} label="Total Attendance" cls="stat-emerald" /></div>
                <div className="col-third"><StatCard value={data.subjects?.length ?? 0} label="Subjects" cls="stat-amber" /></div>
            </div>

            {/* Charts Row */}
            <div className="row" style={{ marginBottom: 20 }}>
                {/* Trend Line */}
                <div style={{ flex: '2 1 400px' }}>
                    <div className="card anim">
                        <div className="card-header"><h5>📈 Monthly Trend</h5><span className="badge badge-indigo">Last 6 Months</span></div>
                        <div className="card-body"><div className="chart-wrapper"><Line data={lineData} options={chartOptions('line')} /></div></div>
                    </div>
                </div>
                {/* Donut */}
                {data.subjects?.length > 0 && (
                    <div style={{ flex: '1 1 220px' }}>
                        <div className="card anim">
                            <div className="card-header"><h5>🥧 By Subject</h5></div>
                            <div className="card-body"><div className="chart-wrapper"><Doughnut data={donutData} options={chartOptions('doughnut')} /></div></div>
                        </div>
                    </div>
                )}
            </div>

            {/* Bar chart */}
            {data.subjects?.length > 0 && (
                <div className="card anim" style={{ marginBottom: 20 }}>
                    <div className="card-header">
                        <h5>📊 Attendance per Subject</h5>
                        <a href="/export_attendance" className="btn btn-outline"><FiDownload /> Export CSV</a>
                    </div>
                    <div className="card-body"><div className="chart-wrapper" style={{ height: 200 }}><Bar data={barData} options={chartOptions('bar')} /></div></div>
                </div>
            )}

            {data.subjects?.length === 0 && (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: 52, marginBottom: 12 }}>📊</div>
                    <h3>No Data Yet</h3>
                    <p>Mark some attendance using Face Recognition or QR Attendance to see analytics here.</p>
                </div>
            )}
        </Layout>
    )
}
