"use strict";(()=>{var e={};e.id=233,e.ids=[233],e.modules={2934:e=>{e.exports=require("next/dist/client/components/action-async-storage.external.js")},4580:e=>{e.exports=require("next/dist/client/components/request-async-storage.external.js")},5869:e=>{e.exports=require("next/dist/client/components/static-generation-async-storage.external.js")},399:e=>{e.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},517:e=>{e.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},6113:e=>{e.exports=require("crypto")},8918:(e,r,t)=>{t.r(r),t.d(r,{originalPathname:()=>y,patchFetch:()=>w,requestAsyncStorage:()=>d,routeModule:()=>u,serverHooks:()=>h,staticGenerationAsyncStorage:()=>m});var a={};t.r(a),t.d(a,{POST:()=>p});var s=t(9303),n=t(8716),i=t(670),o=t(7070),l=t(5456),c=t(534);async function p(e){try{let r=await (0,l.I8)();if(!r?.user?.id)return o.NextResponse.json({error:"인증 필요"},{status:401});let a=await (await Promise.resolve().then(t.bind(t,728))).prisma.user.findUnique({where:{id:r.user.id}});if(!a||"FREE"===a.planType)return o.NextResponse.json({error:"STANDARD 이상 플랜 필요"},{status:403});let{content:s,filename:n}=await e.json();if(!s)return o.NextResponse.json({error:"분석할 내용 없음"},{status:400});let i=await (0,c.A)(s,n);return o.NextResponse.json({success:!0,analysis:i})}catch(e){return console.error("AI analysis failed:",e),o.NextResponse.json({error:"AI 분석 실패"},{status:500})}}let u=new s.AppRouteRouteModule({definition:{kind:n.x.APP_ROUTE,page:"/api/ai/analyze/route",pathname:"/api/ai/analyze",filename:"route",bundlePath:"app/api/ai/analyze/route"},resolvedPagePath:"/Users/gimjonghwan319/Downloads/audit2microsaas/src/app/api/ai/analyze/route.ts",nextConfigOutput:"",userland:a}),{requestAsyncStorage:d,staticGenerationAsyncStorage:m,serverHooks:h}=u,y="/api/ai/analyze/route";function w(){return(0,i.patchFetch)({serverHooks:h,staticGenerationAsyncStorage:m})}},534:(e,r,t)=>{t.d(r,{A:()=>s,Z:()=>n});let a=`당신은 시큐리티 감사 전문가입니다. 다음 규칙을 따라 분석하세요:

1. **분석 범위**: 코드 취약점, 보안 설정 문제, 권한 관리 문제, 데이터 보호 문제
2. **출력 형식**: 반드시 JSON 형식으로 응답
3. **언어**: 모든 설명은 한국어로 작성

JSON 구조:
{
  "summary": "전체 분석 요약",
  "riskLevel": "LOW|MEDIUM|HIGH|CRITICAL",
  "score": 0-100 (높을수록 안전),
  "findings": [
    {
      "category": "취약점 카테고리",
      "severity": "CRITICAL|HIGH|MEDIUM|LOW",
      "description": "발견된 문제 설명",
      "recommendation": "해결 방안"
    }
  ],
  "recommendations": ["우선순위별 개선 권고사항"]
}

분석 시 고려할 사항:
- SQL 인젝션, XSS, CSRF 취약점
- 민감한 데이터 노출 가능성
- 인증/권한 관리 문제
- 보안 헤더 설정 여부
- 의존성 라이브러리 보안 취약점 (CWE/CVE)
- 인코딩 및 검증 누락
- 민감 정보 (API 키, 비밀번호) 하드코딩 여부`;async function s(e,r){try{let s=await fetch("https://openrouter.ai/api/v1/chat/completions",{method:"POST",headers:{Authorization:`Bearer ${process.env.OPENROUTER_API_KEY}`,"Content-Type":"application/json","HTTP-Referer":"http://localhost:3000","X-Title":"Audit2MicroSaaS"},body:JSON.stringify({model:"anthropic/claude-3.5-sonnet",max_tokens:4096,messages:[{role:"system",content:a},{role:"user",content:r?`다음 파일 (${r})을 보안 관점에서 분석해주세요:

\`\`\`${e.slice(0,12e3)}...[생략]\`\`\``:`다음 내용을 보안 관점에서 분석해주세요:

\`\`\`${e.slice(0,12e3)}...
\`\`\``}]})});if(!s.ok)throw Error(`AI API error: ${s.status}`);let n=await s.json(),i=n.choices?.[0]?.message?.content||"",o=i.match(/```(?:json)?\s*([\s\S]*?)\s*\`/);o||(o=[null,i]);let l=(o?.[1]||i).trim();try{return JSON.parse(l)}catch{var t;return console.error("AI 분석 결과 파싱 실패:",l),t=e.length,{summary:i||"분석 완료",riskLevel:"MEDIUM",score:Math.max(30,85-t/1e3),findings:[{category:"일반 분석",severity:"MEDIUM",description:"자동 분석 결과를 참고하세요.",recommendation:"중요한 보안 결정을 위해 전문가 검수를 권장합니다."}],recommendations:["AI 응답이 부실할 경우 직접 검토가 필요합니다."]}}}catch(e){throw console.error("AI 분석 중 오류:",e),Error("분석 서비스 요청에 실패했습니다. 나중에 다시 시도해주세요.")}}let n=s},5456:(e,r,t)=>{t.d(r,{I8:()=>p,handlers:()=>c});var a=t(2808),s=t(772),n=t(2023),i=t.n(n),o=t(728);let l={providers:[(0,s.Z)({name:"credentials",credentials:{email:{label:"이메일",type:"email"},password:{label:"비밀번호",type:"password"}},async authorize(e){if(!e?.email||!e?.password)return null;let r=await o.prisma.user.findUnique({where:{email:e.email}});return r&&r.hashedPassword&&await i().compare(e.password,r.hashedPassword)?(await o.prisma.user.update({where:{id:r.id},data:{updatedAt:new Date}}),{id:r.id,name:r.name,email:r.email,role:r.role,plan:r.planType}):null}})],session:{strategy:"jwt",maxAge:2592e3},pages:{signIn:"/login"},callbacks:{jwt:async({token:e,user:r})=>(r&&(e.id=r.id,e.role=r.role,e.plan=r.plan),e),session:async({session:e,token:r})=>(r&&e.user&&(e.user.id=r.sub,e.user.role=r.role,e.user.plan=r.plan),e)},secret:process.env.NEXTAUTH_SECRET||"fallback-secret-change-me"},{handlers:c,auth:p,signIn:u,signOut:d}=(0,a.ZP)(l)},728:(e,r,t)=>{t.r(r),t.d(r,{default:()=>n,prisma:()=>s});let a=require("@prisma/client"),s=globalThis.prisma||new a.PrismaClient,n=s}};var r=require("../../../../webpack-runtime.js");r.C(e);var t=e=>r(r.s=e),a=r.X(0,[948,563,151],()=>t(8918));module.exports=a})();