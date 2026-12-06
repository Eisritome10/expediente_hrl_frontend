import test from 'node:test'
import assert from 'node:assert/strict'
import { documentNameUpperCase } from '../src/features/protocolos/components/document-name.ts'
import { formatReviewDate, formatReportDateTime, reviewReportTitle } from '../src/features/protocolos/components/protocol-review-labels.ts'

test('presenta el nombre del documento en mayúsculas con la locale es-PE', () => {
  assert.equal(documentNameUpperCase('consentimiento informado'), 'CONSENTIMIENTO INFORMADO')
  assert.equal(documentNameUpperCase('Acta de aprobación'), 'ACTA DE APROBACIÓN')
})

test('formatea la fecha y hora del informe en es-PE', () => {
  assert.equal(formatReportDateTime('2026-11-30T17:06:00.000Z'), '30 nov. 2026, 12:06 p. m.')
})

test('la etiqueta del informe incluye el comité y su fecha', () => {
  assert.equal(
    reviewReportTitle({ committee: 'CIEI', createdAt: '2026-11-30T17:06:00.000Z' }),
    'Informe de observaciones · CIEI · 30 nov. 2026, 12:06 p. m.',
  )
  assert.equal(
    reviewReportTitle({ committee: null, createdAt: '2026-11-30T17:06:00.000Z' }),
    'Informe de observaciones · 30 nov. 2026, 12:06 p. m.',
  )
})


test('fechas compactas en Lima con cruce de medianoche y hora de 12 horas', () => {
  assert.equal(formatReviewDate('2026-12-05T04:59:00Z'), '04 dic. 2026')
  assert.equal(formatReportDateTime('2026-12-04T23:49:00Z'), '04 dic. 2026, 6:49 p. m.')
  assert.equal(formatReportDateTime('2026-12-05T05:00:00Z'), '05 dic. 2026, 12:00 a. m.')
  assert.equal(formatReviewDate('2027-01-01T04:59:00Z'), '31 dic. 2026')
})
