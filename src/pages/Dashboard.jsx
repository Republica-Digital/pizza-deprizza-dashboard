import '../dashboard.css'
import { api } from '../components/editor/Auth'
import { editorialRows } from '../utils/editorExport'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Sidebar } from '../components/layout/Sidebar'
import { Header } from '../components/layout/Header'
import { useSheetData } from '../hooks/useSheetData'
import { useDateFilter } from '../hooks/useDateFilter'
import { Overview } from '../components/sections/Overview'
import { SocialSection, SocialPaidMediaSection, SocialTopPostSection } from '../components/sections/SocialSection'
import { TikTokSection, TikTokPaidMediaSection, TikTokTopPostSection } from '../components/sections/TikTokSection'
import { SentimentSection } from '../components/sections/SentimentSection'
import { CompetenciaSection } from '../components/sections/CompetenciaSection'
import { InsightsProvider, PageInsights, Recommendations } from '../components/editor/Insights'
import { ProyeccionesSection } from '../components/sections/ProyeccionesSection'
import { PlatformHistory, CompetenciaHistory } from '../components/sections/Historical'
import { detectAvailableBuckets } from '../utils/campaigns'

import { pizzaTheme as defaultTheme } from '../utils/brandTheme'

const brandThemes = {}
const themePreferenceKey = 'pizza-deprizza-theme'

