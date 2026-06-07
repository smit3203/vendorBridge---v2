// ============================================================
// VendorBridge ERP - Typed API Client
// ============================================================

const API_BASE = '/api'

// ── Helper ──────────────────────────────────────────────────
class ApiError extends Error {
  status: number
  data: unknown

  constructor(status: number, data: unknown) {
    const message =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: unknown }).error)
        : `API Error ${status}`
    super(message)
    this.status = status
    this.data = data
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${path}`
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  }

  const res = await fetch(url, { ...options, headers })

  if (!res.ok) {
    let data: unknown
    try {
      data = await res.json()
    } catch {
      data = null
    }
    throw new ApiError(res.status, data)
  }

  return res.json() as Promise<T>
}

// ── Type definitions ────────────────────────────────────────

export interface UserResponse {
  id: string
  email: string
  name: string
  role: string
  avatar?: string | null
  phone?: string | null
  createdAt: string
  updatedAt: string
}

export interface VendorResponse {
  id: string
  name: string
  email: string
  phone: string
  category: string
  gstNumber?: string | null
  address?: string | null
  status: string
  rating: number
  contactPerson?: string | null
  bankName?: string | null
  bankAccount?: string | null
  notes?: string | null
  createdAt: string
  updatedAt: string
  quotations?: QuotationResponse[]
}

export interface RFQItem {
  name: string
  quantity: number
  unitPrice: number
  specifications?: string
}

export interface RFQResponse {
  id: string
  title: string
  description?: string | null
  items: RFQItem[]
  deadline: string
  status: string
  priority: string
  assignedVendors: string[]
  attachments?: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
  creator?: { id: string; name: string; email: string; role?: string }
  quotations?: QuotationResponse[]
  approvals?: ApprovalResponse[]
  purchaseOrders?: PurchaseOrderResponse[]
}

export interface QuotationItem {
  name: string
  quantity: number
  unitPrice: number
  totalPrice: number
}

export interface QuotationResponse {
  id: string
  rfqId: string
  vendorId: string
  items: QuotationItem[]
  totalPrice: number
  deliveryDays: number
  notes?: string | null
  status: string
  validUntil?: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
  rfq?: { id: string; title: string; status?: string; deadline?: string; description?: string; priority?: string }
  vendor?: { id: string; name: string; email?: string; phone?: string; rating?: number }
  submitter?: { id: string; name: string; email?: string }
  approvals?: ApprovalResponse[]
  purchaseOrders?: PurchaseOrderResponse[]
}

export interface ApprovalResponse {
  id: string
  rfqId: string
  quotationId?: string | null
  approvedBy: string
  status: string
  remarks?: string | null
  level: number
  createdAt: string
  updatedAt: string
  rfq?: { id: string; title: string; status?: string }
  quotation?: { id: string; totalPrice: number; vendor?: { id: string; name: string } }
  approver?: { id: string; name: string; email: string; role?: string }
}

export interface PurchaseOrderResponse {
  id: string
  poNumber: string
  rfqId: string
  quotationId: string
  vendorId: string
  items: QuotationItem[]
  subtotal: number
  taxRate: number
  taxAmount: number
  totalAmount: number
  status: string
  paymentTerms?: string | null
  deliveryDate?: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
  rfq?: { id: string; title: string; description?: string }
  quotation?: { id: string; totalPrice: number; deliveryDays?: number; notes?: string }
  vendor?: { id: string; name: string; email?: string; phone?: string; address?: string; rating?: number }
  invoice?: InvoiceResponse
}

export interface InvoiceResponse {
  id: string
  invoiceNumber: string
  purchaseOrderId: string
  vendorId: string
  items: QuotationItem[]
  subtotal: number
  taxRate: number
  taxAmount: number
  totalAmount: number
  status: string
  dueDate?: string | null
  paidDate?: string | null
  createdAt: string
  updatedAt: string
  purchaseOrder?: {
    id: string
    poNumber: string
    rfq?: { id: string; title: string }
    vendor?: { id: string; name: string; email?: string; phone?: string; address?: string }
  }
}

export interface ActivityLogResponse {
  id: string
  userId?: string | null
  action: string
  details?: string | null
  entityType?: string | null
  entityId?: string | null
  createdAt: string
  user?: { id: string; name: string; email: string; role: string; avatar?: string | null } | null
}

export interface ReportsResponse {
  stats: {
    totalVendors: number
    activeVendors: number
    totalRFQs: number
    activeRFQs: number
    draftRFQs: number
    closedRFQs: number
    totalQuotations: number
    pendingQuotations: number
    shortlistedQuotations: number
    acceptedQuotations: number
    pendingApprovals: number
    approvedApprovals: number
    rejectedApprovals: number
    totalPurchaseOrders: number
    draftPOs: number
    issuedPOs: number
    deliveredPOs: number
    completedPOs: number
    totalInvoices: number
    paidInvoices: number
    overdueInvoices: number
    totalSpend: number
    totalInvoiced: number
    totalPaid: number
  }
  monthlyTrends: Array<{
    month: string
    rfqs: number
    purchaseOrders: number
    spend: number
    newVendors: number
  }>
  vendorsByCategory: Array<{ category: string; count: number }>
  recentActivity: ActivityLogResponse[]
}

// ── Auth ────────────────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string) =>
    request<{ user: UserResponse; message: string }>('/auth', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (data: {
    email: string
    name: string
    password: string
    role?: string
    phone?: string
  }) =>
    request<{ user: UserResponse; message: string }>('/auth', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  forgotPassword: (email: string) =>
    request<{ message: string }>('/auth', {
      method: 'PATCH',
      body: JSON.stringify({ email }),
    }),
}

// ── Vendors ─────────────────────────────────────────────────

export const vendorApi = {
  getVendors: (params?: {
    search?: string
    category?: string
    status?: string
  }) => {
    const searchParams = new URLSearchParams()
    if (params?.search) searchParams.set('search', params.search)
    if (params?.category) searchParams.set('category', params.category)
    if (params?.status) searchParams.set('status', params.status)
    const query = searchParams.toString()
    return request<{ vendors: VendorResponse[] }>(
      `/vendors${query ? `?${query}` : ''}`
    )
  },

  getVendor: (id: string) =>
    request<{ vendor: VendorResponse }>(`/vendors/${id}`),

  createVendor: (data: {
    name: string
    email: string
    phone: string
    category: string
    gstNumber?: string
    address?: string
    contactPerson?: string
    bankName?: string
    bankAccount?: string
    notes?: string
    status?: string
    rating?: number
  }) =>
    request<{ vendor: VendorResponse; message: string }>('/vendors', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateVendor: (
    id: string,
    data: {
      name?: string
      email?: string
      phone?: string
      category?: string
      gstNumber?: string
      address?: string
      contactPerson?: string
      bankName?: string
      bankAccount?: string
      notes?: string
      status?: string
      rating?: number
    }
  ) =>
    request<{ vendor: VendorResponse; message: string }>(`/vendors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteVendor: (id: string) =>
    request<{ message: string }>(`/vendors/${id}`, {
      method: 'DELETE',
    }),
}

