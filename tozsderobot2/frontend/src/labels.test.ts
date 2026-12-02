import { describe, expect, it } from 'vitest'
import { actionsFor, ALL_STATUSES, fmtDate, isEditable, isPolling, isValidTotp, parsePaths, riskLabel, statusLabel } from './labels'
import { errorMessage } from './api'

describe('címkék', () => {
  it('minden státusznak van magyar címkéje', () => {
    expect(ALL_STATUSES).toHaveLength(11)
    expect(statusLabel('awaiting_approval')).toBe('Jóváhagyásra vár')
    expect(statusLabel('awaiting_deploy')).toBe('Élesítésre vár')
    expect(statusLabel('ismeretlen')).toBe('ismeretlen')
  })
  it('kockázati címkék', () => {
    expect(riskLabel('critical')).toBe('Kritikus')
    expect(riskLabel('low')).toBe('Alacsony')
  })
})

describe('műveletgombok', () => {
  it('jóváhagyás csak jóváhagyásra váró állapotban', () => {
    for (const s of ALL_STATUSES) {
      expect(actionsFor(s).includes('approve')).toBe(s === 'awaiting_approval')
    }
  })
  it('élesítési jóváhagyás csak élesítésre váró állapotban', () => {
    for (const s of ALL_STATUSES) {
      expect(actionsFor(s).includes('approve_deploy')).toBe(s === 'awaiting_deploy')
    }
  })
  it('futás közben és lezárva nincs művelet', () => {
    expect(actionsFor('running')).toEqual([])
    expect(actionsFor('testing')).toEqual([])
    expect(actionsFor('closed')).toEqual([])
  })
  it('piszkozatból elemzés és beküldés', () => {
    expect(actionsFor('draft')).toEqual(['analyze', 'submit', 'close'])
  })
})

describe('segédfüggvények', () => {
  it('frissítés és szerkeszthetőség', () => {
    expect(isPolling('queued')).toBe(true)
    expect(isPolling('done')).toBe(false)
    expect(isEditable('queued')).toBe(false)
    expect(isEditable('draft')).toBe(true)
  })
  it('útvonalak feldolgozása', () => {
    expect(parsePaths(' docs/**\n\nbackend/app/x.py \n')).toEqual(['docs/**', 'backend/app/x.py'])
  })
  it('TOTP formátum', () => {
    expect(isValidTotp('123456')).toBe(true)
    expect(isValidTotp('12345')).toBe(false)
    expect(isValidTotp('abcdef')).toBe(false)
  })
  it('dátum formázás', () => {
    expect(fmtDate(null)).toBe('–')
    expect(fmtDate('2026-12-02T10:00:00')).toMatch(/2026/)
  })
  it('hibaüzenetek', () => {
    expect(errorMessage(400, { detail: 'Érvénytelen kód.' })).toBe('Érvénytelen kód.')
    expect(errorMessage(422, { detail: [{ loc: ['body', 'title'], msg: 'too short' }] })).toContain('title')
    expect(errorMessage(403, null)).toContain('jogosultság')
  })
})

import { parseRoute } from './routes'
describe('útvonalak', () => {
  it('alapértelmezések', () => {
    expect(parseRoute('')).toEqual({ section: 'attekintes', sub: '', id: null })
    expect(parseRoute('#/fejlesztes')).toEqual({ section: 'fejlesztes', sub: 'feladatok', id: null })
    expect(parseRoute('#/ismeretlen/x')).toMatchObject({ section: 'attekintes' })
  })
  it('azonosító', () => {
    expect(parseRoute('#/fejlesztes/feladat/42')).toEqual({ section: 'fejlesztes', sub: 'feladat', id: 42 })
  })
})
