import { Navigate, useLocation } from 'react-router-dom'
import useAuthStore from '@/store/authStore'

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isCheckingAuth } = useAuthStore()
  const location = useLocation()

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Checking admin session...
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}

export default ProtectedRoute 