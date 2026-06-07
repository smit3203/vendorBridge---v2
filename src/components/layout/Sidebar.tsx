'use client'

import { useAppStore, type Screen } from '@/lib/store'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Building2,
  FileText,
  Receipt,
  CheckCircle,
  ShoppingCart,
  FileOutput,
  Activity,
  BarChart3,
  Link2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

interface NavItem {
  label: string
  icon: React.ElementType
  screen: Screen
  roles?: string[]
}

const navItems: NavItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, screen: 'dashboard' },
  { label: 'Vendors', icon: Building2, screen: 'vendors', roles: ['procurement_officer', 'admin', 'manager'] },
  { label: 'RFQs', icon: FileText, screen: 'rfqs', roles: ['procurement_officer', 'admin', 'manager'] },
  { label: 'Quotations', icon: Receipt, screen: 'quotations' },
  { label: 'Approvals', icon: CheckCircle, screen: 'approvals', roles: ['manager', 'admin'] },
  { label: 'Purchase Orders', icon: ShoppingCart, screen: 'purchase-orders', roles: ['procurement_officer', 'admin', 'manager'] },
  { label: 'Invoices', icon: FileOutput, screen: 'invoices', roles: ['procurement_officer', 'admin', 'manager'] },
  { label: 'Activity Logs', icon: Activity, screen: 'activity-logs', roles: ['admin', 'manager'] },
  { label: 'Reports', icon: BarChart3, screen: 'reports', roles: ['procurement_officer', 'admin', 'manager'] },
]

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const currentScreen = useAppStore((s) => s.currentScreen)
  const navigateTo = useAppStore((s) => s.navigateTo)
  const user = useAppStore((s) => s.user)

  const filteredItems = navItems.filter(
    (item) => !item.roles || (user?.role && item.roles.includes(user.role))
  )

  const handleNav = (screen: Screen) => {
    navigateTo(screen)
    onClose?.()
  }

  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500">
          <Link2 className="h-5 w-5 text-white" />
        </div>
        <span className="text-lg font-bold text-sidebar-foreground tracking-tight">
          VendorBridge
        </span>
      </div>
      <Separator className="bg-sidebar-border" />

      {/* Nav items */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="flex flex-col gap-1">
          {filteredItems.map((item) => {
            const isActive =
              currentScreen === item.screen ||
              (item.screen === 'vendors' && currentScreen === 'vendor-form') ||
              (item.screen === 'rfqs' && currentScreen === 'rfq-form') ||
              (item.screen === 'quotations' && (currentScreen === 'quotation-form' || currentScreen === 'quotation-comparison')) ||
              (item.screen === 'purchase-orders' && currentScreen === 'po-detail') ||
              (item.screen === 'invoices' && currentScreen === 'invoice-detail')

            return (
              <button
                key={item.screen}
                onClick={() => handleNav(item.screen)}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-primary shadow-sm'
                    : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                )}
              >
                <item.icon className={cn('h-4.5 w-4.5', isActive && 'text-sidebar-primary')} />
                {item.label}
              </button>
            )
          })}
        </nav>
      </ScrollArea>

      {/* Footer */}
      <Separator className="bg-sidebar-border" />
      <div className="px-4 py-3">
        <p className="text-xs text-sidebar-foreground/40">VendorBridge ERP v1.0</p>
      </div>
    </div>
  )
}

export function Sidebar() {
  const sidebarOpen = useAppStore((s) => s.sidebarOpen)
  const toggleSidebar = useAppStore((s) => s.toggleSidebar)

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={toggleSidebar}>
        <SheetContent side="left" className="w-64 p-0 bg-sidebar border-sidebar-border">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation</SheetTitle>
          </SheetHeader>
          <SidebarContent onClose={() => toggleSidebar()} />
        </SheetContent>
      </Sheet>
    </>
  )
}
