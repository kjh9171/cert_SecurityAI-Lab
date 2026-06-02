'use client';

import { useState, useEffect } from 'react';

interface EditorProps {
  editorState: any;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  selectedScan: any;
  onScanSelect: (scan: any) => void;
  scans: any[];
}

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
    <aside className="w-full lg:w-[400px] bg-white text-slate-800 p-6 lg:fixed lg:h-screen lg:overflow-y-auto border-r border-slate-200 z-10">
      <div className="flex items-center gap-3 mb-6">
        <svg className="w-8 h-8 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2-2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
        </svg>
        <div>
          <h2 className="font-bold text-lg text-brand-primary leading-tight">통합 보고서 에디터</h2>
          <p className="text-xs text-slate-500">값을 바꾸면 실시간으로 우측에 반영됩니다.</p>
        </div>
      </div>

      <div className="space-y-6">
        {/* 기본 정보 변경 */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-200 pb-2">1. 기본정보 편집</h3>
          <div>
            <label className="block text-xs mb-1 text-slate-300">보고서 제목</label>
            <input
              type="text"
              id="title"
              value={localEditorState.title}
              onChange={handleChange}
              className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-sm text-slate-800 focus:outline-none focus:border-brand-accent"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs mb-1 text-slate-300">시작일</label>
              <input
                type="date"
                id="startDate"
                value={localEditorState.startDate}
                onChange={handleChange}
                className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-sm text-slate-800 focus:outline-none focus:border-brand-accent"
              />
            </div>
            <div>
              <label className="block text-xs mb-1 text-slate-300">종료일</label>
                <input
                  type="date"
                  id="endDate"
                  value={localEditorState.endDate}
                  onChange={handleChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-sm text-slate-800 focus:outline-none focus:border-brand-accent"
                />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs mb-1 text-slate-300">담당자</label>
              <input
                type="text"
                id="officer"
                value={localEditorState.officer}
                onChange={handleChange}
                className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-brand-accent"
              />
            </div>
            <div>
              <label className="block text-xs mb-1 text-slate-300">관리자</label>
              <input
                type="text"
                id="manager"
                value={localEditorState.manager}
                onChange={handleChange}
                className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-brand-accent"
              />
            </div>
            <div>
              <label className="block text-xs mb-1 text-slate-300">책임자</label>
              <input
                type="text"
                id="director"
                value={localEditorState.director}
                onChange={handleChange}
                className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-brand-accent"
              />
            </div>
          </div>
        </div>

        {/* 통계 수치 변경 */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-200 pb-2">2. 위험도 통계 편집 (요약표용)</h3>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div></div>
            <div className="text-green-400 font-medium">양호</div>
            <div className="text-red-400 font-medium">취약</div>
          </div>
          <div className="grid grid-cols-3 gap-2 items-center">
            <span className="text-xs text-slate-300">상 (총 12개)</span>
            <input
              type="number"
              id="highOk"
              value={localEditorState.highOk}
              onChange={handleChange}
              className="bg-slate-50 text-center border border-slate-200 rounded p-1 text-xs text-slate-800 focus:outline-none"
            />
            <input
              type="number"
              id="highNok"
              value={localEditorState.highNok}
              onChange={handleChange}
              className="bg-slate-50 text-center border border-slate-200 rounded p-1 text-xs text-slate-800 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-3 gap-2 items-center">
            <span className="text-xs text-slate-300">중 (총 11개)</span>
            <input
              type="number"
              id="midOk"
              value={localEditorState.midOk}
              onChange={handleChange}
              className="bg-slate-50 text-center border border-slate-200 rounded p-1 text-xs text-slate-800 focus:outline-none"
            />
            <input
              type="number"
              id="midNok"
              value={localEditorState.midNok}
              onChange={handleChange}
              className="bg-slate-50 text-center border border-slate-200 rounded p-1 text-xs text-slate-800 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-3 gap-2 items-center">
            <span className="text-xs text-slate-300">하 (총 7개)</span>
            <input
              type="number"
              id="lowOk"
              value={localEditorState.lowOk}
              onChange={handleChange}
              className="bg-slate-50 text-center border border-slate-200 rounded p-1 text-xs text-slate-800 focus:outline-none"
            />
            <input
              type="number"
              id="lowNok"
              value={localEditorState.lowNok}
              onChange={handleChange}
              className="bg-slate-50 text-center border border-slate-200 rounded p-1 text-xs text-slate-800 focus:outline-none"
            />
          </div>
        </div>

        {/* 서버 자원 지표 변경 */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-200 pb-2">3. 디스크 사용률 (%)</h3>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs mb-1 text-slate-300">/ (Root)</label>
              <input
                type="number"
                id="diskRoot"
                value={localEditorState.diskRoot}
                onChange={handleChange}
                className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs mb-1 text-slate-300">/home</label>
              <input
                type="number"
                id="diskHome"
                value={localEditorState.diskHome}
                onChange={handleChange}
                className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs mb-1 text-slate-300">/boot</label>
              <input
                type="number"
                id="diskBoot"
                value={localEditorState.diskBoot}
                onChange={handleChange}
                className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 인쇄 유도 영역 */}
        <div className="bg-indigo-950 border border-indigo-800 rounded-lg p-4 mt-8">
          <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wide mb-1">인쇄 및 PDF 다운로드</h4>
          <p className="text-xs text-indigo-200 mb-3 leading-relaxed">아래 버튼을 누르면 브라우저의 기본 인쇄 창이 열려 완벽한 A4 포맷 PDF로 저장이 가능합니다.</p>
          <button
            onClick={() => window.print()}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2 px-4 rounded text-sm shadow flex items-center justify-center gap-2 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path>
            </svg>
            결과 보고서 인쇄 / PDF 저장
          </button>
        </div>
        
        {/* Scan selection */}
        <div className="mt-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-200 pb-2">4. 스캔 선택</h3>
          {scans.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">사용 가능한 스캔 결과가 없습니다.</p>
          ) : (
            <div className="space-y-2">
              {scans.map((scan) => (
                <div
                  key={scan.id}
                  onClick={() => onScanSelect(scan)}
                  className={`cursor-pointer p-3 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors ${selectedScan && selectedScan.id === scan.id ? 'border-brand-accent bg-brand-accent/10' : ''}`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="font-medium text-slate-800">{scan.originalName}</div>
                      <p className="text-xs text-slate-500 mt-1">
                        {new Date(scan.createdAt).toLocaleDateString('ko-KR')}
                      </p>
                    </div>
                    <div className="text-xs text-brand-accent">
                      {scan.score !== null ? `${scan.score}점` : '점수 없음'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="text-[10px] text-slate-500 text-center mt-8">Server Auditing Tool v2.5 • Developed for DevOps & InfoSec</p>
      </div>
    </aside>
  );
}