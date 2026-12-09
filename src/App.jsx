import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import { Loader2 } from 'lucide-react'
import Shell from '@/components/Shell'
import HomePage from '@/features/home/HomePage'
import { useLeycore } from '@/store/useLeycore'
import { useTerraCore } from '@/store/useTerraCore'
import { useAuth } from '@/store/useAuth'

const LeykostazPage = lazy(() => import('@/features/leykostaz/LeykostazPage'))
const MenuPage = lazy(() => import('@/features/menu/MenuPage'))
const VaultPage = lazy(() => import('@/features/vault/VaultPage'))
const DictionaryPage = lazy(() => import('@/features/dictionary/DictionaryPage'))
const ArcadePage = lazy(() => import('@/features/arcade/ArcadePage'))
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'))
const ShopPage = lazy(() => import('@/features/shop/ShopPage'))
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'))
const TerraCorePage = lazy(() => import('@/features/terracore/TerraCorePage'))

const Fall = () => (
  <div className="grid min-h-[60vh] place-items-center">
    <Loader2 size={26} className="animate-spin text-plum-hi" />
  </div>
)

// Приложение живёт в подпапке GitHub Pages (/LeyCore-react/),
// поэтому роутер должен знать basename. В dev BASE_URL = '/'.
const BASE = import.meta.env.BASE_URL
const basename = BASE.replace(/\/+$/, '') || '/'

function ArcadeOnly({ children }) {
  return useLeycore((s) => s.arcadeMode) ? children : <Navigate to="/" replace />
}
function VaultOnly({ children }) {
  return useTerraCore((s) => s.unlocked) ? children : <Navigate to="/" replace />
}
function AuthOnly({ children }) {
  return useAuth((s) => s.status) === 'ready' ? children : <Navigate to="/" replace />
}

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Shell>
        <Suspense fallback={<Fall />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/leykostaz" element={<LeykostazPage />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/vault" element={<VaultPage />} />
            <Route path="/dictionary" element={<DictionaryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/arcade" element={<ArcadeOnly><ArcadePage /></ArcadeOnly>} />
            <Route path="/profile" element={<AuthOnly><ArcadeOnly><ProfilePage /></ArcadeOnly></AuthOnly>} />
            <Route path="/shop" element={<ArcadeOnly><ShopPage /></ArcadeOnly>} />
            <Route path="/terracore" element={<VaultOnly><TerraCorePage /></VaultOnly>} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </Shell>
      <Toaster position="bottom-right"
        toastOptions={{ style: { background: 'var(--color-raised)', border: '1px solid var(--color-line)', color: 'var(--color-text)', fontFamily: 'Inter, sans-serif' } }} />
    </BrowserRouter>
  )
}