// ── RFQs ────────────────────────────────────────────────────

export const rfqApi = {
  getRFQs: (params?: { status?: string; priority?: string; search?: string }) => {
    const searchParams = new URLSearchParams()
    if (params?.status) searchParams.set('status', params.status)
    if (params?.priority) searchParams.set('priority', params.priority)
    if (params?.search) searchParams.set('search', params.search)
    const query = searchParams.toString()
    return request<{ rfqs: RFQResponse[] }>(`/rfqs${query ? `?${query}` : ''}`)
  },

  getRFQ: (id: string) =>
    request<{ rfq: RFQResponse }>(`/rfqs/${id}`),

  createRFQ: (data: {
    title: string
    description?: string
    items: RFQItem[]
    deadline: string
    status?: string
    priority?: string
    assignedVendors?: string[]
    attachments?: string
    createdBy: string
  }) =>
    request<{ rfq: RFQResponse; message: string }>('/rfqs', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateRFQ: (
    id: string,
    data: {
      title?: string
      description?: string
      items?: RFQItem[]
      deadline?: string
      status?: string
      priority?: string
      assignedVendors?: string[]
      attachments?: string
    }
  ) =>
    request<{ rfq: RFQResponse; message: string }>(`/rfqs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteRFQ: (id: string) =>
    request<{ message: string }>(`/rfqs/${id}`, {
      method: 'DELETE',
    }),
}

// ── Quotations ──────────────────────────────────────────────

export const quotationApi = {
  getQuotations: (params?: {
    rfqId?: string
    vendorId?: string
    status?: string
  }) => {
    const searchParams = new URLSearchParams()
    if (params?.rfqId) searchParams.set('rfqId', params.rfqId)
    if (params?.vendorId) searchParams.set('vendorId', params.vendorId)
    if (params?.status) searchParams.set('status', params.status)
    const query = searchParams.toString()
    return request<{ quotations: QuotationResponse[] }>(
      `/quotations${query ? `?${query}` : ''}`
    )
  },

  getQuotation: (id: string) =>
    request<{ quotation: QuotationResponse }>(`/quotations/${id}`),

  createQuotation: (data: {
    rfqId: string
    vendorId: string
    items: QuotationItem[]
    totalPrice: number
    deliveryDays: number
    notes?: string
    status?: string
    validUntil?: string
    createdBy: string
  }) =>
    request<{ quotation: QuotationResponse; message: string }>('/quotations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateQuotation: (
    id: string,
    data: {
      items?: QuotationItem[]
      totalPrice?: number
      deliveryDays?: number
      notes?: string
      status?: string
      validUntil?: string
    }
  ) =>
    request<{ quotation: QuotationResponse; message: string }>(
      `/quotations/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      }
    ),

  deleteQuotation: (id: string) =>
    request<{ message: string }>(`/quotations/${id}`, {
      method: 'DELETE',
    }),
}

