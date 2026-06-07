'use client'

import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { approvalApi } from '@/lib/api'
import type { ApprovalResponse } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CheckCircle, XCircle, Clock, CheckCircle2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

export function ApprovalScreen() {
  const [approvals, setApprovals] = useState<ApprovalResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [remarks, setRemarks] = useState<Record<string, string>>({})

  useEffect(() => {
    loadApprovals()
  }, [statusFilter])

  const loadApprovals = async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = {}
      if (statusFilter !== 'all') params.status = statusFilter
      const data = await approvalApi.getApprovals(params)
      setApprovals(data.approvals)
    } catch {
      toast.error('Failed to load approvals')
    } finally {
      setLoading(false)
    }
  }

  const handleAction = async (id: string, action: 'approved' | 'rejected') => {
    const remark = remarks[id] ?? ''
    try {
      await approvalApi.updateApproval(id, { status: action, remarks: remark })
      toast.success(`Approval ${action}`)
      loadApprovals()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Action failed'
      toast.error(msg)
    }
  }

  const statusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'pending': return <Clock className="h-4 w-4 text-amber-500" />
      case 'approved': return <CheckCircle2 className="h-4 w-4 text-emerald-500" />
      case 'rejected': return <XCircle className="h-4 w-4 text-red-500" />
      default: return <Clock className="h-4 w-4 text-gray-400" />
    }
  }

  const statusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'pending': return 'bg-amber-100 text-amber-700'
      case 'approved': return 'bg-emerald-100 text-emerald-700'
      case 'rejected': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const pendingApprovals = approvals.filter((a) => a.status?.toLowerCase() === 'pending')
  const otherApprovals = approvals.filter((a) => a.status?.toLowerCase() !== 'pending')

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Approvals</h1>
          <p className="text-sm text-muted-foreground">Review and manage procurement approvals</p>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-40 w-full rounded-xl" />)}</div>
      ) : approvals.length === 0 ? (
        <Card className="shadow-sm border-0">
          <CardContent className="py-16 text-center">
            <CheckCircle className="mx-auto h-12 w-12 text-muted-foreground/40" />
            <p className="mt-3 text-sm text-muted-foreground">No approvals found</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Pending Approvals */}
          {pendingApprovals.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber-500" />
                Pending Approvals ({pendingApprovals.length})
              </h2>
              {pendingApprovals.map((approval) => (
                <Card key={approval.id} className="shadow-sm border-0 border-l-4 border-l-amber-400">
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          {statusIcon(approval.status)}
                          <h3 className="font-semibold">{approval.rfq?.title ?? 'RFQ'}</h3>
                          <Badge className={statusColor(approval.status)}>{approval.status}</Badge>
                        </div>
                        {approval.quotation && (
                          <p className="text-sm text-muted-foreground">
                            Quotation from <span className="font-medium">{approval.quotation.vendor?.name ?? 'Vendor'}</span> — ₹{approval.quotation.totalPrice?.toLocaleString() ?? '0'}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          Level {approval.level} · Requested by {approval.approver?.name ?? 'Unknown'} · {new Date(approval.createdAt).toLocaleString()}
                        </p>
                        {approval.remarks && (
                          <p className="text-sm bg-muted/50 p-2 rounded mt-2">Previous remarks: {approval.remarks}</p>
                        )}
                      </div>
                      <div className="space-y-3 min-w-[280px]">
                        <Textarea
                          placeholder="Add remarks..."
                          value={remarks[approval.id] ?? ''}
                          onChange={(e) => setRemarks({ ...remarks, [approval.id]: e.target.value })}
                          rows={2}
                        />
                        <div className="flex gap-2">
                          <Button
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 gap-1"
                            onClick={() => handleAction(approval.id, 'approved')}
                          >
                            <CheckCircle2 className="h-4 w-4" /> Approve
                          </Button>
                          <Button
                            variant="destructive"
                            className="flex-1 gap-1"
                            onClick={() => handleAction(approval.id, 'rejected')}
                          >
                            <XCircle className="h-4 w-4" /> Reject
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Other Approvals Timeline */}
          {otherApprovals.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Approval History</h2>
              <div className="space-y-3">
                {otherApprovals.map((approval) => (
                  <Card key={approval.id} className="shadow-sm border-0">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">{statusIcon(approval.status)}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm">{approval.rfq?.title ?? 'RFQ'}</span>
                            <Badge className={`text-[10px] ${statusColor(approval.status)}`}>{approval.status}</Badge>
                          </div>
                          {approval.quotation && (
                            <p className="text-sm text-muted-foreground">
                              Vendor: {approval.quotation.vendor?.name ?? 'Unknown'} — ₹{approval.quotation.totalPrice?.toLocaleString() ?? '0'}
                            </p>
                          )}
                          {approval.remarks && (
                            <p className="text-sm text-muted-foreground mt-1">Remarks: {approval.remarks}</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            Level {approval.level} · By {approval.approver?.name ?? 'Unknown'} · {new Date(approval.updatedAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
