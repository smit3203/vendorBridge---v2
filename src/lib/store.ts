import { create } from 'zustand'

export type Screen =
  | 'login'
  | 'signup'
  | 'forgot-password'
  | 'dashboard'
  | 'vendors'
  | 'vendor-form'
  | 'rfqs'
  | 'rfq-form'
  | 'quotations'
  | 'quotation-form'
  | 'quotation-comparison'
  | 'approvals'
  | 'purchase-orders'
  | 'po-detail'
  | 'invoices'
  | 'invoice-detail'
  | 'activity-logs'
  | 'reports'

interface User {
  id: string
  email: string
  name: string
  role: string
  avatar?: string
  phone?: string
}

interface Notification {
  id: string
  message: string
  type: string
  read: boolean
  createdAt: string
}

interface AppState {
  // Auth
  user: User | null
  isAuthenticated: boolean
  login: (user: User) => void
  logout: () => void

  // Navigation
  currentScreen: Screen
  navigateTo: (screen: Screen) => void

  // Selected items for detail views
  selectedItemId: string | null
  selectItem: (id: string | null) => void

  // Sidebar
  sidebarOpen: boolean
  toggleSidebar: () => void

  // Notifications
  notifications: Notification[]
  addNotification: (message: string, type: string) => void
  markNotificationRead: (id: string) => void
}

export const useAppStore = create<AppState>((set) => ({
  // Auth
  user: null,
  isAuthenticated: false,
  login: (user: User) =>
    set({
      user,
      isAuthenticated: true,
      currentScreen: 'dashboard',
      notifications: [
        {
          id: crypto.randomUUID(),
          message: `Welcome back, ${user.name}!`,
          type: 'success',
          read: false,
          createdAt: new Date().toISOString(),
        },
      ],
    }),
  logout: () =>
    set({
      user: null,
      isAuthenticated: false,
      currentScreen: 'login',
      selectedItemId: null,
      notifications: [],
    }),

  // Navigation
  currentScreen: 'login',
  navigateTo: (screen: Screen) =>
    set({
      currentScreen: screen,
    }),

  // Selected items for detail views
  selectedItemId: null,
  selectItem: (id: string | null) => set({ selectedItemId: id }),

  // Sidebar
  sidebarOpen: true,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  // Notifications
  notifications: [],
  addNotification: (message: string, type: string) =>
    set((state) => ({
      notifications: [
        {
          id: crypto.randomUUID(),
          message,
          type,
          read: false,
          createdAt: new Date().toISOString(),
        },
        ...state.notifications,
      ],
    })),
  markNotificationRead: (id: string) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    })),
}))
