import { prisma } from './prisma'
import type { SeminarEntry, PracticeRecord, Reminder, VoiceMemo } from './storage'

// Convert Prisma Seminar to SeminarEntry (client format)
function toSeminarEntry(s: any): SeminarEntry {
  return {
    id: s.id,
    title: s.title,
    field: s.field,
    transcript: s.transcript,
    manual: s.manual,
    timestamps: (s.timestamps as any) || [],
    keyframes: (s.keyframes as any) || [],
    tags: (s.tags as any) || { bodyParts: [], symptoms: [], techniques: [], difficulty: '' },
    videoName: s.videoName,
    videoSize: s.videoSize,
    shareId: s.shareId || undefined,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  }
}

// Seminars
export async function saveSeminarToDb(entry: SeminarEntry, userId: string): Promise<void> {
  await prisma.seminar.upsert({
    where: { id: entry.id },
    update: {
      title: entry.title,
      field: entry.field,
      transcript: entry.transcript,
      manual: entry.manual,
      timestamps: entry.timestamps as any,
      keyframes: entry.keyframes as any,
      tags: entry.tags as any,
      videoName: entry.videoName,
      videoSize: entry.videoSize,
      shareId: entry.shareId || null,
      updatedAt: new Date(),
    },
    create: {
      id: entry.id,
      userId,
      title: entry.title,
      field: entry.field,
      transcript: entry.transcript,
      manual: entry.manual,
      timestamps: entry.timestamps as any,
      keyframes: entry.keyframes as any,
      tags: entry.tags as any,
      videoName: entry.videoName,
      videoSize: entry.videoSize,
      shareId: entry.shareId || null,
      createdAt: new Date(entry.createdAt),
      updatedAt: new Date(entry.updatedAt),
    },
  })
}

export async function getSeminarFromDb(id: string, userId?: string): Promise<SeminarEntry | null> {
  const where: any = { id }
  if (userId) where.userId = userId
  const s = await prisma.seminar.findFirst({ where })
  return s ? toSeminarEntry(s) : null
}

export async function getAllSeminarsFromDb(userId: string): Promise<SeminarEntry[]> {
  const seminars = await prisma.seminar.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  })
  return seminars.map(toSeminarEntry)
}

export async function deleteSeminarFromDb(id: string, userId: string): Promise<void> {
  await prisma.seminar.deleteMany({ where: { id, userId } })
}

export async function searchSeminarsInDb(query: string, userId: string): Promise<SeminarEntry[]> {
  const seminars = await prisma.seminar.findMany({
    where: {
      userId,
      OR: [
        { title: { contains: query } },
        { field: { contains: query } },
        { transcript: { contains: query } },
        { manual: { contains: query } },
      ],
    },
    orderBy: { createdAt: 'desc' },
  })
  return seminars.map(toSeminarEntry)
}

// Admin: get all seminars
export async function getAllSeminarsAdmin(): Promise<(SeminarEntry & { userId: string; userEmail?: string })[]> {
  const seminars = await prisma.seminar.findMany({
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { email: true } } },
  })
  return seminars.map(s => ({
    ...toSeminarEntry(s),
    userId: s.userId,
    userEmail: s.user.email,
  }))
}

// Practice Records
export async function savePracticeRecordToDb(record: PracticeRecord, userId: string): Promise<void> {
  await prisma.practiceRecord.upsert({
    where: { id: record.id },
    update: {
      technique: record.technique,
      confidence: record.confidence,
      notes: record.notes,
      date: record.date,
    },
    create: {
      id: record.id,
      seminarId: record.seminarId,
      userId,
      technique: record.technique,
      confidence: record.confidence,
      notes: record.notes,
      date: record.date,
    },
  })
}

export async function getPracticeRecordsFromDb(userId: string, seminarId?: string): Promise<PracticeRecord[]> {
  const where: any = { userId }
  if (seminarId) where.seminarId = seminarId
  const records = await prisma.practiceRecord.findMany({
    where,
    orderBy: { date: 'desc' },
  })
  return records.map(r => ({
    id: r.id,
    seminarId: r.seminarId,
    technique: r.technique,
    confidence: r.confidence,
    notes: r.notes,
    date: r.date,
  }))
}

// Reminders
export async function saveReminderToDb(reminder: Reminder, userId: string): Promise<void> {
  await prisma.reminder.upsert({
    where: { id: reminder.id },
    update: {
      seminarTitle: reminder.seminarTitle,
      message: reminder.message,
      dueDate: reminder.dueDate,
      completed: reminder.completed,
    },
    create: {
      id: reminder.id,
      seminarId: reminder.seminarId,
      userId,
      seminarTitle: reminder.seminarTitle,
      message: reminder.message,
      dueDate: reminder.dueDate,
      completed: reminder.completed,
    },
  })
}

export async function getRemindersFromDb(userId: string): Promise<Reminder[]> {
  const reminders = await prisma.reminder.findMany({
    where: { userId },
    orderBy: { dueDate: 'asc' },
  })
  return reminders.map(r => ({
    id: r.id,
    seminarId: r.seminarId,
    seminarTitle: r.seminarTitle,
    message: r.message,
    dueDate: r.dueDate,
    completed: r.completed,
  }))
}

export async function deleteReminderFromDb(id: string, userId: string): Promise<void> {
  await prisma.reminder.deleteMany({ where: { id, userId } })
}

// Voice Memos
export async function saveVoiceMemoToDb(memo: VoiceMemo, userId: string): Promise<void> {
  await prisma.voiceMemo.upsert({
    where: { id: memo.id },
    update: {
      audioDataUrl: memo.audioDataUrl,
      note: memo.note,
    },
    create: {
      id: memo.id,
      seminarId: memo.seminarId,
      userId,
      audioDataUrl: memo.audioDataUrl,
      note: memo.note,
      createdAt: new Date(memo.createdAt),
    },
  })
}

export async function getVoiceMemosFromDb(seminarId: string, userId: string): Promise<VoiceMemo[]> {
  const memos = await prisma.voiceMemo.findMany({
    where: { seminarId, userId },
    orderBy: { createdAt: 'desc' },
  })
  return memos.map(m => ({
    id: m.id,
    seminarId: m.seminarId,
    audioDataUrl: m.audioDataUrl,
    note: m.note,
    createdAt: m.createdAt.toISOString(),
  }))
}

export async function deleteVoiceMemoFromDb(id: string, userId: string): Promise<void> {
  await prisma.voiceMemo.deleteMany({ where: { id, userId } })
}
