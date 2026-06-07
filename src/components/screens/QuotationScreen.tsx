'use client'

import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { quotationApi, rfqApi, vendorApi } from '@/lib/api'
import type { QuotationResponse, RFQResponse, VendorResponse, QuotationItem } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Search, Plus, X, Loader2, Receipt, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'

export function QuotationScreen() {
  const currentScreen = useAppStore((s) => s.currentScreen)
  if (currentScreen === 'quotation-form') return <QuotationForm />
  if (currentScreen === 'quotation-comparison') return <QuotationComparison />
  return <QuotationList />
}

function QuotationList() {
  const navigateTo = useAppStore((s) => s.navigateTo)
  const [quotations, setQuotations] = useState<QuotationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [rfqs, setRfqs] = useState<RFQResponse[]>([])

  useEffect(() => {
    loadData()
  }, [statusFilter])

  const loadData = async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = {}
      if (statusFilter !== 'all') params.status = statusFilter
      const [qData, rData] = await Promise.all([
        quotationApi.getQuotations(params),
        rfqApi.getRFQs(),
      ])
      setQuotations(qData.quotations)
      setRfqs(rData.rfqs)
    } catch {
      toast.error('Failed to load quotations')
    } finally {
      setLoading(false)
    }
  }

  const filteredQuotations = quotations.filter((q) => {
    if (!search) return true
    const s = search.toLowerCase()
    return (
      q.rfq?.title?.toLowerCase().includes(s) ||
      q.vendor?.name?.toLowerCase().includes(s) ||
      q.status.toLowerCase().includes(s)
    )
  })

  const statusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'draft': return 'bg-gray-100 text-gray-700'
      case 'submitted': return 'bg-blue-100 text-blue-700'
      case 'shortlisted': return 'bg-amber-100 text-amber-700'
      case 'accepted': return 'bg-emerald-100 text-emerald-700'
      case 'rejected': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Quotations</h1>
          <p className="text-sm text-muted-foreground">Manage vendor quotations</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => navigateTo('quotation-comparison')}
          >
            Compare Quotations
          </Button>
          <Button
            className="bg-teal-600 hover:bg-teal-700 gap-2"
            onClick={() => navigateTo('quotation-form')}
          >
            <Plus className="h-4 w-4" /> Submit Quotation
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="shadow-sm border-0">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search quotations..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-36">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="shortlisted">Shortlisted</SelectItem>
                <SelectItem value="accepted">Accepted</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="shadow-sm border-0">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : filteredQuotations.length === 0 ? (
            <div className="py-16 text-center">
              <Receipt className="mx-auto h-12 w-12 text-muted-foreground/40" />
              <p className="mt-3 text-sm text-muted-foreground">No quotations found</p>
            </div>
          ) : (
            <div className="max-h-[500px] overflow-y-auto custom-scrollbar">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>RFQ</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead className="text-right">Total Price</TableHead>
                    <TableHead className="text-right">Delivery</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredQuotations.map((q) => (
                    <TableRow key={q.id}>
                      <TableCell className="font-medium">{q.rfq?.title ?? '—'}</TableCell>
                      <TableCell>{q.vendor?.name ?? '—'}</TableCell>
                      <TableCell className="text-right">₹{q.totalPrice.toLocaleString()}</TableCell>
                      <TableCell className="text-right">{q.deliveryDays} days</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`text-[10px] ${statusColor(q.status)}`}>{q.status}</Badge>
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

function QuotationForm() {
  const navigateTo = useAppStore((s) => s.navigateTo)
  const user = useAppStore((s) => s.user)
  const [saving, setSaving] = useState(false)
  const [rfqs, setRfqs] = useState<RFQResponse[]>([])
  const [vendors, setVendors] = useState<VendorResponse[]>([])
  const [selectedRFQ, setSelectedRFQ] = useState('')
  const [selectedVendor, setSelectedVendor] = useState('')
  const [deliveryDays, setDeliveryDays] = useState(7)
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<QuotationItem[]>([{ name: '', quantity: 1, unitPrice: 0, totalPrice: 0 }])

  useEffect(() => {
    rfqApi.getRFQs({ status: 'sent' }).then((d) => setRfqs(d.rfqs)).catch(() => {})
    vendorApi.getVendors({ status: 'active' }).then((d) => setVendors(d.vendors)).catch(() => {})
  }, [])

  const addItem = () => setItems([...items, { name: '', quantity: 1, unitPrice: 0, totalPrice: 0 }])
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i))
  const updateItem = (i: number, field: string, value: string | number) => {
    const newItems = [...items]
    const item = { ...newItems[i], [field]: value }
    if (field === 'quantity' || field === 'unitPrice') {
      item.totalPrice = (field === 'quantity' ? Number(value) : item.quantity) * (field === 'unitPrice' ? Number(value) : item.unitPrice)
    }
    newItems[i] = item
    setItems(newItems)
  }

  const totalQuotePrice = items.reduce((sum, i) => sum + i.totalPrice, 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedRFQ || !selectedVendor) {
      toast.error('Please select an RFQ and vendor')
      return
    }
    const validItems = items.filter((i) => i.name.trim() && i.unitPrice > 0)
    if (validItems.length === 0) {
      toast.error('Add at least one priced item')
      return
    }
    setSaving(true)
    try {
      await quotationApi.createQuotation({
        rfqId: selectedRFQ,
        vendorId: selectedVendor,
        items: validItems,
        totalPrice: totalQuotePrice,
        deliveryDays,
        notes,
        status: 'submitted',
        createdBy: user?.id ?? 'unknown',
      })
      toast.success('Quotation submitted')
      navigateTo('quotations')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Submit failed'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigateTo('quotations')}><ArrowLeft className="h-4 w-4" /></Button>
        <div>
          <h1 className="text-2xl font-bold">Submit Quotation</h1>
          <p className="text-sm text-muted-foreground">Add a new quotation for an RFQ</p>
        </div>
      </div>

      <Card className="shadow-sm border-0">
        <form onSubmit={handleSubmit}>
          <CardContent className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Select RFQ *</Label>
                <Select value={selectedRFQ} onValueChange={setSelectedRFQ}>
                  <SelectTrigger><SelectValue placeholder="Choose RFQ..." /></SelectTrigger>
                  <SelectContent>
                    {rfqs.map((r) => <SelectItem key={r.id} value={r.id}>{r.title}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Vendor *</Label>
                <Select value={selectedVendor} onValueChange={setSelectedVendor}>
                  <SelectTrigger><SelectValue placeholder="Choose vendor..." /></SelectTrigger>
                  <SelectContent>
                    {vendors.map((v) => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Delivery Days</Label>
                <Input type="number" min={1} value={deliveryDays} onChange={(e) => setDeliveryDays(parseInt(e.target.value) || 7)} />
              </div>
            </div>

            {/* Items */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <Label className="text-sm font-semibold">Items</Label>
                <Button type="button" variant="outline" size="sm" className="gap-1" onClick={addItem}>
                  <Plus className="h-3.5 w-3.5" /> Add Item
                </Button>
              </div>
              <div className="space-y-3">
                {items.map((item, i) => (
                  <div key={i} className="flex flex-col sm:flex-row gap-2 p-3 bg-muted/30 rounded-lg">
                    <Input placeholder="Item name" value={item.name} onChange={(e) => updateItem(i, 'name', e.target.value)} className="flex-1" />
                    <Input type="number" placeholder="Qty" value={item.quantity} onChange={(e) => updateItem(i, 'quantity', parseInt(e.target.value) || 0)} className="w-20" />
                    <Input type="number" placeholder="Unit price" value={item.unitPrice} onChange={(e) => updateItem(i, 'unitPrice', parseFloat(e.target.value) || 0)} className="w-28" />
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      = ₹{item.totalPrice.toLocaleString()}
                    </div>
                    <Button type="button" variant="ghost" size="icon" className="shrink-0 text-red-500" onClick={() => removeItem(i)} disabled={items.length <= 1}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
              <div className="mt-3 text-right font-semibold">
                Total: ₹{totalQuotePrice.toLocaleString()}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
            </div>
          </CardContent>

          <div className="flex items-center justify-end gap-3 p-6 pt-0">
            <Button type="button" variant="outline" onClick={() => navigateTo('quotations')}>Cancel</Button>
            <Button type="submit" className="bg-teal-600 hover:bg-teal-700" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Quotation
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

function QuotationComparison() {
  const navigateTo = useAppStore((s) => s.navigateTo)
  const [rfqs, setRfqs] = useState<RFQResponse[]>([])
  const [selectedRFQ, setSelectedRFQ] = useState('')
  const [quotations, setQuotations] = useState<QuotationResponse[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    rfqApi.getRFQs().then((d) => setRfqs(d.rfqs)).catch(() => {})
  }, [])

  useEffect(() => {
    if (selectedRFQ) loadQuotations()
  }, [selectedRFQ])

  const loadQuotations = async () => {
    setLoading(true)
    try {
      const data = await quotationApi.getQuotations({ rfqId: selectedRFQ })
      setQuotations(data.quotations)
    } catch {
      toast.error('Failed to load quotations')
    } finally {
      setLoading(false)
    }
  }

  const lowestPrice = Math.min(...quotations.map((q) => q.totalPrice), Infinity)
  const fastestDelivery = Math.min(...quotations.map((q) => q.deliveryDays), Infinity)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigateTo('quotations')}><ArrowLeft className="h-4 w-4" /></Button>
        <div>
          <h1 className="text-2xl font-bold">Compare Quotations</h1>
          <p className="text-sm text-muted-foreground">Side-by-side comparison of vendor quotations</p>
        </div>
      </div>

      <Card className="shadow-sm border-0">
        <CardContent className="p-4">
          <div className="max-w-md">
            <Label>Select RFQ</Label>
            <Select value={selectedRFQ} onValueChange={setSelectedRFQ}>
              <SelectTrigger><SelectValue placeholder="Choose RFQ to compare..." /></SelectTrigger>
              <SelectContent>
                {rfqs.map((r) => <SelectItem key={r.id} value={r.id}>{r.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="p-6 space-y-3">{[1, 2].map((i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
      ) : selectedRFQ && quotations.length === 0 ? (
        <Card className="shadow-sm border-0">
          <CardContent className="py-16 text-center">
            <p className="text-sm text-muted-foreground">No quotations found for this RFQ</p>
          </CardContent>
        </Card>
      ) : quotations.length > 0 ? (
        <Card className="shadow-sm border-0 overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[140px]">Criteria</TableHead>
                    {quotations.map((q) => (
                      <TableHead key={q.id} className="min-w-[160px] text-center">
                        {q.vendor?.name ?? 'Unknown'}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* Price rows */}
                  {quotations[0]?.items?.map((item, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      {quotations.map((q) => (
                        <TableCell key={q.id} className="text-center">
                          ₹{(q.items?.[i]?.totalPrice ?? 0).toLocaleString()}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/30">
                    <TableCell className="font-bold">Total Price</TableCell>
                    {quotations.map((q) => (
                      <TableCell key={q.id} className={`text-center font-bold ${q.totalPrice === lowestPrice ? 'text-emerald-600' : ''}`}>
                        ₹{q.totalPrice.toLocaleString()}
                        {q.totalPrice === lowestPrice && (
                          <Badge className="ml-2 bg-emerald-100 text-emerald-700 text-[10px]">Lowest</Badge>
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Delivery Days</TableCell>
                    {quotations.map((q) => (
                      <TableCell key={q.id} className={`text-center ${q.deliveryDays === fastestDelivery ? 'text-emerald-600 font-semibold' : ''}`}>
                        {q.deliveryDays} days
                        {q.deliveryDays === fastestDelivery && (
                          <Badge className="ml-2 bg-emerald-100 text-emerald-700 text-[10px]">Fastest</Badge>
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Rating</TableCell>
                    {quotations.map((q) => (
                      <TableCell key={q.id} className="text-center">
                        {q.vendor?.rating?.toFixed(1) ?? '—'} / 5
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Notes</TableCell>
                    {quotations.map((q) => (
                      <TableCell key={q.id} className="text-center text-sm text-muted-foreground">
                        {q.notes ?? '—'}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Status</TableCell>
                    {quotations.map((q) => (
                      <TableCell key={q.id} className="text-center">
                        <Badge variant="secondary" className="text-[10px]">{q.status}</Badge>
                      </TableCell>
                    ))}
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
