import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Analytics from './pages/Analytics'
import Register from './pages/Register'
import Train from './pages/Train'
import AutoAttendance from './pages/AutoAttendance'
import ManualAttendance from './pages/ManualAttendance'
import QrAttendance from './pages/QrAttendance'
import StudentPortal from './pages/StudentPortal'
import AdminPage from './pages/AdminPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/register" element={<Register />} />
        <Route path="/train" element={<Train />} />
        <Route path="/auto-attendance" element={<AutoAttendance />} />
        <Route path="/manual-attendance" element={<ManualAttendance />} />
        <Route path="/qr-attendance" element={<QrAttendance />} />
        <Route path="/student-portal" element={<StudentPortal />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </BrowserRouter>
  )
}
