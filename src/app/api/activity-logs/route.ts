import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET: List activity logs (with optional filter, paginated, ordered by newest)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const entityType = searchParams.get('entityType') || ''
    const action = searchParams.get('action') || ''
    const userId = searchParams.get('userId') || ''

    const where: Record<string, unknown> = {}

    if (entityType) {
      where.entityType = entityType
    }

    if (action) {
      where.action = { contains: action }
    }

    if (userId) {
      where.userId = userId
    }

    const skip = (page - 1) * limit

    const [logs, total] = await Promise.all([
      db.activityLog.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, role: true, avatar: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.activityLog.count({ where }),
    ])

    return NextResponse.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error('Get activity logs error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
