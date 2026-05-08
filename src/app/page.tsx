'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { useI18n } from '@/lib/i18n'

type Mode = 'work' | 'short' | 'long'
const DEFAULTS: Record<Mode, number> = { work: 25, short: 5, long: 15 }

export default function Home() {
  const { t, lang } = useI18n()
  const [mode, setMode] = useState<Mode>('work')
  const [timeLeft, setTimeLeft] = useState(DEFAULTS.work * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [sessions, setSessions] = useState(0)
  const [settings, setSettings] = useState<Record<Mode, number>>(DEFAULTS)
  const [showSettings, setShowSettings] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const totalTime = settings[mode] * 60
  const progress = totalTime > 0 ? 1 - timeLeft / totalTime : 0

  const playBeep = useCallback(() => {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = new Ctx()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.value = 880
      gain.gain.setValueAtTime(0.4, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.0)
      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 1.0)
    } catch {}
  }, [])

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setIsRunning(false)
            playBeep()
            if (mode === 'work') setSessions(s => s + 1)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [isRunning, mode, playBeep])

  const switchMode = (m: Mode) => {
    setIsRunning(false)
    setMode(m)
    setTimeLeft(settings[m] * 60)
  }

  const reset = () => {
    setIsRunning(false)
    setTimeLeft(settings[mode] * 60)
  }

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const ss = String(timeLeft % 60).padStart(2, '0')

  const R = 95
  const C = 2 * Math.PI * R
  const dash = C * (1 - progress)

  const colorByMode: Record<Mode, string> = {
    work: '#ef4444',
    short: '#22c55e',
    long: '#3b82f6',
  }

  const labelByMode: Record<Mode, string> = {
    work: lang === 'ja' ? '集中' : 'Focus',
    short: lang === 'ja' ? '短い休憩' : 'Short Break',
    long: lang === 'ja' ? '長い休憩' : 'Long Break',
  }

  return (
    <main className="max-w-lg mx-auto px-4 py-8">
      <div className="mb-6 text-center">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">{t.appName}</h1>
        <p className="text-base text-gray-500">{t.tagline}</p>
      </div>

      <div className="flex gap-2 justify-center mb-6">
        {(['work', 'short', 'long'] as Mode[]).map(m => (
          <button
            key={m}
            onClick={() => switchMode(m)}
            className={`px-4 min-h-[44px] rounded-full text-sm font-medium transition-colors ${
              mode === m ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {labelByMode[m]}
          </button>
        ))}
      </div>

      <div className="flex justify-center mb-6">
        <div className="relative">
          <svg width="240" height="240" viewBox="0 0 240 240">
            <circle cx="120" cy="120" r={R} fill="none" stroke="#e5e7eb" strokeWidth="12" />
            <circle
              cx="120" cy="120" r={R}
              fill="none"
              stroke={colorByMode[mode]}
              strokeWidth="12"
              strokeDasharray={C}
              strokeDashoffset={dash}
              strokeLinecap="round"
              transform="rotate(-90 120 120)"
              style={{ transition: 'stroke-dashoffset 1s linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-6xl font-mono font-bold text-gray-800 tabular-nums">{mm}:{ss}</span>
            <span className="text-sm font-medium text-gray-500 mt-1">{labelByMode[mode]}</span>
          </div>
        </div>
      </div>

      <div className="flex gap-3 justify-center mb-6">
        <button
          onClick={() => setIsRunning(r => !r)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-10 min-h-[52px] rounded-full text-base transition-colors shadow-md"
        >
          {isRunning ? (lang === 'ja' ? '一時停止' : 'Pause') : (lang === 'ja' ? 'スタート' : 'Start')}
        </button>
        <button
          onClick={reset}
          className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-6 min-h-[52px] rounded-full transition-colors"
        >
          {lang === 'ja' ? 'リセット' : 'Reset'}
        </button>
      </div>

      <div className="flex items-center justify-center gap-3 mb-6">
        <span className="text-sm text-gray-500">{lang === 'ja' ? 'セッション' : 'Sessions'}:</span>
        <div className="flex gap-1.5">
          {[0,1,2,3].map(i => (
            <div key={i} className={`w-3 h-3 rounded-full ${i < (sessions % 4) ? 'bg-red-500' : 'bg-gray-200'}`} />
          ))}
        </div>
        <span className="text-sm font-bold text-gray-700">{sessions}</span>
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        <button
          onClick={() => setShowSettings(s => !s)}
          className="w-full flex items-center justify-between px-5 min-h-[52px] text-sm font-medium text-gray-700"
        >
          <span>{lang === 'ja' ? '⚙ 時間を設定する' : '⚙ Customize Duration'}</span>
          <span className="text-gray-400">{showSettings ? '▲' : '▼'}</span>
        </button>
        {showSettings && (
          <div className="px-5 pb-5 grid grid-cols-3 gap-3 border-t border-gray-100 pt-4">
            {([
              ['work', lang === 'ja' ? '集中（分）' : 'Focus'],
              ['short', lang === 'ja' ? '短休憩（分）' : 'Short'],
              ['long', lang === 'ja' ? '長休憩（分）' : 'Long'],
            ] as [Mode, string][]).map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs text-gray-500 mb-1">{label}</label>
                <input
                  type="number"
                  min={1} max={60}
                  value={settings[key]}
                  onChange={e => {
                    const v = Math.max(1, Math.min(60, Number(e.target.value) || 1))
                    setSettings(prev => ({ ...prev, [key]: v }))
                    if (mode === key && !isRunning) setTimeLeft(v * 60)
                  }}
                  className="w-full border border-gray-300 rounded-lg px-2 py-2 text-center text-base"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
