'use client'

import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { invoiceApi } from '@/lib/api'
import type { InvoiceResponse } from '@/lib/api'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { FileOutput, Eye, ArrowLeft, Loader2, Printer, Download, Send, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'

export function InvoiceScreen() {
  const currentScreen = useAppStore((s) => s.currentScreen)
  if (currentScreen === 'invoice-detail') return <InvoiceDetail />
  return <InvoiceList />
}

function InvoiceList() {
  const navigateTo = useAppStore((s) => s.navigateTo)
  const selectItem = useAppStore((s) => s.selectItem)
  const [invoices, setInvoices] = useState<InvoiceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    loadInvoices()
  }, [statusFilter])

  const loadInvoices = async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = {}
      if (statusFilter !== 'all') params.status = statusFilter
      const data = await invoiceApi.getInvoices(params)
      setInvoices(data.invoices)
    } catch {
      toast.error('Failed to load invoices')
    } finally {
      setLoading(false)
    }
  }

  const statusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'draft': return 'bg-gray-100 text-gray-700'
      case 'sent': return 'bg-blue-100 text-blue-700'
      case 'paid': return 'bg-emerald-100 text-emerald-700'
      case 'overdue': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Invoices</h1>
          <p className="text-sm text-muted-foreground">Manage and track invoices</p>
        </div>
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
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-0">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : invoices.length === 0 ? (
            <div className="py-16 text-center">
              <FileOutput className="mx-auto h-12 w-12 text-muted-foreground/40" />
              <p className="mt-3 text-sm text-muted-foreground">No invoices found</p>
            </div>
          ) : (
            <div className="max-h-[500px] overflow-y-auto custom-scrollbar">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead className="hidden md:table-cell">PO #</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden lg:table-cell">Due Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((inv) => (
                    <TableRow key={inv.id} className="cursor-pointer"
                      onClick={() => { selectItem(inv.id); navigateTo('invoice-detail') }}
                    >
                      <TableCell className="font-mono text-sm font-medium">{inv.invoiceNumber}</TableCell>
                      <TableCell className="hidden md:table-cell font-mono text-sm">{inv.purchaseOrder?.poNumber ?? '—'}</TableCell>
                      <TableCell>{inv.purchaseOrder?.vendor?.name ?? '—'}</TableCell>
                      <TableCell className="text-right">₹{inv.totalAmount.toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`text-[10px] ${statusColor(inv.status)}`}>{inv.status}</Badge>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" className="h-8 w-8"
                          onClick={(e) => { e.stopPropagation(); selectItem(inv.id); navigateTo('invoice-detail') }}
                        >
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
    </div>
  )
}

