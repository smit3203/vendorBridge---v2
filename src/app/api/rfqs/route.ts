import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET: List all RFQs (with optional filter by status)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || ''
    const priority = searchParams.get('priority') || ''
    const search = searchParams.get('search') || ''

    const where: Record<string, unknown> = {}

    if (status) {
      where.status = status
    }

    if (priority) {
      where.priority = priority
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
      ]
    }

    const rfqs = await db.rFQ.findMany({
      where,
      include: {
        creator: { select: { id: true, name: true, email: true } },
        quotations: { select: { id: true, totalPrice: true, status: true, vendorId: true } },
        approvals: { select: { id: true, status: true, level: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Parse JSON string fields for each RFQ
    const parsedRfqs = rfqs.map((rfq) => ({
      ...rfq,
      items: JSON.parse(rfq.items || '[]'),
      assignedVendors: JSON.parse(rfq.assignedVendors || '[]'),
    }))

    return NextResponse.json({ rfqs: parsedRfqs })
  } catch (error) {
    console.error('Get RFQs error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST: Create RFQ
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title, description, items, deadline, status, priority, assignedVendors, attachments, createdBy } = body

    if (!title || !items || !deadline || !createdBy) {
      return NextResponse.json({ error: 'Title, items, deadline, and createdBy are required' }, { status: 400 })
    }

    // Verify user exists
    const user = await db.user.findUnique({ where: { id: createdBy } })
    if (!user) {
      return NextResponse.json({ error: 'Creator user not found' }, { status: 404 })
    }

    const rfq = await db.rFQ.create({
      data: {
        title,
        description: description || null,
        items: typeof items === 'string' ? items : JSON.stringify(items),
        deadline: new Date(deadline),
        status: status || 'draft',
        priority: priority || 'medium',
        assignedVendors: assignedVendors ? (typeof assignedVendors === 'string' ? assignedVendors : JSON.stringify(assignedVendors)) : null,
        attachments: attachments || null,
        createdBy,
      },
      include: {
        creator: { select: { id: true, name: true, email: true } },
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        userId: createdBy,
        action: 'RFQ_CREATED',
        details: `RFQ "${rfq.title}" created`,
        entityType: 'RFQ',
        entityId: rfq.id,
      },
    })

    // Return with parsed JSON fields
    const parsedRfq = {
      ...rfq,
      items: JSON.parse(rfq.items || '[]'),
      assignedVendors: JSON.parse(rfq.assignedVendors || '[]'),
    }

    return NextResponse.json({ rfq: parsedRfq, message: 'RFQ created successfully' }, { status: 201 })
  } catch (error) {
    console.error('Create RFQ error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
