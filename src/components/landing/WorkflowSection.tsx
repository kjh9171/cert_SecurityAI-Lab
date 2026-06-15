import React from 'react'; // React 임포트
import { LayoutGrid, DownloadCloud, Terminal, UploadCloud, Sparkles, FileCheck2 } from 'lucide-react'; // 아이콘 임포트

export default function WorkflowSection() { // 워크플로우 컴포넌트
  return ( // JSX 반환
    <section id="workflow-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-slate-900"> {/* 섹션 래퍼 */}
      <div className="text-center max-w-3xl mx-auto mb-12 space-y-2"> {/* 헤더 영역 */}
        <span className="px-3 py-1 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full text-xs font-semibold">진단 프로세스</span> {/* 뱃지 */}
        <h2 className="text-3xl font-extrabold tracking-tight text-white">간편한 5단계 진단 흐름</h2> {/* 타이틀 */}
        <p className="text-slate-400 text-sm">자산 선택부터 AI 원격 매핑, 종합 리포트 출력까지 단 5분 만에 완료되는 실제 보안 점검 흐름입니다.</p> {/* 설명 */}
      </div> {/* 헤더 끝 */}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-6 relative"> {/* 그리드 컨테이너 */}
        
        {/* Step 1 Card */}
        <div className="glass-card p-5 rounded-2xl flex flex-col justify-between items-center text-center relative group"> {/* 카드 컨테이너 */}
          <div className="absolute -top-3 left-4 bg-blue-600 text-white font-mono text-[10px] px-2.5 py-0.5 rounded-full font-bold">STEP 01</div> {/* 스텝 라벨 */}
          <div className="space-y-3 pt-2"> {/* 내용 컨테이너 */}
            <div className="w-10 h-10 bg-blue-500/10 text-blue-400 rounded-xl flex items-center justify-center mx-auto border border-blue-500/20 group-hover:scale-110 transition-all"> {/* 아이콘 박스 */}
              <LayoutGrid className="w-5 h-5" /> {/* 아이콘 */}
            </div> {/* 아이콘 끝 */}
            <h4 className="text-sm font-bold text-slate-100">자산 선택</h4> {/* 스텝 제목 */}
            <p className="text-[11px] text-slate-400 leading-relaxed">진단할 서버/네트워크 타겟 자산을 플랫폼 내에서 식별 및 선택</p> {/* 스텝 설명 */}
          </div> {/* 내용 끝 */}
        </div> {/* 카드 끝 */}

        {/* Step 2 Card */}
        <div className="glass-card p-5 rounded-2xl flex flex-col justify-between items-center text-center relative group"> {/* 카드 컨테이너 */}
          <div className="absolute -top-3 left-4 bg-blue-600 text-white font-mono text-[10px] px-2.5 py-0.5 rounded-full font-bold">STEP 02</div> {/* 스텝 라벨 */}
          <div className="space-y-3 pt-2"> {/* 내용 컨테이너 */}
            <div className="w-10 h-10 bg-indigo-500/10 text-indigo-400 rounded-xl flex items-center justify-center mx-auto border border-indigo-500/20 group-hover:scale-110 transition-all"> {/* 아이콘 박스 */}
              <DownloadCloud className="w-5 h-5" /> {/* 아이콘 */}
            </div> {/* 아이콘 끝 */}
            <h4 className="text-sm font-bold text-slate-100">스크립트 다운</h4> {/* 스텝 제목 */}
            <p className="text-[11px] text-slate-400 leading-relaxed">자산 유형에 최적화된 일련 비밀키 포함 쉘 진단용 스크립트 발급</p> {/* 스텝 설명 */}
          </div> {/* 내용 끝 */}
        </div> {/* 카드 끝 */}

        {/* Step 3 Card */}
        <div className="glass-card p-5 rounded-2xl flex flex-col justify-between items-center text-center relative group"> {/* 카드 컨테이너 */}
          <div className="absolute -top-3 left-4 bg-blue-600 text-white font-mono text-[10px] px-2.5 py-0.5 rounded-full font-bold">STEP 03</div> {/* 스텝 라벨 */}
          <div className="space-y-3 pt-2"> {/* 내용 컨테이너 */}
            <div className="w-10 h-10 bg-purple-500/10 text-purple-400 rounded-xl flex items-center justify-center mx-auto border border-purple-500/20 group-hover:scale-110 transition-all"> {/* 아이콘 박스 */}
              <Terminal className="w-5 h-5" /> {/* 아이콘 */}
            </div> {/* 아이콘 끝 */}
            <h4 className="text-sm font-bold text-slate-100">서버 실행</h4> {/* 스텝 제목 */}
            <p className="text-[11px] text-slate-400 leading-relaxed">대상 인프라 터미널 내부에서 발급받은 무해성 진단 쉘 복사 실행</p> {/* 스텝 설명 */}
          </div> {/* 내용 끝 */}
        </div> {/* 카드 끝 */}

        {/* Step 4 Card */}
        <div className="glass-card p-5 rounded-2xl flex flex-col justify-between items-center text-center relative group"> {/* 카드 컨테이너 */}
          <div className="absolute -top-3 left-4 bg-blue-600 text-white font-mono text-[10px] px-2.5 py-0.5 rounded-full font-bold">STEP 04</div> {/* 스텝 라벨 */}
          <div className="space-y-3 pt-2"> {/* 내용 컨테이너 */}
            <div className="w-10 h-10 bg-amber-500/10 text-amber-400 rounded-xl flex items-center justify-center mx-auto border border-amber-500/20 group-hover:scale-110 transition-all"> {/* 아이콘 박스 */}
              <UploadCloud className="w-5 h-5" /> {/* 아이콘 */}
            </div> {/* 아이콘 끝 */}
            <h4 className="text-sm font-bold text-slate-100">결과 업로드</h4> {/* 스텝 제목 */}
            <p className="text-[11px] text-slate-400 leading-relaxed">스캔이 끝난 후 추출된 암호화 결과 JSON 파일을 대시보드에 업로드</p> {/* 스텝 설명 */}
          </div> {/* 내용 끝 */}
        </div> {/* 카드 끝 */}

        {/* Step 5 Card */}
        <div className="glass-card p-5 rounded-2xl flex flex-col justify-between items-center text-center relative group"> {/* 카드 컨테이너 */}
          <div className="absolute -top-3 left-4 bg-blue-600 text-white font-mono text-[10px] px-2.5 py-0.5 rounded-full font-bold">STEP 05</div> {/* 스텝 라벨 */}
          <div className="space-y-3 pt-2"> {/* 내용 컨테이너 */}
            <div className="w-10 h-10 bg-emerald-500/10 text-emerald-400 rounded-xl flex items-center justify-center mx-auto border border-emerald-500/20 group-hover:scale-110 transition-all"> {/* 아이콘 박스 */}
              <Sparkles className="w-5 h-5" /> {/* 아이콘 */}
            </div> {/* 아이콘 끝 */}
            <h4 className="text-sm font-bold text-slate-100">AI 분석</h4> {/* 스텝 제목 */}
            <p className="text-[11px] text-slate-400 leading-relaxed">엔진이 즉각 취약 요인을 KISA ISMS-P 기술 세부 항목과 연동 분류</p> {/* 스텝 설명 */}
          </div> {/* 내용 끝 */}
        </div> {/* 카드 끝 */}

        {/* Step 6 Card */}
        <div className="glass-card p-5 rounded-2xl flex flex-col justify-between items-center text-center relative group"> {/* 카드 컨테이너 */}
          <div className="absolute -top-3 left-4 bg-emerald-600 text-white font-mono text-[10px] px-2.5 py-0.5 rounded-full font-bold">STEP 06</div> {/* 스텝 라벨 */}
          <div className="space-y-3 pt-2"> {/* 내용 컨테이너 */}
            <div className="w-10 h-10 bg-teal-500/10 text-teal-400 rounded-xl flex items-center justify-center mx-auto border border-teal-500/20 group-hover:scale-110 transition-all"> {/* 아이콘 박스 */}
              <FileCheck2 className="w-5 h-5" /> {/* 아이콘 */}
            </div> {/* 아이콘 끝 */}
            <h4 className="text-sm font-bold text-slate-100">종합 보고서</h4> {/* 스텝 제목 */}
            <p className="text-[11px] text-slate-400 leading-relaxed">검출 내역 및 조치 완화 대책이 인쇄용 보고서(PDF) 양식으로 추출</p> {/* 스텝 설명 */}
          </div> {/* 내용 끝 */}
        </div> {/* 카드 끝 */}

      </div> {/* 그리드 끝 */}
    </section> // 섹션 래퍼 끝
  ); // JSX 끝
} // 워크플로우 컴포넌트 끝
