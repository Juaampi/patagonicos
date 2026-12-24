import { NextResponse } from 'next/server'
import { getImageKitUploadAuthentication } from '@/lib/imagekit'
import { hasAdminAccess } from '@/lib/server/admin-access'

export const runtime = 'nodejs'

export async function POST() {
  if (!(await hasAdminAccess())) {
    return NextResponse.json({ error: 'Admin access is required.' }, { status: 401 })
  }

  try {
    return NextResponse.json(getImageKitUploadAuthentication())
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not prepare the ImageKit upload.' },
      { status: 500 },
    )
  }
}
