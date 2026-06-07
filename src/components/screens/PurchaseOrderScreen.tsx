'use client'

import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { purchaseOrderApi, quotationApi, invoiceApi } from '@/lib/api'
import type { PurchaseOrderResponse, QuotationResponse } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ShoppingCart, Plus, Eye, ArrowLeft, Loader2, FileOutput } from 'lucide-react'
import { toast } from 'sonner'

export function PurchaseOrderScreen() {
  const currentScreen = useAppStore((s) => s.currentScreen)
  if (currentScreen === 'po-detail') return <PODetail />
  return <POList />
}

function POList() {
  const navigateTo = useAppStore((s) => s.navigateTo)
  const selectItem = useAppStore((s) => s.selectItem)
  const [pos, setPos] = useState<PurchaseOrderResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [showCreate, setShowCreate] = useState(false)

  useEffect(() => {
    loadPOs()
  }, [statusFilter])

  const loadPOs = async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = {}
      if (statusFilter !== 'all') params.status = statusFilter
      const data = await purchaseOrderApi.getPurchaseOrders(params)
      setPos(data.purchaseOrders)
    } catch {
      toast.error('Failed to load purchase orders')
    } finally {
      setLoading(false)
    }
  }

  const statusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'draft': return 'bg-gray-100 text-gray-700'
      case 'issued': return 'bg-blue-100 text-blue-700'
      case 'delivered': return 'bg-amber-100 text-amber-700'
      case 'completed': return 'bg-emerald-100 text-emerald-700'
      case 'cancelled': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Purchase Orders</h1>
          <p className="text-sm text-muted-foreground">Track and manage purchase orders</p>
        </div>
        <Button className="bg-teal-600 hover:bg-teal-700 gap-2" onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4" /> Create PO
        </Button>
      </div>

      <Card className="shadow-sm border-0">
        <CardContent className="p-4">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="issued">Issued</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-0">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : pos.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground/40" />
              <p className="mt-3 text-sm text-muted-foreground">No purchase orders found</p>
            </div>
          ) : (
            <div className="max-h-[500px] overflow-y-auto custom-scrollbar">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>PO Number</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden md:table-cell">Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pos.map((po) => (
                    <TableRow key={po.id} className="cursor-pointer"
                      onClick={() => { selectItem(po.id); navigateTo('po-detail') }}
                    >
                      <TableCell className="font-mono text-sm font-medium">{po.poNumber}</TableCell>
                      <TableCell>{po.vendor?.name ?? '—'}</TableCell>
                      <TableCell className="text-right">₹{po.totalAmount.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`text-[10px] ${statusColor(po.status)}`}>{po.status}</Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">{new Date(po.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); selectItem(po.id); navigateTo('po-detail') }}>
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <CreatePODialog open={showCreate} onClose={() => setShowCreate(false)} onCreated={loadPOs} />
    </div>
  )
}

function CreatePODialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const user = useAppStore((s) => s.user)
  const [quotations, setQuotations] = useState<QuotationResponse[]>([])
  const [selectedQuotation, setSelectedQuotation] = useState('')
  const [paymentTerms, setPaymentTerms] = useState('Net 30')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      quotationApi.getQuotations({ status: 'accepted' }).then((d) => setQuotations(d.quotations)).catch(() => {})
    }
  }, [open])

  const handleSubmit = async () => {
    const q = quotations.find((q) => q.id === selectedQuotation)
    if (!q) {
      toast.error('Select an accepted quotation')
      return
    }
    setSaving(true)
    try {
      await purchaseOrderApi.createPurchaseOrder({
        rfqId: q.rfqId,
        quotationId: q.id,
        vendorId: q.vendorId,
        items: q.items,
        subtotal: q.totalPrice,
        taxRate: 18,
        paymentTerms,
        deliveryDate,
        createdBy: user?.id ?? 'unknown',
      })
      toast.success('Purchase Order created')
      onCreated()
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Create failed'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Purchase Order</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Select Accepted Quotation *</Label>
            <Select value={selectedQuotation} onValueChange={setSelectedQuotation}>
              <SelectTrigger><SelectValue placeholder="Choose quotation..." /></SelectTrigger>
              <SelectContent>
                {quotations.map((q) => (
                  <SelectItem key={q.id} value={q.id}>
                    {q.vendor?.name} — ₹{q.totalPrice.toLocaleString()} ({q.rfq?.title})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {quotations.length === 0 && (
              <p className="text-xs text-muted-foreground">No accepted quotations available. Accept a quotation first.</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Payment Terms</Label>
              <Input value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Delivery Date</Label>
              <Input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="bg-teal-600 hover:bg-teal-700" onClick={handleSubmit} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create PO
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PODetail() {
  const navigateTo = useAppStore((s) => s.navigateTo)
  const selectItem = useAppStore((s) => s.selectItem)
  const selectedItemId = useAppStore((s) => s.selectedItemId)
  const user = useAppStore((s) => s.user)
  const [po, setPo] = useState<PurchaseOrderResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    if (selectedItemId) loadPO()
  }, [selectedItemId])

  const loadPO = async () => {
    try {
      const data = await purchaseOrderApi.getPurchaseOrder(selectedItemId!)
      setPo(data.purchaseOrder)
    } catch {
      toast.error('Failed to load purchase order')
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async (newStatus: string) => {
    if (!po) return
    setUpdating(true)
    try {
      await purchaseOrderApi.updatePurchaseOrder(po.id, { status: newStatus })
      toast.success(`PO status updated to ${newStatus}`)
      loadPO()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Update failed'
      toast.error(msg)
    } finally {
      setUpdating(false)
    }
  }

  const handleGenerateInvoice = async () => {
    if (!po) return
    try {
      const invoice = await invoiceApi.createInvoice({
        purchaseOrderId: po.id,
        vendorId: po.vendorId,
        items: po.items,
        subtotal: po.subtotal,
        taxRate: po.taxRate,
        status: 'draft',
        dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      })
      toast.success('Invoice generated')
      selectItem(invoice.invoice.id)
      navigateTo('invoice-detail')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to generate invoice'
      toast.error(msg)
    }
  }

  const statusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'draft': return 'bg-gray-100 text-gray-700'
      case 'issued': return 'bg-blue-100 text-blue-700'
      case 'delivered': return 'bg-amber-100 text-amber-700'
      case 'completed': return 'bg-emerald-100 text-emerald-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getNextStatus = (status: string): string | null => {
    switch (status?.toLowerCase()) {
      case 'draft': return 'issued'
      case 'issued': return 'delivered'
      case 'delivered': return 'completed'
      default: return null
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-teal-600" /></div>
  }

  if (!po) {
    return <div className="text-center py-20 text-muted-foreground">Purchase order not found</div>
  }

  const nextStatus = getNextStatus(po.status)

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigateTo('purchase-orders')}><ArrowLeft className="h-4 w-4" /></Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{po.poNumber}</h1>
          <p className="text-sm text-muted-foreground">Purchase Order Details</p>
        </div>
        <Badge className={statusColor(po.status)}>{po.status}</Badge>
      </div>

      {/* PO Info */}
      <Card className="shadow-sm border-0">
        <CardContent className="p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div><span className="text-muted-foreground">Vendor:</span><p className="font-medium">{po.vendor?.name ?? '—'}</p></div>
            <div><span className="text-muted-foreground">RFQ:</span><p className="font-medium">{po.rfq?.title ?? '—'}</p></div>
            <div><span className="text-muted-foreground">Payment Terms:</span><p className="font-medium">{po.paymentTerms ?? '—'}</p></div>
            <div><span className="text-muted-foreground">Delivery Date:</span><p className="font-medium">{po.deliveryDate ? new Date(po.deliveryDate).toLocaleDateString() : '—'}</p></div>
          </div>
        </CardContent>
      </Card>

      {/* Items */}
      <Card className="shadow-sm border-0">
        <CardHeader className="pb-3"><CardTitle className="text-base">Items</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Unit Price</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {po.items?.map((item, i) => (
                <TableRow key={i}>
                  <TableCell>{item.name}</TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right">₹{item.unitPrice.toLocaleString()}</TableCell>
                  <TableCell className="text-right">₹{item.totalPrice.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Totals */}
      <Card className="shadow-sm border-0">
        <CardContent className="p-6">
          <div className="max-w-xs ml-auto space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>₹{po.subtotal.toLocaleString()}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">GST ({po.taxRate}%)</span><span>₹{po.taxAmount.toLocaleString()}</span></div>
            <div className="flex justify-between font-bold text-base border-t pt-2"><span>Total</span><span>₹{po.totalAmount.toLocaleString()}</span></div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <Card className="shadow-sm border-0">
        <CardContent className="p-6 flex flex-wrap gap-3">
          {nextStatus && (
            <Button
              className="bg-teal-600 hover:bg-teal-700 gap-2"
              onClick={() => handleStatusUpdate(nextStatus!)}
              disabled={updating}
            >
              {updating && <Loader2 className="h-4 w-4 animate-spin" />}
              Mark as {nextStatus?.charAt(0).toUpperCase() + nextStatus?.slice(1)}
            </Button>
          )}
          {po.status?.toLowerCase() === 'completed' && !po.invoice && (
            <Button variant="outline" className="gap-2" onClick={handleGenerateInvoice}>
              <FileOutput className="h-4 w-4" /> Generate Invoice
            </Button>
          )}
          {po.invoice && (
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => { selectItem(po.invoice!.id); navigateTo('invoice-detail') }}
            >
              <Eye className="h-4 w-4" /> View Invoice
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
