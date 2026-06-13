'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import toast from 'react-hot-toast';

// ============================================================
// 1. Types
// ============================================================
type NodeType = 'router' | 'firewall' | 'switch' | 'server' | 'cloud' | 'client';
type EdgeType = 'wan' | 'lan' | 'vpn' | 'db';

interface TopologyNode {
  id: string;
  label: string;
  type: NodeType;
  ip: string;
  status: 'online' | 'offline';
  layer?: number;
  x: number;
  y: number;
  assetId?: string | null;
  model?: string | null;
}

interface TopologyEdge {
  id: string;
  source: string;
  target: string;
  type: EdgeType;
  label?: string;
}

interface Asset {
  id: string;
  name: string;
  type: string;
  address: string;
  ipAddresses: string[];
  networkZone: string | null;
  status: string;
  model?: string | null;
  os?: string | null;
}

interface SavedTopology {
  id: string;
  name: string;
  description: string | null;
  prompt: string | null;
  diagramData: { nodes: TopologyNode[]; edges: TopologyEdge[] };
  assetIds: string[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// 2. Constants
// ============================================================
const PROMPT_TEMPLATES = [
  {
    title: '🔒 3계층 보안 강화 구성',
    prompt:
      '백본 라우터 밑에 방화벽을 두고, 방화벽 하위에 스위치를 연결해줘. 그리고 스위치에 WAS 서버 2대와 DB 서버 1대를 안전하게 연결해줘. WAS 서버들과 DB 서버 간에도 연결이 필요해.',
  },
  {
    title: '☁️ 하이브리드 클라우드 연동',
    prompt:
      '사내망에 구성된 L3 메인 스위치와 외부 AWS 퍼블릭 클라우드를 보안 방화벽을 거쳐 IPsec VPN 터널링으로 직결해줘. 그리고 관제용 PC가 이 흐름을 모니터링할 수 있게 스위치에 물려줘.',
  },
  {
    title: '🛠️ 웹서비스 이중화 (Active-Active)',
    prompt:
      '웹서버 2대를 L3 스위치에 이중화(Active-Active)로 묶어주고 외부 라우터를 통해 통신하도록 구성해줘. 방화벽도 스위치 윗단에 꼭 위치하게 해줘.',
  },
  {
    title: '🛡️ 망분리 (업무망/인터넷망)',
    prompt:
      '업무망과 인터넷망을 분리하는 망분리 구성도를 그려줘. 각 망은 자체 L3 스위치와 서버군을 갖고, 중앙에 공용 백본 라우터와 통합 방화벽이 위치해줘. 관제 PC는 두 망의 트래픽을 모두 모니터링할 수 있어야 해.',
  },
];

const TYPE_LABELS: Record<NodeType, string> = {
  router: '라우터',
  firewall: '방화벽',
  switch: '스위치',
  server: '서버',
  cloud: '클라우드',
  client: '단말',
};

const TYPE_COLORS: Record<NodeType, { bg: string; text: string; border: string; header: string; glow: string }> = {
  router:   { bg: 'bg-slate-900',  text: 'text-amber-300',   border: 'border-amber-500/40',   header: 'bg-amber-500',   glow: 'rgba(245, 158, 11, 0.5)' },
  firewall: { bg: 'bg-slate-900',  text: 'text-rose-300',    border: 'border-rose-500/40',    header: 'bg-rose-500',    glow: 'rgba(244, 63, 94, 0.5)' },
  switch:   { bg: 'bg-slate-900',  text: 'text-indigo-300',  border: 'border-indigo-500/40',  header: 'bg-indigo-500',  glow: 'rgba(99, 102, 241, 0.5)' },
  server:   { bg: 'bg-slate-900',  text: 'text-emerald-300', border: 'border-emerald-500/40', header: 'bg-emerald-500', glow: 'rgba(16, 185, 129, 0.5)' },
  cloud:    { bg: 'bg-slate-900',  text: 'text-cyan-300',    border: 'border-cyan-500/40',    header: 'bg-cyan-500',    glow: 'rgba(6, 182, 212, 0.5)' },
  client:   { bg: 'bg-slate-900',  text: 'text-slate-300',   border: 'border-slate-500/40',   header: 'bg-slate-500',   glow: 'rgba(148, 163, 184, 0.4)' },
};

const EDGE_COLORS: Record<EdgeType, string> = {
  wan: '#e11d48',
  vpn: '#06b6d4',
  db: '#10b981',
  lan: '#6366f1',
};

const EDGE_DASH: Record<EdgeType, string> = {
  wan: '0',
  vpn: '6 6',
  db: '0',
  lan: '0',
};

// ============================================================
// 3. Device Icon (inline SVG, consistent with app style)
// ============================================================
function DeviceIcon({ type, className = 'w-5 h-5', status = 'online' }: { type: NodeType; className?: string; status?: 'online' | 'offline' }) {
  const colorClass = status === 'online' ? 'text-emerald-400' : 'text-rose-500';
  const common = `fill-none ${className} ${colorClass}` as const;
  switch (type) {
    case 'router':
      return (
        <svg className={common} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <circle cx="12" cy="12" r="10" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h8M12 8v8m-4-4l-2-2m2 2l-2 2m8-4l2-2m-2 2l2 2" />
        </svg>
      );
    case 'firewall':
      return (
        <svg className={common} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h10a2 2 0 012 2v14a2 2 0 01-2 2zM9 8h6" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 10h14M5 15h14" />
        </svg>
      );
    case 'switch':
      return (
        <svg className={common} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 12h.01M10 12h.01M14 12h.01M18 12h.01M6 16h.01M10 16h.01M14 16h.01M18 16h.01" />
        </svg>
      );
    case 'server':
      return (
        <svg className={common} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <rect x="2" y="3" width="20" height="8" rx="2" />
          <rect x="2" y="13" width="20" height="8" rx="2" />
          <circle cx="6" cy="7" r="1" />
          <circle cx="6" cy="17" r="1" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M14 7h4M14 17h4" />
        </svg>
      );
    case 'cloud':
      return (
        <svg className={common} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
        </svg>
      );
    case 'client':
    default:
      return (
        <svg className={common} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 20h10M12 16v4" />
        </svg>
      );
  }
}

// ============================================================
// 4. Layout helpers
// ============================================================
function assignLayout(nodes: TopologyNode[]): TopologyNode[] {
  const layerCounts = new Map<number, number>();
  const layerIndex = new Map<number, number>();
  for (const n of nodes) {
    const l = n.layer || 3;
    layerCounts.set(l, (layerCounts.get(l) || 0) + 1);
  }
  return nodes.map((node) => {
    const l = node.layer || 3;
    const total = layerCounts.get(l) || 1;
    const order = layerIndex.get(l) || 0;
    layerIndex.set(l, order + 1);
    const gap = 600 / (total + 1);
    const x = 120 + gap * (order + 1);
    const y = l * 120 - 20;
    return { ...node, x: node.x ?? x, y: node.y ?? y };
  });
}

// ============================================================
// 5. Main Page
// ============================================================
export default function NetworkDiagramPage() {
  const { data: session, status } = useSession();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [nodes, setNodes] = useState<TopologyNode[]>([]);
  const [edges, setEdges] = useState<TopologyEdge[]>([]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [savedTopologies, setSavedTopologies] = useState<SavedTopology[]>([]);
  const [currentTopologyId, setCurrentTopologyId] = useState<string | null>(null);
  const [topologyName, setTopologyName] = useState('');

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [trafficActive, setTrafficActive] = useState(true);
  const [assetsLoaded, setAssetsLoaded] = useState(false);
  const [topologyLoaded, setTopologyLoaded] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0 });

  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const dragOffset = useRef({ x: 0, y: 0 });

  const [newEdge, setNewEdge] = useState<{ source: string; target: string; type: EdgeType; label: string }>({
    source: '',
    target: '',
    type: 'lan',
    label: '',
  });

  const canvasRef = useRef<HTMLDivElement>(null);

  // ============================================================
  // 6. Data loading
  // ============================================================
  useEffect(() => {
    if (status !== 'authenticated') return;
    (async () => {
      try {
        const [assetRes, topoRes] = await Promise.all([
          fetch('/api/assets').then((r) => r.ok ? r.json() : { assets: [] }),
          fetch('/api/network-diagram').then((r) => r.ok ? r.json() : { topologies: [] }),
        ]);
        setAssets(assetRes.assets || []);
        setSavedTopologies(topoRes.topologies || []);
        setAssetsLoaded(true);
        setTopologyLoaded(true);
      } catch (err) {
        console.error('Load error:', err);
        setAssetsLoaded(true);
        setTopologyLoaded(true);
      }
    })();
  }, [status]);

  // ============================================================
  // 7. AI generation
  // ============================================================
  const runAiGeneration = useCallback(async () => {
    if (!aiPrompt.trim()) {
      toast.error('원하는 네트워크 구성 형태를 프롬프트에 작성해주세요.');
      return;
    }
    setIsLoading(true);
    const id = toast.loading('AI가 자산과 프롬프트를 분석하여 구성도를 그리는 중...');
    try {
      const res = await fetch('/api/network-diagram/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'AI 생성 실패' }));
        throw new Error(err.message || `HTTP ${res.status}`);
      }
      const data = await res.json();
      const positioned: TopologyNode[] = assignLayout(
        (data.nodes || []).map((n: TopologyNode) => ({ ...n })),
      );
      setNodes(positioned);
      setEdges(data.edges || []);
      setCurrentTopologyId(null);
      const matched = (data.usedAssetIds || []).length;
      const newOnes = (data.newNodes || []).length;
      const summary = data.summary ? `\n${data.summary}` : '';
      toast.success(
        `✨ 구성도 생성 완료 — 등록 자산 ${matched}개 매핑, 신규 노드 ${newOnes}개 추가${summary}`,
        { id, duration: 5000 },
      );
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || 'AI 구성도 생성에 실패했습니다.', { id });
    } finally {
      setIsLoading(false);
    }
  }, [aiPrompt]);

