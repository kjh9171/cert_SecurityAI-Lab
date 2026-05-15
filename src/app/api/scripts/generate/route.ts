import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { getScript } from '@/lib/script-templates'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: '인증 필요' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const assetType = searchParams.get('assetType')
    const osType = searchParams.get('osType')

    if (!assetType || !osType) {
      return NextResponse.json({ error: 'assetType과 osType이 필요합니다' }, { status: 400 })
    }

    const script = getScript(assetType, osType)
    if (!script) {
      return NextResponse.json({ error: '지원하지 않는 자산 유형입니다' }, { status: 400 })
    }

    return new NextResponse(script.content, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="${script.filename}"`,
        'X-Script-Label': script.label,
      },
    })
  } catch (error) {
    console.error('Script generation failed:', error)
    return NextResponse.json({ error: '스크립트 생성 실패' }, { status: 500 })
  }
}
