'use client';

import { useState, useEffect } from 'react';

interface EditorState {
  title: string;
  startDate: string;
  endDate: string;
  officer: string;
  manager: string;
  director: string;
  highOk: string;
  highNok: string;
  midOk: string;
  midNok: string;
  lowOk: string;
  lowNok: string;
  diskRoot: string;
  diskHome: string;
  diskBoot: string;
}

interface ScanOption {
  id: string;
  originalName: string;
  createdAt: string;
  score: number | null;
}

interface EditorProps {
  editorState: EditorState;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  selectedScan: ScanOption | null;
  onScanSelect: (scan: ScanOption) => void;
  scans: ScanOption[];
}

const FIELD_CLASS =
  'w-full border border-[#e5e7eb] bg-transparent px-3 py-1.5 text-[11px] text-[#333333] outline-none transition-colors placeholder:text-[#9c9c9c] focus:border-[#03c75a]';

const SECTION_TITLE_CLASS =
  'border-b border-[#e5e7eb] pb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7d7d7d]';

export default function EditorSidebar({
  editorState,
  onChange,
  selectedScan,
  onScanSelect,
  scans,
}: EditorProps) {
  const [localEditorState, setLocalEditorState] = useState(editorState);

  useEffect(() => {
    setLocalEditorState(editorState);
  }, [editorState]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onChange(e);
  };

  return (
    <aside className="z-10 w-full border-r border-[#e5e7eb] bg-white p-6 text-[#4a4a4a] break-keep lg:fixed lg:h-screen lg:w-[400px] lg:overflow-y-auto print:hidden">
      <div className="mb-6 flex items-center gap-3">
        <svg className="h-7 w-7 text-[#737373]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2-2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
        </svg>
        <div>
          <h2 className="text-[15px] font-semibold leading-tight tracking-tight text-[#333333]">통합 보고서 에디터</h2>
          <p className="text-[11px] text-[#888888]">값을 바꾸면 실시간으로 우측에 반영됩니다.</p>
        </div>
      </div>

      <div className="space-y-6">
        {/* 기본 정보 변경 */}
        <div className="space-y-3">
          <h3 className={SECTION_TITLE_CLASS}>1. 기본정보 편집</h3>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">보고서 제목</label>
            <input
              type="text"
              id="title"
              value={localEditorState.title}
              onChange={handleChange}
              className={FIELD_CLASS}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">시작일</label>
              <input
                type="date"
                id="startDate"
                value={localEditorState.startDate}
                onChange={handleChange}
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">종료일</label>
              <input
                type="date"
                id="endDate"
                value={localEditorState.endDate}
                onChange={handleChange}
                className={FIELD_CLASS}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">담당자</label>
              <input
                type="text"
                id="officer"
                value={localEditorState.officer}
                onChange={handleChange}
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">관리자</label>
              <input
                type="text"
                id="manager"
                value={localEditorState.manager}
                onChange={handleChange}
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">책임자</label>
              <input
                type="text"
                id="director"
                value={localEditorState.director}
                onChange={handleChange}
                className={FIELD_CLASS}
              />
            </div>
          </div>
        </div>

        {/* 통계 수치 변경 */}
        <div className="space-y-3">
          <h3 className={SECTION_TITLE_CLASS}>2. 위험도 통계 편집 (요약표용)</h3>
          <div className="grid grid-cols-3 gap-2 text-center font-mono text-[10px] uppercase tracking-[0.08em]">
            <div></div>
            <div className="text-emerald-600/80">양호</div>
            <div className="text-red-600/80">취약</div>
          </div>
          <div className="grid grid-cols-3 items-center gap-2">
            <span className="text-[11px] text-[#888888]">상 (총 12개)</span>
            <input
              type="number"
              id="highOk"
              value={localEditorState.highOk}
              onChange={handleChange}
              className={`${FIELD_CLASS} text-center`}
            />
            <input
              type="number"
              id="highNok"
              value={localEditorState.highNok}
              onChange={handleChange}
              className={`${FIELD_CLASS} text-center`}
            />
          </div>
          <div className="grid grid-cols-3 items-center gap-2">
            <span className="text-[11px] text-[#888888]">중 (총 11개)</span>
            <input
              type="number"
              id="midOk"
              value={localEditorState.midOk}
              onChange={handleChange}
              className={`${FIELD_CLASS} text-center`}
            />
            <input
              type="number"
              id="midNok"
              value={localEditorState.midNok}
              onChange={handleChange}
              className={`${FIELD_CLASS} text-center`}
            />
          </div>
          <div className="grid grid-cols-3 items-center gap-2">
            <span className="text-[11px] text-[#888888]">하 (총 7개)</span>
            <input
              type="number"
              id="lowOk"
              value={localEditorState.lowOk}
              onChange={handleChange}
              className={`${FIELD_CLASS} text-center`}
            />
            <input
              type="number"
              id="lowNok"
              value={localEditorState.lowNok}
              onChange={handleChange}
              className={`${FIELD_CLASS} text-center`}
            />
          </div>
        </div>

        {/* 서버 자원 지표 변경 */}
        <div className="space-y-3">
          <h3 className={SECTION_TITLE_CLASS}>3. 디스크 사용률 (%)</h3>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">/ (Root)</label>
              <input
                type="number"
                id="diskRoot"
                value={localEditorState.diskRoot}
                onChange={handleChange}
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">/home</label>
              <input
                type="number"
                id="diskHome"
                value={localEditorState.diskHome}
                onChange={handleChange}
                className={FIELD_CLASS}
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">/boot</label>
              <input
                type="number"
                id="diskBoot"
                value={localEditorState.diskBoot}
                onChange={handleChange}
                className={FIELD_CLASS}
              />
            </div>
          </div>
        </div>

        {/* 인쇄 유도 영역 */}
        <div className="mt-8 border border-[#e5e7eb] bg-[#fafafa] p-4">
          <h4 className="mb-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#7d7d7d]">인쇄 및 PDF 다운로드</h4>
          <p className="mb-3 text-[11px] leading-relaxed text-[#7d7d7d]">아래 버튼을 누르면 브라우저의 기본 인쇄 창이 열려 완벽한 A4 포맷 PDF로 저장이 가능합니다.</p>
          <button
            onClick={() => window.print()}
            className="flex w-full items-center justify-center gap-2 border border-[#b0b0b0] px-4 py-2 text-[13px] font-medium text-white transition-colors duration-300 hover:bg-[#03c75a] hover:text-[#03c75a]"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path>
            </svg>
            결과 보고서 인쇄 / PDF 저장
          </button>
        </div>

        {/* Scan selection */}
        <div className="mt-6">
          <h3 className={SECTION_TITLE_CLASS}>4. 스캔 선택</h3>
          {scans.length === 0 ? (
            <p className="py-4 text-center text-[11px] text-[#888888]">사용 가능한 스캔 결과가 없습니다.</p>
          ) : (
            <div className="space-y-2">
              {scans.map((scan) => (
                <div
                  key={scan.id}
                  onClick={() => onScanSelect(scan)}
                  className={`cursor-pointer border p-3 transition-colors duration-300 ${
                    selectedScan && selectedScan.id === scan.id
                      ? 'border-[#a3a3a3] bg-[#f5f5f5]'
                      : 'border-[#e5e7eb] hover:border-[#03c75a]/50 hover:bg-[#fafafa]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12px] font-medium text-[#4a4a4a]">{scan.originalName}</div>
                      <p className="mt-1 font-mono text-[10px] text-[#929292]">
                        {new Date(scan.createdAt).toLocaleDateString('ko-KR')}
                      </p>
                    </div>
                    <div className="shrink-0 font-mono text-[10px] text-[#6b6b6b]">
                      {scan.score !== null ? `${scan.score}점` : '점수 없음'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="mt-8 text-center font-mono text-[10px] uppercase tracking-[0.08em] text-[#9c9c9c]">Server Auditing Tool v2.5 • Developed for DevOps & InfoSec</p>
      </div>
    </aside>
  );
}
