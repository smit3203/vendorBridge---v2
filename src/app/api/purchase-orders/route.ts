import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET: List purchase orders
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

    const purchaseOrders = await db.purchaseOrder.findMany({
      where,
      include: {
        rfq: { select: { id: true, title: true } },
        quotation: { select: { id: true, totalPrice: true } },
        vendor: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Parse JSON items
    const parsedPOs = purchaseOrders.map((po) => ({
      ...po,
      items: JSON.parse(po.items || '[]'),
    }))

    return NextResponse.json({ purchaseOrders: parsedPOs })
  } catch (error) {
    console.error('Get purchase orders error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST: Create purchase order (auto-generate PO number like PO-2024-001)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { rfqId, quotationId, vendorId, items, subtotal, taxRate, paymentTerms, deliveryDate, createdBy } = body

    if (!rfqId || !quotationId || !vendorId || !items || subtotal === undefined || !createdBy) {
      return NextResponse.json(
        { error: 'rfqId, quotationId, vendorId, items, subtotal, and createdBy are required' },
        { status: 400 }
      )
    }

    // Verify references
    const rfq = await db.rFQ.findUnique({ where: { id: rfqId } })
    if (!rfq) {
      return NextResponse.json({ error: 'RFQ not found' }, { status: 404 })
    }

    const quotation = await db.quotation.findUnique({ where: { id: quotationId } })
    if (!quotation) {
      return NextResponse.json({ error: 'Quotation not found' }, { status: 404 })
    }

    const vendor = await db.vendor.findUnique({ where: { id: vendorId } })
    if (!vendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })
    }

    const user = await db.user.findUnique({ where: { id: createdBy } })
    if (!user) {
      return NextResponse.json({ error: 'Creator user not found' }, { status: 404 })
    }

    // Auto-generate PO number: PO-{YEAR}-{NUMBER}
    const currentYear = new Date().getFullYear()
    const existingPOCount = await db.purchaseOrder.count()
    const poNumber = `PO-${currentYear}-${String(existingPOCount + 1).padStart(3, '0')}`

    // Calculate tax and total
    const parsedSubtotal = parseFloat(subtotal)
    const parsedTaxRate = taxRate !== undefined ? parseFloat(taxRate) : 18
    const taxAmount = (parsedSubtotal * parsedTaxRate) / 100
    const totalAmount = parsedSubtotal + taxAmount

    const purchaseOrder = await db.purchaseOrder.create({
      data: {
        poNumber,
        rfqId,
        quotationId,
        vendorId,
        items: typeof items === 'string' ? items : JSON.stringify(items),
        subtotal: parsedSubtotal,
        taxRate: parsedTaxRate,
        taxAmount,
        totalAmount,
        status: 'draft',
        paymentTerms: paymentTerms || null,
        deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
        createdBy,
      },
      include: {
        rfq: { select: { id: true, title: true } },
        quotation: { select: { id: true, totalPrice: true } },
        vendor: { select: { id: true, name: true, email: true } },
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        userId: createdBy,
        action: 'PURCHASE_ORDER_CREATED',
        details: `Purchase Order ${poNumber} created for vendor ${vendor.name}`,
        entityType: 'PurchaseOrder',
        entityId: purchaseOrder.id,
      },
    })

    // Return with parsed JSON
    const parsedPO = {
      ...purchaseOrder,
      items: JSON.parse(purchaseOrder.items || '[]'),
    }

    return NextResponse.json({ purchaseOrder: parsedPO, message: 'Purchase order created successfully' }, { status: 201 })
  } catch (error) {
    console.error('Create purchase order error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
