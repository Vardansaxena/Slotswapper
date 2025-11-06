import React, { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth'
import * as api from '../api'

export default function Dashboard() {
  const { token } = useAuth()
  const [events, setEvents] = useState<api.EventItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')

  async function load() {
    try {
      setLoading(true)
      const data = await api.getMyEvents(token!)
      setEvents(data)
    } catch (e) {
      setError('Failed to load events')
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    try {
      await api.createEvent(token!, { title, startTime: new Date(start).toISOString(), endTime: new Date(end).toISOString() })
      setTitle(''); setStart(''); setEnd('')
      load()
    } catch { setError('Create failed') }
  }

  async function toggleStatus(ev: api.EventItem) {
    const newStatus: api.EventStatus = ev.status === 'SWAPPABLE' ? 'BUSY' : 'SWAPPABLE'
    try {
      await api.updateEvent(token!, ev.id, { status: newStatus })
      load()
    } catch { setError('Update failed') }
  }

  async function remove(id: string) {
    try { await api.deleteEvent(token!, id); load() } catch { setError('Delete failed') }
  }

  const sorted = useMemo(() => events.slice().sort((a,b)=>a.startTime.localeCompare(b.startTime)), [events])

  return (
    <div>
      <h2>My Events</h2>
      <form onSubmit={create} style={{ display: 'grid', gap: 8, maxWidth: 520 }}>
        <label>Title<input value={title} onChange={e=>setTitle(e.target.value)} required/></label>
        <label>Start<input value={start} onChange={e=>setStart(e.target.value)} type="datetime-local" required/></label>
        <label>End<input value={end} onChange={e=>setEnd(e.target.value)} type="datetime-local" required/></label>
        <button type="submit">Create</button>
      </form>
      {error && <div style={{ color:'crimson', marginTop: 8 }}>{error}</div>}
      {loading ? <p>Loading...</p> : (
        <ul style={{ padding: 0, listStyle: 'none', display: 'grid', gap: 8, marginTop: 16 }}>
          {sorted.map(ev => (
            <li key={ev.id} style={{ border: '1px solid #ddd', padding: 10, borderRadius: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{ev.title}</div>
                <div style={{ fontSize: 12, opacity: .8 }}>{new Date(ev.startTime).toLocaleString()} → {new Date(ev.endTime).toLocaleString()}</div>
                <div><b>Status:</b> {ev.status}</div>
              </div>
              <button onClick={()=>toggleStatus(ev)}>{ev.status==='SWAPPABLE'?'Set BUSY':'Make Swappable'}</button>
              <button onClick={()=>remove(ev.id)}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
