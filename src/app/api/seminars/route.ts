import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getAllSeminarsFromDb, saveSeminarToDb, searchSeminarsInDb } from '@/lib/server-storage'

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const q = req.nextUrl.searchParams.get('q')
    const seminars = q
      ? await searchSeminarsInDb(q, user.id)
      : await getAllSeminarsFromDb(user.id)

    return NextResponse.json({ seminars })
  } catch (error: any) {
    console.error('GET seminars error:', error)
    return NextResponse.json({ error: 'Failed to fetch seminars' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const entry = await req.json()
    await saveSeminarToDb(entry, user.id)

    return NextResponse.json({ ok: true, id: entry.id })
  } catch (error: any) {
    console.error('POST seminar error:', error)
    return NextResponse.json({ error: 'Failed to save seminar' }, { status: 500 })
  }
}
