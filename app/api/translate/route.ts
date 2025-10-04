import { NextResponse } from 'next/server'

// Map our language codes to the API's format
const langCodeMap: Record<string, string> = {
  'en': 'en-US',
  'so': 'so-SO',
}

async function translateWithMyMemory(text: string, sourceLang: string, targetLang: string): Promise<string> {
  const sourceCode = langCodeMap[sourceLang] || sourceLang
  const targetCode = langCodeMap[targetLang] || targetLang
  
  // MyMemory Translation API (free, no API key required)
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sourceCode}|${targetCode}`
  
  const response = await fetch(url)
  const data = await response.json()
  
  if (data.responseStatus === 200 && data.responseData?.translatedText) {
    return data.responseData.translatedText
  }
  
  throw new Error('Translation failed')
}

async function translateWithLibreTranslate(text: string, sourceLang: string, targetLang: string): Promise<string> {
  // LibreTranslate free instance (fallback)
  const url = 'https://libretranslate.com/translate'
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      q: text,
      source: sourceLang,
      target: targetLang,
      format: 'text'
    })
  })
  
  const data = await response.json()
  
  if (data.translatedText) {
    return data.translatedText
  }
  
  throw new Error('Translation failed')
}

async function translateWithGoogle(text: string, sourceLang: string, targetLang: string): Promise<string> {
  // Google Translate (unofficial API endpoint)
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`
  
  const response = await fetch(url)
  const data = await response.json()
  
  if (data && data[0] && data[0][0] && data[0][0][0]) {
    // Google returns nested arrays, extract the translation
    return data[0].map((item: any) => item[0]).join('')
  }
  
  throw new Error('Translation failed')
}

export async function POST(request: Request) {
  try {
    const { text, sourceLang, targetLang } = await request.json()

    if (!text || !sourceLang || !targetLang) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Try multiple translation services as fallbacks
    let translatedText: string | null = null
    let lastError: Error | null = null

    // Try Google Translate first (most reliable for Somali)
    try {
      translatedText = await translateWithGoogle(text, sourceLang, targetLang)
    } catch (error) {
      console.error('Google Translate failed:', error)
      lastError = error as Error
    }

    // Try MyMemory as fallback
    if (!translatedText) {
      try {
        translatedText = await translateWithMyMemory(text, sourceLang, targetLang)
      } catch (error) {
        console.error('MyMemory failed:', error)
        lastError = error as Error
      }
    }

    // Try LibreTranslate as last resort
    if (!translatedText) {
      try {
        translatedText = await translateWithLibreTranslate(text, sourceLang, targetLang)
      } catch (error) {
        console.error('LibreTranslate failed:', error)
        lastError = error as Error
      }
    }

    if (translatedText) {
      return NextResponse.json({ translatedText })
    }

    throw lastError || new Error('All translation services failed')
  } catch (error) {
    console.error('Translation error:', error)
    return NextResponse.json(
      { error: 'Translation failed. Please try again.' },
      { status: 500 }
    )
  }
}

