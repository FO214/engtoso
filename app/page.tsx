'use client'

import { useState, useEffect, useRef } from 'react'

type Language = 'en' | 'so'

export default function Home() {
  const [text, setText] = useState('')
  const [translatedText, setTranslatedText] = useState('')
  const [currentLang, setCurrentLang] = useState<Language>('en')
  const [isListening, setIsListening] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const recognitionRef = useRef<any>(null)

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition
      recognitionRef.current = new SpeechRecognition()
      recognitionRef.current.continuous = false
      recognitionRef.current.interimResults = false

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript
        setText(transcript)
        setIsListening(false)
      }

      recognitionRef.current.onerror = () => {
        setIsListening(false)
      }

      recognitionRef.current.onend = () => {
        setIsListening(false)
      }
    }
  }, [])

  // Update recognition language when language changes
  useEffect(() => {
    if (recognitionRef.current) {
      recognitionRef.current.lang = currentLang === 'en' ? 'en-US' : 'so-SO'
    }
  }, [currentLang])

  // Translate text whenever it changes
  useEffect(() => {
    if (text.trim()) {
      const timeoutId = setTimeout(() => {
        translateText(text)
      }, 500)
      return () => clearTimeout(timeoutId)
    } else {
      setTranslatedText('')
    }
  }, [text, currentLang])

  const translateText = async (inputText: string) => {
    if (!inputText.trim()) return

    setIsLoading(true)
    try {
      const targetLang = currentLang === 'en' ? 'so' : 'en'
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: inputText,
          sourceLang: currentLang,
          targetLang: targetLang,
        }),
      })

      const data = await response.json()
      setTranslatedText(data.translatedText)
    } catch (error) {
      console.error('Translation error:', error)
      setTranslatedText('Translation error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setIsListening(true)
      recognitionRef.current.start()
    }
  }

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop()
    }
  }

  const speakText = async () => {
    if (!translatedText || isSpeaking) return
    
    setIsSpeaking(true)
    
    try {
      const targetLang = currentLang === 'en' ? 'so' : 'en'
      
      // Use ElevenLabs TTS API
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: translatedText,
          lang: targetLang,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        console.error('TTS API error:', errorData)
        throw new Error(errorData.error || 'TTS request failed')
      }

      const audioBlob = await response.blob()
      const audioUrl = URL.createObjectURL(audioBlob)
      const audio = new Audio(audioUrl)
      
      // Slow down the playback rate (0.85 = 85% speed, slower than normal)
      audio.playbackRate = 0.85
      
      audio.onended = () => {
        setIsSpeaking(false)
        URL.revokeObjectURL(audioUrl)
      }
      
      audio.onerror = (e) => {
        console.error('Audio playback failed:', e)
        setIsSpeaking(false)
        URL.revokeObjectURL(audioUrl)
      }
      
      await audio.play()
    } catch (error) {
      console.error('TTS error:', error)
      setIsSpeaking(false)
      
      // Fallback to browser TTS if ElevenLabs fails
      if ('speechSynthesis' in window) {
        console.log('Falling back to browser TTS')
        window.speechSynthesis.cancel()
        
        const utterance = new SpeechSynthesisUtterance(translatedText)
        utterance.lang = currentLang === 'en' ? 'so-SO' : 'en-US'
        utterance.rate = 0.75
        
        utterance.onstart = () => setIsSpeaking(true)
        utterance.onend = () => setIsSpeaking(false)
        utterance.onerror = () => setIsSpeaking(false)
        
        window.speechSynthesis.speak(utterance)
      }
    }
  }

  const switchLanguage = () => {
    setCurrentLang(currentLang === 'en' ? 'so' : 'en')
    setText(translatedText)
    setTranslatedText(text)
  }

  return (
    <div className="w-full min-h-screen relative bg-stone-50">
      <div className="flex items-center justify-center min-h-screen p-4 sm:p-6 lg:p-8">
        <div className="max-w-2xl w-full">
          {/* Main Header */}
          <div className="text-center mb-8 sm:mb-10 lg:mb-12">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl text-stone-800 mb-3 sm:mb-4 hover:scale-105 transition-transform duration-300">
              English ⇄ Somali
            </h1>
            <p className="text-lg sm:text-xl text-stone-600 px-2">
              speak naturally, translate instantly
            </p>
          </div>

          {/* Translation Card */}
          <div className="bg-white/70 backdrop-blur-sm rounded-3xl p-6 sm:p-8 lg:p-10 shadow-lg border border-stone-200 hover:shadow-2xl hover:scale-[1.01] transition-all duration-500 hover:bg-white/80 group">
            
            {/* Language Indicator */}
            <div className="flex items-center justify-center mb-6">
              <button
                onClick={switchLanguage}
                className="group/switch flex items-center gap-3 bg-stone-100 hover:bg-stone-200 px-6 py-3 rounded-full transition-all duration-300 hover:scale-105 border border-stone-200 hover:shadow-md"
              >
                <span className="text-2xl">{currentLang === 'en' ? '🇬🇧' : '🇸🇴'}</span>
                <span className="text-lg text-stone-700 group-hover/switch:text-stone-900 transition-colors">
                  {currentLang === 'en' ? 'English' : 'Somali'}
                </span>
                <svg className="w-5 h-5 text-stone-500 group-hover/switch:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
              </button>
            </div>

            {/* Text Input Area */}
            <div className="mb-6">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={`Type or speak in ${currentLang === 'en' ? 'English' : 'Somali'}...`}
                className="w-full h-40 p-4 text-lg text-stone-800 bg-stone-50/50 border-2 border-stone-200 rounded-2xl focus:outline-none focus:border-stone-400 focus:bg-white resize-none transition-all duration-300 placeholder-stone-400"
              />
            </div>

            {/* Control Buttons */}
            <div className="flex items-center justify-center gap-4 mb-6">
              <button
                onClick={isListening ? stopListening : startListening}
                className={`group/mic p-4 rounded-full transition-all duration-300 hover:scale-110 shadow-md border-2 ${
                  isListening
                    ? 'bg-red-500 hover:bg-red-600 text-white border-red-600 animate-pulse'
                    : 'bg-white hover:bg-stone-50 text-stone-700 border-stone-200 hover:border-stone-300'
                }`}
                aria-label={isListening ? 'Stop listening' : 'Start speaking'}
              >
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                </svg>
              </button>

              {translatedText && (
                <button
                  onClick={speakText}
                  disabled={isSpeaking}
                  className={`group/speaker p-4 rounded-full transition-all duration-300 hover:scale-110 shadow-md border-2 ${
                    isSpeaking
                      ? 'bg-stone-300 text-stone-500 border-stone-300 cursor-not-allowed'
                      : 'bg-white hover:bg-stone-50 text-stone-700 border-stone-200 hover:border-stone-300'
                  }`}
                  aria-label="Listen to translation"
                >
                  <svg className={`w-6 h-6 ${isSpeaking ? 'animate-pulse' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" clipRule="evenodd" />
                  </svg>
                </button>
              )}
            </div>

            {/* Translation Display */}
            {(translatedText || isLoading) && (
              <div className="relative">
                <div className="absolute -top-3 left-4 px-3 bg-white rounded-full">
                  <span className="text-sm text-stone-500">
                    {currentLang === 'en' ? '🇸🇴 Somali' : '🇬🇧 English'}
                  </span>
                </div>
                <div className="min-h-[120px] p-6 bg-gradient-to-br from-stone-50 to-stone-100/50 border-2 border-stone-200 rounded-2xl">
                  {isLoading ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                        <div className="w-2 h-2 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                        <div className="w-2 h-2 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-lg text-stone-800 leading-relaxed">
                      {translatedText}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Status Indicator */}
          {isListening && (
            <div className="mt-6 text-center">
              <p className="text-sm text-stone-600 animate-pulse">
                🎤 Listening...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