// ── Approvals ───────────────────────────────────────────────

export const approvalApi = {
  getApprovals: (params?: { status?: string; rfqId?: string }) => {
    const searchParams = new URLSearchParams()
    if (params?.status) searchParams.set('status', params.status)
    if (params?.rfqId) searchParams.set('rfqId', params.rfqId)
    const query = searchParams.toString()
    return request<{ approvals: ApprovalResponse[] }>(
      `/approvals${query ? `?${query}` : ''}`
    )
  },

  createApproval: (data: {
    rfqId: string
    quotationId?: string
    approvedBy: string
    status?: string
    remarks?: string
    level?: number
  }) =>
    request<{ approval: ApprovalResponse; message: string }>('/approvals', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateApproval: (
    id: string,
    data: { status: 'approved' | 'rejected'; remarks?: string }
  ) =>
    request<{ approval: ApprovalResponse; message: string }>(
      `/approvals/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      }
    ),
}

// ── Purchase Orders ─────────────────────────────────────────

export const purchaseOrderApi = {
  getPurchaseOrders: (params?: { status?: string; vendorId?: string }) => {
    const searchParams = new URLSearchParams()
    if (params?.status) searchParams.set('status', params.status)
    if (params?.vendorId) searchParams.set('vendorId', params.vendorId)
    const query = searchParams.toString()
    return request<{ purchaseOrders: PurchaseOrderResponse[] }>(
      `/purchase-orders${query ? `?${query}` : ''}`
    )
  },

  getPurchaseOrder: (id: string) =>
    request<{ purchaseOrder: PurchaseOrderResponse }>(
      `/purchase-orders/${id}`
    ),

  createPurchaseOrder: (data: {
    rfqId: string
    quotationId: string
    vendorId: string
    items: QuotationItem[]
    subtotal: number
    taxRate?: number
    paymentTerms?: string
    deliveryDate?: string
    createdBy: string
  }) =>
    request<{ purchaseOrder: PurchaseOrderResponse; message: string }>(
      '/purchase-orders',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    ),

  updatePurchaseOrder: (
    id: string,
    data: {
      status?: string
      items?: QuotationItem[]
      subtotal?: number
      taxRate?: number
      paymentTerms?: string
      deliveryDate?: string
    }
  ) =>
    request<{ purchaseOrder: PurchaseOrderResponse; message: string }>(
      `/purchase-orders/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      }
    ),
}

// ── Invoices ────────────────────────────────────────────────

export const invoiceApi = {
  getInvoices: (params?: { status?: string; vendorId?: string }) => {
    const searchParams = new URLSearchParams()
    if (params?.status) searchParams.set('status', params.status)
    if (params?.vendorId) searchParams.set('vendorId', params.vendorId)
    const query = searchParams.toString()
    return request<{ invoices: InvoiceResponse[] }>(
      `/invoices${query ? `?${query}` : ''}`
    )
  },

  getInvoice: (id: string) =>
    request<{ invoice: InvoiceResponse }>(`/invoices/${id}`),

  createInvoice: (data: {
    purchaseOrderId: string
    vendorId: string
    items: QuotationItem[]
    subtotal: number
    taxRate?: number
    status?: string
    dueDate?: string
  }) =>
    request<{ invoice: InvoiceResponse; message: string }>('/invoices', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateInvoice: (
    id: string,
    data: {
      items?: QuotationItem[]
      subtotal?: number
      taxRate?: number
      status?: string
      dueDate?: string
      paidDate?: string
    }
  ) =>
    request<{ invoice: InvoiceResponse; message: string }>(`/invoices/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
}

// ── Activity Logs ───────────────────────────────────────────

export const activityLogApi = {
  getActivityLogs: (params?: {
    entityType?: string
    action?: string
    userId?: string
    page?: number
    limit?: number
  }) => {
    const searchParams = new URLSearchParams()
    if (params?.entityType) searchParams.set('entityType', params.entityType)
    if (params?.action) searchParams.set('action', params.action)
    if (params?.userId) searchParams.set('userId', params.userId)
    if (params?.page) searchParams.set('page', String(params.page))
    if (params?.limit) searchParams.set('limit', String(params.limit))
    const query = searchParams.toString()
    return request<{
      logs: ActivityLogResponse[]
      pagination: { page: number; limit: number; total: number; totalPages: number }
    }>(`/activity-logs${query ? `?${query}` : ''}`)
  },
}

// ── Reports ─────────────────────────────────────────────────

export const reportApi = {
  getReports: () => request<ReportsResponse>('/reports'),
}

// ── Seed ────────────────────────────────────────────────────

export const seedApi = {
  seedDatabase: () =>
    request<{
      message: string
      data: {
        users: number
        vendors: number
        rfqs: number
        quotations: number
        approvals: number
        purchaseOrders: number
        invoices: number
        activityLogs: number
      }
      credentials: Record<
        string,
        { email: string; password: string }
      >
    }>('/seed', { method: 'POST' }),
}
