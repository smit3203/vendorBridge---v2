import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// PUT: Update approval (approve/reject with remarks)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status, remarks } = body

    if (!status || !['approved', 'rejected'].includes(status)) {
      return NextResponse.json({ error: 'Status must be "approved" or "rejected"' }, { status: 400 })
    }

    const existingApproval = await db.approval.findUnique({
      where: { id },
      include: {
        rfq: { select: { id: true, title: true } },
        quotation: {
          select: { id: true, totalPrice: true, vendor: { select: { name: true } } },
        },
        approver: { select: { id: true, name: true } },
      },
    })

    if (!existingApproval) {
      return NextResponse.json({ error: 'Approval not found' }, { status: 404 })
    }

    if (existingApproval.status !== 'pending') {
      return NextResponse.json({ error: 'Approval has already been processed' }, { status: 400 })
    }

    const approval = await db.approval.update({
      where: { id },
      data: {
        status,
        remarks: remarks || null,
      },
      include: {
        rfq: { select: { id: true, title: true } },
        quotation: {
          select: { id: true, totalPrice: true, vendor: { select: { name: true } } },
        },
        approver: { select: { id: true, name: true, email: true } },
      },
    })

    // If approved and there's a quotation, update quotation status to shortlisted
    if (status === 'approved' && existingApproval.quotationId) {
      await db.quotation.update({
        where: { id: existingApproval.quotationId },
        data: { status: 'shortlisted' },
      })
    }

    // Log activity
    await db.activityLog.create({
      data: {
        userId: existingApproval.approvedBy,
        action: status === 'approved' ? 'APPROVAL_APPROVED' : 'APPROVAL_REJECTED',
        details: `Approval ${status} for RFQ "${existingApproval.rfq.title}" by ${existingApproval.approver.name}${remarks ? ` - Remarks: ${remarks}` : ''}`,
        entityType: 'Approval',
        entityId: approval.id,
      },
    })

    return NextResponse.json({ approval, message: `Approval ${status} successfully` })
  } catch (error) {
    console.error('Update approval error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
