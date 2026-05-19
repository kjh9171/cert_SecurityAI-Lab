// ============================================================
// 관리자 고객센터 관리 (공지사항, 문의사항)
// 공지 작성/수정/삭제, 문의 목록 조회 및 답변
// 대표자 이메일: gimjonghwan319@gmail.com
// ============================================================

'use client';

import { useState } from 'react';
import { MessageSquare, Plus, Trash2, Mail } from 'lucide-react';

export default function AdminSupportPage() {
  const [activeTab, setActiveTab] = useState('announcements'); // announcements | inquiries
  
  // 공지사항 목록 (Mock 데이터)
  const announcements = [
    { id: '1', title: '새로운 ISMS Gap 분석 기능 출시', content: 'ISMS/ISMS-P/ISMS&ISMS-P 탭 기능이 추가되었습니다.', priority: 'HIGH', status: 'PUBLISHED', publishedAt: '2026-05-18 10:00', views: 156 },
    { id: '2', title: '플랜 업그레이드 안내', content: '프리미엄 플랜을升级到 하면 무제한 진단과 Gap 분석 기능을 사용할 수 있습니다.', priority: 'MEDIUM', status: 'PUBLISHED', publishedAt: '2026-05-17 14:30', views: 89 },
    { id: '3', title: '시스템 유지보수 알림', content: '2026 년 5 월 20 일 03:00 ~ 04:00 사이 시스템 업데이트 진행 예정입니다.', priority: 'HIGH', status: 'PUBLISHED', publishedAt: '2026-05-16 09:00', views: 234 },
  ];

  // 문의사항 목록 (Mock 데이터)
  const inquiries = [
    { id: '1', userId: 'user@example.com', user_name: '홍길동', subject: '플랜 업그레이드 방법 문의', content: '프리미엄 플랜으로 업그레이드하는 방법을 알려주세요.', status: 'NEW', priority: 'NORMAL', createdAt: '2026-05-19 14:30', email: 'hong@example.com' },
    { id: '2', userId: 'user@example.com', user_name: '김철수', subject: '진단 결과 보고서 다운로드 오류', content: '보고서 다운로드 시 PDF 파일이 열리지 않습니다.', status: 'REPLYING', priority: 'HIGH', createdAt: '2026-05-19 13:45', email: 'kim@example.com' },
    { id: '3', userId: 'user@example.com', user_name: '이영희', subject: '자산 추가 방법 문의', content: '새로운 Linux 서버를 어떻게 추가하나요?', status: 'REPLIED', priority: 'NORMAL', createdAt: '2026-05-19 12:20', email: 'lee@example.com' },
    { id: '4', userId: 'user@example.com', user_name: '박민수', subject: 'Gap 분석 결과 해석 요청', content: '최근 Gap 분석 결과를 어떻게 해석하면 좋을까요?', status: 'NEW', priority: 'NORMAL', createdAt: '2026-05-19 11:00', email: 'park@example.com' },
    { id: '5', userId: 'user@example.com', user_name: '최지훈', subject: 'API 연동 문의', content: 'SecuAudit API 를 우리 시스템과 연동하고 싶습니다.', status: 'NEW', priority: 'MEDIUM', createdAt: '2026-05-19 10:15', email: 'choi@example.com' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* 헤더 */}
      <header className="bg-white border-b border-slate-200 px-6 py-5">
        <div className="flex justify-between items-center max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-2xl font-semibold">고객센터 관리</h1>
            <p className="mt-1 text-sm text-slate-500">공지사항 및 문의사항 관리</p>
          </div>
          {activeTab === 'announcements' && (
            <button className="flex items-center gap-2 px-5 py-2.5 bg-sky-50 rounded-lg text-blue-700 font-medium text-sm hover:bg-sky-100 transition-colors">
              <Plus size={16} /> 공지사항 작성
            </button>
          )}
        </div>
      </header>

      <main className="p-6 max-w-[1400px] mx-auto">
        {/* 탭 */}
        <section className="flex gap-2 mb-6 bg-slate-100 p-1 rounded-lg inline-flex">
          <button 
            onClick={() => setActiveTab('announcements')}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'announcements' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
          >
            공지사항
          </button>
          <button 
            onClick={() => setActiveTab('inquiries')}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'inquiries' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
          >
            문의사항 {activeTab === 'inquiries' && <span className="bg-yellow-100 px-2 py-0.5 rounded-full text-[11px] ml-1">{inquiries.filter((i) => i.status === 'NEW').length}</span>}
          </button>
        </section>

        {/* 공지사항 탭 */}
        {activeTab === 'announcements' && (
          <>
            <section className="bg-white rounded-xl p-5 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-semibold text-slate-700">공지사항 목록</h3>
                <button className="px-3 py-1.5 bg-sky-50 rounded-md text-xs font-medium text-blue-700 cursor-pointer hover:bg-sky-100 transition-colors">새로고침</button>
              </div>

              <div className="flex flex-col gap-3">
                {announcements.map((item) => (
                  <div key={item.id} className={`p-4 bg-slate-50 rounded-lg ${item.priority === 'HIGH' ? 'border-2 border-red-100' : item.priority === 'MEDIUM' ? 'border-2 border-yellow-100' : ''}`}>
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="text-sm font-semibold">{item.title}</h4>
                      <span className={`px-2 py-1 rounded text-[11px] ${item.priority === 'HIGH' ? 'bg-red-50 text-red-700' : item.priority === 'MEDIUM' ? 'bg-yellow-50 text-yellow-800' : 'bg-slate-100 text-slate-600'}`}>{item.priority}</span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{item.content}</p>
                    <div className="flex justify-between mt-3 text-xs text-slate-400">
                      <span>{item.publishedAt}</span>
                      <span>조회：{item.views}회</span>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <button className="px-3 py-1.5 bg-sky-50 rounded-md text-xs font-medium text-blue-700 cursor-pointer hover:bg-sky-100 transition-colors">편집</button>
                      <button className="px-3 py-1.5 bg-slate-100 rounded-md text-xs text-slate-600 cursor-pointer hover:bg-slate-200 transition-colors">삭제</button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 대표자 정보 */}
            <section className="bg-green-50 rounded-xl p-5 border-2 border-green-200 mt-6 flex items-center gap-3">
              <Mail size={20} className="text-green-700" />
              <div>
                <div className="font-medium text-green-800">고객센터 문의 수신 이메일</div>
                <div className="text-base text-green-800 font-semibold">gimjonghwan319@gmail.com</div>
              </div>
            </section>
          </>
        )}

        {/* 문의사항 탭 */}
        {activeTab === 'inquiries' && (
          <>
            <section className="bg-white rounded-xl p-5 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-semibold text-slate-700">문의사항 목록 ({inquiries.length}건)</h3>
                <button className="px-3 py-1.5 bg-sky-50 rounded-md text-xs font-medium text-blue-700 cursor-pointer hover:bg-sky-100 transition-colors">새로고침</button>
              </div>

              <div className="flex flex-col gap-3">
                {inquiries.map((item) => (
                  <div key={item.id} className={`p-4 rounded-lg shadow-sm border-l-4 ${item.status === 'REPLIED' ? 'bg-green-50 border-green-200' : item.status === 'REPLYING' ? 'bg-yellow-50 border-yellow-300' : 'bg-yellow-50 border-yellow-300'}`}>
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="text-sm font-semibold">{item.subject}</h4>
                      <span className={`px-2 py-1 rounded text-xs ${item.status === 'REPLIED' ? 'bg-green-50 text-green-700' : item.status === 'REPLYING' ? 'bg-yellow-50 text-yellow-800' : 'bg-yellow-50 text-yellow-800'}`}>{item.status}</span>
                    </div>
                    
                    <div className="mb-2 p-2.5 bg-slate-50 rounded-md text-xs text-slate-600 mb-3">
                      <strong>이용자:</strong> {item.user_name} ({item.userId})<br/>
                      <strong>이메일:</strong> {item.email}<br/>
                      <strong>우선순위:</strong> {item.priority === 'HIGH' ? '<span className="text-red-600 font-medium">높음</span>' : item.priority === 'MEDIUM' ? '<span className="text-yellow-600 font-medium">보통</span>' : '<span className="text-slate-500">일반</span>'}
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed mb-3">{item.content}</p>

                    <div className="flex justify-between items-center text-xs text-slate-400">
                      <span>{item.createdAt}</span>
                      {item.status === 'NEW' || item.status === 'REPLYING' ? (
                        <button className="px-3 py-1.5 bg-sky-50 rounded-md text-xs font-medium text-blue-700 cursor-pointer hover:bg-sky-100 transition-colors">답변 작성</button>
                      ) : (
                        <span className="font-medium text-green-700">답변 완료</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 카테고리별 통계 */}
            <section className="grid grid-cols-[repeat(4,1fr)] gap-4 mt-6">
              <KPICard label='전체 문의' value={inquiries.length.toString()} color='#378ADD' />
              <KPICard label='대기 중' value={(inquiries.filter((i) => i.status === 'NEW').length).toString()} color='#EF9F27' />
              <KPICard label='답변 대기' value={(inquiries.filter((i) => i.status === 'REPLYING').length).toString()} color='#FDE047' />
              <KPICard label='해결 완료' value={(inquiries.filter((i) => i.status === 'REPLIED').length).toString()} color='#3B6D11' />
            </section>

            {/* 카테고리별 문의 */}
            <section className="bg-white rounded-xl p-5 shadow-sm mt-6">
              <h3 className="text-sm font-semibold mb-4 text-slate-700">문의 카테고리별 분류</h3>
              <div className="grid grid-cols-[repeat(2,1fr)] gap-4">
                <CategoryCard name='기능 문의' count={inquiries.length} color='#378ADD' />
                <CategoryCard name='결제 문의' count={0} color='#EF9F27' />
                <CategoryCard name='기술 지원' count={inquiries.length - 1} color='#378ADD' />
                <CategoryCard name='기타' count={1} color='#6B7280' />
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function KPICard({ label, value, color }: any) {
  return (
    <div style={{ background: '#fff', borderRadius: '12px', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
      <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '4px' }}>{label}</div>
      <div style={{ fontSize: '28px', fontWeight: '700', color: color, marginBottom: '4px' }}>{value}</div>
    </div>
  );
}

function CategoryCard({ name, count, color }: any) {
  return (
    <div style={{ padding: '16px', background: '#F9FAFB', borderRadius: '8px', textAlign: 'center' }}>
      <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '4px' }}>{name}</div>
      <div style={{ fontSize: '24px', fontWeight: '700', color: color }}>{count}</div>
    </div>
  );
}
