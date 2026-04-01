import type { Metadata } from 'next'
import './globals.css'
import AuthNav from '@/components/AuthNav'

export const metadata: Metadata = {
  title: 'セミナー動画 → 施術マニュアル',
  description: 'セミナー動画をアップロードして施術マニュアルを自動生成',
}

const navItems = [
  { href: '/', label: '動画処理' },
  { href: '/library', label: 'ライブラリ' },
  { href: '/case-match', label: '症例' },
  { href: '/quiz', label: 'クイズ' },
  { href: '/checklist', label: 'チェック' },
  { href: '/practice', label: '練習記録' },
  { href: '/share', label: '共有' },
  { href: '/settings', label: '設定' },
]

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="bg-gray-50 min-h-screen">
        <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
          <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
            <a href="/" className="text-base sm:text-lg font-bold text-gray-800 shrink-0">
              施術マニュアル
            </a>
            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.slice(1).map(item => (
                <a key={item.href} href={item.href}
                  className="text-sm text-gray-500 hover:text-gray-800 hover:bg-gray-100 px-2.5 py-1.5 rounded-md transition-colors">
                  {item.label}
                </a>
              ))}
              <AuthNav />
            </nav>
          </div>
          {/* Mobile nav */}
          <nav className="md:hidden border-t border-gray-100 overflow-x-auto">
            <div className="flex px-2 py-1.5 gap-0.5 min-w-max">
              {navItems.map(item => (
                <a key={item.href} href={item.href}
                  className="text-xs text-gray-500 hover:text-gray-800 hover:bg-gray-100 px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap">
                  {item.label}
                </a>
              ))}
              <AuthNav />
            </div>
          </nav>
        </header>
        <main className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
          {children}
        </main>
      </body>
    </html>
  )
}
