import React, { useEffect, useState } from 'react'
import { useAuth } from '../auth'
import * as api from '../api'

export default function Requests() {
  const { token } = useAuth()
  const [incoming, setIncoming] = useState<api.SwapRequest[]>([])
  const [outgoing, setOutgoing] = useState<api.SwapRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    try {
      setLoading(true)
      const [inc, out] = await Promise.all([
        api.getIncoming(token!),
        api.getOutgoing(token!)
      ])
      setIncoming(inc)
      setOutgoing(out)
    } catch {
      setError('Failed to load requests')
    } finally { setLoading(false) }
  }

  useEffect(()=>{ load() }, [])

  async function respond(id: string, accept: boolean) {
    try {
      await api.respondSwap(token!, id, accept)
      load()
    } catch {
      setError('Response failed')
    }
  }

  return (
    <div>
      <h2>Requests</h2>
      {error && <div style={{ color: 'crimson' }}>{error}</div>}
      {loading ? <p>Loading...</p> : (
        <div style={{ display:'grid', gap: 16, gridTemplateColumns: '1fr 1fr' }}>
          <section>
            <h3>Incoming</h3>
            <ul style={{ listStyle:'none', padding:0, display:'grid', gap:8 }}>
              {incoming.map(r => (
                <li key={r.id} style={{ border:'1px solid #ddd', borderRadius:8, padding:10, display:'grid', gap:6 }}>
                  <div><b>Status:</b> {r.status}</div>
                  <div><b>Their offer:</b> {r.mySlot.title} ({new Date(r.mySlot.startTime).toLocaleString()})</div>
                  <div><b>Requested from you:</b> {r.theirSlot.title} ({new Date(r.theirSlot.startTime).toLocaleString()})</div>
                  {r.status === 'PENDING' && (
                    <div style={{ display:'flex', gap:8 }}>
                      <button onClick={()=>respond(r.id, true)}>Accept</button>
                      <button onClick={()=>respond(r.id, false)}>Reject</button>
                    </div>
                  )}
                </li>
              ))}
              {incoming.length===0 && <li>No incoming requests.</li>}
            </ul>
          </section>
          <section>
            <h3>Outgoing</h3>
            <ul style={{ listStyle:'none', padding:0, display:'grid', gap:8 }}>
              {outgoing.map(r => (
                <li key={r.id} style={{ border:'1px solid #ddd', borderRadius:8, padding:10, display:'grid', gap:6 }}>
                  <div><b>Status:</b> {r.status}</div>
                  <div><b>My offer:</b> {r.mySlot.title} ({new Date(r.mySlot.startTime).toLocaleString()})</div>
                  <div><b>Their slot:</b> {r.theirSlot.title} ({new Date(r.theirSlot.startTime).toLocaleString()})</div>
                </li>
              ))}
              {outgoing.length===0 && <li>No outgoing requests.</li>}
            </ul>
          </section>
        </div>
      )}
    </div>
  )
}
