"use client"; // 클라이언트 컴포넌트

import React, { useState } from 'react'; // React 임포트
import { Mail, Lock, Building2 } from 'lucide-react'; // 아이콘 임포트

export default function HeroAuthPanel() { // 히어로 로그인 패널
  const [isLogin, setIsLogin] = useState(true); // 탭 상태

  const handleAuthSubmit = (e: React.FormEvent) => { // 폼 제출
    e.preventDefault(); // 기본 동작 방지
    // TODO: 로그인 로직 연동
  }; // 함수 끝

  return ( // JSX 반환
    <div className="lg:col-span-5 lg:sticky lg:top-24"> {/* 우측 컬럼 */}
      <div className="bg-gradient-to-b from-[#0f172a]/80 to-[#0b0f19]/90 border border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden" id="auth-container"> {/* 패널 래퍼 */}
        
        {/* Floating glowing sphere internally */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none"></div> {/* 글로우 효과 */}

        <div className="text-center space-y-2 mb-8"> {/* 탭 버튼 그룹 */}
          <div className="inline-flex bg-slate-900 p-1.5 rounded-2xl border border-slate-800"> {/* 탭 배경 */}
            <button 
              onClick={() => setIsLogin(true)} 
              className={`px-5 py-2 text-xs font-semibold rounded-xl transition-all shadow-md ${isLogin ? 'bg-blue-600 text-white shadow-blue-500/10' : 'text-slate-400 hover:text-white'}`}> {/* 로그인 탭 */}
              로그인
            </button> {/* 탭 끝 */}
            <button 
              onClick={() => setIsLogin(false)} 
              className={`px-5 py-2 text-xs font-semibold rounded-xl transition-all ${!isLogin ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10' : 'text-slate-400 hover:text-white'}`}> {/* 회원가입 탭 */}
              회원가입
            </button> {/* 탭 끝 */}
          </div> {/* 탭 배경 끝 */}
          <h2 className="text-2xl font-bold tracking-tight mt-4 text-white">CERT SecurityAI 시작하기</h2> {/* 폼 제목 */}
          <p className="text-xs text-slate-400">KISA 가이드라인 기준 AI 보안 진단 플랫폼</p> {/* 폼 설명 */}
        </div> {/* 탭 끝 */}

        {/* Form Wrapper */}
        <form onSubmit={handleAuthSubmit} className="space-y-5"> {/* 폼 시작 */}
          
          {/* Email Input */}
          <div className="space-y-1.5"> {/* 필드 래퍼 */}
            <label htmlFor="auth-email" className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5"> {/* 라벨 */}
              <Mail className="w-3.5 h-3.5 text-slate-400" /> {/* 아이콘 */}
              <span>이메일 주소</span> {/* 라벨 텍스트 */}
            </label> {/* 라벨 끝 */}
            <div className="glow-border relative rounded-xl border border-slate-800 bg-[#070b13] transition-all"> {/* 인풋 박스 */}
              <input type="email" id="auth-email" required placeholder="example@company.com" 
                     className="w-full bg-transparent px-4 py-3.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-0" /> {/* 인풋 */}
            </div> {/* 박스 끝 */}
          </div> {/* 필드 끝 */}

          {/* Password Input */}
          <div className="space-y-1.5"> {/* 필드 래퍼 */}
            <div className="flex justify-between items-center"> {/* 라벨 그룹 */}
              <label htmlFor="auth-pw" className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5"> {/* 라벨 */}
                <Lock className="w-3.5 h-3.5 text-slate-400" /> {/* 아이콘 */}
                <span>비밀번호</span> {/* 라벨 텍스트 */}
              </label> {/* 라벨 끝 */}
              {isLogin && <a href="#" className="text-[11px] text-blue-400 hover:underline">비밀번호 찾기</a>} {/* 비번찾기 */}
            </div> {/* 라벨 그룹 끝 */}
            <div className="glow-border relative rounded-xl border border-slate-800 bg-[#070b13] transition-all"> {/* 인풋 박스 */}
              <input type="password" id="auth-pw" required placeholder="••••••••" 
                     className="w-full bg-transparent px-4 py-3.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-0" /> {/* 인풋 */}
            </div> {/* 박스 끝 */}
          </div> {/* 필드 끝 */}

          {/* Extra fields for Sign Up */}
          {!isLogin && ( // 회원가입 필드 조건
            <div id="signup-fields" className="space-y-4 animate-fadeIn"> {/* 필드 래퍼 */}
              <div className="space-y-1.5"> {/* 소속 필드 */}
                <label htmlFor="auth-company" className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5"> {/* 라벨 */}
                  <Building2 className="w-3.5 h-3.5 text-slate-400" /> {/* 아이콘 */}
                  <span>회사명 / 소속</span> {/* 라벨 텍스트 */}
                </label> {/* 라벨 끝 */}
                <div className="glow-border relative rounded-xl border border-slate-800 bg-[#070b13] transition-all"> {/* 인풋 박스 */}
                  <input type="text" id="auth-company" placeholder="보안테크(주)" 
                         className="w-full bg-transparent px-4 py-3.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-0" /> {/* 인풋 */}
                </div> {/* 박스 끝 */}
              </div> {/* 필드 끝 */}
              <div className="flex items-center space-x-2 pt-1"> {/* 약관 동의 */}
                <input type="checkbox" id="auth-terms" className="w-4 h-4 rounded bg-[#070b13] border-slate-800 text-blue-600 focus:ring-0 focus:ring-offset-0" /> {/* 체크박스 */}
                <label htmlFor="auth-terms" className="text-[11px] text-slate-400"> {/* 라벨 */}
                  개인정보 수집 및 동의, 이용약관에 동의합니다.
                </label> {/* 라벨 끝 */}
              </div> {/* 약관 끝 */}
            </div> // 조건 끝
          )} {/* 렌더 끝 */}

          {/* Submit button */}
          <button type="submit" className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-blue-500/10 hover:shadow-blue-500/25 transition-all duration-300 flex items-center justify-center space-x-2"> {/* 제출 버튼 */}
            <span>{isLogin ? '로그인' : '회원가입'}</span> {/* 텍스트 */}
          </button> {/* 버튼 끝 */}

          {/* Social Dividers */}
          <div className="relative flex py-2 items-center"> {/* 구분선 */}
            <div className="flex-grow border-t border-slate-800/80"></div> {/* 선 */}
            <span className="flex-shrink mx-4 text-slate-500 text-[11px] font-mono tracking-wider">OR</span> {/* OR */}
            <div className="flex-grow border-t border-slate-800/80"></div> {/* 선 */}
          </div> {/* 구분선 끝 */}

          {/* Social Login button */}
          <button type="button" className="w-full py-3.5 bg-slate-900 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-all flex items-center justify-center space-x-2"> {/* 소셜 버튼 */}
            <svg className="w-4 h-4" viewBox="0 0 24 24"> {/* 아이콘 */}
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg> {/* SVG 끝 */}
            <span>Google로 계속하기</span> {/* 텍스트 */}
          </button> {/* 버튼 끝 */}
        </form> {/* 폼 끝 */}
      </div> {/* 패널 끝 */}
    </div> // 컨테이너 끝
  ); // JSX 끝
} // 컴포넌트 끝
