'use client'

import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { vendorApi } from '@/lib/api'
import type { VendorResponse } from '@/lib/api'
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
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Search, Plus, Star, Edit2, Trash2, Building2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

const categories = ['IT Services', 'Office Supplies', 'Logistics', 'Manufacturing', 'Consulting', 'Raw Materials', 'Equipment', 'Other']

export function VendorScreen() {
  const currentScreen = useAppStore((s) => s.currentScreen)
  const selectedItemId = useAppStore((s) => s.selectedItemId)

  if (currentScreen === 'vendor-form') {
    return <VendorForm vendorId={selectedItemId} />
  }
  return <VendorList />
}

function VendorList() {
  const navigateTo = useAppStore((s) => s.navigateTo)
  const selectItem = useAppStore((s) => s.selectItem)
  const [vendors, setVendors] = useState<VendorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    loadVendors()
  }, [search, categoryFilter, statusFilter])

  const loadVendors = async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = {}
      if (search) params.search = search
      if (categoryFilter !== 'all') params.category = categoryFilter
      if (statusFilter !== 'all') params.status = statusFilter
      const data = await vendorApi.getVendors(params)
      setVendors(data.vendors)
    } catch {
      toast.error('Failed to load vendors')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this vendor?')) return
    try {
      await vendorApi.deleteVendor(id)
      toast.success('Vendor deleted')
      loadVendors()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Delete failed'
      toast.error(msg)
    }
  }

  const statusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'bg-emerald-100 text-emerald-700'
      case 'inactive': return 'bg-gray-100 text-gray-700'
      case 'blacklisted': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Vendors</h1>
          <p className="text-sm text-muted-foreground">Manage your vendor directory</p>
        </div>
        <Button
          className="bg-teal-600 hover:bg-teal-700 gap-2"
          onClick={() => {
            selectItem(null)
            navigateTo('vendor-form')
          }}
        >
          <Plus className="h-4 w-4" /> Add Vendor
        </Button>
      </div>

      {/* Filters */}
      <Card className="shadow-sm border-0">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search vendors..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-36">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="blacklisted">Blacklisted</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="shadow-sm border-0">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : vendors.length === 0 ? (
            <div className="py-16 text-center">
              <Building2 className="mx-auto h-12 w-12 text-muted-foreground/40" />
              <p className="mt-3 text-sm text-muted-foreground">No vendors found</p>
              <Button
                variant="outline"
                className="mt-3 gap-2"
                onClick={() => { selectItem(null); navigateTo('vendor-form') }}
              >
                <Plus className="h-4 w-4" /> Add your first vendor
              </Button>
            </div>
          ) : (
            <div className="max-h-[500px] overflow-y-auto custom-scrollbar">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden md:table-cell">Category</TableHead>
                    <TableHead className="hidden sm:table-cell">Email</TableHead>
                    <TableHead className="hidden lg:table-cell">Phone</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vendors.map((v) => (
                    <TableRow key={v.id} className="cursor-pointer"
                      onClick={() => { selectItem(v.id); navigateTo('vendor-form') }}
                    >
                      <TableCell className="font-medium">{v.name}</TableCell>
                      <TableCell className="hidden md:table-cell">{v.category}</TableCell>
                      <TableCell className="hidden sm:table-cell">{v.email}</TableCell>
                      <TableCell className="hidden lg:table-cell">{v.phone}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`text-[10px] ${statusColor(v.status)}`}>
                          {v.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <StarRating rating={v.rating} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={(e) => {
                              e.stopPropagation()
                              selectItem(v.id)
                              navigateTo('vendor-form')
                            }}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-500 hover:text-red-700"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDelete(v.id)
                            }}
                          >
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
    </div>
  )
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`h-3 w-3 ${i <= Math.round(rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
        />
      ))}
      <span className="ml-1 text-xs text-muted-foreground">{rating.toFixed(1)}</span>
    </div>
  )
}

function VendorForm({ vendorId }: { vendorId: string | null }) {
  const navigateTo = useAppStore((s) => s.navigateTo)
  const [loading, setLoading] = useState(!!vendorId)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    category: 'IT Services',
    gstNumber: '',
    address: '',
    contactPerson: '',
    bankName: '',
    bankAccount: '',
    status: 'active',
    rating: 3,
    notes: '',
  })

  useEffect(() => {
    if (vendorId) {
      loadVendor()
    }
  }, [vendorId])

  const loadVendor = async () => {
    try {
      const data = await vendorApi.getVendor(vendorId!)
      const v = data.vendor
      setForm({
        name: v.name,
        email: v.email,
        phone: v.phone,
        category: v.category,
        gstNumber: v.gstNumber ?? '',
        address: v.address ?? '',
        contactPerson: v.contactPerson ?? '',
        bankName: v.bankName ?? '',
        bankAccount: v.bankAccount ?? '',
        status: v.status,
        rating: v.rating,
        notes: v.notes ?? '',
      })
    } catch {
      toast.error('Failed to load vendor')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.email || !form.phone) {
      toast.error('Name, email, and phone are required')
      return
    }
    setSaving(true)
    try {
      if (vendorId) {
        await vendorApi.updateVendor(vendorId, form)
        toast.success('Vendor updated')
      } else {
        await vendorApi.createVendor(form)
        toast.success('Vendor created')
      }
      navigateTo('vendors')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Save failed'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const updateField = (field: string, value: string | number) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{vendorId ? 'Edit Vendor' : 'Add Vendor'}</h1>
        <p className="text-sm text-muted-foreground">
          {vendorId ? 'Update vendor information' : 'Add a new vendor to your directory'}
        </p>
      </div>

      <Card className="shadow-sm border-0">
        <form onSubmit={handleSubmit}>
          <CardContent className="p-6 space-y-6">
            {/* Basic Info */}
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">Basic Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Name *</Label>
                  <Input value={form.name} onChange={(e) => updateField('name', e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Email *</Label>
                  <Input type="email" value={form.email} onChange={(e) => updateField('email', e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Phone *</Label>
                  <Input value={form.phone} onChange={(e) => updateField('phone', e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={form.category} onValueChange={(v) => updateField('category', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>GST Number</Label>
                  <Input value={form.gstNumber} onChange={(e) => updateField('gstNumber', e.target.value)} placeholder="29AAACR1234F1ZG" />
                </div>
                <div className="space-y-2">
                  <Label>Contact Person</Label>
                  <Input value={form.contactPerson} onChange={(e) => updateField('contactPerson', e.target.value)} />
                </div>
              </div>
            </div>

            {/* Address */}
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">Address</h3>
              <div className="space-y-2">
                <Textarea value={form.address} onChange={(e) => updateField('address', e.target.value)} placeholder="Full address..." rows={2} />
              </div>
            </div>

            {/* Bank Details */}
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">Bank Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Bank Name</Label>
                  <Input value={form.bankName} onChange={(e) => updateField('bankName', e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Account Number</Label>
                  <Input value={form.bankAccount} onChange={(e) => updateField('bankAccount', e.target.value)} />
                </div>
              </div>
            </div>

            {/* Status & Rating */}
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">Status & Rating</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={(v) => updateField('status', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="blacklisted">Blacklisted</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Rating (1-5)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={5}
                    value={form.rating}
                    onChange={(e) => updateField('rating', parseInt(e.target.value) || 3)}
                  />
                </div>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={(e) => updateField('notes', e.target.value)} rows={3} />
            </div>
          </CardContent>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 p-6 pt-0">
            <Button type="button" variant="outline" onClick={() => navigateTo('vendors')}>
              Cancel
            </Button>
            <Button type="submit" className="bg-teal-600 hover:bg-teal-700" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {vendorId ? 'Update Vendor' : 'Create Vendor'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
