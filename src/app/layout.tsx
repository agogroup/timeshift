import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'TimeShift - シフト管理システム',
  description: '従業員とアルバイトのシフト管理システム',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  )
}
