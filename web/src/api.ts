export type EventStatus = 'BUSY' | 'SWAPPABLE' | 'SWAP_PENDING';

export interface User { id: string; name: string; email: string }
export interface EventItem { id: string; title: string; startTime: string; endTime: string; status: EventStatus; ownerId: string }
export interface SwapRequest { id: string; requesterId: string; responderId: string; mySlotId: string; theirSlotId: string; status: 'PENDING'|'ACCEPTED'|'REJECTED'; createdAt: string; updatedAt: string; mySlot: EventItem; theirSlot: EventItem }

const BASE = '';

function authHeaders(token?: string): HeadersInit {
  const h: Record<string, string> = {};
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

export async function signup(name: string, email: string, password: string) {
  const res = await fetch(`${BASE}/api/auth/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, password }) });
  if (!res.ok) throw new Error('Signup failed');
  return res.json() as Promise<{ token: string; user: User }>;
}

export async function login(email: string, password: string) {
  const res = await fetch(`${BASE}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  if (!res.ok) throw new Error('Login failed');
  return res.json() as Promise<{ token: string; user: User }>;
}

export async function getMyEvents(token: string) {
  const res = await fetch(`${BASE}/api/events`, { headers: { ...authHeaders(token) } });
  if (!res.ok) throw new Error('Fetch events failed');
  return res.json() as Promise<EventItem[]>;
}

export async function createEvent(token: string, data: { title: string; startTime: string; endTime: string; status?: EventStatus }) {
  const res = await fetch(`${BASE}/api/events`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders(token) }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error('Create event failed');
  return res.json() as Promise<EventItem>;
}

export async function updateEvent(token: string, id: string, data: Partial<{ title: string; startTime: string; endTime: string; status: EventStatus }>) {
  const res = await fetch(`${BASE}/api/events/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', ...authHeaders(token) }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error('Update event failed');
  return res.json() as Promise<EventItem>;
}

export async function deleteEvent(token: string, id: string) {
  const res = await fetch(`${BASE}/api/events/${id}`, { method: 'DELETE', headers: { ...authHeaders(token) } });
  if (!res.ok) throw new Error('Delete event failed');
}

export async function getSwappableSlots(token: string) {
  const res = await fetch(`${BASE}/api/swappable-slots`, { headers: { ...authHeaders(token) } });
  if (!res.ok) throw new Error('Fetch swappable failed');
  return res.json() as Promise<EventItem[]>;
}

export async function requestSwap(token: string, mySlotId: string, theirSlotId: string) {
  const res = await fetch(`${BASE}/api/swap-request`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders(token) }, body: JSON.stringify({ mySlotId, theirSlotId }) });
  if (!res.ok) throw new Error('Request swap failed');
  return res.json();
}

export async function getIncoming(token: string) {
  const res = await fetch(`${BASE}/api/requests/incoming`, { headers: { ...authHeaders(token) } });
  if (!res.ok) throw new Error('Fetch incoming failed');
  return res.json() as Promise<SwapRequest[]>;
}
export async function getOutgoing(token: string) {
  const res = await fetch(`${BASE}/api/requests/outgoing`, { headers: { ...authHeaders(token) } });
  if (!res.ok) throw new Error('Fetch outgoing failed');
  return res.json() as Promise<SwapRequest[]>;
}

export async function respondSwap(token: string, id: string, accept: boolean) {
  const res = await fetch(`${BASE}/api/swap-response/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders(token) }, body: JSON.stringify({ accept }) });
  if (!res.ok) throw new Error('Respond swap failed');
  return res.json();
}
