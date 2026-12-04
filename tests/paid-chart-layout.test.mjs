import {test} from 'node:test'
import assert from 'node:assert/strict'
import {paidChartPageSize,paidCategoryLines} from '../src/utils/paidChartLayout.js'
test('narrow chart containers show fewer categories rather than shrinking category text',()=>{
 assert.equal(paidChartPageSize(320),3)
 assert.equal(paidChartPageSize(550),6)
 assert.equal(paidChartPageSize(700),9)
 assert.equal(paidChartPageSize(0),9)
})
test('category labels wrap completely without ellipses or angled text',()=>{
 assert.deepEqual(paidCategoryLines('Baja California',12),['Baja','California'])
 assert.deepEqual(paidCategoryLines('San Luis Potosí',9),['San Luis','Potosí'])
 const label='Campaña de Navidad de todas las plazas'
 const lines=paidCategoryLines(label,10)
 assert.equal(lines.join(' '),label)
 assert(lines.every(line=>line.length<=10))
 assert.equal(paidCategoryLines('California',5).join(''),'California')
})
