import {useState,useEffect,useCallback} from 'react'
import Papa from 'papaparse'
import {normalizePizzaRow,SHEETS,OPTIONAL_PAID_SHEETS,brandConfig} from '../utils/pizzaSheet'
import {enrichCampaign} from '../utils/campaigns'
import {api} from '../components/editor/Auth'
const features={googleAds:false,sentiment:true,competencia:true}
const initial={empresa:{nombre:'Pizza Deprizza'},facebook:[],instagram:[],tiktok:[],facebookPaid:[],instagramPaid:[],tiktokPaid:[],googleAds:[],googleAdsCiudades:[],googleAdsKeywords:[],campanas:[],topPosts:[],sentiment:[],sentimentCapturas:[],competencia:[],hallazgos:[],observaciones:[],proyecciones:[]}
export function useSheetData() {
 const [data,setData]=useState(initial),[loading,setLoading]=useState(true),[isRefreshing,setRefreshing]=useState(false),[error,setError]=useState(null)
 const load=useCallback(async()=>{
  setRefreshing(true)
  try {
   const {sheets}=await api('action=sheets')
   const next={...initial}
   for(const name of Object.keys({...SHEETS,...OPTIONAL_PAID_SHEETS})) {
    if (OPTIONAL_PAID_SHEETS[name] && typeof sheets[name] !== 'string') continue
    const parsed=Papa.parse(sheets[name],{header:true,skipEmptyLines:'greedy',transformHeader:h=>h.replace(/^\uFEFF/,'').trim()})
    if(parsed.errors.some(e=>e.type==='Quotes')){
     if(OPTIONAL_PAID_SHEETS[name]) continue
     throw new Error(`CSV no válido en ${SHEETS[name]}`)
    }
    next[name]=parsed.data.map(row=>normalizePizzaRow(row,name)).filter(r=>r.mes)
   }
   next.campanas=next.campanas.map(enrichCampaign)
   setData(next);setError(null)
  } catch(e){setError(e.message)}finally{setLoading(false);setRefreshing(false)}
 },[])
 useEffect(()=>{load()},[load])
 const all=Object.values(data).filter(Array.isArray).flat()
 const availableMonths=[...new Set(all.map(r=>r.mes).filter(Boolean))].sort().reverse()
 const dates=all.map(r=>r.fecha).filter(Boolean).sort()
 return {data,brandConfig,allBrands:[brandConfig],availableMonths,dateRange:dates.length?{min:dates[0],max:dates.at(-1)}:null,isDailyData:dates.length>0,loading,error,refresh:load,isRefreshing,features}
}
export {formatNumber,formatCurrency,formatPercent,formatDecimal,safeNumber} from '../utils/format'
