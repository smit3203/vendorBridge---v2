import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET: Get quotation by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const quotation = await db.quotation.findUnique({
      where: { id },
      include: {
        rfq: {
          select: { id: true, title: true, description: true, status: true, deadline: true, priority: true },
        },
        vendor: { select: { id: true, name: true, email: true, phone: true, rating: true } },
        submitter: { select: { id: true, name: true, email: true } },
        approvals: {
          include: {
            approver: { select: { id: true, name: true, email: true } },
          },
        },
        purchaseOrders: {
          include: {
            vendor: { select: { id: true, name: true } },
          },
        },
      },
    })

    if (!quotation) {
      return NextResponse.json({ error: 'Quotation not found' }, { status: 404 })
    }

    // Parse JSON fields
    const parsedQuotation = {
      ...quotation,
      items: JSON.parse(quotation.items || '[]'),
      purchaseOrders: quotation.purchaseOrders.map((po) => ({
        ...po,
        items: JSON.parse(po.items || '[]'),
      })),
    }

    return NextResponse.json({ quotation: parsedQuotation })
  } catch (error) {
    console.error('Get quotation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT: Update quotation
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const existingQuotation = await db.quotation.findUnique({ where: { id } })
    if (!existingQuotation) {
      return NextResponse.json({ error: 'Quotation not found' }, { status: 404 })
    }

    const updateData: Record<string, unknown> = {}
    if (body.items !== undefined) updateData.items = typeof body.items === 'string' ? body.items : JSON.stringify(body.items)
    if (body.totalPrice !== undefined) updateData.totalPrice = parseFloat(body.totalPrice)
    if (body.deliveryDays !== undefined) updateData.deliveryDays = parseInt(body.deliveryDays)
    if (body.notes !== undefined) updateData.notes = body.notes
    if (body.status !== undefined) updateData.status = body.status
    if (body.validUntil !== undefined) updateData.validUntil = body.validUntil ? new Date(body.validUntil) : null

    const quotation = await db.quotation.update({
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
        userId: existingQuotation.createdBy,
        action: 'QUOTATION_UPDATED',
        details: `Quotation for "${quotation.rfq.title}" updated to status: ${quotation.status}`,
        entityType: 'Quotation',
        entityId: quotation.id,
      },
    })

    // Parse JSON fields
    const parsedQuotation = {
      ...quotation,
      items: JSON.parse(quotation.items || '[]'),
    }

    return NextResponse.json({ quotation: parsedQuotation, message: 'Quotation updated successfully' })
  } catch (error) {
    console.error('Update quotation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE: Delete quotation
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const existingQuotation = await db.quotation.findUnique({
      where: { id },
      include: { rfq: { select: { title: true } }, vendor: { select: { name: true } } },
    })
    if (!existingQuotation) {
      return NextResponse.json({ error: 'Quotation not found' }, { status: 404 })
    }

    // Check if quotation has purchase orders
    const poCount = await db.purchaseOrder.count({ where: { quotationId: id } })
    if (poCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete quotation with existing purchase orders. Reject instead.' },
        { status: 400 }
      )
    }

    // Delete associated approvals
    await db.approval.deleteMany({ where: { quotationId: id } })

    await db.quotation.delete({ where: { id } })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'QUOTATION_DELETED',
        details: `Quotation from ${existingQuotation.vendor.name} for "${existingQuotation.rfq.title}" deleted`,
        entityType: 'Quotation',
        entityId: id,
      },
    })

    return NextResponse.json({ message: 'Quotation deleted successfully' })
  } catch (error) {
    console.error('Delete quotation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
