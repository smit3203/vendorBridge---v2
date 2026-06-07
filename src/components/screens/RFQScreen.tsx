'use client'

import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { rfqApi, vendorApi } from '@/lib/api'
import type { RFQResponse, VendorResponse, RFQItem } from '@/lib/api'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Search, Plus, Trash2, Eye, X, Loader2, FileText } from 'lucide-react'
import { toast } from 'sonner'

export function RFQScreen() {
  const currentScreen = useAppStore((s) => s.currentScreen)
  if (currentScreen === 'rfq-form') return <RFQForm />
  return <RFQList />
}

function RFQList() {
  const navigateTo = useAppStore((s) => s.navigateTo)
  const selectItem = useAppStore((s) => s.selectItem)
  const [rfqs, setRfqs] = useState<RFQResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [viewRFQ, setViewRFQ] = useState<RFQResponse | null>(null)

  useEffect(() => {
    loadRFQs()
  }, [search, statusFilter])

  const loadRFQs = async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = {}
      if (search) params.search = search
      if (statusFilter !== 'all') params.status = statusFilter
      const data = await rfqApi.getRFQs(params)
      setRfqs(data.rfqs)
    } catch {
      toast.error('Failed to load RFQs')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this RFQ?')) return
    try {
      await rfqApi.deleteRFQ(id)
      toast.success('RFQ deleted')
      loadRFQs()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Delete failed'
      toast.error(msg)
    }
  }

  const statusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'draft': return 'bg-gray-100 text-gray-700'
      case 'sent': return 'bg-blue-100 text-blue-700'
      case 'closed': return 'bg-emerald-100 text-emerald-700'
      case 'cancelled': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const priorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case 'low': return 'bg-gray-100 text-gray-700'
      case 'medium': return 'bg-amber-100 text-amber-700'
      case 'high': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Request for Quotations</h1>
          <p className="text-sm text-muted-foreground">Manage your RFQs and vendor requests</p>
        </div>
        <Button
          className="bg-teal-600 hover:bg-teal-700 gap-2"
          onClick={() => {
            selectItem(null)
            navigateTo('rfq-form')
          }}
        >
          <Plus className="h-4 w-4" /> Create RFQ
        </Button>
      </div>

      {/* Filters */}
      <Card className="shadow-sm border-0">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search RFQs..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-36">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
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
          ) : rfqs.length === 0 ? (
            <div className="py-16 text-center">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground/40" />
              <p className="mt-3 text-sm text-muted-foreground">No RFQs found</p>
              <Button variant="outline" className="mt-3 gap-2" onClick={() => navigateTo('rfq-form')}>
                <Plus className="h-4 w-4" /> Create your first RFQ
              </Button>
            </div>
          ) : (
            <div className="max-h-[500px] overflow-y-auto custom-scrollbar">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead className="hidden md:table-cell">Deadline</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden lg:table-cell">Items</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rfqs.map((rfq) => (
                    <TableRow key={rfq.id} className="cursor-pointer" onClick={() => setViewRFQ(rfq)}>
                      <TableCell className="font-medium">{rfq.title}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`text-[10px] ${priorityColor(rfq.priority)}`}>
                          {rfq.priority}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {new Date(rfq.deadline).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`text-[10px] ${statusColor(rfq.status)}`}>
                          {rfq.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">{rfq.items?.length ?? 0}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); setViewRFQ(rfq) }}>
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-700" onClick={(e) => { e.stopPropagation(); handleDelete(rfq.id) }}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View RFQ Dialog */}
      <Dialog open={!!viewRFQ} onOpenChange={() => setViewRFQ(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{viewRFQ?.title}</DialogTitle>
          </DialogHeader>
          {viewRFQ && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Badge className={statusColor(viewRFQ.status)}>{viewRFQ.status}</Badge>
                <Badge className={priorityColor(viewRFQ.priority)}>{viewRFQ.priority}</Badge>
              </div>
              {viewRFQ.description && <p className="text-sm text-muted-foreground">{viewRFQ.description}</p>}
              <div className="text-sm"><span className="font-medium">Deadline:</span> {new Date(viewRFQ.deadline).toLocaleDateString()}</div>

              <div>
                <h4 className="font-semibold text-sm mb-2">Items</h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead className="text-right">Unit Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewRFQ.items?.map((item, i) => (
                      <TableRow key={i}>
                        <TableCell>{item.name}{item.specifications ? ` (${item.specifications})` : ''}</TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell className="text-right">₹{item.unitPrice?.toLocaleString() ?? '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {viewRFQ.assignedVendors && viewRFQ.assignedVendors.length > 0 && (
                <div className="text-sm"><span className="font-medium">Assigned Vendors:</span> {viewRFQ.assignedVendors.length} vendor(s)</div>
              )}

              {viewRFQ.quotations && viewRFQ.quotations.length > 0 && (
                <div>
                  <h4 className="font-semibold text-sm mb-2">Quotations Received ({viewRFQ.quotations.length})</h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Vendor</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        <TableHead className="text-right">Delivery</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {viewRFQ.quotations.map((q) => (
                        <TableRow key={q.id}>
                          <TableCell>{q.vendor?.name ?? '—'}</TableCell>
                          <TableCell className="text-right">₹{q.totalPrice.toLocaleString()}</TableCell>
                          <TableCell className="text-right">{q.deliveryDays} days</TableCell>
                          <TableCell><Badge variant="secondary" className="text-[10px]">{q.status}</Badge></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function RFQForm() {
  const navigateTo = useAppStore((s) => s.navigateTo)
  const user = useAppStore((s) => s.user)
  const selectedItemId = useAppStore((s) => s.selectedItemId)
  const [loading, setLoading] = useState(!!selectedItemId)
  const [saving, setSaving] = useState(false)
  const [vendors, setVendors] = useState<VendorResponse[]>([])
  const [form, setForm] = useState({
    title: '',
    description: '',
    deadline: '',
    priority: 'medium',
    status: 'draft',
  })
  const [items, setItems] = useState<RFQItem[]>([{ name: '', quantity: 1, unitPrice: 0, specifications: '' }])
  const [assignedVendors, setAssignedVendors] = useState<string[]>([])

  useEffect(() => {
    vendorApi.getVendors({ status: 'active' }).then((d) => setVendors(d.vendors)).catch(() => {})
    if (selectedItemId) loadRFQ()
    else setLoading(false)
  }, [selectedItemId])

  const loadRFQ = async () => {
    try {
      const data = await rfqApi.getRFQ(selectedItemId!)
      const rfq = data.rfq
      setForm({
        title: rfq.title,
        description: rfq.description ?? '',
        deadline: rfq.deadline.split('T')[0],
        priority: rfq.priority,
        status: rfq.status,
      })
      setItems(rfq.items?.length ? rfq.items : [{ name: '', quantity: 1, unitPrice: 0, specifications: '' }])
      setAssignedVendors(rfq.assignedVendors ?? [])
    } catch {
      toast.error('Failed to load RFQ')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title || !form.deadline) {
      toast.error('Title and deadline are required')
      return
    }
    const validItems = items.filter((i) => i.name.trim())
    if (validItems.length === 0) {
      toast.error('Add at least one item')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...form,
        items: validItems,
        assignedVendors,
        createdBy: user?.id ?? 'unknown',
      }
      if (selectedItemId) {
        await rfqApi.updateRFQ(selectedItemId, payload)
        toast.success('RFQ updated')
      } else {
        await rfqApi.createRFQ(payload)
        toast.success('RFQ created')
      }
      navigateTo('rfqs')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Save failed'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const addItem = () => setItems([...items, { name: '', quantity: 1, unitPrice: 0, specifications: '' }])
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i))
  const updateItem = (i: number, field: keyof RFQItem, value: string | number) => {
    const newItems = [...items]
    newItems[i] = { ...newItems[i], [field]: value }
    setItems(newItems)
  }

  const toggleVendor = (id: string) => {
    setAssignedVendors((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]
    )
  }

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-teal-600" /></div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{selectedItemId ? 'Edit RFQ' : 'Create RFQ'}</h1>
        <p className="text-sm text-muted-foreground">
          {selectedItemId ? 'Update request for quotation' : 'Create a new request for quotation'}
        </p>
      </div>

      <Card className="shadow-sm border-0">
        <form onSubmit={handleSubmit}>
          <CardContent className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 sm:col-span-2">
                <Label>Title *</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="RFQ for office supplies" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Description</Label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
              </div>
              <div className="space-y-2">
                <Label>Deadline *</Label>
                <Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="sent">Sent</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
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
                    <Input placeholder="Specs" value={item.specifications ?? ''} onChange={(e) => updateItem(i, 'specifications', e.target.value)} className="w-32 hidden sm:block" />
                    <Button type="button" variant="ghost" size="icon" className="shrink-0 text-red-500" onClick={() => removeItem(i)} disabled={items.length <= 1}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Assigned Vendors */}
            <div>
              <Label className="text-sm font-semibold mb-3 block">Assign Vendors</Label>
              {vendors.length === 0 ? (
                <p className="text-sm text-muted-foreground">No active vendors available</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {vendors.map((v) => (
                    <Badge
                      key={v.id}
                      variant={assignedVendors.includes(v.id) ? 'default' : 'outline'}
                      className={`cursor-pointer transition-colors ${
                        assignedVendors.includes(v.id) ? 'bg-teal-600 hover:bg-teal-700' : 'hover:bg-muted'
                      }`}
                      onClick={() => toggleVendor(v.id)}
                    >
                      {v.name}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </CardContent>

          <div className="flex items-center justify-end gap-3 p-6 pt-0">
            <Button type="button" variant="outline" onClick={() => navigateTo('rfqs')}>Cancel</Button>
            <Button type="submit" className="bg-teal-600 hover:bg-teal-700" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {selectedItemId ? 'Update RFQ' : 'Create RFQ'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
