import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizePizzaRow } from '../src/utils/pizzaSheet.js'
import { enrichCampaign, buildCampaignPerformance, getCampaignPlatform } from '../src/utils/campaigns.js'

test('Meta campaigns retain their joint platform even when campaign names mention Facebook and Instagram', () => {
  const row = enrichCampaign(normalizePizzaRow({
    Año: 2026, Mes: 'Noviembre', Medio: ' Meta ',
    nombre_campaña: 'Facebook Instagram · Alcance', objetivo: 'Alcance',
    tipo_campaña: 'AON', inversión: 1200, resultados: 100000,
  }, 'campanas'))
  assert.equal(row.plataforma, 'meta')
  assert.equal(getCampaignPlatform(row), 'meta')
  assert.equal(row._platform, 'meta')
  assert.equal(row.mes, '2026-11')
})

test('hybrid spend and results stay separate from exclusive Facebook and Instagram campaigns', () => {
  const rows = [
    { Medio: 'Meta', inversión: 1200, resultados: 100000 },
    { Medio: 'FB', inversión: 300, resultados: 20000 },
    { Medio: 'IG', inversión: 500, resultados: 30000 },
  ].map(row => enrichCampaign(normalizePizzaRow({
    Año: 2026, Mes: 11, objetivo: 'Alcance', tipo_campaña: 'AON', ...row,
  }, 'campanas')))
  const meta = buildCampaignPerformance(rows, 'meta', 'mensual').alcance
  const fb = buildCampaignPerformance(rows, 'facebook', 'mensual').alcance
  const ig = buildCampaignPerformance(rows, 'instagram', 'mensual').alcance
  assert.equal(meta.inversion, 1200)
  assert.equal(meta.resultado, 100000)
  assert.equal(fb.inversion, 300)
  assert.equal(ig.inversion, 500)
  assert.equal(meta.inversion + fb.inversion + ig.inversion, 2000)
  assert.equal(buildCampaignPerformance(rows, 'meta', 'otro').alcance, undefined)
})

test('joint Meta projections use the same normalized platform and month as campaign actuals', () => {
  const row = normalizePizzaRow({
    Año: 2026, Mes: 11, Medio: 'META', objetivo: 'Alcance',
    tipo_campaña: 'AON', presupuesto: 1500, Resultados: 120000,
  }, 'proyecciones')
  assert.equal(row.plataforma, 'meta')
  assert.equal(row.mes, '2026-11')
  assert.equal(row.meta, 120000)
  assert.equal(row.presupuesto, 1500)
})
