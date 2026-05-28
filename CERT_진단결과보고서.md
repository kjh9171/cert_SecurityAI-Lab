<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>통합 서버 보안 진단 보고서</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        .chart-container { 
            position: relative; 
            width: 100%; 
            max-width: 600px; 
            margin-left: auto; 
            margin-right: auto; 
            height: 300px; 
            max-height: 400px; 
        }
        @media (min-width: 768px) { 
            .chart-container { height: 350px; } 
        }
        .accordion-content {
            transition: max-height 0.3s ease-in-out, padding 0.3s ease-in-out;
            max-height: 0;
            overflow: hidden;
        }
        .accordion-content.open {
            max-height: 500px;
        }
    </style>
</head>
<body class="bg-stone-50 text-slate-800 font-sans antialiased">

<!-- Chosen Palette: Warm Neutrals with Severity Accents (Stone-50 bg, White cards, Red/Orange/Yellow/Green for status) -->
<!-- Application Structure Plan: A dashboard-style layout prioritizing immediate visibility of the overall security posture, followed by a drill-down interactive action plan. Section 1 gives the macro view (score and distribution) for executives. Section 2 provides actionable, interactive details for system administrators. This structure allows both high-level understanding and deep-dive technical task management in a single view. -->
<!-- Visualization & Content Choices: Score -> Gauge/Doughnut (Chart.js) -> Quick visual of health -> Standard industry practice. Vulnerability Distribution -> Bar Chart (Chart.js) -> Easy comparison of severities. Action Items -> Interactive Accordion List (Vanilla JS/Tailwind) -> Keeps UI clean while allowing users to drill down into specific remediation steps. NO SVG/Mermaid used. -->
<!-- CONFIRMATION: NO SVG graphics used. NO Mermaid JS used. -->

