'use client'

import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { reportApi, purchaseOrderApi, invoiceApi } from '@/lib/api'
import type { ReportsResponse, PurchaseOrderResponse, InvoiceResponse } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Building2,
  FileText,
  CheckCircle,
  IndianRupee,
  Plus,
  Eye,
  TrendingUp,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

export function DashboardScreen() {
  const navigateTo = useAppStore((s) => s.navigateTo)
  const [reports, setReports] = useState<ReportsResponse | null>(null)
  const [recentPOs, setRecentPOs] = useState<PurchaseOrderResponse[]>([])
  const [recentInvoices, setRecentInvoices] = useState<InvoiceResponse[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      try {
        const reportsData = await reportApi.getReports()
        setReports(reportsData)
      } catch {
        // reports fetch failed
      }
      try {
        const poData = await purchaseOrderApi.getPurchaseOrders()
        setRecentPOs((poData.purchaseOrders ?? []).slice(0, 5))
      } catch {
        // POs fetch failed
      }
      try {
        const invoiceData = await invoiceApi.getInvoices()
        setRecentInvoices((invoiceData.invoices ?? []).slice(0, 5))
      } catch {
        // invoices fetch failed
      }
      setLoading(false)
    }
    loadData()
  }, [])

  const stats = reports?.stats

  const statCards = [
    {
      title: 'Total Vendors',
      value: stats?.totalVendors ?? 0,
      icon: Building2,
      sub: `${stats?.activeVendors ?? 0} active`,
      color: 'text-teal-600',
      bg: 'bg-teal-50',
    },
    {
      title: 'Active RFQs',
      value: stats?.activeRFQs ?? 0,
      icon: FileText,
      sub: `${stats?.totalRFQs ?? 0} total`,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      title: 'Pending Approvals',
      value: stats?.pendingApprovals ?? 0,
      icon: CheckCircle,
      sub: `${stats?.approvedApprovals ?? 0} approved`,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
    {
      title: 'Total Spend',
      value: `₹${((stats?.totalSpend ?? 0) / 100000).toFixed(1)}L`,
      icon: IndianRupee,
      sub: `₹${((stats?.totalPaid ?? 0) / 100000).toFixed(1)}L paid`,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
  ]

  const statusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'draft': return 'bg-gray-100 text-gray-700'
      case 'issued': return 'bg-blue-100 text-blue-700'
      case 'delivered': return 'bg-amber-100 text-amber-700'
      case 'completed': return 'bg-emerald-100 text-emerald-700'
      case 'paid': return 'bg-emerald-100 text-emerald-700'
      case 'sent': return 'bg-blue-100 text-blue-700'
      case 'overdue': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <Card key={card.title} className="shadow-sm border-0 hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-medium">{card.title}</p>
                  <p className="text-2xl font-bold mt-1">{card.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{card.sub}</p>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.bg}`}>
                  <card.icon className={`h-5 w-5 ${card.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <Card className="shadow-sm border-0">
        <CardContent className="p-6">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">Quick Actions</h3>
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() => { useAppStore.getState().selectItem(null); navigateTo('rfq-form') }}
              className="bg-teal-600 hover:bg-teal-700 gap-2"
            >
              <Plus className="h-4 w-4" /> Create RFQ
            </Button>
            <Button
              variant="outline"
              onClick={() => { useAppStore.getState().selectItem(null); navigateTo('vendor-form') }}
              className="gap-2"
            >
              <Plus className="h-4 w-4" /> Add Vendor
            </Button>
            <Button
              variant="outline"
              onClick={() => navigateTo('approvals')}
              className="gap-2"
            >
              <Eye className="h-4 w-4" /> View Approvals
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Monthly Trends Chart */}
      {reports?.monthlyTrends && reports.monthlyTrends.length > 0 && (
        <Card className="shadow-sm border-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-teal-600" />
              Monthly Procurement Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={reports.monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
                    formatter={(value: number, name: string) => {
                      if (name === 'spend') return [`₹${value.toLocaleString()}`, 'Spend']
                      return [value, name.charAt(0).toUpperCase() + name.slice(1)]
                    }}
                  />
                  <Area type="monotone" dataKey="spend" stroke="#0d9488" fill="#0d948820" strokeWidth={2} />
                  <Area type="monotone" dataKey="rfqs" stroke="#f59e0b" fill="#f59e0b20" strokeWidth={2} />
                  <Area type="monotone" dataKey="purchaseOrders" stroke="#10b981" fill="#10b98120" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent POs */}
        <Card className="shadow-sm border-0">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent Purchase Orders</CardTitle>
          </CardHeader>
          <CardContent>
            {recentPOs.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No purchase orders yet</p>
            ) : (
              <div className="max-h-64 overflow-y-auto custom-scrollbar">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="text-left py-2 font-medium">PO #</th>
                      <th className="text-left py-2 font-medium">Vendor</th>
                      <th className="text-right py-2 font-medium">Amount</th>
                      <th className="text-left py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentPOs.map((po) => (
                      <tr key={po.id} className="border-b last:border-0 hover:bg-muted/50 cursor-pointer"
                        onClick={() => { useAppStore.getState().selectItem(po.id); navigateTo('po-detail') }}
                      >
                        <td className="py-2 font-mono text-xs">{po.poNumber}</td>
                        <td className="py-2">{po.vendor?.name ?? '—'}</td>
                        <td className="py-2 text-right">₹{po.totalAmount.toLocaleString()}</td>
                        <td className="py-2">
                          <Badge variant="secondary" className={`text-[10px] ${statusColor(po.status)}`}>
                            {po.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Invoices */}
        <Card className="shadow-sm border-0">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            {recentInvoices.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No invoices yet</p>
            ) : (
              <div className="max-h-64 overflow-y-auto custom-scrollbar">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="text-left py-2 font-medium">Invoice #</th>
                      <th className="text-left py-2 font-medium">Vendor</th>
                      <th className="text-right py-2 font-medium">Amount</th>
                      <th className="text-left py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentInvoices.map((inv) => (
                      <tr key={inv.id} className="border-b last:border-0 hover:bg-muted/50 cursor-pointer"
                        onClick={() => { useAppStore.getState().selectItem(inv.id); navigateTo('invoice-detail') }}
                      >
                        <td className="py-2 font-mono text-xs">{inv.invoiceNumber}</td>
                        <td className="py-2">{inv.purchaseOrder?.vendor?.name ?? '—'}</td>
                        <td className="py-2 text-right">₹{inv.totalAmount.toLocaleString()}</td>
                        <td className="py-2">
                          <Badge variant="secondary" className={`text-[10px] ${statusColor(inv.status)}`}>
                            {inv.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Pending Approvals + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activity Timeline */}
        <Card className="shadow-sm border-0">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {reports?.recentActivity && reports.recentActivity.length > 0 ? (
              <div className="space-y-4 max-h-64 overflow-y-auto custom-scrollbar">
                {reports.recentActivity.slice(0, 8).map((log) => (
                  <div key={log.id} className="flex gap-3">
                    <div className="mt-1 h-2 w-2 rounded-full bg-teal-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm leading-snug">
                        <span className="font-medium">{log.user?.name ?? 'System'}</span>{' '}
                        <span className="text-muted-foreground">{log.action}</span>
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {log.details ?? log.entityType} · {new Date(log.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No recent activity</p>
            )}
          </CardContent>
        </Card>

        {/* Spending by Category */}
        <Card className="shadow-sm border-0">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Vendors by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {reports?.vendorsByCategory && reports.vendorsByCategory.length > 0 ? (
              <div className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar">
                {reports.vendorsByCategory.map((cat) => (
                  <div key={cat.category} className="flex items-center justify-between">
                    <span className="text-sm font-medium">{cat.category}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 bg-muted rounded-full h-2">
                        <div
                          className="bg-teal-500 h-2 rounded-full"
                          style={{ width: `${Math.min((cat.count / Math.max(...reports.vendorsByCategory.map(c => c.count))) * 100, 100)}%` }}
                        />
                      </div>
                      <span className="text-sm text-muted-foreground w-8 text-right">{cat.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No vendor categories</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
