import {test} from 'node:test'
import assert from 'node:assert/strict'
import {accountAttribution, contribution, socialAttribution} from '../src/utils/pizzaAttribution.js'
import {buildAccountHistory} from '../src/utils/historicalAnalytics.js'
import {historicalScale} from '../src/utils/historicalScale.js'
import {normalizePizzaRow, OPTIONAL_PAID_SHEETS} from '../src/utils/pizzaSheet.js'

const month = '2026-11'
const normalizePaid = fields => normalizePizzaRow({'año': 2026, mes: 'Noviembre', ...fields}, 'facebookPaid')

test('compares the counts and rate fields from the matching paid month', () => {
  const data = {mes: month, alcance: 7819173, interacciones: 17936, nuevos_seguidores: 878, publicaciones: 43, engagement_rate: 17936 / 7819173}
  const paid = normalizePaid({Alcance: 183521, 'Interacción Total': '13,585', 'nuevos seguidores': 235, publicaciones: 4, engagement_rate: '7.40%'})
  for (const [key, value] of Object.entries({alcance: 183521, interacciones: 13585, nuevos_seguidores: 235, publicaciones: 4})) {
    assert.equal(socialAttribution(paid, data, key).value, value)
  }
  const rate = socialAttribution(paid, data, 'engagement_rate')
  assert.equal(rate.rate, true)
  assert.equal(rate.value.toFixed(2), '7.40')
  assert.equal(socialAttribution(paid, {...data, mes:'2026-10'}, 'interacciones'), null)
})

test('handles missing metrics, real zeroes, and paid counts greater than the total', () => {
  assert.equal(contribution(undefined, 100), null)
  assert.equal(contribution(101, 100), null)
  assert.deepEqual(contribution(0, 0), {value: 0, percent: null})
  assert.equal(contribution(0, 100).percent, 0)
  const data = {mes: month, impresiones: 100, nuevos_seguidores: 100}
  const paid = {mes: month, me_gusta_pagina_pagados: 28}
  assert.equal(socialAttribution(paid, data, 'impresiones'), null)
  assert.equal(socialAttribution(paid, data, 'nuevos_seguidores'), null)
})

test('executive comparisons use paid values with a corresponding total and disclose partial platform coverage', () => {
  const data = {
    facebook: {mes: month, views: 245095}, facebookPaid: {mes: month, views: 236314},
    instagram: {mes: month}, instagramPaid: {mes: month, views: 10088},
    tiktok: {mes: month, views: 10800},
  }
  const result = accountAttribution(data, 'views', 255895)
  assert.equal(result.value, 236314)
  assert.equal(result.coverage, 'Facebook')
  assert.equal(result.percent, 236314 / 255895 * 100)
  assert.equal(accountAttribution(data, 'nuevos_seguidores', null), null)
})

test('TikTok uses the optional paid sheet and compares VTR as a rate', () => {
  assert.equal(OPTIONAL_PAID_SHEETS.tiktokPaid, 'TikTok_Paid')
  const total = {mes: month, views: 10800, vtr: 0.002}
  assert.equal(socialAttribution(undefined, total, 'views'), null)
  assert.deepEqual(socialAttribution({mes: month, vtr: 0.10}, total, 'vtr'), {value: 10, rate: true})
})

test('video reproductions use the exact sheet column before a generic views field', () => {
  for (const sheet of ['facebook', 'instagram', 'tiktok', ...Object.keys(OPTIONAL_PAID_SHEETS)]) {
    const row = normalizePizzaRow({fecha: '30/11/2026', views: 100, 'reproducciones de video': '10,800'}, sheet)
    assert.equal(row.views, 10800)
  }
  const blank = normalizePizzaRow({fecha: '30/11/2026', views: 100, 'reproducciones de video': ''}, 'instagram')
  assert.equal(blank.views, undefined)
})

test('the executive history keeps reach, video views and new followers distinct', () => {
  const [row] = buildAccountHistory({
    facebook: [{mes: month, alcance: 100, views: 20, nuevos_seguidores: 2}],
    instagram: [{mes: month, alcance: 50, nuevos_seguidores: 3}],
    tiktok: [{mes: month, views: 60, nuevos_seguidores: 4}],
  })
  assert.equal(row.alcance, 150)
  assert.equal(row.views, 80)
  assert.equal(row.nuevos_seguidores, 9)
})

test('historical scales keep small variations visible without manufacturing values', () => {
  const rows = [
    {big: 3000900, small: 1.21, rate: -0.01},
    {big: 3000910, small: 1.24, rate: 0},
    {big: null, small: 1.22, rate: 0.02},
  ]
  const lines = [{key:'big'}, {key:'small'}, {key:'rate'}]
  const detail = historicalScale(rows, lines, 'detail', ['rate'])
  assert(detail.axes[0].domain[0] > 3000000)
  assert(detail.axes[1].domain[1] - detail.axes[1].domain[0] < 0.1)
  assert(detail.axes[2].domain[0] < 0)
  const linear = historicalScale(rows, lines, 'linear', ['rate'])
  assert.equal(linear.axes.length, 2)
  assert.equal(linear.axisFor.get('big'), linear.axisFor.get('small'))
  assert.equal(linear.axes[0].domain[0], 0)
  const log = historicalScale(rows, lines, 'log', ['rate'])
  assert.equal(log.hiddenInLog, true)
  assert.deepEqual(log.chartData.map(row => row.rate), [null, null, 0.02])
  assert.equal(log.chartData[2].big, null)
  assert(log.axes[1].domain[0] > 0 && log.axes[1].domain[0] < 0.02)
})
