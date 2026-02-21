import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminPassword, createAdminSession, destroyAdminSession } from '@/lib/admin-auth'

export async function POST(request: NextRequest) {
  try {
    const { password } = await request.json()

    const isValid = await verifyAdminPassword(password)
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid password' }, { status: 401 })
    }

    await createAdminSession()
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  if (searchParams.get('logout') === 'true') {
    await destroyAdminSession()
    return NextResponse.redirect(new URL('/admin-login', request.url))
  }
  return NextResponse.json({ error: 'Not found' }, { status: 404 })
}

export async function DELETE() {
  await destroyAdminSession()
  return NextResponse.json({ success: true })
}
