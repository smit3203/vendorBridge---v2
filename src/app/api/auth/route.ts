import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST: Login
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = body

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    const user = await db.user.findUnique({ where: { email } })
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    // Check password
    const decodedPassword = Buffer.from(user.password, 'base64').toString()
    if (decodedPassword !== password) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    // Return user without password
    const { password: _, ...userWithoutPassword } = user

    // Log activity
    await db.activityLog.create({
      data: {
        userId: user.id,
        action: 'USER_LOGIN',
        details: `User ${user.name} logged in`,
        entityType: 'User',
        entityId: user.id,
      },
    })

    return NextResponse.json({ user: userWithoutPassword, message: 'Login successful' })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT: Register
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, name, password, role, phone } = body

    if (!email || !name || !password) {
      return NextResponse.json({ error: 'Email, name, and password are required' }, { status: 400 })
    }

    // Check if user already exists
    const existingUser = await db.user.findUnique({ where: { email } })
    if (existingUser) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 })
    }

    // Hash password with base64
    const hashedPassword = Buffer.from(password).toString('base64')

    const user = await db.user.create({
      data: {
        email,
        name,
        password: hashedPassword,
        role: role || 'procurement_officer',
        phone: phone || null,
      },
    })

    // Log activity
    await db.activityLog.create({
      data: {
        userId: user.id,
        action: 'USER_REGISTERED',
        details: `New user ${user.name} registered with role ${user.role}`,
        entityType: 'User',
        entityId: user.id,
      },
    })

    // Return user without password
    const { password: _, ...userWithoutPassword } = user

    return NextResponse.json({ user: userWithoutPassword, message: 'Registration successful' }, { status: 201 })
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PATCH: Forgot password
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { email } = body

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const user = await db.user.findUnique({ where: { email } })
    if (!user) {
      // Still return success for security
      return NextResponse.json({ message: 'If the email exists, a reset link has been sent' })
    }

    // In a real app, send reset email. For demo, just return success.
    return NextResponse.json({ message: 'If the email exists, a reset link has been sent' })
  } catch (error) {
    console.error('Forgot password error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
