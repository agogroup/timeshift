import { NextRequest, NextResponse } from 'next/server';
import formidable from 'formidable';
import fs from 'fs';
import { Readable } from 'stream';
import { createTranscriber, TranscriptionOptions } from '@/lib/whisperTranscriber';
import { cleanupTempFile } from '@/lib/audioProcessor';

// Next.jsのbodyParserを無効化（ファイルアップロード用）
export const config = {
  api: {
    bodyParser: false,
  },
};

// ファイルサイズ制限（25MB - Whisper APIの制限）
const MAX_FILE_SIZE = 25 * 1024 * 1024;

/**
 * Node.js ReadableStreamをNode Streamに変換
 */
async function webStreamToNodeStream(
  webStream: ReadableStream<Uint8Array>
): Promise<Readable> {
  const reader = webStream.getReader();
  const nodeStream = new Readable({
    async read() {
      try {
        const { done, value } = await reader.read();
        if (done) {
          this.push(null);
        } else {
          this.push(Buffer.from(value));
        }
      } catch (error) {
        this.destroy(error as Error);
      }
    },
  });
  return nodeStream;
}

/**
 * formidableでファイルをパース
 */
async function parseForm(req: NextRequest): Promise<{
  fields: formidable.Fields;
  files: formidable.Files;
}> {
  const form = formidable({
    maxFileSize: MAX_FILE_SIZE,
    keepExtensions: true,
    uploadDir: '/tmp',
  });

  const nodeStream = await webStreamToNodeStream(req.body as ReadableStream<Uint8Array>);

  return new Promise((resolve, reject) => {
    form.parse(nodeStream, (err, fields, files) => {
      if (err) {
        reject(err);
        return;
      }
      resolve({ fields, files });
    });
  });
}

/**
 * POST /api/transcribe
 * 音声ファイルをアップロードして文字起こし
 */
export async function POST(req: NextRequest) {
  let uploadedFilePath: string | null = null;

  try {
    // リクエストのパース
    const { fields, files } = await parseForm(req);

    // ファイルの取得
    const audioFile = Array.isArray(files.audio) ? files.audio[0] : files.audio;
    if (!audioFile) {
      return NextResponse.json(
        { error: 'オーディオファイルが見つかりません' },
        { status: 400 }
      );
    }

    uploadedFilePath = audioFile.filepath;

    // オプションの取得
    const language = Array.isArray(fields.language)
      ? fields.language[0]
      : fields.language || 'ja';
    const prompt = Array.isArray(fields.prompt)
      ? fields.prompt[0]
      : fields.prompt || '';
    const format = (Array.isArray(fields.format)
      ? fields.format[0]
      : fields.format || 'verbose_json') as TranscriptionOptions['format'];
    const enablePreprocessing =
      (Array.isArray(fields.enablePreprocessing)
        ? fields.enablePreprocessing[0]
        : fields.enablePreprocessing) !== 'false';
    const noiseReduction = parseInt(
      (Array.isArray(fields.noiseReduction)
        ? fields.noiseReduction[0]
        : fields.noiseReduction) || '10'
    );

    // Whisper Transcriberの初期化
    const transcriber = createTranscriber();

    // 文字起こし実行
    const result = await transcriber.transcribe(uploadedFilePath, {
      language: language || undefined,
      prompt: prompt || undefined,
      format,
      enablePreprocessing,
      noiseReduction,
      timestamp_granularities: ['segment'],
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('文字起こしエラー:', error);

    // エラーメッセージの詳細化
    let errorMessage = '文字起こし処理中にエラーが発生しました';
    let statusCode = 500;

    if (error.message?.includes('API key')) {
      errorMessage = 'OpenAI APIキーが設定されていません';
      statusCode = 500;
    } else if (error.message?.includes('file size')) {
      errorMessage = 'ファイルサイズが大きすぎます（最大25MB）';
      statusCode = 413;
    } else if (error.message?.includes('audio')) {
      errorMessage = '音声ファイルの処理に失敗しました';
      statusCode = 400;
    }

    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
        details: error.message,
      },
      { status: statusCode }
    );
  } finally {
    // アップロードされたファイルをクリーンアップ
    if (uploadedFilePath) {
      await cleanupTempFile(uploadedFilePath);
    }
  }
}

/**
 * GET /api/transcribe
 * APIの状態確認
 */
export async function GET() {
  const apiKeyConfigured = !!process.env.OPENAI_API_KEY;

  return NextResponse.json({
    status: 'ok',
    apiKeyConfigured,
    maxFileSize: MAX_FILE_SIZE,
    supportedFormats: ['mp3', 'mp4', 'mpeg', 'mpga', 'm4a', 'wav', 'webm'],
  });
}
