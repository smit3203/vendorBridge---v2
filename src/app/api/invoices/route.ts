import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET: List invoices
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || ''
    const vendorId = searchParams.get('vendorId') || ''

    const where: Record<string, unknown> = {}

    if (status) {
      where.status = status
    }

    if (vendorId) {
      where.vendorId = vendorId
    }

    const invoices = await db.invoice.findMany({
      where,
      include: {
        purchaseOrder: {
          select: { id: true, poNumber: true, vendor: { select: { id: true, name: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Parse JSON items
    const parsedInvoices = invoices.map((inv) => ({
      ...inv,
      items: JSON.parse(inv.items || '[]'),
    }))

    return NextResponse.json({ invoices: parsedInvoices })
  } catch (error) {
    console.error('Get invoices error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST: Create invoice from PO (auto-generate invoice number like INV-2024-001)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { purchaseOrderId, vendorId, items, subtotal, taxRate, status, dueDate } = body

    if (!purchaseOrderId || !vendorId || !items || subtotal === undefined) {
      return NextResponse.json(
        { error: 'purchaseOrderId, vendorId, items, and subtotal are required' },
        { status: 400 }
      )
    }

    // Verify purchase order exists
    const purchaseOrder = await db.purchaseOrder.findUnique({
      where: { id: purchaseOrderId },
      include: { vendor: { select: { name: true } } },
    })
    if (!purchaseOrder) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 })
    }

    // Check if invoice already exists for this PO
    const existingInvoice = await db.invoice.findUnique({
      where: { purchaseOrderId },
    })
    if (existingInvoice) {
      return NextResponse.json(
        { error: 'Invoice already exists for this purchase order' },
        { status: 409 })
    }

    // Verify vendor exists
    const vendor = await db.vendor.findUnique({ where: { id: vendorId } })
    if (!vendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })
    }

    // Auto-generate invoice number: INV-{YEAR}-{NUMBER}
    const currentYear = new Date().getFullYear()
    const existingInvoiceCount = await db.invoice.count()
    const invoiceNumber = `INV-${currentYear}-${String(existingInvoiceCount + 1).padStart(3, '0')}`

    // Calculate tax and total
    const parsedSubtotal = parseFloat(subtotal)
    const parsedTaxRate = taxRate !== undefined ? parseFloat(taxRate) : purchaseOrder.taxRate
    const taxAmount = (parsedSubtotal * parsedTaxRate) / 100
    const totalAmount = parsedSubtotal + taxAmount

    const invoice = await db.invoice.create({
      data: {
        invoiceNumber,
        purchaseOrderId,
        vendorId,
        items: typeof items === 'string' ? items : JSON.stringify(items),
        subtotal: parsedSubtotal,
        taxRate: parsedTaxRate,
        taxAmount,
        totalAmount,
        status: status || 'draft',
        dueDate: dueDate ? new Date(dueDate) : null,
      },
      include: {
        purchaseOrder: {
          select: { id: true, poNumber: true, vendor: { select: { name: true } } },
        },
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'INVOICE_CREATED',
        details: `Invoice ${invoiceNumber} created from PO ${purchaseOrder.poNumber}`,
        entityType: 'Invoice',
        entityId: invoice.id,
      },
    })

    // Return with parsed JSON
    const parsedInvoice = {
      ...invoice,
      items: JSON.parse(invoice.items || '[]'),
    }

    return NextResponse.json({ invoice: parsedInvoice, message: 'Invoice created successfully' }, { status: 201 })
  } catch (error) {
    console.error('Create invoice error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
