import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET: Get PO by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const purchaseOrder = await db.purchaseOrder.findUnique({
      where: { id },
      include: {
        rfq: { select: { id: true, title: true, description: true } },
        quotation: {
          select: { id: true, totalPrice: true, deliveryDays: true, notes: true },
        },
        vendor: { select: { id: true, name: true, email: true, phone: true, address: true, rating: true } },
        invoice: true,
      },
    })

    if (!purchaseOrder) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 })
    }

    // Parse JSON fields
    const parsedPO = {
      ...purchaseOrder,
      items: JSON.parse(purchaseOrder.items || '[]'),
      invoice: purchaseOrder.invoice ? {
        ...purchaseOrder.invoice,
        items: JSON.parse(purchaseOrder.invoice.items || '[]'),
      } : null,
    }

    return NextResponse.json({ purchaseOrder: parsedPO })
  } catch (error) {
    console.error('Get purchase order error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT: Update PO status
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const existingPO = await db.purchaseOrder.findUnique({
      where: { id },
      include: {
        vendor: { select: { name: true } },
      },
    })

    if (!existingPO) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 })
    }

    const updateData: Record<string, unknown> = {}
    if (body.status !== undefined) updateData.status = body.status
    if (body.items !== undefined) updateData.items = typeof body.items === 'string' ? body.items : JSON.stringify(body.items)
    if (body.subtotal !== undefined) updateData.subtotal = parseFloat(body.subtotal)
    if (body.taxRate !== undefined) {
      updateData.taxRate = parseFloat(body.taxRate)
      // Recalculate tax and total
      const subtotal = body.subtotal !== undefined ? parseFloat(body.subtotal) : existingPO.subtotal
      const taxRate = parseFloat(body.taxRate)
      updateData.taxAmount = (subtotal * taxRate) / 100
      updateData.totalAmount = subtotal + (subtotal * taxRate) / 100
    }
    if (body.paymentTerms !== undefined) updateData.paymentTerms = body.paymentTerms
    if (body.deliveryDate !== undefined) updateData.deliveryDate = body.deliveryDate ? new Date(body.deliveryDate) : null

    const purchaseOrder = await db.purchaseOrder.update({
      where: { id },
      data: updateData,
      include: {
        rfq: { select: { id: true, title: true } },
        vendor: { select: { id: true, name: true } },
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'PURCHASE_ORDER_UPDATED',
        details: `Purchase Order ${existingPO.poNumber} updated${body.status ? ` to status: ${body.status}` : ''}`,
        entityType: 'PurchaseOrder',
        entityId: purchaseOrder.id,
      },
    })

    // Parse JSON fields
    const parsedPO = {
      ...purchaseOrder,
      items: JSON.parse(purchaseOrder.items || '[]'),
    }

    return NextResponse.json({ purchaseOrder: parsedPO, message: 'Purchase order updated successfully' })
  } catch (error) {
    console.error('Update purchase order error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
