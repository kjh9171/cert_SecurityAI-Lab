'use client'

import { ShieldAlert } from 'lucide-react'
import SecurityScore from './security-score'
import StatsCards from './stats-cards'
import VulnerabilityChart from './vulnerability-chart'
import ImmediateActions from './immediate-actions'
import AssetsGrid from './assets-grid'
import ScanTimeline from './scan-timeline'
import ComplianceCards from './compliance-cards'

export default function DashboardLayout() {
  return (
    <div className="min-h-screen bg-bg text-t0 p-6">
      {/* Header */}
      <header className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-t0 mb-2">보안 대시보드</h1>
            <p className="text-t1">CERT Security Lab • 종합 보안 상태 모니터링</p>
          </div>

          <div className="flex items-center gap-4">
            <button className="px-4 py-2 bg-surface border border-b text-t1 rounded-lg text-sm font-medium hover:border-acc hover:text-acc transition-all duration-200 shadow-sm">
              📥 PDF 리포트 다운로드
            </button>

            <button className="px-4 py-2 bg-cardH border border-acc text-acc rounded-lg text-sm font-semibold hover:border-accent hover:shadow-glow transition-all duration-200">
              🔄 새로고침
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="space-y-6">
        {/* Top Row - Security Score & Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <SecurityScore 
            score={72}
            trend={4}
            lastUpdated="2024-11-25 14:30"
          />

          <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatsCards
              title="치명적 취약점"
              count={3}
              deadline="24 시간 내 조치 필요"
              severity="critical"
              icon={<ShieldAlert className="w-5 h-5 text-crit" />}
            />
            <StatsCards
              title="높은 위험도"
              count={8}
              deadline="72 시간 내 조치 권장"
              severity="high"
              icon={<ShieldAlert className="w-5 h-5 text-high" />}
            />
            <StatsCards
              title="중간 위험도"
              count={15}
              deadline="14 일 내 조치 권장"
              severity="medium"
              icon={<div className="w-5 h-5 rounded-full bg-med"></div>}
            />
            <StatsCards
              title="낮은 위험도"
              count={24}
              deadline="30 일 내 조치 권장"
              severity="low"
              icon={<div className="w-5 h-5 rounded-full bg-low"></div>}
            />
          </div>
        </div>

        {/* Middle Row - Chart & Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <VulnerabilityChart title="6 개월 취약점 추이" />
          
          <ImmediateActions />
          
          <AssetsGrid />
        </div>

        {/* Bottom Row - Compliance & Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ComplianceCards 
            name="ISMS-P 인증"
            progress={78}
            status="in-progress"
            nextAudit="2025-03-15"
          />
          
          <ComplianceCards 
            name="ISO 27001 인증"
            progress={65}
            status="in-progress"
            nextAudit="2025-02-28"
          />
          
          <ScanTimeline />
          
          <div className="bg-cardH border border-b rounded-xl p-6 text-t0">
            <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-acc">
              🎯 다음 권장 작업
            </h3>
            
            <div className="space-y-3">
              <div className="bg-b border border-b1 rounded-lg p-3">
                <p className="font-semibold mb-1 text-t0">1. 랜딩 페이지 제작</p>
                <p className="text-xs text-t1">반나절 소요 • 대시보드 기능 소개 및 사용법 안내</p>
              </div>

              <div className="bg-b border border-b1 rounded-lg p-3">
                <p className="font-semibold mb-1 text-t0">2. 취약점 상세 페이지 구현</p>
                <p className="text-xs text-t1">1 일 소요 • CVE 클릭 시 상세 정보 및 해결 가이드 표시</p>
              </div>

              <div className="bg-b border border-b1 rounded-lg p-3">
                <p className="font-semibold mb-1 text-t0">3. PDF 리포트 출력 기능 추가</p>
                <p className="text-xs text-t1">1 일 소요 • CERT 로고, 표 정리, 워터마크 포함 고품질 보고서</p>
              </div>

              <div className="bg-b border border-b1 rounded-lg p-3">
                <p className="font-semibold mb-1 text-t0">4. 온보딩 위자드 구현</p>
                <p className="text-xs text-t1">1~2 일 소요 • 서비스 첫 사용자를 위한 간결한 안내 흐름</p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-b1">
              <p className="text-xs text-t1 leading-relaxed">
                💡 <strong className="text-acc">지금 바로 시작하세요!</strong> 대시보드 기능을 통해 보안 상태를 한눈에 파악하고, 
                즉각적인 조치를 취하여 조직의 보안을 강화할 수 있습니다.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-8 pt-6 border-t border-b">
        <div className="flex items-center justify-between">
          <p className="text-xs text-t1">
            © 2024 CERT Security Lab • 주서트 • All rights reserved
          </p>
          <div className="flex items-center gap-6 text-sm text-t1">
            <a href="/dashboard/settings" className="hover:text-acc transition-colors">설정</a>
            <a href="/dashboard/help" className="hover:text-acc transition-colors">도움말</a>
            <a href="/about" className="hover:text-acc transition-colors">회사소개</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
