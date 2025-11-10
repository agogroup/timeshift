import OpenAI from 'openai';
import fs from 'fs';
import { preprocessAudio, cleanupTempFile, getAudioMetadata } from './audioProcessor';

// 出力フォーマットの型定義
export type TranscriptFormat = 'text' | 'json' | 'srt' | 'vtt' | 'verbose_json';

export interface TranscriptionOptions {
  language?: string; // 言語コード（例: 'ja', 'en'）
  prompt?: string; // 文脈ヒント・専門用語
  temperature?: number; // 0-1（デフォルト: 0）
  format?: TranscriptFormat; // 出力フォーマット
  enablePreprocessing?: boolean; // 前処理を有効化
  noiseReduction?: number; // ノイズ除去レベル（0-97）
  timestamp_granularities?: ('word' | 'segment')[]; // タイムスタンプの粒度
}

export interface TranscriptionSegment {
  id: number;
  seek: number;
  start: number;
  end: number;
  text: string;
  tokens: number[];
  temperature: number;
  avg_logprob: number;
  compression_ratio: number;
  no_speech_prob: number;
}

export interface TranscriptionWord {
  word: string;
  start: number;
  end: number;
}

export interface VerboseTranscriptionResult {
  task: string;
  language: string;
  duration: number;
  text: string;
  segments?: TranscriptionSegment[];
  words?: TranscriptionWord[];
}

export interface TranscriptionResult {
  text: string;
  format: TranscriptFormat;
  language?: string;
  duration?: number;
  segments?: TranscriptionSegment[];
  words?: TranscriptionWord[];
  metadata?: {
    originalSize: number;
    processedSize?: number;
    processingTime: number;
    preprocessed: boolean;
  };
}

/**
 * OpenAI Whisper APIを使用して音声を文字起こし
 */
export class WhisperTranscriber {
  private client: OpenAI;

  constructor(apiKey?: string) {
    this.client = new OpenAI({
      apiKey: apiKey || process.env.OPENAI_API_KEY,
    });
  }

  /**
   * 音声ファイルを文字起こし
   */
  async transcribe(
    audioPath: string,
    options: TranscriptionOptions = {}
  ): Promise<TranscriptionResult> {
    const startTime = Date.now();
    let processedAudioPath = audioPath;
    let preprocessed = false;
    let processedSize: number | undefined;

    try {
      // 元のファイルのメタデータを取得
      const originalMetadata = await getAudioMetadata(audioPath);
      const originalStats = fs.statSync(audioPath);

      // 前処理が有効な場合
      if (options.enablePreprocessing !== false) {
        console.log('音声前処理を開始...');
        const processed = await preprocessAudio(audioPath, {
          noiseReduction: options.noiseReduction,
          normalize: true,
          sampleRate: 16000,
        });
        processedAudioPath = processed.filePath;
        processedSize = processed.processedSize;
        preprocessed = true;
        console.log('音声前処理完了:', {
          originalSize: processed.originalSize,
          processedSize: processed.processedSize,
          duration: processed.duration,
        });
      }

      // Whisper APIリクエストのパラメータを構築
      const transcriptionParams: OpenAI.Audio.TranscriptionCreateParams = {
        file: fs.createReadStream(processedAudioPath),
        model: 'whisper-1',
        language: options.language,
        prompt: this.buildPrompt(options.prompt),
        temperature: options.temperature ?? 0,
        response_format: options.format || 'verbose_json',
        timestamp_granularities: options.timestamp_granularities,
      };

      console.log('Whisper API呼び出し中...');
      const response = await this.client.audio.transcriptions.create(
        transcriptionParams
      );

      const processingTime = Date.now() - startTime;

      // レスポンスの型に応じて結果を構築
      let result: TranscriptionResult;

      if (typeof response === 'string') {
        // text, srt, vtt形式の場合
        result = {
          text: response,
          format: options.format || 'text',
          metadata: {
            originalSize: originalStats.size,
            processedSize,
            processingTime,
            preprocessed,
          },
        };
      } else {
        // json または verbose_json の場合
        const verboseResponse = response as unknown as VerboseTranscriptionResult;
        result = {
          text: verboseResponse.text,
          format: options.format || 'verbose_json',
          language: verboseResponse.language,
          duration: verboseResponse.duration,
          segments: verboseResponse.segments,
          words: verboseResponse.words,
          metadata: {
            originalSize: originalStats.size,
            processedSize,
            processingTime,
            preprocessed,
          },
        };
      }

      console.log('文字起こし完了:', {
        textLength: result.text.length,
        duration: result.duration,
        language: result.language,
        processingTime: processingTime + 'ms',
      });

      return result;
    } finally {
      // 前処理で作成した一時ファイルをクリーンアップ
      if (preprocessed && processedAudioPath !== audioPath) {
        await cleanupTempFile(processedAudioPath);
      }
    }
  }

  /**
   * プロンプトを構築
   * 専門用語や文脈をヒントとして提供し、精度を向上
   */
  private buildPrompt(customPrompt?: string): string | undefined {
    const basePrompt = `
これは日本語の会話の文字起こしです。
正確な句読点、適切な改行、専門用語の正しい表記を心がけてください。
`.trim();

    if (customPrompt) {
      return `${basePrompt}\n\n${customPrompt}`;
    }

    return basePrompt;
  }

  /**
   * 文字起こし結果を指定フォーマットでエクスポート
   */
  async exportTranscription(
    result: TranscriptionResult,
    outputPath: string,
    format?: TranscriptFormat
  ): Promise<void> {
    const exportFormat = format || result.format;

    let content: string;

    switch (exportFormat) {
      case 'text':
        content = result.text;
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
        break;

      case 'verbose_json':
        content = JSON.stringify(result, null, 2);
        break;

      case 'srt':
        content = this.convertToSRT(result);
        break;

      case 'vtt':
        content = this.convertToVTT(result);
        break;

      default:
        content = result.text;
    }

    fs.writeFileSync(outputPath, content, 'utf-8');
    console.log('エクスポート完了:', outputPath);
  }

  /**
   * SRT形式（字幕）に変換
   */
  private convertToSRT(result: TranscriptionResult): string {
    if (!result.segments || result.segments.length === 0) {
      // セグメントがない場合は全文を1つの字幕として出力
      return `1\n00:00:00,000 --> ${this.formatSRTTime(result.duration || 0)}\n${result.text}\n`;
    }

    return result.segments
      .map((segment, index) => {
        const startTime = this.formatSRTTime(segment.start);
        const endTime = this.formatSRTTime(segment.end);
        return `${index + 1}\n${startTime} --> ${endTime}\n${segment.text.trim()}\n`;
      })
      .join('\n');
  }

  /**
   * VTT形式（Web字幕）に変換
   */
  private convertToVTT(result: TranscriptionResult): string {
    const srt = this.convertToSRT(result);
    // VTTはSRTとほぼ同じだが、ヘッダーが異なる
    return `WEBVTT\n\n${srt.replace(/(\d+)\n/g, '')}`;
  }

  /**
   * 秒数をSRT形式の時間文字列に変換
   * 例: 65.5 -> "00:01:05,500"
   */
  private formatSRTTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const millis = Math.floor((seconds % 1) * 1000);

    return `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')},${millis
      .toString()
      .padStart(3, '0')}`;
  }
}

/**
 * デフォルトのWhisperTranscriberインスタンスを作成
 */
export function createTranscriber(apiKey?: string): WhisperTranscriber {
  return new WhisperTranscriber(apiKey);
}
