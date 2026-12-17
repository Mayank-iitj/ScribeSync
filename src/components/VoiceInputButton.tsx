import { Mic, MicOff } from 'lucide-react'
import { useState } from 'react'

interface VoiceInputButtonProps {
  fieldLabel: string
  voiceLang: 'en-IN' | 'hi-IN'
  onTranscript: (text: string) => void
  onAnnounce: (msg: string) => void
}

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

export function VoiceInputButton({
  fieldLabel,
  voiceLang,
  onTranscript,
  onAnnounce,
}: VoiceInputButtonProps) {
  const [listening, setListening] = useState(false)

  const SpeechRecognitionCtor =
    typeof window !== 'undefined'
      ? ((window as unknown as Record<string, unknown>).SpeechRecognition ||
          (window as unknown as Record<string, unknown>).webkitSpeechRecognition)
      : undefined

  const isSupported = typeof SpeechRecognitionCtor === 'function'

  function handleVoice() {
    if (!isSupported) {
      onAnnounce('Voice input is not supported in this browser. Please type using your keyboard.')
      return
    }
    const recognition = new (SpeechRecognitionCtor as new () => SpeechRecognitionLike)()
    recognition.lang = voiceLang
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    setListening(true)
    onAnnounce(`Listening for ${fieldLabel} in ${voiceLang === 'hi-IN' ? 'Hindi' : 'English'}.`)

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim()
      if (transcript) {
        onTranscript(transcript)
        onAnnounce(`${fieldLabel} updated to: ${transcript}`)
      }
    }
    recognition.onerror = () => {
      setListening(false)
      onAnnounce(`Could not capture voice for ${fieldLabel}. Please type instead.`)
    }
    recognition.onend = () => {
      setListening(false)
    }
    recognition.start()
  }

  return (
    <button
      type="button"
      onClick={handleVoice}
      disabled={!isSupported}
      aria-label={`Dictate ${fieldLabel} (${voiceLang === 'hi-IN' ? 'Hindi' : 'English'})`}
      title={
        isSupported
          ? `Dictate ${fieldLabel}`
          : 'Voice recognition unavailable in this browser; type instead'
      }
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-slate-700 bg-white px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {listening ? (
        <MicOff className="h-4 w-4 text-rose-700" aria-hidden="true" />
      ) : (
        <Mic className="h-4 w-4 text-blue-800" aria-hidden="true" />
      )}
      <span>{listening ? 'Listening…' : 'Voice'}</span>
    </button>
  )
}
