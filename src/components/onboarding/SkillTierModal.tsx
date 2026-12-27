import { useEffect } from 'react'
import { GraduationCap, ShieldCheck, Sparkles, Wrench, X, Zap } from 'lucide-react'
import type { Locale, SkillTier } from '../../types/circuit'

interface SkillTierModalProps {
  open: boolean
  locale: Locale
  currentTier: SkillTier
  onSelect: (choice: SkillTier | 'skip') => void
}

export function SkillTierModal({
  open,
  locale,
  currentTier,
  onSelect,
}: SkillTierModalProps) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onSelect('skip')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onSelect])

  if (!open) return null

  const isEn = locale === 'en'

  return (
    <div
      id="skill-tier-modal"
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-tier-title"
      onClick={() => onSelect('skip')}
    >
      <div
        className="skill-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="skill-modal-head">
          <div className="skill-modal-brand">
            <span className="brand-mark" aria-hidden="true">
              <Zap size={16} strokeWidth={2.5} />
            </span>
            <div>
              <h2 id="skill-tier-title" className="skill-modal-title">
                {isEn
                  ? 'Welcome to FuseRay Electrical Lab'
                  : 'Selamat Datang di Lab Listrik FuseRay'}
              </h2>
              <p className="skill-modal-sub">
                {isEn
                  ? 'Pick your experience level so we tailor step-by-step wiring guides & terminology.'
                  : 'Pilih tingkat pengalaman Anda agar panduan rakit & istilah kelistrikan langsung disesuaikan.'}
              </p>
            </div>
          </div>
          <button
            id="btn-skip-onboarding"
            type="button"
            className="skill-skip-btn"
            onClick={() => onSelect('skip')}
          >
            <span>{isEn ? 'Skip' : 'Lewati'}</span>
            <X size={14} />
          </button>
        </div>

        {/* 30-second visual primer for absolute beginners */}
        <div className="skill-primer-strip" aria-label="4 basic electrical concepts">
          <div className="primer-pill">
            <span className="primer-dot" style={{ backgroundColor: '#DC2626' }} />
            <div>
              <strong>{isEn ? 'L1 · Phase (Live)' : 'L1 · Fasa (Bertegangan)'}</strong>
              <span>{isEn ? 'Carries 230V in — always goes via MCB & switch' : 'Arus masuk 230V — wajib lewat MCB & saklar'}</span>
            </div>
          </div>
          <div className="primer-pill">
            <span className="primer-dot" style={{ backgroundColor: '#0284C7' }} />
            <div>
              <strong>{isEn ? 'N · Neutral (0V)' : 'N · Netral (Jalur Balik)'}</strong>
              <span>{isEn ? 'Completes the return loop directly to the lamp' : 'Jalur balik arus langsung dari lampu ke PLN'}</span>
            </div>
          </div>
          <div className="primer-pill">
            <span
              className="primer-dot"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(135deg, #16A34A 0 4px, #FACC15 4px 8px)',
              }}
            />
            <div>
              <strong>{isEn ? 'PE · Earth Ground' : 'PE · Grounding (Arde)'}</strong>
              <span>{isEn ? 'Anti-shock safety wire for sockets & metal bodies' : 'Kabel anti-kesetrum untuk stop kontak & bodi logam'}</span>
            </div>
          </div>
          <div className="primer-pill">
            <span className="primer-dot" style={{ backgroundColor: '#0F172A' }} />
            <div>
              <strong>{isEn ? 'MCB · Safety Switch' : 'MCB · Saklar Pengaman'}</strong>
              <span>{isEn ? 'Auto-trips on short circuit or overload' : 'Otomatis jatuh (trip) saat korslet atau beban lebih'}</span>
            </div>
          </div>
        </div>

        {/* 3 Skill-Tier Paths */}
        <div className="skill-tier-grid">
          <button
            id="btn-tier-beginner"
            type="button"
            className={
              currentTier === 'beginner'
                ? 'skill-tier-card skill-tier-active'
                : 'skill-tier-card'
            }
            onClick={() => onSelect('beginner')}
          >
            <div className="skill-tier-badge tier-green">
              <Sparkles size={13} />
              <span>{isEn ? 'BEGINNER' : 'AWAM / PEMULA'}</span>
            </div>
            <h3>{isEn ? 'Home Wiring Basics' : 'Dasar Listrik Rumah'}</h3>
            <p>
              {isEn
                ? 'Auto-enables visual Step-by-Step Guide on Level 1 plus plain-language terminal tooltips.'
                : 'Otomatis menyalakan Panduan Langkah-demi-Langkah di Level 1 + penjelasan terminal ramah awam.'}
            </p>
            <span className="skill-tier-cta">
              {isEn ? 'Start Guided Lesson →' : 'Mulai Panduan Rakit →'}
            </span>
          </button>

          <button
            id="btn-tier-student"
            type="button"
            className={
              currentTier === 'student'
                ? 'skill-tier-card skill-tier-active'
                : 'skill-tier-card'
            }
            onClick={() => onSelect('student')}
          >
            <div className="skill-tier-badge tier-amber">
              <GraduationCap size={13} />
              <span>{isEn ? 'VOCATIONAL / SMK' : 'PELAJAR / SMK'}</span>
            </div>
            <h3>{isEn ? 'PUIL / IEC Lighting Lab' : 'Praktikum Instalasi PUIL'}</h3>
            <p>
              {isEn
                ? 'Build Series, Hotel 2-Way, Cross 3-Way, Dual-MCB, ELCB 30mA & LDR circuits independently.'
                : 'Rakit saklar Seri, Tukar/Hotel, Silang, 2 Grup MCB, ELCB 30mA & LDR secara mandiri.'}
            </p>
            <span className="skill-tier-cta">
              {isEn ? 'Enter Standard Lab →' : 'Masuk Lab Standar →'}
            </span>
          </button>

          <button
            id="btn-tier-technician"
            type="button"
            className={
              currentTier === 'technician'
                ? 'skill-tier-card skill-tier-active'
                : 'skill-tier-card'
            }
            onClick={() => onSelect('technician')}
          >
            <div className="skill-tier-badge tier-red">
              <Wrench size={13} />
              <span>{isEn ? 'PRO / TECHNICIAN' : 'MAHIR / TEKNISI'}</span>
            </div>
            <h3>{isEn ? 'Diagnostics & Panel Pro' : 'Diagnosa & Panel Industri'}</h3>
            <p>
              {isEn
                ? 'Full freedom with Testpen, AVO Meter, Fault-Finding Exam Challenge, RCBO, SPD & Motor DOL.'
                : 'Bebas eksperimen Testpen, AVO Meter, Uji Diagnosa Kerusakan, RCBO, SPD & Kontrol Motor.'}
            </p>
            <span className="skill-tier-cta">
              {isEn ? 'Open Pro Workbench →' : 'Buka Panel Pro →'}
            </span>
          </button>
        </div>

        <div className="skill-modal-foot">
          <ShieldCheck size={14} color="#16A34A" />
          <span>
            {isEn
              ? 'K3 Electrical Safety Tip: Always keep Simulation / MCB OFF while wiring conductors.'
              : 'Tips K3 Listrik: Selalu matikan Simulasi / MCB saat memasang atau melepas kabel.'}
          </span>
        </div>
      </div>
    </div>
  )
}
