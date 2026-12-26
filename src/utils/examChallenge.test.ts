import { describe, expect, it } from 'vitest'
import { formatExamTimer, pickExamFaultPreset } from './examChallenge'

describe('Exam / Troubleshooting Challenge helpers', () => {
  it('alternates between safety/latch faults and short-circuit faults', () => {
    const first = pickExamFaultPreset('lighting-single', 0)
    const second = pickExamFaultPreset('lighting-single', 1)
    expect(first.preset).toBe('neutral-switch')
    expect(second.preset).toBe('short')
  })

  it('tailors motor exam briefing for 3-phase DOL and Forward-Reverse modules', () => {
    const motorExam = pickExamFaultPreset('motor-dol', 0)
    expect(motorExam.titleEn).toContain('Motor Stops')
    expect(motorExam.hintEn).toContain('13–14')
  })

  it('formats elapsed exam seconds cleanly as MM:SS', () => {
    expect(formatExamTimer(0)).toBe('00:00')
    expect(formatExamTimer(7)).toBe('00:07')
    expect(formatExamTimer(125)).toBe('02:05')
  })
})
