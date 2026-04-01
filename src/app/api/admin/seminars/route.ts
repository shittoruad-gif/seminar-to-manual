import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { getAllSeminarsAdmin } from '@/lib/server-storage'

export async function GET() {
  try {
    await requireAdmin()
    const seminars = await getAllSeminarsAdmin()
    return NextResponse.json({ seminars })
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (error.message === 'Forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    console.error('Admin seminars error:', error)
    return NextResponse.json({ error: 'Failed to fetch seminars' }, { status: 500 })
  }
}
