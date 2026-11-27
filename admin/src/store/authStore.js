import { create } from 'zustand'
import api from '@/api/api'

const useAuthStore = create((set) => ({
  isAuthenticated: false,
  isCheckingAuth: true,
  authError: null,
  user: null,
  login: async (email, password) => {
    set({ authError: null })
    try {
      const response = await api.post('/auth/login', { email, password })
      if (response.data.user?.role !== 'admin') {
        throw new Error('This account does not have administrator access')
      }

      set({
        isAuthenticated: true,
        isCheckingAuth: false,
        user: response.data.user,
      })
      return true
    } catch (error) {
      set({
        isAuthenticated: false,
        isCheckingAuth: false,
        user: null,
      })
      throw new Error(
        error.response?.data?.message || error.message || 'Unable to log in'
      )
    }
  },
  checkAuth: async () => {
    set({ isCheckingAuth: true, authError: null })
    try {
      const response = await api.get('/auth/check-auth')
      const user = response.data.user
      if (user?.role !== 'admin') {
        set({
          isAuthenticated: false,
          isCheckingAuth: false,
          user: null,
        })
        return false
      }

      set({
        isAuthenticated: true,
        isCheckingAuth: false,
        user,
      })
      return true
    } catch (error) {
      const status = error.response?.status
      set({
        isAuthenticated: false,
        isCheckingAuth: false,
        authError:
          status === 401 || status === 403
            ? null
            : error.response?.data?.message || 'Unable to verify admin session',
        user: null,
      })
      return false
    }
  },
  logout: async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      set({
        isAuthenticated: false,
        isCheckingAuth: false,
        authError: null,
        user: null,
      })
    }
  },
}))

export default useAuthStore