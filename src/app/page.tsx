'use client'

import { useAppStore } from '@/lib/store'
import dynamic from 'next/dynamic'
import { Suspense } from 'react'

const LoginScreen = dynamic(() => import('@/components/screens/LoginScreen').then(m => ({ default: m.LoginScreen })), { ssr: false })
const AppLayout = dynamic(() => import('@/components/layout/AppLayout').then(m => ({ default: m.AppLayout })), { ssr: false })
const DashboardScreen = dynamic(() => import('@/components/screens/DashboardScreen').then(m => ({ default: m.DashboardScreen })), { ssr: false })
const VendorScreen = dynamic(() => import('@/components/screens/VendorScreen').then(m => ({ default: m.VendorScreen })), { ssr: false })
const RFQScreen = dynamic(() => import('@/components/screens/RFQScreen').then(m => ({ default: m.RFQScreen })), { ssr: false })
const QuotationScreen = dynamic(() => import('@/components/screens/QuotationScreen').then(m => ({ default: m.QuotationScreen })), { ssr: false })
const ApprovalScreen = dynamic(() => import('@/components/screens/ApprovalScreen').then(m => ({ default: m.ApprovalScreen })), { ssr: false })
const PurchaseOrderScreen = dynamic(() => import('@/components/screens/PurchaseOrderScreen').then(m => ({ default: m.PurchaseOrderScreen })), { ssr: false })
const InvoiceScreen = dynamic(() => import('@/components/screens/InvoiceScreen').then(m => ({ default: m.InvoiceScreen })), { ssr: false })
const ActivityLogScreen = dynamic(() => import('@/components/screens/ActivityLogScreen').then(m => ({ default: m.ActivityLogScreen })), { ssr: false })
const ReportScreen = dynamic(() => import('@/components/screens/ReportScreen').then(m => ({ default: m.ReportScreen })), { ssr: false })

function Loading() {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
    </div>
  )
}

function ScreenRouter() {
  const currentScreen = useAppStore((s) => s.currentScreen)

  switch (currentScreen) {
    case 'dashboard':
      return <DashboardScreen />
    case 'vendors':
    case 'vendor-form':
      return <VendorScreen />
    case 'rfqs':
    case 'rfq-form':
      return <RFQScreen />
    case 'quotations':
    case 'quotation-form':
    case 'quotation-comparison':
      return <QuotationScreen />
    case 'approvals':
      return <ApprovalScreen />
    case 'purchase-orders':
    case 'po-detail':
      return <PurchaseOrderScreen />
    case 'invoices':
    case 'invoice-detail':
      return <InvoiceScreen />
    case 'activity-logs':
      return <ActivityLogScreen />
    case 'reports':
      return <ReportScreen />
    default:
      return <DashboardScreen />
  }
}

export default function Home() {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated)

  if (!isAuthenticated) {
    return (
      <Suspense fallback={<Loading />}>
        <LoginScreen />
      </Suspense>
    )
  }

  return (
    <Suspense fallback={<Loading />}>
      <AppLayout>
        <ScreenRouter />
      </AppLayout>
    </Suspense>
  )
}
