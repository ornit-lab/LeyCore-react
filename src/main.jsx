import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'
import './index.css'
import './styles/themes.css'
import './styles/ambient.css'
import './styles/masthead.css'
import './styles/mobile.css'
import './styles/perf.css'
import './features/weather/weather.css'
import { useTheme } from '@/store/useTheme'
import { useArcade } from '@/store/useArcade'
import { useWeatherStore, selectKind, selectPhase, selectActive } from '@/store/useWeather'
import { setClimate } from '@/lib/appearance'
import { flushPersist } from '@/lib/persistStorage'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60000, retry: 1, refetchOnWindowFocus: false } },
})

useTheme.getState().sync()

const syncClimate = () => {
  const s = useWeatherStore.getState()
  setClimate({ enabled: selectActive(s), kind: selectKind(s), phase: selectPhase(s) })
}
syncClimate()
useWeatherStore.subscribe(syncClimate)

let lastThemes = useArcade.getState().themes
useArcade.subscribe((s) => {
  if (s.themes !== lastThemes) { lastThemes = s.themes; useTheme.getState().sync(); syncClimate() }
})

const root = document.documentElement
const syncVisibility = () => {
  if (document.hidden) { root.dataset.hidden = 'true'; flushPersist() }
  else delete root.dataset.hidden
}
document.addEventListener('visibilitychange', syncVisibility)
window.addEventListener('pagehide', flushPersist)
window.addEventListener('beforeunload', flushPersist)
syncVisibility()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </QueryClientProvider>
  </React.StrictMode>
)