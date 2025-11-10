export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8">
      <div className="max-w-2xl w-full bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-4xl font-bold text-center mb-8 text-gray-800">
          TimeShift
        </h1>
        <p className="text-center text-gray-600 mb-12">
          シフト管理システム
        </p>

        <div className="space-y-6">
          <div className="border-2 border-gray-200 rounded-lg p-6 hover:border-blue-400 transition">
            <h2 className="text-xl font-semibold mb-2 text-gray-800">
              従業員・アルバイトの方
            </h2>
            <p className="text-gray-600 mb-4">
              自分専用のURLからアクセスしてシフトを入力・確認できます
            </p>
            <code className="block bg-gray-100 p-2 rounded text-sm">
              /shift/[あなたのトークン]
            </code>
          </div>

          <div className="border-2 border-gray-200 rounded-lg p-6 hover:border-green-400 transition">
            <h2 className="text-xl font-semibold mb-2 text-gray-800">
              管理者の方
            </h2>
            <p className="text-gray-600 mb-4">
              管理者専用URLからシフトの調整・確定ができます
            </p>
            <code className="block bg-gray-100 p-2 rounded text-sm">
              /admin/[管理者トークン]
            </code>
          </div>

          <a
            href="/transcribe"
            className="block border-2 border-gray-200 rounded-lg p-6 hover:border-purple-400 transition cursor-pointer"
          >
            <h2 className="text-xl font-semibold mb-2 text-gray-800">
              AI文字起こし
            </h2>
            <p className="text-gray-600 mb-4">
              OpenAI Whisperによる高精度な音声文字起こし
            </p>
            <div className="text-sm text-purple-600 font-medium">
              → 文字起こしページへ
            </div>
          </a>
        </div>

        <div className="mt-12 text-center text-sm text-gray-500">
          <p>URLがわからない場合は管理者にお問い合わせください</p>
        </div>
      </div>
    </main>
  )
}
