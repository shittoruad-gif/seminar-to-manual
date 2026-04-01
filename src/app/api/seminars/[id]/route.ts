import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getSeminarFromDb, saveSeminarToDb, deleteSeminarFromDb } from '@/lib/server-storage'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const seminar = await getSeminarFromDb(params.id, user.id)
    if (!seminar) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    return NextResponse.json({ seminar })
  } catch (error: any) {
    console.error('GET seminar error:', error)
    return NextResponse.json({ error: 'Failed to fetch seminar' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const entry = await req.json()
    entry.id = params.id
    await saveSeminarToDb(entry, user.id)

    return NextResponse.json({ ok: true })
  } catch (error: any) {
    console.error('PUT seminar error:', error)
    return NextResponse.json({ error: 'Failed to update seminar' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await deleteSeminarFromDb(params.id, user.id)

    return NextResponse.json({ ok: true })
  } catch (error: any) {
    console.error('DELETE seminar error:', error)
    return NextResponse.json({ error: 'Failed to delete seminar' }, { status: 500 })
  }
}
