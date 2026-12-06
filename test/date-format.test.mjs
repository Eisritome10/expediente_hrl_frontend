import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { formatDateOnly, formatInstant, addDaysUtc, todayInLima } from '../src/lib/date-format.ts'
import { formatCertificateExpiry, getCertificateValidity } from '../src/lib/certificate-validity.ts'
import { buildJourney } from '../src/features/protocolos/components/protocol-journey.ts'
import { formatReviewDate } from '../src/features/protocolos/components/protocol-review-labels.ts'

test('hoy en Lima conserva el día local después de medianoche UTC', () => {
  assert.equal(todayInLima(new Date('2026-12-06T02:03:00Z')), '2026-12-05')
  assert.equal(todayInLima(new Date('2026-12-05T15:00:00Z')), '2026-12-05')
  assert.equal(todayInLima(new Date('2026-12-06T04:59:59Z')), '2026-12-05')
  assert.equal(todayInLima(new Date('2026-12-06T05:00:00Z')), '2026-12-06')
  assert.equal(todayInLima(new Date('invalid')), '—')
})

test('las fechas de calendario conservan el día en UTC y Lima', () => {
  const moduleUrl = new URL('../src/lib/date-format.ts', import.meta.url).href
  const script = `import { formatDateOnly, formatInstant } from ${JSON.stringify(moduleUrl)};
    console.log(JSON.stringify([
      formatDateOnly('2027-12-05'),
      formatDateOnly('2027-12-05T00:00:00Z'),
      formatDateOnly('2027-12-05T00:00:00.000Z'),
      formatInstant('2026-12-06T02:00:00Z'),
      formatInstant('2026-12-05T20:12:00Z', 'datetime'),
    ]))`
  for (const TZ of ['America/Lima', 'UTC']) {
    const result = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      env: { ...process.env, TZ }, encoding: 'utf8',
    })
    assert.deepEqual(JSON.parse(result), [
      '05 dic. 2027', '05 dic. 2027', '05 dic. 2027', '05 dic. 2026', '05 dic. 2026, 3:12 p. m.',
    ])
  }
})

test('los instantes se convierten a Lima incluso en medianoche UTC', () => {
  assert.equal(formatInstant('2026-12-06T02:00:00Z'), '05 dic. 2026')
  assert.equal(formatInstant('2026-12-06T00:00:00.000Z'), '05 dic. 2026')
  assert.equal(formatInstant('2026-12-05T15:12:00-05:00', 'datetime'), '05 dic. 2026, 3:12 p. m.')
  assert.equal(formatReviewDate('2026-12-06T00:00:00.000Z'), '05 dic. 2026')
})

test('los valores inválidos devuelven una raya sin lanzar ni normalizar días inexistentes', () => {
  for (const value of ['', 'inválido', '2026-13-01', '2026-02-30', '2026-02-30T00:00:00.000Z']) {
    assert.equal(formatDateOnly(value), '—')
    assert.equal(formatInstant(value), '—')
    assert.equal(formatInstant(value, 'datetime'), '—')
    assert.equal(addDaysUtc(value, 365), '—')
  }
  assert.equal(formatDateOnly('2026-12-05T20:12:00Z'), '—')
  assert.equal(formatInstant('2026-12-05T20:12:00'), '—')
  for (const days of [NaN, Infinity, 1.5, Number.MAX_SAFE_INTEGER]) {
    assert.equal(addDaysUtc('2026-12-05', days), '—')
  }
})

test('la vigencia de 365 días muestra el 05 en lugar del 04', () => {
  for (const start of ['2026-12-05', '2026-12-05T00:00:00.000Z']) {
    const expiresAt = addDaysUtc(start, 365)
    assert.equal(expiresAt, '2027-12-05')
    assert.equal(formatDateOnly(expiresAt), '05 dic. 2027')
    const validity = { ...getCertificateValidity({ expiresAt: `${expiresAt}T00:00:00.000Z` }), expired: false, daysRemaining: 365 }
    assert.equal(formatCertificateExpiry(validity), 'Vigente hasta el 05 dic. 2027 (365 días)')
    assert.equal(formatCertificateExpiry(validity, expiresAt), formatCertificateExpiry(validity))
    assert.equal(formatCertificateExpiry({ ...validity, daysRemaining: 0 }), 'Vence hoy (05 dic. 2027)')
    assert.equal(formatCertificateExpiry({ ...validity, expired: true, daysRemaining: -1 }), 'Venció el 05 dic. 2027 (hace 1 día)')
  }
  assert.equal(addDaysUtc('2028-02-28', 1), '2028-02-29')
  assert.equal(addDaysUtc('2028-03-01', -1), '2028-02-29')
})

test('el recorrido muestra el mismo día de recepción que la lista', () => {
  for (const receptionDate of ['2026-12-05', '2026-12-05T00:00:00.000Z']) {
    const journey = buildJourney({ status: 'CREATED', stage: 'CREATED', receptionDate, reviews: [] })
    const registered = journey.stages.find((stage) => stage.id === 'registered')
    assert.equal(registered.completedAt, receptionDate.slice(0, 10))
    assert.equal(formatReviewDate(registered.completedAt), formatDateOnly(receptionDate))
  }
})
