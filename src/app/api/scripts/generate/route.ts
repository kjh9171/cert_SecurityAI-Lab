import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getScript as getStaticScript } from '@/lib/script-templates'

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

    let scriptContent = null
    let scriptFilename = 'audit_script.sh'
    let scriptLabel = 'Security Audit Script'

    const dbScript = await prisma.script.findFirst({
      where: {
        category: assetType,
        isActive: true,
      },
      orderBy: { updatedAt: 'desc' },
    })

    if (dbScript && dbScript.content) {
      scriptContent = dbScript.content
      const ext = assetType === 'SERVER_WINDOWS' || assetType === 'WORKSTATION' ? '.bat' : 
                  assetType === 'NETWORK_DEVICE' || assetType === 'SECURITY_DEVICE' ? '.txt' : '.sh'
      scriptFilename = `${dbScript.name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}${ext}`
      scriptLabel = dbScript.name
    } else {
      const staticScript = getStaticScript(assetType, osType)
      if (!staticScript) {
        return NextResponse.json({ error: '지원하지 않는 자산 유형입니다' }, { status: 400 })
      }
      scriptContent = staticScript.content
      scriptFilename = staticScript.filename
      scriptLabel = staticScript.label
    }

    return new NextResponse(scriptContent, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="${scriptFilename}"`,
        'X-Script-Label': scriptLabel,
      },
    })
  } catch (error) {
    console.error('Script generation failed:', error)
    return NextResponse.json({ error: '스크립트 생성 실패' }, { status: 500 })
  }
}
