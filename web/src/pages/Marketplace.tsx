import React, { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth'
import * as api from '../api'

export default function Marketplace() {
  const { token } = useAuth()
  const [others, setOthers] = useState<api.EventItem[]>([])
  const [mine, setMine] = useState<api.EventItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedMine, setSelectedMine] = useState<string>('')

  async function load() {
    try {
      setLoading(true)
      const [o, m] = await Promise.all([
        api.getSwappableSlots(token!),
        api.getMyEvents(token!)
      ])
      setOthers(o)
      setMine(m)
    } catch {
      setError('Failed to load marketplace')
    } finally { setLoading(false) }
  }
  useEffect(()=>{ load() }, [])

  const mySwappable = useMemo(()=> mine.filter(e=>e.status==='SWAPPABLE'), [mine])

  async function request(theirSlotId: string) {
    if (!selectedMine) { setError('Select one of your swappable slots to offer'); return }
    try {
      await api.requestSwap(token!, selectedMine, theirSlotId)
      setError(null)
      alert('Swap requested! Check Requests page for status.')
      load()
    } catch { setError('Request failed') }
  }

  return (
    <div>
      <h2>Marketplace</h2>
      <div style={{ marginBottom: 12 }}>
        <label>
          Offer my slot:
          <select value={selectedMine} onChange={e=>setSelectedMine(e.target.value)} style={{ marginLeft: 8 }}>
            <option value="">-- choose --</option>
            {mySwappable.map(ev=> (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({new Date(ev.startTime).toLocaleString()} - {new Date(ev.endTime).toLocaleString()})
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && <div style={{ color: 'crimson' }}>{error}</div>}
      {loading ? <p>Loading...</p> : (
        <ul style={{ padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
          {others.map(ev => (
            <li key={ev.id} style={{ border: '1px solid #ddd', padding: 10, borderRadius: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{ev.title}</div>
                <div style={{ fontSize: 12, opacity: .8 }}>{new Date(ev.startTime).toLocaleString()} → {new Date(ev.endTime).toLocaleString()}</div>
                <div><b>Owner:</b> {ev.ownerId.substring(0, 6)}...</div>
              </div>
              <button onClick={()=>request(ev.id)}>Request Swap</button>
            </li>
          ))}
          {others.length===0 && <li>No swappable slots from others right now.</li>}
        </ul>
      )}
    </div>
  )
}
