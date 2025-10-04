import { NextResponse } from 'next/server'
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js'

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY

// Default voices - you can change these to any ElevenLabs voice IDs
const VOICES = {
  en: 'EXAVITQu4vr4xnSDxMaL', // Sarah - Female, American
  so: 'cgSgspJ2msm6clMCkdW9', // jessica - somali
}

let client: ElevenLabsClient | null = null

function getClient(): ElevenLabsClient {
  if (!ELEVENLABS_API_KEY) {
    throw new Error('ElevenLabs API key not configured')
  }
  
  if (!client) {
    client = new ElevenLabsClient({
      apiKey: ELEVENLABS_API_KEY,
    })
  }
  
  return client
}

async function textToSpeechElevenLabs(text: string, lang: string): Promise<Uint8Array> {
  const client = getClient()
  const voiceId = lang === 'en' ? VOICES.en : VOICES.so
  
  const audio = await client.textToSpeech.convert(voiceId, {
    text: text,
    modelId: 'eleven_multilingual_v2',
    voiceSettings: {
      stability: 0.5,
      similarityBoost: 0.75,
      style: 0.0,
      useSpeakerBoost: true,
    },
  })

  // Convert the async iterable to a Uint8Array
  const chunks: Uint8Array[] = []
  for await (const chunk of audio as any) {
    chunks.push(chunk)
  }

  // Combine all chunks
  const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0)
  const result = new Uint8Array(totalLength)
  let offset = 0
  for (const chunk of chunks) {
    result.set(chunk, offset)
    offset += chunk.length
  }

  return result
}

export async function POST(request: Request) {
  try {
    const { text, lang } = await request.json()

    if (!text || !lang) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (!ELEVENLABS_API_KEY) {
      return NextResponse.json(
        { error: 'ElevenLabs API key not configured. Please add ELEVENLABS_API_KEY to your .env.local file.' },
        { status: 500 }
      )
    }

    const audioData = await textToSpeechElevenLabs(text, lang)

    return new NextResponse(audioData.buffer as BodyInit, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=31536000',
      },
    })
  } catch (error) {
    console.error('TTS error:', error)
    return NextResponse.json(
      { 
        error: 'Text-to-speech failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

