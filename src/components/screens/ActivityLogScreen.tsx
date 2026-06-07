'use client'

import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { activityLogApi } from '@/lib/api'
import type { ActivityLogResponse } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import {
  FileText,
  Receipt,
  CheckCircle,
  ShoppingCart,
  FileOutput,
  Activity,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

const entityTypes = ['All', 'RFQ', 'Quotation', 'Approval', 'PurchaseOrder', 'Invoice']

const entityIcon = (type?: string | null) => {
  switch (type?.toLowerCase()) {
    case 'rfq': return <FileText className="h-4 w-4" />
    case 'quotation': return <Receipt className="h-4 w-4" />
    case 'approval': return <CheckCircle className="h-4 w-4" />
    case 'purchaseorder': return <ShoppingCart className="h-4 w-4" />
    case 'invoice': return <FileOutput className="h-4 w-4" />
    default: return <Activity className="h-4 w-4" />
  }
}

const actionColor = (action?: string | null) => {
  if (!action) return 'bg-gray-100 text-gray-700'
  const a = action.toLowerCase()
  if (a.includes('create') || a.includes('created')) return 'bg-blue-100 text-blue-700'
  if (a.includes('update') || a.includes('updated')) return 'bg-amber-100 text-amber-700'
  if (a.includes('approve') || a.includes('approved')) return 'bg-emerald-100 text-emerald-700'
  if (a.includes('reject') || a.includes('rejected')) return 'bg-red-100 text-red-700'
  if (a.includes('delete') || a.includes('deleted')) return 'bg-red-100 text-red-700'
  if (a.includes('submit') || a.includes('submitted')) return 'bg-blue-100 text-blue-700'
  return 'bg-gray-100 text-gray-700'
}

export function ActivityLogScreen() {
  const [logs, setLogs] = useState<ActivityLogResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [entityFilter, setEntityFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    loadLogs()
  }, [entityFilter, page])

  const loadLogs = async () => {
    setLoading(true)
    try {
      const params: Record<string, string | number> = { page, limit: 20 }
      if (entityFilter !== 'All') params.entityType = entityFilter
      const data = await activityLogApi.getActivityLogs(params)
      setLogs(data.logs)
      setTotalPages(data.pagination.totalPages)
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Activity Logs</h1>
          <p className="text-sm text-muted-foreground">Track all actions across the platform</p>
        </div>
        <Select value={entityFilter} onValueChange={(v) => { setEntityFilter(v); setPage(1) }}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="Entity type" />
          </SelectTrigger>
          <SelectContent>
            {entityTypes.map((t) => <SelectItem key={t} value={t}>{t === 'All' ? 'All Types' : t}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-4">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}</div>
      ) : logs.length === 0 ? (
        <Card className="shadow-sm border-0">
          <CardContent className="py-16 text-center">
            <Activity className="mx-auto h-12 w-12 text-muted-foreground/40" />
            <p className="mt-3 text-sm text-muted-foreground">No activity logs found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {logs.map((log) => (
            <Card key={log.id} className="shadow-sm border-0 hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-muted shrink-0">
                    {entityIcon(log.entityType)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{log.user?.name ?? 'System'}</span>
                      <Badge className={`text-[10px] ${actionColor(log.action)}`}>
                        {log.action}
                      </Badge>
                      {log.entityType && (
                        <Badge variant="outline" className="text-[10px]">
                          {log.entityType}
                        </Badge>
                      )}
                    </div>
                    {log.details && (
                      <p className="text-sm text-muted-foreground mt-1">{log.details}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(log.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