<div class="max-w-6xl mx-auto p-4 md:p-8 space-y-8">
    
    <header class="bg-white rounded-2xl shadow-sm p-6 md:p-8 border border-stone-200">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
                <h1 class="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">통합 서버 보안 진단 보고서</h1>
                <p class="text-slate-500 mt-2 text-lg">웹서버#01 시스템 안정성 및 취약점 평가 결과</p>
            </div>
            <div class="bg-stone-100 rounded-lg p-4 grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
                <div class="text-slate-500">진단 대상</div>
                <div class="font-semibold text-slate-800 text-right">웹서버#01 (10.0.0.1)</div>
                <div class="text-slate-500">진단 버전</div>
                <div class="font-semibold text-slate-800 text-right">v1.1</div>
                <div class="text-slate-500">진단 일자</div>
                <div class="font-semibold text-slate-800 text-right">2026. 5. 28.</div>
            </div>
        </div>
        <div class="mt-6 p-4 bg-orange-50 border-l-4 border-orange-500 rounded-r-lg text-orange-800">
            <p class="font-medium">&#9888; 개요 (Executive Summary)</p>
            <p class="mt-1 text-sm">본 보고서는 웹서버#01에 대해 수행된 다각적 보안 진단 결과입니다. 현재 종합 보안 점수는 <strong>63/100 (주의 단계)</strong>로, 시스템 안정성을 확보하기 위해 취약점별 우선 조치가 시급합니다.</p>
        </div>
    </header>

    <section class="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        <div class="bg-white rounded-2xl shadow-sm p-6 border border-stone-200">
            <h2 class="text-xl font-bold text-slate-800 mb-2">종합 보안 점수</h2>
            <p class="text-sm text-slate-500 mb-6">현재 서버의 전반적인 보안 상태를 100점 만점으로 환산한 지표입니다.</p>
            
            <div class="chart-container flex items-center justify-center">
                <div class="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span class="text-5xl font-black text-orange-500">63</span>
                    <span class="text-sm text-slate-400 mt-1">/ 100 (주의)</span>
                </div>
                <canvas id="scoreChart"></canvas>
            </div>
        </div>

        <div class="bg-white rounded-2xl shadow-sm p-6 border border-stone-200">
            <h2 class="text-xl font-bold text-slate-800 mb-2">취약점 심각도 분포</h2>
            <p class="text-sm text-slate-500 mb-6">발견된 취약점을 위험 수준(치명, 높음, 보통, 낮음)에 따라 분류한 현황입니다.</p>
            
            <div class="grid grid-cols-4 gap-2 mb-6">
                <div class="bg-red-50 p-3 rounded-lg text-center border border-red-100">
                    <div class="text-red-500 text-xs font-bold mb-1">치명</div>
                    <div class="text-2xl font-bold text-red-600">0</div>
                </div>
                <div class="bg-orange-50 p-3 rounded-lg text-center border border-orange-100">
                    <div class="text-orange-500 text-xs font-bold mb-1">높음</div>
                    <div class="text-2xl font-bold text-orange-600">3</div>
                </div>
                <div class="bg-yellow-50 p-3 rounded-lg text-center border border-yellow-100">
                    <div class="text-yellow-600 text-xs font-bold mb-1">보통</div>
                    <div class="text-2xl font-bold text-yellow-700">3</div>
                </div>
                <div class="bg-green-50 p-3 rounded-lg text-center border border-green-100">
                    <div class="text-green-500 text-xs font-bold mb-1">낮음</div>
                    <div class="text-2xl font-bold text-green-600">2</div>
                </div>
            </div>

            <div class="chart-container">
                <canvas id="distChart"></canvas>
            </div>
        </div>
    </section>

    <section class="bg-white rounded-2xl shadow-sm p-6 md:p-8 border border-stone-200">
        <div class="mb-6">
            <h2 class="text-2xl font-bold text-slate-800">상세 조치 권고 사항 (Action Plan)</h2>
            <p class="text-slate-500 mt-2">각 영역별로 발견된 취약점 내역과 관리자 조치 가이드입니다. 항목을 클릭하여 상세 조치 방법을 확인하세요.</p>
        </div>

        <div class="flex gap-2 mb-6 overflow-x-auto pb-2" id="filter-container">
            <button class="filter-btn px-4 py-2 rounded-full text-sm font-medium bg-slate-800 text-white transition-colors" data-filter="all">전체 보기</button>
            <button class="filter-btn px-4 py-2 rounded-full text-sm font-medium bg-stone-100 text-slate-600 hover:bg-stone-200 transition-colors" data-filter="높음">높음(High)</button>
            <button class="filter-btn px-4 py-2 rounded-full text-sm font-medium bg-stone-100 text-slate-600 hover:bg-stone-200 transition-colors" data-filter="보통">보통(Medium)</button>
            <button class="filter-btn px-4 py-2 rounded-full text-sm font-medium bg-stone-100 text-slate-600 hover:bg-stone-200 transition-colors" data-filter="낮음">낮음(Low)</button>
        </div>

        <div id="action-list" class="space-y-3">
        </div>
    </section>

    <section class="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div class="bg-white rounded-2xl shadow-sm p-6 border border-stone-200">
            <h3 class="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
                <span class="text-indigo-500 text-xl">&#10004;</span> 컴플라이언스 및 표준 준수
            </h3>
            <p class="text-sm text-slate-600 leading-relaxed">
                <strong>ISMS-P 통제항목 매핑:</strong> 서버 정밀 진단 결과와 연동된 통제 항목 자동 매핑 진행 중입니다. 상세 리포트 생성 시 반영 예정입니다.
            </p>
        </div>
        
        <div class="bg-white rounded-2xl shadow-sm p-6 border border-stone-200">
            <h3 class="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
                <span class="text-indigo-500 text-xl">&#10148;</span> 향후 개선 방향
            </h3>
            <p class="text-sm text-slate-600 leading-relaxed">
                웹서버#01의 보안 점수 63점은 즉각적인 개선이 필요한 수준입니다. 1차적으로 '높음' 심각도를 가진 취약점을 우선 조치하여 외부 침입 경로를 차단해야 합니다. 조치 완료 후 재진단을 통해 점수를 80점 이상으로 향상시키는 것을 목표로 합니다.
            </p>
        </div>
    </section>
