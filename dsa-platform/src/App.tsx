import { Routes, Route } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Navbar } from './components/Navbar'
import { ProtectedRoute } from './components/ProtectedRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import Pricing from './pages/Pricing'
import Dashboard from './pages/Dashboard'
import Course from './pages/Course'
import LiveClasses from './pages/LiveClasses'
import Practice from './pages/Practice'
import Quizzes from './pages/Quizzes'
import Notes from './pages/Notes'
import AdminDashboard from './pages/admin/AdminDashboard'

export default function App() {
  const [dark, setDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  return (
    <div className="min-h-screen bg-paper text-ink dark:bg-ink dark:text-paper">
      <Navbar dark={dark} toggleDark={() => setDark((d) => !d)} />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/course" element={<Course />} />
        <Route path="/live-classes" element={<LiveClasses />} />
        <Route path="/practice" element={<Practice />} />
        <Route path="/quizzes" element={<Quizzes />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminDashboard /></ProtectedRoute>} />
      </Routes>
    </div>
  )
}
