import type { Verdict } from '../types'
import { Scallop } from './Art'
import { bandText } from './text'
import { Bi } from './ui'

const looks = {
  danger: { box: 'bg-stop text-white', edge: 'text-stop', word: 'text-caution' },
  not_sure: { box: 'bg-caution', edge: 'text-caution', word: '' },
  no_signs: { box: 'bg-board text-white', edge: 'text-board', word: '' },
}

// The verdict fills the top of the screen: a colour, a road-sign shape and a word, so it never depends on colour alone.
// The lowest band is blue, not green, because green would read as "go ahead and pay".
export function Sign({ verdict, waiting }: { verdict: Verdict; waiting: boolean }) {
  const { score, scamNameHi, scamNameEn } = verdict
  // With a question still open, a calm blue sign would speak too soon.
  const asking = waiting && verdict.band === 'no_signs'
  const band = asking ? 'not_sure' : verdict.band
  const look = looks[band]
  return (
    <header className="-mx-4 -mt-5" role="status">
      <div className={`flex items-center gap-4 px-5 pt-6 pb-3 ${look.box}`}>
        <svg viewBox="0 0 120 120" className="w-28 shrink-0" aria-hidden="true">
          {band === 'danger' && (
            <>
              <polygon points="37,4 83,4 116,37 116,83 83,116 37,116 4,83 4,37" fill="#fff" />
              <polygon points="39,10 81,10 110,39 110,81 81,110 39,110 10,81 10,39" fill="var(--color-stop)" />
              <text x="60" y="74" textAnchor="middle" fill="#fff" fontFamily="var(--font-sign)" fontSize="40">रुको</text>
            </>
          )}
          {band === 'not_sure' && (
            <>
              <path d="M60 8 L114 106 L6 106 Z" fill="var(--color-paper)" stroke="var(--color-road)" strokeWidth="7" strokeLinejoin="round" />
              <text x="60" y="95" textAnchor="middle" fill="var(--color-road)" fontFamily="var(--font-sign)" fontSize="62">?</text>
            </>
          )}
          {band === 'no_signs' && (
            <>
              <rect x="8" y="14" width="104" height="92" rx="10" fill="#fff" />
              <circle cx="60" cy="40" r="7" fill="var(--color-board)" />
              <rect x="54" y="53" width="12" height="36" rx="3" fill="var(--color-board)" />
            </>
          )}
        </svg>
        <div className="min-w-0">
          <h1 lang="hi" className={`font-sign leading-[1.2] ${look.word} ${asking || band === 'no_signs' ? 'text-3xl' : 'text-5xl'}`}>{asking ? 'एक सवाल बाकी है' : bandText[band].hi}</h1>
          <p lang="en" className="text-xl leading-snug">{asking ? 'One question first' : bandText[band].en}</p>
          {band !== 'no_signs' && !asking && scamNameHi && scamNameEn && <Bi hi={scamNameHi} en={scamNameEn} className="mt-1 text-xl leading-snug" />}
          {!asking && <p className="mt-1 text-lg leading-snug">खतरे का स्कोर <span lang="en">Risk score</span> <b className="font-sign text-2xl">{score}</b>/100</p>}
        </div>
      </div>
      <Scallop className={look.edge} />
    </header>
  )
}
