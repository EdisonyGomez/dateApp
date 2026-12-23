// src/App.tsx
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthProvider'
import { DailySurprise } from '@/components/dailySurprise/DailySurprise'
import Index from './pages/Index'
import NotFound from './pages/NotFound'
// import ProfilePage from './pages/Profile'
import EditProfile from './pages/EditProfile'
import { lazy, Suspense } from 'react'

// TEMPORAL: compresión de las fotos antiguas (/?comprimir-fotos). Ver src/temp.
const PhotoMigrationPage = lazy(() => import('./temp/PhotoMigrationPage'))
const isPhotoMigration = new URLSearchParams(window.location.search).has('comprimir-fotos')

const App = () => (
  <BrowserRouter>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        {isPhotoMigration ? (
          <Suspense fallback={null}><PhotoMigrationPage /></Suspense>
        ) : (
          <>
            <DailySurprise />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="*" element={<NotFound />} />
              {/* <Route path="/profile" element={<ProfilePage />} /> */}
              <Route path="/edit-profile" element={<EditProfile />} />
            </Routes>
          </>
        )}
      </AuthProvider>
    </TooltipProvider>
  </BrowserRouter>
)

export default App
