import React from 'react'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Dashboard from './pages/Dashboard'
import Marketplace from './pages/Marketplace'
import Requests from './pages/Requests'

function Protected({ children }: { children: React.ReactNode }) {
  const { token } = useAuth()
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  const { user, logout, token } = useAuth()
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: 16 }}>
      <header style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16 }}>
        <h1 style={{ marginRight: 'auto' }}>SlotSwapper</h1>
        <nav style={{ display: 'flex', gap: 10 }}>
          {token && <Link to="/">Dashboard</Link>}
          {token && <Link to="/marketplace">Marketplace</Link>}
          {token && <Link to="/requests">Requests</Link>}
          {!token && <Link to="/login">Login</Link>}
          {!token && <Link to="/signup">Sign Up</Link>}
        </nav>
        {user && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span>{user.name}</span>
            <button onClick={logout}>Logout</button>
          </div>
        )}
      </header>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/" element={<Protected><Dashboard /></Protected>} />
        <Route path="/marketplace" element={<Protected><Marketplace /></Protected>} />
        <Route path="/requests" element={<Protected><Requests /></Protected>} />
      </Routes>
    </div>
  )
}
