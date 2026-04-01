'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface User {
  id: string
  email: string
  name: string | null
  role: string
}

export default function AuthNav() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.ok ? res.json() : { user: null })
      .then(data => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    setUser(null)
    router.push('/login')
    router.refresh()
  }

  if (loading) return null

  if (!user) {
    return (
      <a href="/login" className="text-xs sm:text-sm text-blue-600 hover:text-blue-800 px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap">
        ログイン
      </a>
    )
  }

  return (
    <div className="flex items-center gap-1">
      {user.role === 'ADMIN' && (
        <a href="/admin" className="text-xs sm:text-sm text-purple-600 hover:text-purple-800 px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap">
          管理
        </a>
      )}
      <span className="text-xs text-gray-400 hidden lg:inline px-1">{user.email}</span>
      <button
        onClick={handleLogout}
        className="text-xs sm:text-sm text-gray-500 hover:text-gray-800 hover:bg-gray-100 px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap"
      >
        ログアウト
      </button>
    </div>
  )
}
