'use client'

import { useEffect, useState } from 'react'
import { reportApi } from '@/lib/api'
import type { ReportsResponse } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Building2,
  FileText,
  IndianRupee,
  TrendingUp,
  BarChart3,
  PieChart as PieIcon,
  CheckCircle,
  Download,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

const PIE_COLORS = ['#0d9488', '#10b981', '#f59e0b', '#6366f1', '#ef4444', '#8b5cf6', '#06b6d4']

export function ReportScreen() {
  const [reports, setReports] = useState<ReportsResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadReports()
  }, [])

  const loadReports = async () => {
    setLoading(true)
    try {
      const data = await reportApi.getReports()
      setReports(data)
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }

  const handleExportCSV = () => {
    if (!reports) return
    const stats = reports.stats
    const csvRows = [
      ['Metric', 'Value'],
      ['Total Vendors', stats.totalVendors],
      ['Active Vendors', stats.activeVendors],
      ['Total RFQs', stats.totalRFQs],
      ['Active RFQs', stats.activeRFQs],
      ['Total Quotations', stats.totalQuotations],
      ['Pending Approvals', stats.pendingApprovals],
      ['Approved Approvals', stats.approvedApprovals],
      ['Total Purchase Orders', stats.totalPurchaseOrders],
      ['Total Invoices', stats.totalInvoices],
      ['Total Spend', stats.totalSpend],
      ['Total Paid', stats.totalPaid],
      ['Approval Rate', stats.pendingApprovals + stats.approvedApprovals > 0
        ? `${((stats.approvedApprovals / (stats.pendingApprovals + stats.approvedApprovals + stats.rejectedApprovals)) * 100).toFixed(1)}%`
        : 'N/A'],
    ]
    const csvContent = csvRows.map((row) => row.join(',')).join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `vendorbridge-report-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
        <Skeleton className="h-72 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    )
  }

  const stats = reports?.stats
  const approvalTotal = (stats?.pendingApprovals ?? 0) + (stats?.approvedApprovals ?? 0) + (stats?.rejectedApprovals ?? 0)
  const approvalRate = approvalTotal > 0 ? ((stats?.approvedApprovals ?? 0) / approvalTotal * 100).toFixed(1) : 'N/A'

  const pieData = reports?.vendorsByCategory?.map((c) => ({
    name: c.category,
    value: c.count,
  })) ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Reports &amp; Analytics</h1>
          <p className="text-sm text-muted-foreground">Procurement insights and metrics</p>
        </div>
        <Button variant="outline" className="gap-2" onClick={handleExportCSV}>
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-sm border-0">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Spend</p>
                <p className="text-2xl font-bold">₹{((stats?.totalSpend ?? 0) / 100000).toFixed(1)}L</p>
                <p className="text-xs text-muted-foreground">₹{((stats?.totalPaid ?? 0) / 100000).toFixed(1)}L paid</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50">
                <IndianRupee className="h-5 w-5 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-0">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Vendors</p>
                <p className="text-2xl font-bold">{stats?.totalVendors ?? 0}</p>
                <p className="text-xs text-muted-foreground">{stats?.activeVendors ?? 0} active</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50">
                <Building2 className="h-5 w-5 text-teal-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-0">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active RFQs</p>
                <p className="text-2xl font-bold">{stats?.activeRFQs ?? 0}</p>
                <p className="text-xs text-muted-foreground">{stats?.totalRFQs ?? 0} total</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50">
                <FileText className="h-5 w-5 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-0">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Approval Rate</p>
                <p className="text-2xl font-bold">{approvalRate}%</p>
                <p className="text-xs text-muted-foreground">{stats?.pendingApprovals ?? 0} pending</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50">
                <CheckCircle className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Trends */}
      {reports?.monthlyTrends && reports.monthlyTrends.length > 0 && (
        <Card className="shadow-sm border-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-teal-600" />
              Monthly Procurement Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={reports.monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
                    formatter={(value: number, name: string) => {
                      if (name === 'spend') return [`₹${value.toLocaleString()}`, 'Spend']
                      if (name === 'rfqs') return [value, 'RFQs']
                      if (name === 'purchaseOrders') return [value, 'POs']
                      if (name === 'newVendors') return [value, 'New Vendors']
                      return [value, name]
                    }}
                  />
                  <Legend />
                  <Area type="monotone" dataKey="spend" stroke="#0d9488" fill="#0d948820" strokeWidth={2} name="Spend (₹)" />
                  <Area type="monotone" dataKey="rfqs" stroke="#f59e0b" fill="#f59e0b20" strokeWidth={2} name="RFQs" />
                  <Area type="monotone" dataKey="purchaseOrders" stroke="#10b981" fill="#10b98120" strokeWidth={2} name="POs" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Spending by Category - Pie Chart */}
        {pieData.length > 0 && (
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <PieIcon className="h-4 w-4 text-teal-600" />
                Vendors by Category
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Vendor Performance Bar Chart */}
        {reports?.monthlyTrends && reports.monthlyTrends.length > 0 && (
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-teal-600" />
                Monthly PO &amp; RFQ Volume
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reports.monthlyTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="rfqs" fill="#0d9488" radius={[4, 4, 0, 0]} name="RFQs" />
                    <Bar dataKey="purchaseOrders" fill="#10b981" radius={[4, 4, 0, 0]} name="POs" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Detailed Stats */}
      <Card className="shadow-sm border-0">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Detailed Procurement Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total RFQs', value: stats?.totalRFQs },
              { label: 'Draft RFQs', value: stats?.draftRFQs },
              { label: 'Active RFQs', value: stats?.activeRFQs },
              { label: 'Closed RFQs', value: stats?.closedRFQs },
              { label: 'Total Quotations', value: stats?.totalQuotations },
              { label: 'Pending Quotations', value: stats?.pendingQuotations },
              { label: 'Shortlisted', value: stats?.shortlistedQuotations },
              { label: 'Accepted', value: stats?.acceptedQuotations },
              { label: 'Pending Approvals', value: stats?.pendingApprovals },
              { label: 'Approved', value: stats?.approvedApprovals },
              { label: 'Rejected', value: stats?.rejectedApprovals },
              { label: 'Draft POs', value: stats?.draftPOs },
              { label: 'Issued POs', value: stats?.issuedPOs },
              { label: 'Delivered POs', value: stats?.deliveredPOs },
              { label: 'Completed POs', value: stats?.completedPOs },
              { label: 'Paid Invoices', value: stats?.paidInvoices },
              { label: 'Overdue Invoices', value: stats?.overdueInvoices },
              { label: 'Total Invoiced', value: `₹${((stats?.totalInvoiced ?? 0) / 100000).toFixed(1)}L` },
            ].map((item) => (
              <div key={item.label} className="p-3 bg-muted/30 rounded-lg">
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="text-lg font-bold mt-0.5">{item.value ?? 0}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