function InvoiceDetail() {
  const navigateTo = useAppStore((s) => s.navigateTo)
  const selectedItemId = useAppStore((s) => s.selectedItemId)
  const [invoice, setInvoice] = useState<InvoiceResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (selectedItemId) loadInvoice()
  }, [selectedItemId])

  const loadInvoice = async () => {
    try {
      const data = await invoiceApi.getInvoice(selectedItemId!)
      setInvoice(data.invoice)
    } catch {
      toast.error('Failed to load invoice')
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async (newStatus: string) => {
    if (!invoice) return
    try {
      await invoiceApi.updateInvoice(invoice.id, {
        status: newStatus,
        ...(newStatus === 'paid' ? { paidDate: new Date().toISOString() } : {}),
      })
      toast.success(`Invoice marked as ${newStatus}`)
      loadInvoice()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Update failed'
      toast.error(msg)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadPDF = () => {
    window.print()
  }

  const handleSendEmail = () => {
    toast.success('Invoice email sent (simulated)')
  }

  const statusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'draft': return 'bg-gray-100 text-gray-700'
      case 'sent': return 'bg-blue-100 text-blue-700'
      case 'paid': return 'bg-emerald-100 text-emerald-700'
      case 'overdue': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-teal-600" /></div>
  }

  if (!invoice) {
    return <div className="text-center py-20 text-muted-foreground">Invoice not found</div>
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top bar - no-print */}
      <div className="no-print flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigateTo('invoices')}><ArrowLeft className="h-4 w-4" /></Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{invoice.invoiceNumber}</h1>
          <p className="text-sm text-muted-foreground">Invoice Details</p>
        </div>
        <Badge className={statusColor(invoice.status)}>{invoice.status}</Badge>
      </div>

      {/* Invoice Card */}
      <Card className="shadow-sm border-0" id="invoice-print">
        <CardContent className="p-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600">
                  <span className="text-white font-bold text-sm">VB</span>
                </div>
                <span className="text-lg font-bold">VendorBridge</span>
              </div>
              <p className="text-sm text-muted-foreground">Procurement &amp; Vendor Management</p>
            </div>
            <div className="text-right">
              <h2 className="text-2xl font-bold text-teal-700">INVOICE</h2>
              <p className="font-mono text-sm">{invoice.invoiceNumber}</p>
              <p className="text-sm text-muted-foreground mt-1">
                Date: {new Date(invoice.createdAt).toLocaleDateString()}
              </p>
              {invoice.dueDate && (
                <p className="text-sm text-muted-foreground">
                  Due: {new Date(invoice.dueDate).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          {/* Bill To */}
          <div className="mb-8 p-4 bg-muted/30 rounded-lg">
            <p className="text-xs font-semibold text-muted-foreground mb-1">BILL TO</p>
            <p className="font-medium">{invoice.purchaseOrder?.vendor?.name ?? 'Vendor'}</p>
            {invoice.purchaseOrder?.vendor?.email && (
              <p className="text-sm text-muted-foreground">{invoice.purchaseOrder.vendor.email}</p>
            )}
            {invoice.purchaseOrder?.vendor?.phone && (
              <p className="text-sm text-muted-foreground">{invoice.purchaseOrder.vendor.phone}</p>
            )}
            {invoice.purchaseOrder?.vendor?.address && (
              <p className="text-sm text-muted-foreground">{invoice.purchaseOrder.vendor.address}</p>
            )}
          </div>

          {/* PO Reference */}
          {invoice.purchaseOrder?.poNumber && (
            <div className="mb-6 text-sm">
              <span className="text-muted-foreground">Reference PO: </span>
              <span className="font-mono font-medium">{invoice.purchaseOrder.poNumber}</span>
              {invoice.purchaseOrder?.rfq?.title && (
                <span className="text-muted-foreground"> — {invoice.purchaseOrder.rfq.title}</span>
              )}
            </div>
          )}

          {/* Items Table */}
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="font-semibold">Item</TableHead>
                <TableHead className="text-right font-semibold">Qty</TableHead>
                <TableHead className="text-right font-semibold">Unit Price</TableHead>
                <TableHead className="text-right font-semibold">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoice.items?.map((item, i) => (
                <TableRow key={i}>
                  <TableCell>{item.name}</TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right">₹{item.unitPrice.toLocaleString()}</TableCell>
                  <TableCell className="text-right">₹{item.totalPrice.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Totals */}
          <div className="max-w-xs ml-auto mt-6 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>₹{invoice.subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">GST ({invoice.taxRate}%)</span>
              <span>₹{invoice.taxAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between font-bold text-lg border-t pt-2">
              <span>Total</span>
              <span>₹{invoice.totalAmount.toLocaleString()}</span>
            </div>
          </div>

          {invoice.paidDate && (
            <div className="mt-6 p-3 bg-emerald-50 rounded-lg text-sm text-emerald-700">
              <strong>Paid on:</strong> {new Date(invoice.paidDate).toLocaleDateString()}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Actions - no-print */}
      <Card className="shadow-sm border-0 no-print">
        <CardContent className="p-6 flex flex-wrap gap-3">
          {invoice.status?.toLowerCase() === 'draft' && (
            <Button className="bg-teal-600 hover:bg-teal-700 gap-2" onClick={() => handleStatusUpdate('sent')}>
              <Send className="h-4 w-4" /> Send Invoice
            </Button>
          )}
          {(invoice.status?.toLowerCase() === 'sent' || invoice.status?.toLowerCase() === 'overdue') && (
            <Button className="bg-emerald-600 hover:bg-emerald-700 gap-2" onClick={() => handleStatusUpdate('paid')}>
              <CheckCircle2 className="h-4 w-4" /> Mark as Paid
            </Button>
          )}
          <Button variant="outline" className="gap-2" onClick={handlePrint}>
            <Printer className="h-4 w-4" /> Print
          </Button>
          <Button variant="outline" className="gap-2" onClick={handleDownloadPDF}>
            <Download className="h-4 w-4" /> Download PDF
          </Button>
          <Button variant="outline" className="gap-2" onClick={handleSendEmail}>
            <Send className="h-4 w-4" /> Send Email
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