</div>

<script>
    const scoreData = {
        score: 63,
        max: 100
    };

    const distData = {
        labels: ['치명', '높음', '보통', '낮음'],
        data: [0, 3, 3, 2],
        colors: ['#ef4444', '#f97316', '#eab308', '#22c55e']
    };

    const actionItems = [
        { id: 1, area: "계정/권한 관리", title: "root 계정 SSH 직접 로그인 허용", severity: "높음", desc: "서버에 root 계정으로 직접 원격 접속(SSH)하는 것이 허용되어 있어 무차별 대입 공격에 취약합니다.<br><br><strong>[조치 가이드]</strong><br>1. <code>/etc/ssh/sshd_config</code> 파일을 편집기로 엽니다.<br>2. <code>PermitRootLogin yes</code> 항목을 찾아 <code>PermitRootLogin no</code>로 변경합니다.<br>3. SSH 서비스를 재시작합니다. (<code>systemctl restart sshd</code>)" },
        { id: 2, area: "네트워크 보안", title: "방화벽 정책 미설정 (모든 포트 개방)", severity: "높음", desc: "서버의 방화벽이 활성화되어 있지 않거나, 모든 포트가 외부로 개방되어 있습니다.<br><br><strong>[조치 가이드]</strong><br>1. 서비스에 필수적인 포트(예: 80, 443)만 허용하는 정책을 수립합니다.<br>2. <code>iptables</code> 또는 <code>firewalld</code>를 사용하여 화이트리스트 기반 접근 제어를 설정합니다.<br>3. 설정 후 <code>iptables -L</code> 등의 명령어로 정책이 올바르게 적용되었는지 확인합니다." },
        { id: 3, area: "서비스 보안", title: "불필요 서비스 가동 중", severity: "보통", desc: "운영 목적과 무관한 데몬(서비스)이 백그라운드에서 실행 중입니다. 이는 잠재적인 공격 표면을 제공합니다.<br><br><strong>[조치 가이드]</strong><br>1. 현재 실행 중인 서비스 목록을 확인합니다.<br>2. 사용하지 않는 데몬(예: FTP, Telnet 등)을 중지합니다. (<code>systemctl stop [서비스명]</code>)<br>3. 시스템 재부팅 시 자동 실행되지 않도록 비활성화합니다. (<code>systemctl disable [서비스명]</code>)" },
        { id: 4, area: "패치/업데이트", title: "OS 및 주요 패키지 보안 패치 미적용", severity: "낮음", desc: "운영체제 커널 및 주요 라이브러리에 대한 최신 보안 업데이트가 누락되어 있습니다.<br><br><strong>[조치 가이드]</strong><br>1. 패키지 관리자를 통해 업데이트 가능한 목록을 확인합니다.<br>2. 보안 패치가 포함된 업데이트를 실행합니다. (Ubuntu: <code>apt update && apt upgrade</code>, CentOS: <code>yum update</code>)<br>3. 커널 업데이트 시 시스템 재부팅 일정을 수립하여 적용합니다." }
    ];

    function initCharts() {
        const scoreCtx = document.getElementById('scoreChart').getContext('2d');
        new Chart(scoreCtx, {
            type: 'doughnut',
            data: {
                datasets: [{
                    data: [scoreData.score, scoreData.max - scoreData.score],
                    backgroundColor: ['#f97316', '#e7e5e4'],
                    borderWidth: 0,
                    circumference: 270,
                    rotation: 225,
                    cutout: '80%'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    tooltip: { enabled: false },
                    legend: { display: false }
                },
                animation: { animateScale: true, animateRotate: true }
            }
        });

        const distCtx = document.getElementById('distChart').getContext('2d');
        new Chart(distCtx, {
            type: 'bar',
            data: {
                labels: distData.labels,
                datasets: [{
                    label: '취약점 수',
                    data: distData.data,
                    backgroundColor: distData.colors,
                    borderRadius: 4,
                    barPercentage: 0.6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#1e293b',
                        padding: 12,
                        titleFont: { size: 14 },
                        bodyFont: { size: 14 },
                        callbacks: {
                            label: function(context) {
                                return ` 발견된 항목: ${context.parsed.y}건`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { stepSize: 1, color: '#94a3b8' },
                        grid: { color: '#f5f5f4', borderDash: [5, 5] },
                        border: { display: false }
                    },
                    x: {
                        ticks: { color: '#64748b', font: { weight: 'bold' } },
                        grid: { display: false },
                        border: { display: false }
                    }
                }
            }
        });
    }

    function getSeverityStyles(severity) {
        switch(severity) {
            case '치명': return 'bg-red-100 text-red-700 border-red-200';
            case '높음': return 'bg-orange-100 text-orange-700 border-orange-200';
            case '보통': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
            case '낮음': return 'bg-green-100 text-green-700 border-green-200';
            default: return 'bg-stone-100 text-stone-700 border-stone-200';
        }
    }

    function renderActionItems(filter = 'all') {
        const listContainer = document.getElementById('action-list');
        listContainer.innerHTML = '';

        const filteredItems = filter === 'all' 
            ? actionItems 
            : actionItems.filter(item => item.severity === filter);

        if (filteredItems.length === 0) {
            listContainer.innerHTML = '<div class="p-8 text-center text-slate-500 bg-stone-50 rounded-xl border border-stone-200 border-dashed">해당 심각도의 취약점이 없습니다.</div>';
            return;
        }

        filteredItems.forEach((item, index) => {
            const severityStyle = getSeverityStyles(item.severity);
            const isFirst = index === 0 && filter === 'all'; 
            
            const card = document.createElement('div');
            card.className = 'border border-stone-200 rounded-xl bg-white overflow-hidden transition-all hover:border-slate-300 shadow-sm hover:shadow-md';
            
            card.innerHTML = `
                <button class="w-full text-left p-4 md:p-5 flex items-center justify-between focus:outline-none" onclick="toggleAccordion(${item.id})">
                    <div class="flex items-center gap-4">
                        <span class="px-2.5 py-1 text-xs font-bold rounded-md border ${severityStyle} whitespace-nowrap">${item.severity}</span>
                        <div>
                            <div class="text-xs text-slate-500 font-medium mb-0.5">${item.area}</div>
                            <h4 class="text-base font-bold text-slate-800">${item.title}</h4>
                        </div>
                    </div>
                    <span id="icon-${item.id}" class="text-slate-400 text-sm transform transition-transform duration-300 ${isFirst ? 'rotate-180' : ''}">&#9660;</span>
                </button>
                <div id="content-${item.id}" class="accordion-content bg-stone-50 border-t border-stone-100 ${isFirst ? 'open px-4 md:px-5 py-4' : 'px-4 md:px-5 py-0'}">
                    <p class="text-sm text-slate-600 leading-relaxed">${item.desc}</p>
                </div>
            `;
            listContainer.appendChild(card);
        });
    }

    window.toggleAccordion = function(id) {
        const content = document.getElementById(`content-${id}`);
        const icon = document.getElementById(`icon-${id}`);
        
        const isOpen = content.classList.contains('open');
        
        if (isOpen) {
            content.classList.remove('open');
            content.style.paddingTop = '0';
            content.style.paddingBottom = '0';
            icon.classList.remove('rotate-180');
        } else {
            content.classList.add('open');
            content.style.paddingTop = '1rem';
            content.style.paddingBottom = '1rem';
            icon.classList.add('rotate-180');
        }
    };

    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => {
                b.classList.remove('bg-slate-800', 'text-white');
                b.classList.add('bg-stone-100', 'text-slate-600');
            });
            e.target.classList.remove('bg-stone-100', 'text-slate-600');
            e.target.classList.add('bg-slate-800', 'text-white');
            
            renderActionItems(e.target.dataset.filter);
        });
    });

    document.addEventListener('DOMContentLoaded', () => {
        initCharts();
        renderActionItems();
    });
</script>

</body>
</html>