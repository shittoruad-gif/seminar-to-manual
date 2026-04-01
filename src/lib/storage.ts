// IndexedDB-based storage for seminar library

const DB_NAME = 'seminar-manual-db'
const DB_VERSION = 2
const STORE_SEMINARS = 'seminars'
const STORE_PRACTICE = 'practice'
const STORE_REMINDERS = 'reminders'
const STORE_VOICE_MEMOS = 'voiceMemos'

export interface SeminarEntry {
  id: string
  title: string
  field: string
  transcript: string
  manual: string
  timestamps: TimestampEntry[]
  keyframes: KeyframeEntry[]
  tags: SeminarTags
  videoName: string
  videoSize: number
  shareId?: string
  createdAt: string
  updatedAt: string
}

export interface TimestampEntry {
  time: number
  label: string
  section: string
}

export interface KeyframeEntry {
  time: number
  imageDataUrl: string
  description: string
}

export interface SeminarTags {
  bodyParts: string[]
  symptoms: string[]
  techniques: string[]
  difficulty: string
}

export interface PracticeRecord {
  id: string
  seminarId: string
  technique: string
  confidence: number // 1-5
  notes: string
  date: string
}

export interface Reminder {
  id: string
  seminarId: string
  seminarTitle: string
  message: string
  dueDate: string
  completed: boolean
}

export interface VoiceMemo {
  id: string
  seminarId: string
  audioDataUrl: string
  note: string
  createdAt: string
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = (event) => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_SEMINARS)) {
        const store = db.createObjectStore(STORE_SEMINARS, { keyPath: 'id' })
        store.createIndex('field', 'field', { unique: false })
        store.createIndex('createdAt', 'createdAt', { unique: false })
      }
      if (!db.objectStoreNames.contains(STORE_PRACTICE)) {
        const store = db.createObjectStore(STORE_PRACTICE, { keyPath: 'id' })
        store.createIndex('seminarId', 'seminarId', { unique: false })
      }
      if (!db.objectStoreNames.contains(STORE_REMINDERS)) {
        const store = db.createObjectStore(STORE_REMINDERS, { keyPath: 'id' })
        store.createIndex('dueDate', 'dueDate', { unique: false })
      }
      if (!db.objectStoreNames.contains(STORE_VOICE_MEMOS)) {
        const store = db.createObjectStore(STORE_VOICE_MEMOS, { keyPath: 'id' })
        store.createIndex('seminarId', 'seminarId', { unique: false })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

// Seminars
export async function saveSeminar(entry: SeminarEntry): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SEMINARS, 'readwrite')
    tx.objectStore(STORE_SEMINARS).put(entry)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function getSeminar(id: string): Promise<SeminarEntry | undefined> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SEMINARS, 'readonly')
    const req = tx.objectStore(STORE_SEMINARS).get(id)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function getAllSeminars(): Promise<SeminarEntry[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SEMINARS, 'readonly')
    const req = tx.objectStore(STORE_SEMINARS).getAll()
    req.onsuccess = () => {
      const results = req.result as SeminarEntry[]
      results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      resolve(results)
    }
    req.onerror = () => reject(req.error)
  })
}

export async function deleteSeminar(id: string): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SEMINARS, 'readwrite')
    tx.objectStore(STORE_SEMINARS).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function searchSeminars(query: string): Promise<SeminarEntry[]> {
  const all = await getAllSeminars()
  const q = query.toLowerCase()
  return all.filter(s =>
    s.title.toLowerCase().includes(q) ||
    s.field.toLowerCase().includes(q) ||
    s.transcript.toLowerCase().includes(q) ||
    s.manual.toLowerCase().includes(q) ||
    s.tags?.bodyParts?.some(t => t.toLowerCase().includes(q)) ||
    s.tags?.symptoms?.some(t => t.toLowerCase().includes(q)) ||
    s.tags?.techniques?.some(t => t.toLowerCase().includes(q))
  )
}

// Practice records
export async function savePracticeRecord(record: PracticeRecord): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PRACTICE, 'readwrite')
    tx.objectStore(STORE_PRACTICE).put(record)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function getPracticeRecords(seminarId?: string): Promise<PracticeRecord[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PRACTICE, 'readonly')
    const req = tx.objectStore(STORE_PRACTICE).getAll()
    req.onsuccess = () => {
      let results = req.result as PracticeRecord[]
      if (seminarId) results = results.filter(r => r.seminarId === seminarId)
      results.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      resolve(results)
    }
    req.onerror = () => reject(req.error)
  })
}

// Reminders
export async function saveReminder(reminder: Reminder): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_REMINDERS, 'readwrite')
    tx.objectStore(STORE_REMINDERS).put(reminder)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function getReminders(): Promise<Reminder[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_REMINDERS, 'readonly')
    const req = tx.objectStore(STORE_REMINDERS).getAll()
    req.onsuccess = () => {
      const results = req.result as Reminder[]
      results.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
      resolve(results)
    }
    req.onerror = () => reject(req.error)
  })
}

export async function deleteReminder(id: string): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_REMINDERS, 'readwrite')
    tx.objectStore(STORE_REMINDERS).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

// Voice memos
export async function saveVoiceMemo(memo: VoiceMemo): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VOICE_MEMOS, 'readwrite')
    tx.objectStore(STORE_VOICE_MEMOS).put(memo)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function getVoiceMemos(seminarId: string): Promise<VoiceMemo[]> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VOICE_MEMOS, 'readonly')
    const req = tx.objectStore(STORE_VOICE_MEMOS).getAll()
    req.onsuccess = () => {
      const results = (req.result as VoiceMemo[]).filter(m => m.seminarId === seminarId)
      results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      resolve(results)
    }
    req.onerror = () => reject(req.error)
  })
}

export async function deleteVoiceMemo(id: string): Promise<void> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VOICE_MEMOS, 'readwrite')
    tx.objectStore(STORE_VOICE_MEMOS).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}