export function Dashboard() {
  const marcaId = 'pizza-deprizza'
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.matchMedia('(max-width: 767px)').matches)
  useEffect(() => {
    const query = window.matchMedia('(max-width: 767px)')
    const sync = event => setSidebarCollapsed(event.matches)
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])
  const [selectedMonth, setSelectedMonth] = useState(null)
  const [filterMode, setFilterMode] = useState('month') // 'month' | 'range'
  const [startDate, setStartDate] = useState(null)
  const [endDate, setEndDate] = useState(null)
  const [presentationMode, setPresentationMode] = useState(false)
  const [colorMode, setColorMode] = useState(() => {
    try {
      return localStorage.getItem(themePreferenceKey) === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })
  useEffect(() => {
    document.documentElement.dataset.dashboardTheme = colorMode
    try {
      localStorage.setItem(themePreferenceKey, colorMode)
    } catch {
      // The active theme still works when browser storage is unavailable.
    }
    return () => { delete document.documentElement.dataset.dashboardTheme }
  }, [colorMode])
  const [bucket, setBucket] = useState('mensual')
  const [exportStatus, setExportStatus] = useState(null)

  const {
    data, loading, error, refresh, isRefreshing,
    availableMonths, dateRange, isDailyData, brandConfig, features,
  } = useSheetData(marcaId)

  const baseTheme = brandThemes[marcaId] || defaultTheme
  const theme = brandConfig?.color_primario
    ? { ...baseTheme, primary: brandConfig.color_primario }
    : baseTheme

  // Auto-select first month
  useEffect(() => {
    if (availableMonths.length > 0 && !selectedMonth) {
      setSelectedMonth(availableMonths[0])
    }
  }, [availableMonths, selectedMonth])

  // Auto-set date range when switching to range mode
  useEffect(() => {
    if (filterMode === 'range' && !startDate && dateRange) {
      // Default to last month's range
      const lastMonth = availableMonths[0]
      if (lastMonth) {
        const [y, m] = lastMonth.split('-').map(Number)
        const daysInMonth = new Date(y, m, 0).getDate()
        setStartDate(`${lastMonth}-01`)
        setEndDate(`${lastMonth}-${String(daysInMonth).padStart(2, '0')}`)
      }
    }
  }, [filterMode, startDate, dateRange, availableMonths])

  // Use date filter hook
  const { filtered: filteredData, historicalData } = useDateFilter(data, {
    mode: filterMode,
    selectedMonth,
    startDate,
    endDate,
  })

  const showMonthOnly = filteredData._showMonthOnly
  const showProyecciones = filteredData._showProyecciones

  // Available campaign buckets
  const availableBuckets = useMemo(
    () => detectAvailableBuckets(filteredData.campanas || []),
    [filteredData.campanas]
  )

  // PDF & Excel export — only available in month/period mode
  const canExport = filterMode === 'month'

  const handleExportPDF = useCallback(async () => {
    if (!canExport) return
    setExportStatus('Generando PDF…')
    try {
      const {document: editorialDocument} = await api(`action=notes&month=${selectedMonth}`)
      const {exportDashboardPDF}=await import('../utils/exportPDF')
      await exportDashboardPDF({
        editorialDocument,
        brandConfig,
        filteredData,
        allData: data,
        selectedMonth,
        features,
        onProgress: (step, total, label) => {
          setExportStatus(`Generando PDF… ${label} (${step}/${total})`)
        },
      })
      setExportStatus(null)
    } catch (err) {
      console.error('PDF export error:', err)
      setExportStatus(`Error al exportar PDF: ${err?.message || 'Intenta nuevamente.'}`)
      setTimeout(() => setExportStatus(null), 8000)
    }
  }, [canExport, brandConfig, filteredData, data, selectedMonth, features])

  const handleExportExcel = useCallback(async () => {
    if (!canExport) return
    setExportStatus('Generando Excel…')
    try {
      const {document: editorialDocument} = await api(`action=notes&month=${selectedMonth}`)
      const {exportDashboardData}=await import('../utils/exportToExcel')
      await exportDashboardData({
        editorialDocument,
        brandConfig,
        filteredData: {...filteredData, hallazgos: editorialRows(editorialDocument, selectedMonth)},
        allData: data,
        selectedMonth,
        onProgress: setExportStatus,
      })
      setExportStatus(null)
    } catch (err) {
      console.error('Excel export error:', err)
      const message = err?.message ? `Error al exportar Excel: ${err.message}` : 'Error al exportar Excel'
      setExportStatus(message)
      setTimeout(() => setExportStatus(null), 6000)
    }
  }, [canExport, brandConfig, filteredData, data, selectedMonth])

  const handleRangeChange = useCallback((s, e) => {
    setStartDate(s)
    setEndDate(e)
  }, [])

  const handleFilterModeChange = useCallback((mode) => {
    setFilterMode(mode)
    if (mode === 'month') {
      // Reset range
      setStartDate(null)
      setEndDate(null)
    }
  }, [])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white">
        <div className="glass-card p-8 rounded-2xl text-center max-w-md">
          <h2 className="text-xl font-bold mb-2">Error</h2>
          <p className="text-white/60 text-sm">{error}</p>
          <button onClick={refresh} className="mt-4 px-4 py-2 rounded-lg glass-strong text-sm">
            Reintentar
          </button>
        </div>
      </div>
    )
  }

  // Determine the "effective month" for sections that need it
  const effectiveMonth = filterMode === 'month'
    ? selectedMonth
    : (startDate ? startDate.slice(0, 7) : selectedMonth)

  return (
    <InsightsProvider month={filterMode === 'month' ? effectiveMonth : null}>
    <div data-insight-surface className={`dashboard-surface min-h-screen ${presentationMode ? 'presentation-mode' : ''}`}>
      <div className="relative flex min-h-screen">
        <Sidebar
          marcaId={marcaId}
          brandConfig={brandConfig}
          theme={theme}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          features={features}
          showMonthOnly={showMonthOnly}
          bucket={bucket}
          setBucket={setBucket}
          availableBuckets={availableBuckets}
          presentationMode={presentationMode}
        />

        <main className="dashboard-main flex-1 min-w-0 transition-all duration-300">
          <Header
            marcaId={marcaId}
            brandConfig={brandConfig}
            theme={theme}
            months={availableMonths}
            selectedMonth={selectedMonth}
            onMonthChange={setSelectedMonth}
            filterMode={filterMode}
            onFilterModeChange={handleFilterModeChange}
            startDate={startDate}
            endDate={endDate}
            onRangeChange={handleRangeChange}
            minDate={dateRange?.min}
            maxDate={dateRange?.max}
            onRefresh={refresh}
            isRefreshing={isRefreshing}
            presentationMode={presentationMode}
            setPresentationMode={setPresentationMode}
            colorMode={colorMode}
            onColorModeChange={setColorMode}
            onExportPDF={handleExportPDF}
            onExportExcel={handleExportExcel}
            isExporting={!!exportStatus&&!exportStatus.startsWith('Error')}
            exportStatus={exportStatus}
            canExport={canExport}
          />

          {exportStatus&&<div data-insight-ui className="export-notice" role={exportStatus.startsWith('Error')?'alert':'status'}>{exportStatus}</div>}

          {/* Range mode indicator */}
          {filterMode === 'range' && (
            <div className="px-4 md:px-6 pb-2">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-white/50">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                Modo rango personalizado
                {!showMonthOnly && <span>· Secciones de análisis mensual ocultas</span>}
                {showProyecciones && <span>· Proyecciones visibles</span>}
              </div>
            </div>
          )}

          <div className="dashboard-content p-4 md:p-6 space-y-6">
            <PageInsights key={effectiveMonth + window.location.pathname} />
            {!loading && availableMonths.length === 0 && <div className="notes-alert">El Sheet todavía no tiene registros. Puedes seleccionar un periodo para preparar sus hallazgos. <input aria-label="Periodo para preparar hallazgos" type="month" value={selectedMonth || ''} onChange={e=>setSelectedMonth(e.target.value)} /></div>}
            <Routes>
              <Route path="overview" element={
                <Overview
                  data={filteredData}
                  historical={historicalData}
                  selectedMonth={effectiveMonth}
                  loading={loading}
                  theme={theme}
                  features={features}
                  hallazgos={filteredData.hallazgos}
                  observaciones={filteredData.observaciones}
                  allCampanas={data.campanas || []}
                  allGoogleAds={data.googleAds || []}
                />
              } />

              <Route path="facebook" element={
                <SocialSection
                  platform="facebook"
                  data={filteredData.facebook}
                  attributionRows={showMonthOnly ? data.facebookPaid : []}
                  campanas={filteredData.campanas}
                  allCampanas={data.campanas || []}
                  proyecciones={showProyecciones ? (data.proyecciones || []) : []}
                  topPosts={filteredData.topPosts}
                  observaciones={filteredData.observaciones?.filter(o => o.seccion === 'facebook')}
                  historical={historicalData.facebook}
                  loading={loading}
                  theme={theme}
                  hallazgos={filteredData.hallazgos}
                />
              } />

              <Route path="instagram" element={
                <SocialSection
                  platform="instagram"
                  data={filteredData.instagram}
                  attributionRows={showMonthOnly ? data.instagramPaid : []}
                  campanas={filteredData.campanas}
                  allCampanas={data.campanas || []}
                  proyecciones={showProyecciones ? (data.proyecciones || []) : []}
                  topPosts={filteredData.topPosts}
                  observaciones={filteredData.observaciones?.filter(o => o.seccion === 'instagram')}
                  historical={historicalData.instagram}
                  loading={loading}
                  theme={theme}
                  hallazgos={filteredData.hallazgos}
                />
              } />

              <Route path="tiktok" element={
                <TikTokSection
                  data={filteredData.tiktok}
                  showAttribution={showMonthOnly}
                  campanas={filteredData.campanas}
                  allCampanas={data.campanas || []}
                  proyecciones={showProyecciones ? (data.proyecciones || []) : []}
                  topPosts={filteredData.topPosts}
                  observaciones={filteredData.observaciones?.filter(o => o.seccion === 'tiktok')}
                  historical={historicalData.tiktok}
                  loading={loading}
                  theme={theme}
                  hallazgos={filteredData.hallazgos}
                />
              } />

              <Route path="meta" element={<Navigate to={`/dashboard/${marcaId}/meta/paid-media`} replace />} />
              <Route path="meta/paid-media" element={
                <SocialPaidMediaSection
                  platform="meta"
                  month={effectiveMonth}
                  campanas={filteredData.campanas}
                  allCampanas={data.campanas || []}
                  proyecciones={showProyecciones ? (data.proyecciones || []) : []}
                  observaciones={filteredData.observaciones}
                  loading={loading}
                  hallazgos={filteredData.hallazgos}
                />
              } />

              <Route path="facebook/paid-media" element={
                <SocialPaidMediaSection
                  platform="facebook"
                  month={effectiveMonth}
                  data={filteredData.facebook}
                  campanas={filteredData.campanas}
                  allCampanas={data.campanas || []}
                  proyecciones={showProyecciones ? (data.proyecciones || []) : []}
                  observaciones={filteredData.observaciones?.filter(o => o.seccion === 'facebook')}
                  loading={loading}
                  hallazgos={filteredData.hallazgos}
                />
              } />

              <Route path="facebook/top-post" element={
                <SocialTopPostSection
                  platform="facebook"
                  topPosts={filteredData.topPosts}
                  loading={loading}
                />
              } />

              <Route path="instagram/paid-media" element={
                <SocialPaidMediaSection
                  platform="instagram"
                  month={effectiveMonth}
                  data={filteredData.instagram}
                  campanas={filteredData.campanas}
                  allCampanas={data.campanas || []}
                  proyecciones={showProyecciones ? (data.proyecciones || []) : []}
                  observaciones={filteredData.observaciones?.filter(o => o.seccion === 'instagram')}
                  loading={loading}
                  hallazgos={filteredData.hallazgos}
                />
              } />

              <Route path="instagram/top-post" element={
                <SocialTopPostSection
                  platform="instagram"
                  topPosts={filteredData.topPosts}
                  loading={loading}
                />
              } />

              <Route path="tiktok/paid-media" element={
                <TikTokPaidMediaSection
                  month={effectiveMonth}
                  data={filteredData.tiktok}
                  campanas={filteredData.campanas}
                  allCampanas={data.campanas || []}
                  proyecciones={showProyecciones ? (data.proyecciones || []) : []}
                  observaciones={filteredData.observaciones?.filter(o => o.seccion === 'tiktok')}
                  loading={loading}
                  hallazgos={filteredData.hallazgos}
                />
              } />

              <Route path="tiktok/top-post" element={
                <TikTokTopPostSection
                  topPosts={filteredData.topPosts}
                  loading={loading}
                />
              } />

              <Route path="facebook/historico" element={
                <PlatformHistory
                  platform="facebook"
                  historical={historicalData.facebook}
                  campanas={data.campanas || []}
                  currentMonth={effectiveMonth}
                  theme={theme}
                />
              } />

              <Route path="instagram/historico" element={
                <PlatformHistory
                  platform="instagram"
                  historical={historicalData.instagram}
                  campanas={data.campanas || []}
                  currentMonth={effectiveMonth}
                  theme={theme}
                />
              } />

              <Route path="tiktok/historico" element={
                <PlatformHistory
                  platform="tiktok"
                  historical={historicalData.tiktok}
                  campanas={data.campanas || []}
                  currentMonth={effectiveMonth}
                  theme={theme}
                />
              } />

              <Route path="facebook/competencia/historico" element={
                <CompetenciaHistory
                  platform="facebook"
                  allData={data.competencia || []}
                  currentMonth={effectiveMonth}
                  brandId={marcaId}
                  brandConfig={brandConfig}
                />
              } />

              <Route path="instagram/competencia/historico" element={
                <CompetenciaHistory
                  platform="instagram"
                  allData={data.competencia || []}
                  currentMonth={effectiveMonth}
                  brandId={marcaId}
                  brandConfig={brandConfig}
                />
              } />

              <Route path="tiktok/competencia/historico" element={
                <CompetenciaHistory
                  platform="tiktok"
                  allData={data.competencia || []}
                  currentMonth={effectiveMonth}
                  brandId={marcaId}
                  brandConfig={brandConfig}
                />
              } />


              {showMonthOnly && (
                <>
                  <Route path="facebook/competencia" element={
                    <CompetenciaSection
                      platform="facebook"
                      allData={data.competencia || []}
                      selectedMonth={effectiveMonth}
                      brandId={marcaId}
                      brandConfig={brandConfig}
                      loading={loading}
                    />
                  } />

                  <Route path="instagram/competencia" element={
                    <CompetenciaSection
                      platform="instagram"
                      allData={data.competencia || []}
                      selectedMonth={effectiveMonth}
                      brandId={marcaId}
                      brandConfig={brandConfig}
                      loading={loading}
                    />
                  } />

                  <Route path="tiktok/competencia" element={
                    <CompetenciaSection
                      platform="tiktok"
                      allData={data.competencia || []}
                      selectedMonth={effectiveMonth}
                      brandId={marcaId}
                      brandConfig={brandConfig}
                      loading={loading}
                    />
                  } />

                  <Route path="sentiment" element={
                    <SentimentSection
                      key={effectiveMonth}
                      data={filteredData.sentiment}
                      capturas={filteredData.sentimentCapturas}
                      observaciones={filteredData.observaciones?.filter(o => o.seccion === 'sentiment')}
                      loading={loading}
                      theme={theme}
                    />
                  } />


                  <Route path="hallazgos" element={<Recommendations key={effectiveMonth} />} />
                </>
              )}

              <Route path="proyecciones" element={
                showProyecciones ? (
                  <ProyeccionesSection
                    data={filteredData.proyecciones || []}
                    allData={(data && data.proyecciones) || []}
                    selectedMonth={effectiveMonth}
                    allCampanas={(data && data.campanas) || []}
                    googleAdsData={(data && data.googleAds) || []}
                    observaciones={filteredData.observaciones?.filter(o => o.seccion === 'proyecciones')}
                    loading={loading}
                    theme={theme}
                    bucket={bucket}
                  />
                ) : (
                  <div className="glass-card rounded-2xl p-8 text-center">
                    <p className="text-white/50 text-sm">
                      Las proyecciones solo están disponibles al filtrar un periodo completo
                      o un rango dentro del mismo mes.
                    </p>
                  </div>
                )
              } />

              <Route path="*" element={<Navigate to="overview" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
    </InsightsProvider>
  )
}
