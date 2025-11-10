'use client';

import { useState, useRef } from 'react';

type TranscriptFormat = 'text' | 'json' | 'srt' | 'vtt' | 'verbose_json';

interface TranscriptionSegment {
  id: number;
  start: number;
  end: number;
  text: string;
}

interface TranscriptionResult {
  text: string;
  format: TranscriptFormat;
  language?: string;
  duration?: number;
  segments?: TranscriptionSegment[];
  metadata?: {
    originalSize: number;
    processedSize?: number;
    processingTime: number;
    preprocessed: boolean;
  };
}

export default function TranscribePage() {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<TranscriptionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string>('');

  // オプション
  const [language, setLanguage] = useState<string>('ja');
  const [prompt, setPrompt] = useState<string>('');
  const [format, setFormat] = useState<TranscriptFormat>('verbose_json');
  const [enablePreprocessing, setEnablePreprocessing] = useState(true);
  const [noiseReduction, setNoiseReduction] = useState(10);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      // ファイルサイズチェック（25MB）
      if (selectedFile.size > 25 * 1024 * 1024) {
        setError('ファイルサイズは25MB以下にしてください');
        return;
      }
      setFile(selectedFile);
      setError(null);
      setResult(null);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.size > 25 * 1024 * 1024) {
        setError('ファイルサイズは25MB以下にしてください');
        return;
      }
      setFile(droppedFile);
      setError(null);
      setResult(null);
    }
  };

  const handleTranscribe = async () => {
    if (!file) {
      setError('ファイルを選択してください');
      return;
    }

    setIsProcessing(true);
    setError(null);
    setProgress('アップロード中...');

    try {
      const formData = new FormData();
      formData.append('audio', file);
      formData.append('language', language);
      formData.append('prompt', prompt);
      formData.append('format', format);
      formData.append('enablePreprocessing', enablePreprocessing.toString());
      formData.append('noiseReduction', noiseReduction.toString());

      setProgress('文字起こし処理中...');

      const response = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || data.details || '文字起こしに失敗しました');
      }

      setResult(data.data);
      setProgress('完了!');
    } catch (err: any) {
      setError(err.message || '文字起こし中にエラーが発生しました');
      setProgress('');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = (downloadFormat: TranscriptFormat) => {
    if (!result) return;

    let content = '';
    let filename = '';
    let mimeType = 'text/plain';

    switch (downloadFormat) {
      case 'text':
        content = result.text;
        filename = `transcript_${Date.now()}.txt`;
        mimeType = 'text/plain';
        break;

      case 'json':
        content = JSON.stringify(
          {
            text: result.text,
            language: result.language,
            duration: result.duration,
          },
          null,
          2
        );
        filename = `transcript_${Date.now()}.json`;
        mimeType = 'application/json';
        break;

      case 'verbose_json':
        content = JSON.stringify(result, null, 2);
        filename = `transcript_${Date.now()}_verbose.json`;
        mimeType = 'application/json';
        break;

      case 'srt':
        content = convertToSRT(result);
        filename = `transcript_${Date.now()}.srt`;
        mimeType = 'text/plain';
        break;

      case 'vtt':
        content = convertToVTT(result);
        filename = `transcript_${Date.now()}.vtt`;
        mimeType = 'text/vtt';
        break;
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const convertToSRT = (result: TranscriptionResult): string => {
    if (!result.segments || result.segments.length === 0) {
      return `1\n00:00:00,000 --> ${formatSRTTime(result.duration || 0)}\n${result.text}\n`;
    }

    return result.segments
      .map((segment, index) => {
        const startTime = formatSRTTime(segment.start);
        const endTime = formatSRTTime(segment.end);
        return `${index + 1}\n${startTime} --> ${endTime}\n${segment.text.trim()}\n`;
      })
      .join('\n');
  };

  const convertToVTT = (result: TranscriptionResult): string => {
    const srt = convertToSRT(result);
    return `WEBVTT\n\n${srt.replace(/(\d+)\n/g, '')}`;
  };

  const formatSRTTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const millis = Math.floor((seconds % 1) * 1000);

    return `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')},${millis
      .toString()
      .padStart(3, '0')}`;
  };

  const formatDuration = (seconds?: number): string => {
    if (!seconds) return 'N/A';
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold mb-2 text-gray-800">
            AI文字起こしツール
          </h1>
          <p className="text-gray-600 mb-6">
            OpenAI Whisperを使った高精度な音声文字起こし
          </p>

          {/* ファイルアップロード */}
          <div
            className="border-2 border-dashed border-gray-300 rounded-lg p-8 mb-6 text-center cursor-pointer hover:border-blue-500 transition"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.mp3,.mp4,.mpeg,.mpga,.m4a,.wav,.webm"
              onChange={handleFileChange}
              className="hidden"
            />
            {file ? (
              <div>
                <p className="text-lg font-medium text-gray-700">{file.name}</p>
                <p className="text-sm text-gray-500 mt-1">
                  サイズ: {formatFileSize(file.size)}
                </p>
              </div>
            ) : (
              <div>
                <svg
                  className="mx-auto h-12 w-12 text-gray-400"
                  stroke="currentColor"
                  fill="none"
                  viewBox="0 0 48 48"
                >
                  <path
                    d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <p className="mt-2 text-sm text-gray-600">
                  ファイルをドラッグ&ドロップ、またはクリックして選択
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  対応形式: MP3, MP4, WAV, M4A, WebM（最大25MB）
                </p>
              </div>
            )}
          </div>

          {/* オプション設定 */}
          <div className="mb-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  言語
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={isProcessing}
                >
                  <option value="ja">日本語</option>
                  <option value="en">英語</option>
                  <option value="">自動検出</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  出力フォーマット
                </label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as TranscriptFormat)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={isProcessing}
                >
                  <option value="verbose_json">詳細JSON（推奨）</option>
                  <option value="json">JSON</option>
                  <option value="text">テキスト</option>
                  <option value="srt">SRT字幕</option>
                  <option value="vtt">VTT字幕</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                プロンプト（オプション）
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="専門用語や文脈のヒントを入力すると精度が向上します"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={2}
                disabled={isProcessing}
              />
            </div>

            <div>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={enablePreprocessing}
                  onChange={(e) => setEnablePreprocessing(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  disabled={isProcessing}
                />
                <span className="text-sm font-medium text-gray-700">
                  音声前処理を有効化（ノイズ除去・音量正規化）
                </span>
              </label>
            </div>

            {enablePreprocessing && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ノイズ除去レベル: {noiseReduction}dB
                </label>
                <input
                  type="range"
                  min="0"
                  max="30"
                  value={noiseReduction}
                  onChange={(e) => setNoiseReduction(parseInt(e.target.value))}
                  className="w-full"
                  disabled={isProcessing}
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>弱</span>
                  <span>強</span>
                </div>
              </div>
            )}
          </div>

          {/* 文字起こしボタン */}
          <button
            onClick={handleTranscribe}
            disabled={!file || isProcessing}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
          >
            {isProcessing ? progress : '文字起こしを開始'}
          </button>

          {/* エラーメッセージ */}
          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          {/* 結果表示 */}
          {result && (
            <div className="mt-8 space-y-4">
              <h2 className="text-2xl font-bold text-gray-800">文字起こし結果</h2>

              {/* メタデータ */}
              {result.metadata && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-xs text-gray-500">処理時間</p>
                    <p className="text-sm font-medium">
                      {(result.metadata.processingTime / 1000).toFixed(2)}秒
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">音声長</p>
                    <p className="text-sm font-medium">{formatDuration(result.duration)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">言語</p>
                    <p className="text-sm font-medium">{result.language || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">前処理</p>
                    <p className="text-sm font-medium">
                      {result.metadata.preprocessed ? '有効' : '無効'}
                    </p>
                  </div>
                </div>
              )}

              {/* テキスト */}
              <div>
                <h3 className="text-lg font-semibold mb-2 text-gray-700">テキスト</h3>
                <div className="p-4 bg-gray-50 rounded-lg max-h-96 overflow-y-auto">
                  <p className="text-gray-800 whitespace-pre-wrap">{result.text}</p>
                </div>
              </div>

              {/* セグメント（タイムスタンプ付き） */}
              {result.segments && result.segments.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-2 text-gray-700">
                    セグメント（{result.segments.length}）
                  </h3>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {result.segments.map((segment) => (
                      <div
                        key={segment.id}
                        className="p-3 bg-gray-50 rounded-lg flex gap-3"
                      >
                        <div className="text-xs text-gray-500 font-mono min-w-[100px]">
                          {formatDuration(segment.start)} -{' '}
                          {formatDuration(segment.end)}
                        </div>
                        <div className="text-sm text-gray-800">{segment.text}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ダウンロードボタン */}
              <div>
                <h3 className="text-lg font-semibold mb-2 text-gray-700">
                  ダウンロード
                </h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleDownload('text')}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                  >
                    テキスト (.txt)
                  </button>
                  <button
                    onClick={() => handleDownload('json')}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                  >
                    JSON
                  </button>
                  <button
                    onClick={() => handleDownload('verbose_json')}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                  >
                    詳細JSON
                  </button>
                  <button
                    onClick={() => handleDownload('srt')}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                  >
                    SRT字幕
                  </button>
                  <button
                    onClick={() => handleDownload('vtt')}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                  >
                    VTT字幕
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 機能説明 */}
        <div className="mt-8 bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-bold mb-4 text-gray-800">主な機能</h2>
          <div className="space-y-3 text-gray-700">
            <div className="flex items-start gap-3">
              <div className="text-blue-600 mt-1">✓</div>
              <div>
                <strong>高精度文字起こし:</strong>{' '}
                OpenAI Whisper APIによる95%以上の精度
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="text-blue-600 mt-1">✓</div>
              <div>
                <strong>音声前処理:</strong>{' '}
                ノイズ除去、音量正規化により精度向上
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="text-blue-600 mt-1">✓</div>
              <div>
                <strong>複数フォーマット対応:</strong>{' '}
                TXT、JSON、SRT、VTT形式で出力可能
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="text-blue-600 mt-1">✓</div>
              <div>
                <strong>タイムスタンプ:</strong>{' '}
                セグメント単位でのタイムスタンプ取得
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="text-blue-600 mt-1">✓</div>
              <div>
                <strong>プロンプト活用:</strong>{' '}
                専門用語や文脈をヒントとして提供し精度向上
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
