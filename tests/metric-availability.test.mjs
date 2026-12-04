import {test} from 'node:test'
import assert from 'node:assert/strict'
import {hasComparableMonths} from '../src/utils/metricAvailability.js'

test('history needs the same indicator in distinct months, excluding blanks and future months',()=>{
  const rows=[
    {mes:'2026-10',views:100,seguidores:null},
    {mes:'2026-10',views:200},
    {mes:'2026-11',views:' ',seguidores:20},
    {mes:'2026-12',views:400,seguidores:25}
  ]
  assert.equal(hasComparableMonths(rows,['views','seguidores'],'2026-11'),false)
  assert.equal(hasComparableMonths(rows,['views','seguidores'],'2026-12'),true)
  rows[2].views=0
  assert.equal(hasComparableMonths(rows,['views'],'2026-11'),true)
})
