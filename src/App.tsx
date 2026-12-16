import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import CallScreen from './screens/CallScreen'
import Home from './screens/Home'
import MessageScreen from './screens/MessageScreen'
import PaidScreen from './screens/PaidScreen'
import PaymentScreen from './screens/PaymentScreen'
import QRScreen from './screens/QRScreen'
import ScreenshotScreen from './screens/ScreenshotScreen'
import ShareScreen from './screens/ShareScreen'
import SpeakScreen from './screens/SpeakScreen'
import VerdictScreen from './screens/VerdictScreen'

// Loaded only when opened, so the checker stays small on a cheap phone.
const Dashboard = lazy(() => import('./screens/Dashboard'))
const Review = lazy(() => import('./screens/Review'))

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <Suspense fallback={<p className="p-6 text-xl">खुल रहा है… Loading</p>}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/message" element={<MessageScreen />} />
        <Route path="/call" element={<CallScreen />} />
        <Route path="/qr" element={<QRScreen />} />
        <Route path="/screenshot" element={<ScreenshotScreen />} />
        <Route path="/payment" element={<PaymentScreen />} />
        <Route path="/share" element={<ShareScreen />} />
        <Route path="/speak" element={<SpeakScreen />} />
        <Route path="/verdict" element={<VerdictScreen />} />
        <Route path="/paid" element={<PaidScreen />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/review" element={<Review />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
