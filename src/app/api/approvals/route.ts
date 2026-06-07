import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET: List approvals (with optional filter by status, rfqId)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || ''
    const rfqId = searchParams.get('rfqId') || ''

    const where: Record<string, unknown> = {}

    if (status) {
      where.status = status
    }

    if (rfqId) {
      where.rfqId = rfqId
    }

    const approvals = await db.approval.findMany({
      where,
      include: {
        rfq: { select: { id: true, title: true, status: true } },
        quotation: {
          select: { id: true, totalPrice: true, vendor: { select: { id: true, name: true } } },
        },
        approver: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ approvals })
  } catch (error) {
    console.error('Get approvals error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST: Create approval
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { rfqId, quotationId, approvedBy, status, remarks, level } = body

    if (!rfqId || !approvedBy) {
      return NextResponse.json({ error: 'rfqId and approvedBy are required' }, { status: 400 })
    }

    // Verify RFQ exists
    const rfq = await db.rFQ.findUnique({ where: { id: rfqId } })
    if (!rfq) {
      return NextResponse.json({ error: 'RFQ not found' }, { status: 404 })
    }

    // Verify approver exists
    const user = await db.user.findUnique({ where: { id: approvedBy } })
    if (!user) {
      return NextResponse.json({ error: 'Approver user not found' }, { status: 404 })
    }

    // Verify quotation exists if provided
    if (quotationId) {
      const quotation = await db.quotation.findUnique({ where: { id: quotationId } })
      if (!quotation) {
        return NextResponse.json({ error: 'Quotation not found' }, { status: 404 })
      }
    }

    const approval = await db.approval.create({
      data: {
        rfqId,
        quotationId: quotationId || null,
        approvedBy,
        status: status || 'pending',
        remarks: remarks || null,
        level: level || 1,
      },
      include: {
        rfq: { select: { id: true, title: true } },
        quotation: {
          select: { id: true, totalPrice: true, vendor: { select: { name: true } } },
        },
        approver: { select: { id: true, name: true, email: true } },
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        userId: approvedBy,
        action: 'APPROVAL_CREATED',
        details: `Approval requested for RFQ "${rfq.title}" at level ${approval.level}`,
        entityType: 'Approval',
        entityId: approval.id,
      },
    })

    return NextResponse.json({ approval, message: 'Approval created successfully' }, { status: 201 })
  } catch (error) {
    console.error('Create approval error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
