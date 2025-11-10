import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';

const unlinkAsync = promisify(fs.unlink);
const mkdirAsync = promisify(fs.mkdir);

export interface AudioProcessingOptions {
  noiseReduction?: number; // デシベル単位（0-97、デフォルト: 10）
  normalize?: boolean; // 音量正規化を適用するか
  sampleRate?: number; // サンプルレート（デフォルト: 16000 - Whisperに最適）
}

export interface ProcessedAudioResult {
  filePath: string;
  originalSize: number;
  processedSize: number;
  duration: number;
}

/**
 * 音声ファイルを前処理して、Whisper APIの精度を向上させる
 *
 * 処理内容:
 * 1. ノイズ除去（FFmpegのafftdnフィルター使用）
 * 2. 音量正規化（ラウドネス正規化）
 * 3. サンプルレート変換（16kHz - Whisperに最適）
 * 4. モノラル変換（ステレオ→モノラル）
 * 5. MP3形式に変換（圧縮と互換性）
 */
export async function preprocessAudio(
  inputPath: string,
  options: AudioProcessingOptions = {}
): Promise<ProcessedAudioResult> {
  const {
    noiseReduction = 10,
    normalize = true,
    sampleRate = 16000,
  } = options;

  // 一時ディレクトリの作成
  const tmpDir = path.join(process.cwd(), 'tmp', 'audio');
  await mkdirAsync(tmpDir, { recursive: true });

  // 出力ファイルパス
  const timestamp = Date.now();
  const outputPath = path.join(tmpDir, `processed_${timestamp}.mp3`);

  // 元のファイルサイズ
  const originalStats = fs.statSync(inputPath);
  const originalSize = originalStats.size;

  return new Promise((resolve, reject) => {
    let command = ffmpeg(inputPath);

    // オーディオフィルターの構築
    const filters: string[] = [];

    // 1. ノイズ除去フィルター（afftdn - FFT Denoiser）
    // nr: ノイズリダクション量（dB）
    // nf: ノイズフロア（-80dB）
    // tn: トラックノイズ有効化
    if (noiseReduction > 0) {
      filters.push(`afftdn=nr=${noiseReduction}:nf=-80:tn=1`);
    }

    // 2. ハイパスフィルター（低周波ノイズ除去 - 80Hz以下をカット）
    filters.push('highpass=f=80');

    // 3. ローパスフィルター（高周波ノイズ除去 - 8000Hz以上をカット）
    filters.push('lowpass=f=8000');

    // 4. 音量正規化（ラウドネス正規化 - EBU R128標準）
    // I=-16: ターゲットラウドネス -16 LUFS
    // TP=-1.5: トゥルーピーク制限 -1.5 dBFS
    // LRA=11: ラウドネスレンジ 11 LU
    if (normalize) {
      filters.push('loudnorm=I=-16:TP=-1.5:LRA=11');
    }

    // フィルターを適用
    if (filters.length > 0) {
      command = command.audioFilters(filters);
    }

    // 音声パラメータの設定
    command
      .audioChannels(1) // モノラル変換
      .audioFrequency(sampleRate) // サンプルレート
      .audioBitrate('128k') // ビットレート
      .format('mp3') // 出力フォーマット
      .on('start', (commandLine) => {
        console.log('FFmpeg処理開始:', commandLine);
      })
      .on('progress', (progress) => {
        if (progress.percent) {
          console.log(`処理中: ${Math.round(progress.percent)}%`);
        }
      })
      .on('end', () => {
        const processedStats = fs.statSync(outputPath);
        const processedSize = processedStats.size;

        // メタデータ取得
        ffmpeg.ffprobe(outputPath, (err, metadata) => {
          if (err) {
            reject(err);
            return;
          }

          const duration = metadata.format.duration || 0;

          resolve({
            filePath: outputPath,
            originalSize,
            processedSize,
            duration,
          });
        });
      })
      .on('error', (err) => {
        console.error('FFmpeg処理エラー:', err);
        reject(err);
      })
      .save(outputPath);
  });
}

/**
 * 一時ファイルをクリーンアップ
 */
export async function cleanupTempFile(filePath: string): Promise<void> {
  try {
    if (fs.existsSync(filePath)) {
      await unlinkAsync(filePath);
      console.log('一時ファイル削除:', filePath);
    }
  } catch (error) {
    console.error('一時ファイル削除エラー:', error);
  }
}

/**
 * 音声ファイルのメタデータを取得
 */
export async function getAudioMetadata(filePath: string): Promise<{
  duration: number;
  format: string;
  bitrate: number;
  sampleRate: number;
  channels: number;
}> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        reject(err);
        return;
      }

      const audioStream = metadata.streams.find(
        (stream) => stream.codec_type === 'audio'
      );

      if (!audioStream) {
        reject(new Error('音声ストリームが見つかりません'));
        return;
      }

      resolve({
        duration: metadata.format.duration || 0,
        format: metadata.format.format_name || 'unknown',
        bitrate: metadata.format.bit_rate ? parseInt(metadata.format.bit_rate) : 0,
        sampleRate: audioStream.sample_rate ? parseInt(audioStream.sample_rate as string) : 0,
        channels: audioStream.channels || 0,
      });
    });
  });
}
