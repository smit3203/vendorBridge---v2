import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET: Get RFQ by ID (include quotations)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const rfq = await db.rFQ.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, name: true, email: true, role: true } },
        quotations: {
          include: {
            vendor: { select: { id: true, name: true, email: true, rating: true } },
            submitter: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        approvals: {
          include: {
            approver: { select: { id: true, name: true, email: true } },
          },
          orderBy: { level: 'asc' },
        },
        purchaseOrders: {
          include: {
            vendor: { select: { id: true, name: true } },
          },
        },
      },
    })

    if (!rfq) {
      return NextResponse.json({ error: 'RFQ not found' }, { status: 404 })
    }

    // Parse JSON string fields
    const parsedRfq = {
      ...rfq,
      items: JSON.parse(rfq.items || '[]'),
      assignedVendors: JSON.parse(rfq.assignedVendors || '[]'),
      quotations: rfq.quotations.map((q) => ({
        ...q,
        items: JSON.parse(q.items || '[]'),
      })),
      purchaseOrders: rfq.purchaseOrders.map((po) => ({
        ...po,
        items: JSON.parse(po.items || '[]'),
      })),
    }

    return NextResponse.json({ rfq: parsedRfq })
  } catch (error) {
    console.error('Get RFQ error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT: Update RFQ
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const existingRfq = await db.rFQ.findUnique({ where: { id } })
    if (!existingRfq) {
      return NextResponse.json({ error: 'RFQ not found' }, { status: 404 })
    }

    const updateData: Record<string, unknown> = {}
    if (body.title !== undefined) updateData.title = body.title
    if (body.description !== undefined) updateData.description = body.description
    if (body.items !== undefined) updateData.items = typeof body.items === 'string' ? body.items : JSON.stringify(body.items)
    if (body.deadline !== undefined) updateData.deadline = new Date(body.deadline)
    if (body.status !== undefined) updateData.status = body.status
    if (body.priority !== undefined) updateData.priority = body.priority
    if (body.assignedVendors !== undefined) updateData.assignedVendors = typeof body.assignedVendors === 'string' ? body.assignedVendors : JSON.stringify(body.assignedVendors)
    if (body.attachments !== undefined) updateData.attachments = body.attachments

    const rfq = await db.rFQ.update({
      where: { id },
      data: updateData,
      include: {
        creator: { select: { id: true, name: true, email: true } },
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        userId: existingRfq.createdBy,
        action: 'RFQ_UPDATED',
        details: `RFQ "${rfq.title}" updated`,
        entityType: 'RFQ',
        entityId: rfq.id,
      },
    })

    // Parse JSON fields
    const parsedRfq = {
      ...rfq,
      items: JSON.parse(rfq.items || '[]'),
      assignedVendors: JSON.parse(rfq.assignedVendors || '[]'),
    }

    return NextResponse.json({ rfq: parsedRfq, message: 'RFQ updated successfully' })
  } catch (error) {
    console.error('Update RFQ error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE: Delete RFQ
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const existingRfq = await db.rFQ.findUnique({ where: { id } })
    if (!existingRfq) {
      return NextResponse.json({ error: 'RFQ not found' }, { status: 404 })
    }

    // Check if RFQ has quotations
    const quotationCount = await db.quotation.count({ where: { rfqId: id } })
    if (quotationCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete RFQ with existing quotations. Cancel instead.' },
        { status: 400 }
      )
    }

    // Delete associated approvals first
    await db.approval.deleteMany({ where: { rfqId: id } })

    await db.rFQ.delete({ where: { id } })

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'RFQ_DELETED',
        details: `RFQ "${existingRfq.title}" deleted`,
        entityType: 'RFQ',
        entityId: id,
      },
    })

    return NextResponse.json({ message: 'RFQ deleted successfully' })
  } catch (error) {
    console.error('Delete RFQ error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