  const applyTemplate = (prompt: string) => {
    setAiPrompt(prompt);
    toast.success('템플릿 프롬프트가 적용되었습니다. [AI 네트워크 구성도 생성] 버튼을 눌러 실행하세요.');
  };

  // ============================================================
  // 8. Persist / load
  // ============================================================
  const saveCurrent = useCallback(async () => {
    if (nodes.length === 0) {
      toast.error('저장할 구성도가 없습니다.');
      return;
    }
    const name = topologyName.trim() || `구성도 ${new Date().toLocaleString('ko-KR')}`;
    const description = '';
    const assetIds = Array.from(
      new Set(
        nodes
          .map((n) => n.assetId)
          .filter((id): id is string => !!id),
      ),
    );
    const diagramData = { nodes, edges };
    try {
      const res = await fetch('/api/network-diagram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: currentTopologyId,
          name,
          description,
          prompt: aiPrompt,
          diagramData,
          assetIds,
          generatedByAI: true,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || '저장 실패');
      }
      const data = await res.json();
      setCurrentTopologyId(data.topology.id);
      setTopologyName(data.topology.name);
      toast.success(`"${name}" 구성도가 저장되었습니다.`);
      const list = await fetch('/api/network-diagram').then((r) => r.ok ? r.json() : { topologies: [] });
      setSavedTopologies(list.topologies || []);
    } catch (e: any) {
      toast.error(e?.message || '저장 중 오류가 발생했습니다.');
    }
  }, [aiPrompt, currentTopologyId, edges, nodes, topologyName]);

  const loadTopology = (topo: SavedTopology) => {
    setNodes(topo.diagramData.nodes || []);
    setEdges(topo.diagramData.edges || []);
    setCurrentTopologyId(topo.id);
    setTopologyName(topo.name);
    if (topo.prompt) setAiPrompt(topo.prompt);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    toast.success(`"${topo.name}" 구성도를 불러왔습니다.`);
  };

  const deleteTopology = async (id: string) => {
    if (!confirm('이 구성도를 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/network-diagram?id=${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('삭제 실패');
      setSavedTopologies((prev) => prev.filter((t) => t.id !== id));
      if (currentTopologyId === id) {
        setCurrentTopologyId(null);
        setTopologyName('');
        setNodes([]);
        setEdges([]);
      }
      toast.success('구성도가 삭제되었습니다.');
    } catch (e: any) {
      toast.error(e?.message || '삭제 중 오류');
    }
  };

  const newTopology = () => {
    setCurrentTopologyId(null);
    setTopologyName('');
    setNodes([]);
    setEdges([]);
    setAiPrompt('');
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    toast.success('새 구성도를 시작합니다.');
  };

  // ============================================================
  // 9. Edge manual add
  // ============================================================
  const handleAddEdge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEdge.source || !newEdge.target) {
      toast.error('출발지와 도착지를 모두 선택해주세요.');
      return;
    }
    if (newEdge.source === newEdge.target) {
      toast.error('출발지와 도착지는 다른 장비여야 합니다.');
      return;
    }
    if (edges.some((ed) =>
      (ed.source === newEdge.source && ed.target === newEdge.target) ||
      (ed.source === newEdge.target && ed.target === newEdge.source),
    )) {
      toast.error('이미 동일한 연결이 존재합니다.');
      return;
    }
    setEdges((prev) => [...prev, {
      id: `e-${Date.now()}`,
      source: newEdge.source,
      target: newEdge.target,
      type: newEdge.type,
      label: newEdge.label.trim() || undefined,
    }]);
    setNewEdge({ source: '', target: '', type: 'lan', label: '' });
    toast.success('연결이 추가되었습니다.');
  };

  const removeEdge = (id: string) => {
    if (!confirm('이 연결을 삭제하시겠습니까?')) return;
    setEdges((prev) => prev.filter((e) => e.id !== id));
    setSelectedEdgeId(null);
    toast.success('연결이 삭제되었습니다.');
  };

  // ============================================================
  // 10. Node drag + canvas pan
  // ============================================================
  const handleNodeMouseDown = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    setSelectedNodeId(nodeId);
    setSelectedEdgeId(null);
    const node = nodes.find((n) => n.id === nodeId);
    if (!node || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const mx = (e.clientX - rect.left - pan.x) / zoom;
    const my = (e.clientY - rect.top - pan.y) / zoom;
    setDraggedNodeId(nodeId);
    dragOffset.current = { x: mx - node.x, y: my - node.y };
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'svg' || target.id === 'canvas-grid' || target === canvasRef.current) {
      setIsPanning(true);
      panStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (draggedNodeId) {
      const mx = (e.clientX - rect.left - pan.x) / zoom;
      const my = (e.clientY - rect.top - pan.y) / zoom;
      setNodes((prev) => prev.map((n) =>
        n.id === draggedNodeId
          ? { ...n, x: Math.max(20, Math.min(1200, mx - dragOffset.current.x)), y: Math.max(20, Math.min(900, my - dragOffset.current.y)) }
          : n,
      ));
    } else if (isPanning) {
      setPan({ x: e.clientX - panStart.current.x, y: e.clientY - panStart.current.y });
    }
  };

  const handleMouseUp = () => {
    setDraggedNodeId(null);
    setIsPanning(false);
  };

  const handleZoom = (factor: number) => {
    setZoom((prev) => Math.max(0.4, Math.min(2.5, prev + factor)));
  };
  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // ============================================================
  // 11. JSON export/import
  // ============================================================
  const exportJson = () => {
    if (nodes.length === 0) {
      toast.error('내보낼 구성도가 없습니다.');
      return;
    }
    const data = {
      name: topologyName,
      prompt: aiPrompt,
      nodes,
      edges,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(topologyName || 'network-topology').replace(/[^a-z0-9가-힣-]/gi, '_')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success('JSON 파일로 다운로드되었습니다.');
  };

  const importJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (!Array.isArray(data.nodes) || !Array.isArray(data.edges)) {
          throw new Error('올바르지 않은 파일 형식');
        }
        setNodes(data.nodes);
        setEdges(data.edges);
        if (data.name) setTopologyName(data.name);
        if (data.prompt) setAiPrompt(data.prompt);
        setCurrentTopologyId(null);
        toast.success('JSON 구성도를 불러왔습니다.');
      } catch (err: any) {
        toast.error(err?.message || '파일 파싱 실패');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // ============================================================
  // 12. Counts
  // ============================================================
  const stats = useMemo(() => {
    const byType: Record<NodeType, number> = { router: 0, firewall: 0, switch: 0, server: 0, cloud: 0, client: 0 };
    for (const n of nodes) byType[n.type]++;
    const mappedAssets = nodes.filter((n) => n.assetId).length;
    return { byType, mappedAssets, totalNodes: nodes.length, totalEdges: edges.length };
  }, [nodes, edges]);

  // ============================================================
  // 13. Session timeout fallback (5초 초과 시 사용자에게 재시도 옵션)
  // ============================================================
  const [sessionTimedOut, setSessionTimedOut] = useState(false);

  useEffect(() => {
    if (status === 'loading') {
      const timer = setTimeout(() => setSessionTimedOut(true), 5000);
      return () => clearTimeout(timer);
    }
    setSessionTimedOut(false);
  }, [status]);

  // ============================================================
  // 14. Render
  // ============================================================
  if (status === 'loading' && !sessionTimedOut) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-text-secondary text-sm font-medium">세션 확인 중...</p>
        </div>
      </div>
    );
  }
  if (status === 'loading' && sessionTimedOut) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center max-w-md space-y-4">
          <svg className="w-12 h-12 mx-auto text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="text-lg font-bold text-text-primary">세션 확인 시간이 초과되었습니다</h3>
          <p className="text-sm text-text-secondary">페이지를 새로고침하거나 다시 로그인해주세요.</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2 bg-cyan-600 text-white text-sm font-semibold rounded-xl hover:bg-cyan-500 transition"
            >
              새로고침
            </button>
            <a
              href="/auth/login"
              className="px-5 py-2 bg-slate-800 text-slate-200 text-sm font-semibold rounded-xl border border-slate-700 hover:bg-slate-700 transition"
            >
              로그인
            </a>
          </div>
        </div>
      </div>
    );
  }
  if (status === 'unauthenticated') {
    return <div className="text-text-secondary text-sm p-10">로그인이 필요합니다.</div>;
  }

  const selectedNode = selectedNodeId ? nodes.find((n) => n.id === selectedNodeId) : null;
  const selectedEdge = selectedEdgeId ? edges.find((e) => e.id === selectedEdgeId) : null;

  return (
    <div className="space-y-4 max-w-none -mx-2">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">AI 네트워크 구성도 생성</h1>
          <p className="text-sm text-text-secondary mt-1">
            등록된 자산을 기반으로 자연어 프롬프트를 입력하면 AI가 토폴로지를 즉석에서 매핑·렌더링합니다.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {currentTopologyId ? (
            <span className="px-2 py-1 rounded bg-emerald-500/10 text-emerald-300 text-[11px] border border-emerald-500/30">
              저장됨: {topologyName || '제목 없음'}
            </span>
          ) : null}
          <button
            onClick={newTopology}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
          >
            + 새 구성도
          </button>
          <button
            onClick={exportJson}
            disabled={nodes.length === 0}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition disabled:opacity-50"
          >
            JSON 저장
          </button>
          <label className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer">
            JSON 열기
            <input type="file" accept=".json" onChange={importJson} className="hidden" />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-4">
        {/* ============================================================
            LEFT PANEL
           ============================================================ */}
        <aside className="space-y-4 lg:max-h-[calc(100vh-180px)] lg:overflow-y-auto pr-1">
          {/* AI prompt section */}
          <section className="bg-card border border-gray-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                AI Auto-Mapper
              </span>
              <span className="text-[10px] text-slate-500 font-mono">Powered by Gemini 2.0</span>
            </div>
            <p className="text-[11px] text-text-secondary leading-relaxed">
              등록된 자산 {assets.length}개가 자동으로 컨텍스트에 포함됩니다. 원하는 구성을 자유롭게 묘사하세요.
            </p>

            <div>
              <p className="text-[11px] text-slate-500 font-semibold mb-2">💡 빠른 템플릿</p>
              <div className="space-y-1.5">
                {PROMPT_TEMPLATES.map((t, i) => (
                  <button
                    key={i}
                    onClick={() => applyTemplate(t.prompt)}
                    className="w-full text-left text-[11px] bg-[#0D1321] hover:bg-[#111827] border border-gray-800 hover:border-cyan-500/40 px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-cyan-300 transition-all flex justify-between items-center"
                  >
                    <span>{t.title}</span>
                    <span className="text-[10px] text-slate-500">→</span>
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="예: '백본 라우터 → 방화벽 → L3 스위치 하단에 WAS 2대와 DB 1대를 연결해줘. 외부 클라우드도 IPsec VPN으로 방화벽에 연결해줘.'"
              rows={4}
              className="w-full bg-[#0D1321] border border-gray-800 focus:border-cyan-500/60 focus:ring-2 focus:ring-cyan-500/20 text-xs rounded-lg p-3 text-slate-200 placeholder-slate-600 focus:outline-none transition resize-none leading-relaxed"
            />

            <button
              onClick={runAiGeneration}
              disabled={isLoading}
              className={`w-full py-2.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 ${
                isLoading
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white shadow-lg shadow-blue-500/20 active:scale-[0.98]'
              }`}
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  분석 및 렌더링 중...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  AI 네트워크 구성도 생성
                </>
              )}
            </button>
          </section>

          {/* Topology persistence */}
          <section className="bg-card border border-gray-800 rounded-2xl p-5 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
              💾 구성도 저장 / 불러오기
            </span>
            <div className="space-y-2">
              <input
                type="text"
                value={topologyName}
                onChange={(e) => setTopologyName(e.target.value)}
                placeholder="구성도 이름 (예: 메인 IDC 3계층 구성)"
                className="w-full bg-[#0D1321] border border-gray-800 focus:border-cyan-500/40 text-xs rounded-lg p-2 text-slate-200 focus:outline-none"
              />
              <button
                onClick={saveCurrent}
                disabled={nodes.length === 0}
                className="w-full py-2 rounded-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white transition disabled:opacity-50"
              >
                {currentTopologyId ? '현재 구성도 덮어쓰기' : '구성도 저장'}
              </button>
            </div>

            {topologyLoaded && (
              <div>
                <p className="text-[11px] text-slate-500 mb-1.5">저장된 구성도 ({savedTopologies.length})</p>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {savedTopologies.length === 0 ? (
                    <p className="text-[10px] text-slate-600 italic px-1">저장된 구성도가 없습니다.</p>
                  ) : (
                    savedTopologies.map((t) => (
                      <div
                        key={t.id}
                        className={`group flex items-center justify-between bg-[#0D1321] border ${
                          t.id === currentTopologyId ? 'border-cyan-500/40' : 'border-gray-800'
                        } rounded-lg p-2 hover:border-cyan-500/30 transition`}
                      >
                        <button
                          onClick={() => loadTopology(t)}
                          className="flex-1 text-left min-w-0"
                        >
                          <p className="text-xs font-semibold text-slate-200 truncate">{t.name}</p>
                          <p className="text-[10px] text-slate-500">
                            {new Date(t.updatedAt).toLocaleString('ko-KR')} · {t.diagramData?.nodes?.length || 0} 노드
                          </p>
                        </button>
                        <button
                          onClick={() => deleteTopology(t.id)}
                          className="p-1 text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition"
                          title="삭제"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Registered assets */}
          <section className="bg-card border border-gray-800 rounded-2xl p-5 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
              📁 등록 자산 ({assetsLoaded ? assets.length : '...'}개)
            </span>
            <p className="text-[11px] text-text-secondary leading-relaxed">
              자산 데이터는 AI 프롬프트 실행 시 자동으로 컨텍스트에 포함됩니다.{' '}
              <a href="/assets" className="text-cyan-400 hover:underline">자산 등록 →</a>
            </p>
            {assetsLoaded && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {assets.length === 0 ? (
                  <p className="text-[10px] text-slate-600 italic px-1">등록된 자산이 없습니다.</p>
                ) : (
                  assets.slice(0, 30).map((a) => (
                    <div
                      key={a.id}
                      className="bg-[#0D1321] border border-gray-800 rounded-lg p-2 text-[11px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-200 truncate flex-1">{a.name}</span>
                        <span className="text-[9px] text-slate-500 uppercase">{a.type}</span>
                      </div>
                      <p className="text-[10px] text-cyan-400 font-mono truncate">{a.address}</p>
                    </div>
                  ))
                )}
                {assets.length > 30 ? (
                  <p className="text-[10px] text-slate-500 italic px-1">... 외 {assets.length - 30}개</p>
                ) : null}
              </div>
            )}
          </section>

          {/* Manual edge */}
          <section className="bg-card border border-gray-800 rounded-2xl p-5 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
              🔗 수동 연결 추가
            </span>
            <form onSubmit={handleAddEdge} className="space-y-2">
              <select
                value={newEdge.source}
                onChange={(e) => setNewEdge({ ...newEdge, source: e.target.value })}
                className="w-full bg-[#0D1321] border border-gray-800 text-[11px] rounded p-1.5 text-slate-300 focus:outline-none"
              >
                <option value="">출발지 선택</option>
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>{n.label} ({n.ip})</option>
                ))}
              </select>
              <select
                value={newEdge.target}
                onChange={(e) => setNewEdge({ ...newEdge, target: e.target.value })}
                className="w-full bg-[#0D1321] border border-gray-800 text-[11px] rounded p-1.5 text-slate-300 focus:outline-none"
              >
                <option value="">도착지 선택</option>
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>{n.label} ({n.ip})</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={newEdge.type}
                  onChange={(e) => setNewEdge({ ...newEdge, type: e.target.value as EdgeType })}
                  className="bg-[#0D1321] border border-gray-800 text-[11px] rounded p-1.5 text-slate-300 focus:outline-none"
                >
                  <option value="lan">LAN</option>
                  <option value="wan">WAN</option>
                  <option value="vpn">VPN</option>
                  <option value="db">DB</option>
                </select>
                <input
                  type="text"
                  value={newEdge.label}
                  onChange={(e) => setNewEdge({ ...newEdge, label: e.target.value })}
                  placeholder="레이블"
                  className="bg-[#0D1321] border border-gray-800 text-[11px] rounded p-1.5 text-slate-300 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold py-1.5 rounded-lg transition"
              >
                + 연결선 추가
              </button>
            </form>
          </section>
        </aside>

        {/* ============================================================
            RIGHT PANEL — CANVAS
           ============================================================ */}
        <section className="bg-[#050811] border border-gray-800 rounded-2xl relative overflow-hidden flex flex-col" style={{ minHeight: 'calc(100vh - 200px)' }}>
          {/* Toolbar */}
          <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center gap-2 bg-card/90 border border-gray-800 px-3 py-2 rounded-xl shadow-2xl backdrop-blur-md">
            <div className="flex items-center space-x-1 border-r border-gray-800 pr-2">
              <button onClick={() => handleZoom(0.1)} className="p-1.5 hover:bg-slate-800 rounded text-slate-300 hover:text-white transition" title="확대">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
              </button>
              <button onClick={() => handleZoom(-0.1)} className="p-1.5 hover:bg-slate-800 rounded text-slate-300 hover:text-white transition" title="축소">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
                </svg>
              </button>
              <button onClick={resetView} className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition text-[10px] font-mono" title="시점 복구">
                {Math.round(zoom * 100)}%
              </button>
            </div>

            <button
              onClick={() => setTrafficActive((v) => !v)}
              className={`px-2.5 py-1 rounded text-[10px] font-semibold flex items-center gap-1.5 transition ${
                trafficActive ? 'bg-cyan-950/50 border border-cyan-500/30 text-cyan-300' : 'bg-slate-800 text-slate-400'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${trafficActive ? 'bg-cyan-400 animate-ping' : 'bg-slate-500'}`} />
              트래픽: {trafficActive ? 'ON' : 'OFF'}
            </button>

            <div className="hidden md:flex items-center gap-1.5 text-[10px] text-slate-400 flex-1">
              {(Object.keys(TYPE_LABELS) as NodeType[]).map((t) => (
                <span key={t} className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded" style={{ backgroundColor: TYPE_COLORS[t].glow.replace('rgba', 'rgb').replace(/,\s*0\.\d+\)/, ')') }} />
                  {TYPE_LABELS[t]}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono">
              <span>노드 {stats.totalNodes}</span>
              <span>·</span>
              <span>엣지 {stats.totalEdges}</span>
              <span>·</span>
              <span className="text-emerald-400">자산 매핑 {stats.mappedAssets}</span>
            </div>
          </div>

          {/* Canvas */}
          <div
            ref={canvasRef}
            className={`flex-1 relative select-none ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <svg className="w-full h-full block" style={{ background: '#03060f' }}>
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1f2937" strokeWidth="0.5" opacity="0.3" />
                  <circle cx="0" cy="0" r="1.2" fill="#374151" opacity="0.4" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" id="canvas-grid" />

              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* Edges */}
                {edges.map((edge) => {
                  const src = nodes.find((n) => n.id === edge.source);
                  const dst = nodes.find((n) => n.id === edge.target);
                  if (!src || !dst) return null;
                  const dx = dst.x - src.x;
                  const dy = dst.y - src.y;
                  const midX = (src.x + dst.x) / 2;
                  const controlY = src.y + dy * 0.5;
                  const pathD = `M ${src.x} ${src.y} C ${src.x} ${controlY}, ${dst.x} ${controlY}, ${dst.x} ${dst.y}`;
                  const color = EDGE_COLORS[edge.type];
                  const dash = EDGE_DASH[edge.type];
                  const isSel = selectedEdgeId === edge.id;

                  return (
                    <g key={edge.id}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke="transparent"
                        strokeWidth="14"
                        className="cursor-pointer"
                        onClick={(e) => { e.stopPropagation(); setSelectedEdgeId(edge.id); setSelectedNodeId(null); }}
                      />
                      <path
                        d={pathD}
                        fill="none"
                        stroke={isSel ? '#22d3ee' : color}
                        strokeWidth={isSel ? 3.5 : 2}
                        strokeDasharray={dash}
                        className="transition-all duration-200"
                      />
                      {trafficActive ? (
                        <circle r="4" fill="#22d3ee">
                          <animateMotion dur={edge.type === 'wan' ? '2.5s' : edge.type === 'vpn' ? '3.5s' : '4s'} repeatCount="indefinite" path={pathD} />
                        </circle>
                      ) : null}
                      {edge.label ? (
                        <g transform={`translate(${midX}, ${controlY - 8})`}>
                          <rect
                            x={-(edge.label.length * 3.5) - 6}
                            y={-9}
                            width={edge.label.length * 7 + 12}
                            height={16}
                            rx={4}
                            fill="#0f172a"
                            stroke={color}
                            strokeWidth={1}
                            opacity={0.92}
                          />
                          <text
                            textAnchor="middle"
                            fill="#cbd5e1"
                            fontSize={9}
                            fontWeight="bold"
                            fontFamily="monospace"
                          >
                            {edge.label}
                          </text>
                        </g>
                      ) : null}
                    </g>
                  );
                })}

                {/* Nodes */}
                {nodes.map((node) => {
                  const isSel = selectedNodeId === node.id;
                  const tc = TYPE_COLORS[node.type];
                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      className="cursor-grab active:cursor-grabbing"
                      onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
                    >
                      <circle
                        r="36"
                        fill="transparent"
                        stroke={isSel ? 'rgba(34, 211, 238, 0.8)' : tc.glow}
                        strokeWidth={isSel ? 4 : 1.5}
                        style={{ filter: isSel ? 'drop-shadow(0 0 10px rgba(34, 211, 238, 0.5))' : 'none' }}
                      />
                      <foreignObject x="-55" y="-32" width="110" height="64">
                        <div
                          className={`w-full h-full rounded-xl border flex flex-col justify-between p-1.5 ${
                            isSel ? 'bg-slate-900 border-cyan-400 shadow-2xl' : `${tc.bg} ${tc.border}`
                          }`}
                          style={{ backdropFilter: 'blur(2px)' }}
                        >
                          <div className={`h-1 w-full rounded-sm ${tc.header} opacity-90`} />
                          <div className="flex flex-col items-center justify-center flex-1 py-0.5">
                            <DeviceIcon type={node.type} className="w-4 h-4" status={node.status} />
                            <span className={`text-[9px] font-bold truncate w-full text-center mt-0.5 px-1 ${tc.text}`}>
                              {node.label}
                            </span>
                            <span className="text-[8px] font-mono text-slate-400 truncate w-full text-center">
                              {node.ip}
                            </span>
                          </div>
                          {node.assetId ? (
                            <span className="text-[7px] text-emerald-400 font-mono text-center">● 자산연결</span>
                          ) : null}
                        </div>
                      </foreignObject>
                      <circle
                        cx="46"
                        cy="-26"
                        r="4"
                        fill={node.status === 'online' ? '#10b981' : '#f43f5e'}
                        stroke="#0f172a"
                        strokeWidth="1.5"
                      />
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Empty state */}
            {nodes.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center max-w-md px-6 py-8 rounded-2xl bg-card/60 border border-gray-800 backdrop-blur">
                  <svg className="w-12 h-12 mx-auto text-cyan-400/60 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                  <p className="text-slate-200 text-sm font-semibold mb-1">구성도가 비어있습니다</p>
                  <p className="text-slate-400 text-xs leading-relaxed">
                    좌측에 자연어 프롬프트를 입력하고 <span className="text-cyan-400 font-semibold">[AI 네트워크 구성도 생성]</span> 버튼을 누르세요.
                    <br />
                    등록된 자산은 자동으로 컨텍스트에 포함됩니다.
                  </p>
                </div>
              </div>
            ) : null}

            {/* Inspector overlay */}
            {selectedNode || selectedEdge ? (
              <div className="absolute bottom-4 right-4 w-80 bg-card/95 border border-gray-800 rounded-2xl p-4 shadow-2xl backdrop-blur-md z-10">
                {selectedNode ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-gray-800 pb-2">
                      <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                        <DeviceIcon type={selectedNode.type} className="w-4 h-4" status={selectedNode.status} />
                        노드 정보
                      </h3>
                      <button onClick={() => setSelectedNodeId(null)} className="text-slate-500 hover:text-slate-300 text-xs">✕</button>
                    </div>
                    <div className="space-y-2">
                      <Field label="ID"><span className="text-[10px] font-mono text-slate-400">{selectedNode.id}</span></Field>
                      <Field label="이름">
                        <input
                          type="text"
                          value={selectedNode.label}
                          onChange={(e) => {
                            const v = e.target.value;
                            setNodes((prev) => prev.map((n) => n.id === selectedNode.id ? { ...n, label: v } : n));
                          }}
                          className="w-full bg-[#0D1321] border border-gray-800 text-xs rounded p-1.5 text-slate-200 focus:outline-none focus:border-cyan-500/40"
                        />
                      </Field>
                      <Field label="IP">
                        <input
                          type="text"
                          value={selectedNode.ip}
                          onChange={(e) => {
                            const v = e.target.value;
                            setNodes((prev) => prev.map((n) => n.id === selectedNode.id ? { ...n, ip: v } : n));
                          }}
                          className="w-full bg-[#0D1321] border border-gray-800 text-xs rounded p-1.5 text-slate-200 focus:outline-none focus:border-cyan-500/40"
                        />
                      </Field>
                      <div className="grid grid-cols-2 gap-2">
                        <Field label="유형">
                          <select
                            value={selectedNode.type}
                            onChange={(e) => setNodes((prev) => prev.map((n) => n.id === selectedNode.id ? { ...n, type: e.target.value as NodeType } : n))}
                            className="w-full bg-[#0D1321] border border-gray-800 text-[11px] rounded p-1.5 text-slate-300 focus:outline-none"
                          >
                            {(Object.keys(TYPE_LABELS) as NodeType[]).map((t) => (
                              <option key={t} value={t}>{TYPE_LABELS[t]}</option>
                            ))}
                          </select>
                        </Field>
                        <Field label="상태">
                          <select
                            value={selectedNode.status}
                            onChange={(e) => setNodes((prev) => prev.map((n) => n.id === selectedNode.id ? { ...n, status: e.target.value as 'online' | 'offline' } : n))}
                            className="w-full bg-[#0D1321] border border-gray-800 text-[11px] rounded p-1.5 text-slate-300 focus:outline-none"
                          >
                            <option value="online">Online</option>
                            <option value="offline">Offline</option>
                          </select>
                        </Field>
                      </div>
                      {selectedNode.assetId ? (
                        <p className="text-[10px] text-emerald-400 px-1">● 등록된 자산과 자동 매핑됨 (ID: {selectedNode.assetId})</p>
                      ) : (
                        <p className="text-[10px] text-slate-500 px-1">○ AI가 새로 추가한 노드</p>
                      )}
                      <button
                        onClick={() => {
                          if (!confirm('이 노드를 구성도에서 제거하시겠습니까?')) return;
                          setNodes((prev) => prev.filter((n) => n.id !== selectedNode.id));
                          setEdges((prev) => prev.filter((e) => e.source !== selectedNode.id && e.target !== selectedNode.id));
                          setSelectedNodeId(null);
                          toast.success('노드가 제거되었습니다.');
                        }}
                        className="w-full py-1.5 bg-rose-950/40 hover:bg-rose-900 border border-rose-800/40 text-rose-200 text-xs rounded-lg font-semibold transition"
                      >
                        노드 제거
                      </button>
                    </div>
                  </div>
                ) : null}

                {selectedEdge ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-gray-800 pb-2">
                      <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                        🔗 연결 정보
                      </h3>
                      <button onClick={() => setSelectedEdgeId(null)} className="text-slate-500 hover:text-slate-300 text-xs">✕</button>
                    </div>
                    <div className="space-y-2">
                      <div className="bg-[#0D1321] p-2.5 rounded-lg space-y-1">
                        <p className="text-[10px] text-slate-500">출발 → 도착</p>
                        <p className="text-xs text-slate-200 font-semibold">
                          {nodes.find((n) => n.id === selectedEdge.source)?.label} → {nodes.find((n) => n.id === selectedEdge.target)?.label}
                        </p>
                      </div>
                      <Field label="레이블">
                        <input
                          type="text"
                          value={selectedEdge.label || ''}
                          onChange={(e) => setEdges((prev) => prev.map((ed) => ed.id === selectedEdge.id ? { ...ed, label: e.target.value } : ed))}
                          className="w-full bg-[#0D1321] border border-gray-800 text-xs rounded p-1.5 text-slate-200 focus:outline-none focus:border-cyan-500/40"
                        />
                      </Field>
                      <Field label="유형">
                        <select
                          value={selectedEdge.type}
                          onChange={(e) => setEdges((prev) => prev.map((ed) => ed.id === selectedEdge.id ? { ...ed, type: e.target.value as EdgeType } : ed))}
                          className="w-full bg-[#0D1321] border border-gray-800 text-[11px] rounded p-1.5 text-slate-300 focus:outline-none"
                        >
                          <option value="lan">LAN</option>
                          <option value="wan">WAN</option>
                          <option value="vpn">VPN</option>
                          <option value="db">DB</option>
                        </select>
                      </Field>
                      <button
                        onClick={() => removeEdge(selectedEdge.id)}
                        className="w-full py-1.5 bg-rose-950/40 hover:bg-rose-900 border border-rose-800/40 text-rose-200 text-xs rounded-lg font-semibold transition"
                      >
                        연결 삭제
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[10px] text-slate-500 font-semibold mb-1">{label}</label>
      {children}
    </div>
  );
}
