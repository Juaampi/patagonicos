import { NextResponse } from 'next/server'
import { getImageKitUploadAuthentication } from '@/lib/imagekit'

export const runtime = 'nodejs'

export async function POST() {
  try {
    return NextResponse.json(getImageKitUploadAuthentication())
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not prepare the ImageKit upload.' },
      { status: 500 },
    )
  }
}
