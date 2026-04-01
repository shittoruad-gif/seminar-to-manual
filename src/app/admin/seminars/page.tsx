'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface AdminSeminar {
  id: string
  title: string
  field: string
  videoName: string
  userEmail?: string
  createdAt: string
}

export default function AdminSeminarsPage() {
  const [seminars, setSeminars] = useState<AdminSeminar[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const router = useRouter()

  useEffect(() => {
    fetchSeminars()
  }, [])

  const fetchSeminars = async () => {
    try {
      const res = await fetch('/api/admin/seminars')
      if (res.status === 401) {
        router.push('/login')
        return
      }
      if (res.status === 403) {
        setError('管理者権限が必要です')
        return
      }
      const data = await res.json()
      setSeminars(data.seminars || [])
    } catch {
      setError('セミナー情報の取得に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="text-center py-12 text-gray-400">読み込み中...</div>
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto mt-8">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">{error}</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">全セミナー一覧（管理者）</h1>
        <a href="/admin" className="text-sm text-blue-600 hover:text-blue-800">← 管理パネル</a>
      </div>

      <div className="text-sm text-gray-500">{seminars.length}件のセミナー</div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-4 py-2 font-medium text-gray-600">タイトル</th>
                <th className="px-4 py-2 font-medium text-gray-600">分野</th>
                <th className="px-4 py-2 font-medium text-gray-600">ユーザー</th>
                <th className="px-4 py-2 font-medium text-gray-600">動画</th>
                <th className="px-4 py-2 font-medium text-gray-600">作成日</th>
              </tr>
            </thead>
            <tbody>
              {seminars.map(s => (
                <tr key={s.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-2.5 font-medium text-gray-800 max-w-xs truncate">{s.title}</td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full text-xs">{s.field}</span>
                  </td>
                  <td className="px-4 py-2.5 text-gray-600">{s.userEmail || '-'}</td>
                  <td className="px-4 py-2.5 text-gray-500 text-xs max-w-xs truncate">{s.videoName}</td>
                  <td className="px-4 py-2.5 text-gray-500">
                    {new Date(s.createdAt).toLocaleDateString('ja-JP')}
                  </td>
                </tr>
              ))}
              {seminars.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                    セミナーがありません
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
