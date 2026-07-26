import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { API } from '../config/api';

interface GraphNode {
  id: string;
  name: string;
  prerequisites?: string[];
  category?: string;
}

interface GraphEdge {
  source: string;
  target: string;
}

interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

interface GraphStats {
  total_nodes?: number;
  total_edges?: number;
  node_count?: number;
  edge_count?: number;
  max_depth?: number;
  categories?: Record<string, number> | string[] | string | number;
  avg_difficulty?: number;
}

interface LearningPathItem {
  name: string;
  id: string;
  is_prerequisite: boolean;
  order: number;
}

const FALLBACK_GRAPH_DATA: GraphData = {
  nodes: [
    { id: 'n1', name: 'Python基础', prerequisites: [], category: '基础' },
    { id: 'n2', name: '数据类型与变量', prerequisites: ['n1'], category: '基础' },
    { id: 'n3', name: '控制流', prerequisites: ['n2'], category: '基础' },
    { id: 'n4', name: '函数', prerequisites: ['n3'], category: '核心' },
    { id: 'n5', name: '面向对象', prerequisites: ['n4'], category: '核心' },
    { id: 'n6', name: '数据结构', prerequisites: ['n4'], category: '核心' },
    { id: 'n7', name: '算法基础', prerequisites: ['n6'], category: '进阶' },
    { id: 'n8', name: '机器学习', prerequisites: ['n5', 'n7'], category: '进阶' },
    { id: 'n9', name: '深度学习', prerequisites: ['n8'], category: '高级' },
    { id: 'n10', name: 'NLP', prerequisites: ['n9'], category: '高级' },
  ],
  edges: [
    { source: 'n1', target: 'n2' },
    { source: 'n2', target: 'n3' },
    { source: 'n3', target: 'n4' },
    { source: 'n4', target: 'n5' },
    { source: 'n4', target: 'n6' },
    { source: 'n6', target: 'n7' },
    { source: 'n5', target: 'n8' },
    { source: 'n7', target: 'n8' },
    { source: 'n8', target: 'n9' },
    { source: 'n9', target: 'n10' },
  ],
};

const normalizeGraphData = (data: any): GraphData => {
  const rawNodes = Array.isArray(data?.nodes)
    ? data.nodes
    : data?.nodes && typeof data.nodes === 'object'
      ? Object.values(data.nodes)
      : [];
  const rawEdges = Array.isArray(data?.edges) ? data.edges : [];

  const edges: GraphEdge[] = rawEdges
    .map((edge: any) => ({
      source: String(edge?.source ?? edge?.from ?? ''),
      target: String(edge?.target ?? edge?.to ?? ''),
    }))
    .filter((edge: GraphEdge) => edge.source && edge.target);

  const prerequisitesByNode = edges.reduce<Record<string, string[]>>((acc, edge) => {
    if (!acc[edge.target]) acc[edge.target] = [];
    acc[edge.target].push(edge.source);
    return acc;
  }, {});

  const nodes = rawNodes
    .map((node: any) => {
      const id = String(node?.id ?? node?.name ?? '');
      if (!id) return null;
      const rawPrerequisites = Array.isArray(node?.prerequisites) ? node.prerequisites : prerequisitesByNode[id] || [];
      return {
        id,
        name: String(node?.name ?? id),
        category: typeof node?.category === 'string' ? node.category : undefined,
        prerequisites: rawPrerequisites.map((item: any) => String(item)),
      };
    })
    .filter(Boolean) as GraphNode[];

  return nodes.length ? { nodes, edges } : FALLBACK_GRAPH_DATA;
};

const normalizeMermaidCode = (data: any): string => {
  const code = data?.mermaid ?? data;
  return typeof code === 'string' ? code : '';
};

const normalizeLearningOrder = (data: any, targetId: string): LearningPathItem[] => {
  const rawOrder = data?.learning_order ?? data?.order ?? data;
  if (!Array.isArray(rawOrder)) return [];

  return rawOrder.map((item: any, index: number) => {
    const id = String(item?.id ?? item?.name ?? index);
    return {
      id,
      name: String(item?.name ?? id),
      is_prerequisite: item?.is_prerequisite ?? id !== targetId,
      order: Number(item?.order ?? index + 1),
    };
  });
};

const getCategoryCount = (categories: GraphStats['categories']): number | string => {
  if (Array.isArray(categories)) return categories.length;
  if (categories && typeof categories === 'object') return Object.keys(categories).length;
  return categories || '-';
};

const KnowledgeGraphPage: React.FC = () => {
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [mermaidCode, setMermaidCode] = useState('');
  const [stats, setStats] = useState<GraphStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const mermaidRef = useRef<HTMLDivElement>(null);

  // 交互状态
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [sidePanelOpen, setSidePanelOpen] = useState(false);
  const [learningOrder, setLearningOrder] = useState<LearningPathItem[]>([]);
  const [pathLoading, setPathLoading] = useState(false);
  const [generatedPath, setGeneratedPath] = useState<any>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'graph' | 'list'>('graph');

  useEffect(() => {
    fetchGraphData();
  }, []);

  const fetchGraphData = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [graphRes, mermaidRes, statsRes] = await Promise.allSettled([
        axios.get(API.KNOWLEDGE_GRAPH, { headers }),
        axios.get(API.KNOWLEDGE_GRAPH_MERMAID, { headers }),
        axios.get(API.KNOWLEDGE_GRAPH_STATS, { headers }),
      ]);

      if (graphRes.status === 'fulfilled') {
        const data = graphRes.value.data;
        setGraphData(normalizeGraphData(data));
      } else {
        setGraphData(FALLBACK_GRAPH_DATA);
      }

      if (mermaidRes.status === 'fulfilled') {
        setMermaidCode(normalizeMermaidCode(mermaidRes.value.data));
      }

      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value.data);
      }
    } catch (err) {
      console.error('Failed to fetch knowledge graph:', err);
      setError('加载知识图谱失败');
    } finally {
      setLoading(false);
    }
  };

  // 获取节点的学习路径
  const fetchLearningOrder = useCallback(async (node: GraphNode) => {
    setPathLoading(true);
    setLearningOrder([]);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(API.KNOWLEDGE_GRAPH_ORDER(node.id || node.name), {
        headers: { Authorization: `Bearer ${token}` },
      });
      setLearningOrder(normalizeLearningOrder(response.data, node.id));
    } catch {
      // mock: 基于prerequisites生成学习顺序
      const order: LearningPathItem[] = [];
      if (graphData) {
        const visited = new Set<string>();
        const visit = (nodeId: string, isTarget: boolean) => {
          if (visited.has(nodeId)) return;
          visited.add(nodeId);
          const n = graphData.nodes.find(nd => nd.id === nodeId);
          if (n?.prerequisites) {
            n.prerequisites.forEach(pid => visit(pid, false));
          }
          if (n) {
            order.push({
              name: n.name,
              id: n.id,
              is_prerequisite: !isTarget,
              order: order.length + 1,
            });
          }
        };
        visit(node.id, true);
      }
      setLearningOrder(order);
    } finally {
      setPathLoading(false);
    }
  }, [graphData]);

  // 生成学习路线
  const generateLearningPath = async () => {
    if (!selectedNode) return;
    setPathLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        API.PATH_GENERATE,
        { target: selectedNode.name, knowledge_point: selectedNode.name },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setGeneratedPath(response.data);
    } catch {
      // mock
      setGeneratedPath({
        path_id: 'mock_path_' + Date.now(),
        stages: learningOrder.filter(item => item.is_prerequisite).map((item, i) => ({
          stage: i + 1,
          name: item.name,
          description: `学习${item.name}的核心概念和实践`,
          estimated_hours: Math.floor(Math.random() * 5) + 2,
        })),
        total_hours: learningOrder.length * 3,
      });
    } finally {
      setPathLoading(false);
    }
  };

  const handleNodeClick = (node: GraphNode) => {
    setSelectedNode(node);
    setSidePanelOpen(true);
    setGeneratedPath(null);
    fetchLearningOrder(node);
  };

  const closeSidePanel = () => {
    setSidePanelOpen(false);
    setSelectedNode(null);
    setLearningOrder([]);
    setGeneratedPath(null);
  };

  // 获取前置节点集合（用于高亮路径）
  const getPrerequisiteNodes = useCallback((nodeId: string): Set<string> => {
    const result = new Set<string>();
    if (!graphData) return result;
    const visit = (id: string) => {
      if (result.has(id)) return;
      result.add(id);
      const node = graphData.nodes.find(n => n.id === id);
      node?.prerequisites?.forEach(pid => visit(pid));
    };
    visit(nodeId);
    return result;
  }, [graphData]);

  // 获取节点分类颜色
  const getCategoryColor = (category?: string) => {
    switch (category) {
      case '基础': return { bg: 'bg-[#EBF5FF]', border: 'border-[#007AFF]/20', text: 'text-[#007AFF]', dot: 'bg-[#007AFF]', hex: '#007AFF' };
      case '数学': return { bg: 'bg-[#F0FDF9]', border: 'border-[#34C759]/20', text: 'text-[#34C759]', dot: 'bg-[#34C759]', hex: '#34C759' };
      case '工具': return { bg: 'bg-[#F0FDF4]', border: 'border-[#30D158]/20', text: 'text-[#30D158]', dot: 'bg-[#30D158]', hex: '#30D158' };
      case '核心': return { bg: 'bg-[#F0FDF4]', border: 'border-[#34C759]/20', text: 'text-[#34C759]', dot: 'bg-[#34C759]', hex: '#34C759' };
      case '监督学习': return { bg: 'bg-[#F5F0FF]', border: 'border-[#AF52DE]/20', text: 'text-[#AF52DE]', dot: 'bg-[#AF52DE]', hex: '#AF52DE' };
      case '无监督学习': return { bg: 'bg-[#FFF0F5]', border: 'border-[#FF6482]/20', text: 'text-[#FF6482]', dot: 'bg-[#FF6482]', hex: '#FF6482' };
      case '进阶': return { bg: 'bg-[#FFF8F0]', border: 'border-[#FF9F0A]/20', text: 'text-[#FF9F0A]', dot: 'bg-[#FF9F0A]', hex: '#FF9F0A' };
      case '深度学习':
      case '高级': return { bg: 'bg-[#F5F0FF]', border: 'border-[#AF52DE]/20', text: 'text-[#AF52DE]', dot: 'bg-[#AF52DE]', hex: '#AF52DE' };
      case '项目': return { bg: 'bg-[#FFF0F0]', border: 'border-[#FF3B30]/20', text: 'text-[#FF3B30]', dot: 'bg-[#FF3B30]', hex: '#FF3B30' };
      default: return { bg: 'bg-[#F5F5F7]', border: 'border-black/[0.06]', text: 'text-[#6B7280]', dot: 'bg-[#9CA3AF]', hex: '#9CA3AF' };
    }
  };

  // 计算节点位置的简单布局
  const getNodePositions = useCallback(() => {
    if (!graphData) return {};
    const positions: Record<string, { x: number; y: number }> = {};
    const nodesByLevel: Record<number, GraphNode[]> = {};

    // 简单拓扑分层
    const visited = new Set<string>();
    const levels = new Map<string, number>();

    const getLevel = (node: GraphNode): number => {
      if (levels.has(node.id)) return levels.get(node.id)!;
      if (!node.prerequisites || node.prerequisites.length === 0) {
        levels.set(node.id, 0);
        return 0;
      }
      const maxParentLevel = Math.max(
        ...node.prerequisites.map(pid => {
          const parent = graphData.nodes.find(n => n.id === pid);
          return parent ? getLevel(parent) + 1 : 0;
        })
      );
      levels.set(node.id, maxParentLevel);
      return maxParentLevel;
    };

    graphData.nodes.forEach(node => getLevel(node));

    const maxLevel = Math.max(...Array.from(levels.values()), 0);
    const canvasWidth = 900;
    const canvasHeight = 500;
    const levelHeight = canvasHeight / (maxLevel + 1);

    for (const [nodeId, level] of levels.entries()) {
      if (!nodesByLevel[level]) nodesByLevel[level] = [];
      const node = graphData.nodes.find(n => n.id === nodeId);
      if (node) nodesByLevel[level].push(node);
    }

    for (const [level, nodes] of Object.entries(nodesByLevel)) {
      const y = parseInt(level) * levelHeight + levelHeight / 2;
      const spacing = canvasWidth / (nodes.length + 1);
      nodes.forEach((node, i) => {
        positions[node.id] = { x: (i + 1) * spacing, y };
      });
    }

    return positions;
  }, [graphData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="w-10 h-10 border-[3px] border-[#007AFF]/15 border-t-[#007AFF] rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-[#6B7280]">加载知识图谱中...</p>
        </div>
      </div>
    );
  }

  const nodePositions = getNodePositions();
  const highlightNodes = selectedNode ? getPrerequisiteNodes(selectedNode.id) : new Set<string>();
  const categoryNames = graphData
    ? Array.from(new Set(graphData.nodes.map(node => node.category).filter((category): category is string => Boolean(category))))
    : [];
  const totalNodes = stats?.total_nodes ?? stats?.node_count ?? graphData?.nodes.length ?? 0;
  const totalEdges = stats?.total_edges ?? stats?.edge_count ?? graphData?.edges.length ?? 0;
  const depthOrDifficulty = stats?.max_depth ?? stats?.avg_difficulty ?? '-';
  const depthOrDifficultyLabel = stats?.max_depth !== undefined ? '最大深度' : '平均难度';
  const categoryCount = getCategoryCount(stats?.categories);

  return (
    <div className="flex flex-col h-full overflow-y-auto p-4 md:p-6 space-y-5">
      {/* 页面标题 */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#111827]">知识图谱</h1>
          <p className="text-[#6B7280] text-sm mt-0.5">可视化知识结构，点击节点生成个性化学习路径</p>
        </div>
        <div className="flex items-center gap-2 p-1 bg-[#F5F5F7] rounded-2xl">
          <button
            onClick={() => setActiveTab('graph')}
            className={`px-5 py-2 rounded-xl text-sm font-medium transition-all ${
              activeTab === 'graph' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            图谱视图
          </button>
          <button
            onClick={() => setActiveTab('list')}
            className={`px-5 py-2 rounded-xl text-sm font-medium transition-all ${
              activeTab === 'list' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            列表视图
          </button>
        </div>
      </div>

      {/* 统计卡片 */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card p-5">
            <div className="text-2xl font-bold text-[#007AFF]">{totalNodes}</div>
            <div className="text-xs text-[#6B7280] mt-1">知识点总数</div>
          </div>
          <div className="card p-5">
            <div className="text-2xl font-bold text-[#34C759]">{totalEdges}</div>
            <div className="text-xs text-[#6B7280] mt-1">依赖关系</div>
          </div>
          <div className="card p-5">
            <div className="text-2xl font-bold text-[#FF9F0A]">{depthOrDifficulty}</div>
            <div className="text-xs text-[#6B7280] mt-1">{depthOrDifficultyLabel}</div>
          </div>
          <div className="card p-5">
            <div className="text-2xl font-bold text-[#AF52DE]">{categoryCount}</div>
            <div className="text-xs text-[#6B7280] mt-1">知识分类</div>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-[#FFF5F5] border border-[#FF3B30]/20 rounded-2xl px-4 py-3 text-sm text-[#FF3B30]">{error}</div>
      )}

      {/* 主内容区：图 + 侧边面板 */}
      <div className="flex gap-6 relative">
        {/* 图谱/列表主区域 */}
        <div className={`flex-1 transition-all ${sidePanelOpen ? 'lg:mr-[380px]' : ''}`}>
          {activeTab === 'graph' ? (
            <div className="card overflow-hidden">
              {/* 图例 */}
              <div className="px-5 py-3 border-b border-black/[0.04] flex flex-wrap items-center gap-4 text-xs">
                <span className="text-[#6B7280] font-medium">分类：</span>
                {(categoryNames.length ? categoryNames : ['基础', '核心', '进阶', '高级']).map(cat => {
                  const colors = getCategoryColor(cat);
                  return (
                    <span key={cat} className="flex items-center gap-1.5">
                      <span className={`w-2.5 h-2.5 rounded-full ${colors.dot}`} />
                      <span className="text-[#6B7280]">{cat}</span>
                    </span>
                  );
                })}
              </div>

              {/* 交互式图谱 */}
              <div className="relative overflow-auto" style={{ minHeight: '500px' }}>
                <svg viewBox="0 0 900 500" className="w-full h-auto" style={{ minWidth: '700px' }}>
                  {/* 边 */}
                  {graphData?.edges.map((edge, idx) => {
                    const from = nodePositions[edge.source];
                    const to = nodePositions[edge.target];
                    if (!from || !to) return null;
                    const isHighlighted = highlightNodes.has(edge.source) && highlightNodes.has(edge.target);
                    return (
                      <line
                        key={idx}
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke={isHighlighted ? '#007AFF' : '#E5E7EB'}
                        strokeWidth={isHighlighted ? 2.5 : 1.5}
                        markerEnd="url(#arrowhead)"
                      />
                    );
                  })}

                  {/* 箭头定义 */}
                  <defs>
                    <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
                      <polygon points="0 0, 10 3.5, 0 7" fill="#9CA3AF" />
                    </marker>
                  </defs>

                  {/* 节点 */}
                  {graphData?.nodes.map(node => {
                    const pos = nodePositions[node.id];
                    if (!pos) return null;
                    const colors = getCategoryColor(node.category);
                    const isSelected = selectedNode?.id === node.id;
                    const isHighlighted = highlightNodes.has(node.id);
                    const isHovered = hoveredNode === node.id;
                    const prereqCount = node.prerequisites?.length || 0;

                    return (
                      <g
                        key={node.id}
                        transform={`translate(${pos.x}, ${pos.y})`}
                        onClick={() => handleNodeClick(node)}
                        onMouseEnter={() => setHoveredNode(node.id)}
                        onMouseLeave={() => setHoveredNode(null)}
                        style={{ cursor: 'pointer' }}
                      >
                        {/* 节点背景 */}
                        <rect
                          x={-60}
                          y={-22}
                          width={120}
                          height={44}
                          rx={14}
                          fill={isSelected ? '#007AFF' : isHighlighted ? '#EBF5FF' : 'white'}
                          stroke={isSelected ? '#007AFF' : isHighlighted ? '#007AFF' : isHovered ? '#007AFF' : '#E5E7EB'}
                          strokeWidth={isSelected || isHovered ? 2.5 : 1.5}
                          className="transition-all"
                        />
                        {/* 分类色条 */}
                        <rect x={-60} y={-22} width={4} height={44} rx={2} fill={isSelected ? '#FFFFFF' : colors.hex} className="opacity-80" />
                        {/* 节点文字 */}
                        <text
                          textAnchor="middle"
                          dy="4"
                          fill={isSelected ? 'white' : '#111827'}
                          fontSize="12"
                          fontWeight="600"
                        >
                          {node.name.length > 8 ? node.name.slice(0, 8) + '..' : node.name}
                        </text>

                        {/* Hover tooltip */}
                        {(isHovered || isSelected) && (
                          <g transform="translate(0, -45)">
                            <rect x={-70} y={-12} width={140} height={24} rx={8} fill="#111827" opacity="0.9" />
                            <text textAnchor="middle" dy="3" fill="white" fontSize="10">
                              {node.name} | 前置: {prereqCount}个
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* 点击提示 */}
                {!selectedNode && (
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#111827]/80 text-white text-xs px-5 py-2 rounded-full glass">
                    点击任意节点查看学习路径
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* 列表视图 */
            <div className="card p-6">
              <h3 className="text-lg font-semibold text-[#111827] mb-4">知识点列表</h3>
              <div className="space-y-3">
                {graphData?.nodes.map(node => {
                  const colors = getCategoryColor(node.category);
                  const isSelected = selectedNode?.id === node.id;
                  return (
                    <div
                      key={node.id}
                      onClick={() => handleNodeClick(node)}
                      className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all duration-200 ${
                        isSelected ? 'border-[#007AFF] bg-[#EBF5FF] ring-1 ring-[#007AFF]/20' : 'border-black/[0.06] hover:border-black/[0.12] hover:bg-[#F5F7FA]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-3 h-3 rounded-full ${colors.dot}`} />
                        <div>
                          <p className="font-medium text-[#111827]">{node.name}</p>
                          <p className="text-xs text-[#6B7280] mt-0.5">
                            {node.category || '未分类'} · 前置知识: {node.prerequisites?.length || 0}个
                          </p>
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${colors.bg} ${colors.text}`}>
                        {node.category || '-'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 侧边面板 */}
        {sidePanelOpen && selectedNode && (
          <div className="absolute right-0 top-0 bottom-0 w-[360px] bg-white shadow-[0_0_40px_rgba(0,0,0,0.1)] rounded-r-2xl border border-black/[0.04] z-10 flex flex-col overflow-hidden"
            style={{ animation: 'slideInRight 0.25s ease-out' }}
          >
            {/* 面板头部 */}
            <div className="px-5 py-4 border-b border-black/[0.04] bg-[#F5F7FA] flex-shrink-0">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#111827]">{selectedNode.name}</h3>
                <button onClick={closeSidePanel} className="p-1.5 rounded-lg hover:bg-white text-[#6B7280] transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="flex items-center gap-2 mt-2">
                {(() => {
                  const colors = getCategoryColor(selectedNode.category);
                  return (
                    <span className={`px-3 py-0.5 rounded-full text-xs font-medium ${colors.bg} ${colors.text}`}>
                      {selectedNode.category || '未分类'}
                    </span>
                  );
                })()}
                <span className="text-xs text-[#6B7280]">
                  前置知识: {selectedNode.prerequisites?.length || 0}个
                </span>
              </div>
            </div>

            {/* 面板内容 */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* 前置知识列表 */}
              {selectedNode.prerequisites && selectedNode.prerequisites.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-[#111827] mb-3">前置知识</h4>
                  <div className="space-y-2">
                    {selectedNode.prerequisites.map((pid, idx) => {
                      const pNode = graphData?.nodes.find(n => n.id === pid);
                      return (
                        <div key={idx} className="flex items-center gap-2 px-4 py-2.5 bg-[#F5F5F7] rounded-2xl text-sm">
                          <span className="w-6 h-6 bg-[#FF9F0A]/10 text-[#FF9F0A] rounded-full flex items-center justify-center text-xs font-bold">
                            {idx + 1}
                          </span>
                          <span className="text-[#111827]">{pNode?.name || pid}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 学习顺序 */}
              <div>
                <h4 className="text-sm font-semibold text-[#111827] mb-3">学习顺序</h4>
                {pathLoading ? (
                  <div className="flex items-center gap-2 text-sm text-[#6B7280] py-3">
                    <div className="w-4 h-4 border-2 border-[#007AFF]/20 border-t-[#007AFF] rounded-full animate-spin" />
                    加载学习路径中...
                  </div>
                ) : learningOrder.length > 0 ? (
                  <div className="space-y-2">
                    {learningOrder.map((item, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm border ${
                          item.is_prerequisite
                            ? 'bg-[#F5F7FA] border-black/[0.04]'
                            : 'bg-[#F0FFF4] border-[#34C759]/20'
                        }`}
                      >
                        <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                          item.is_prerequisite
                            ? 'bg-[#EBF5FF] text-[#007AFF]'
                            : 'bg-[#34C759] text-white'
                        }`}>
                          {item.order}
                        </span>
                        <span className={`${item.is_prerequisite ? 'text-[#111827]' : 'text-[#34C759] font-semibold'}`}>
                          {item.name}
                        </span>
                        {!item.is_prerequisite && (
                          <span className="ml-auto text-xs text-[#34C759] font-medium">目标</span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#9CA3AF] py-2">无前置知识，可以直接学习</p>
                )}
              </div>

              {/* 生成学习路线按钮 */}
              <div>
                <button
                  onClick={generateLearningPath}
                  disabled={pathLoading}
                  className="btn-primary w-full"
                >
                  {pathLoading ? '生成中...' : '生成学习路线'}
                </button>
              </div>

              {/* 生成的学习路线结果 */}
              {generatedPath && (
                <div className="space-y-3" style={{ animation: 'fadeIn 0.5s ease-out' }}>
                  <div className="bg-[#F0FFF4] border border-[#34C759]/20 rounded-2xl p-4">
                    <h4 className="text-sm font-semibold text-[#34C759] mb-1">学习路线已生成</h4>
                    <p className="text-xs text-[#34C759]">
                      路线ID: {generatedPath.path_id} · 预计总学时: {generatedPath.total_hours || '-'}小时
                    </p>
                  </div>
                  {generatedPath.stages?.map((stage: any, idx: number) => (
                    <div key={idx} className="bg-white border border-black/[0.06] rounded-2xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-7 h-7 bg-[#EBF5FF] text-[#007AFF] rounded-full flex items-center justify-center text-xs font-bold">
                          {stage.stage}
                        </span>
                        <span className="font-medium text-[#111827]">{stage.name}</span>
                        <span className="ml-auto text-xs text-[#9CA3AF]">{stage.estimated_hours}h</span>
                      </div>
                      <p className="text-xs text-[#6B7280]">{stage.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 侧边面板遮罩（移动端） */}
        {sidePanelOpen && (
          <div className="absolute inset-0 bg-black/5 z-[5] rounded-2xl" onClick={closeSidePanel} />
        )}
      </div>

      {/* Mermaid原始图（如果API返回了mermaid代码） */}
      {mermaidCode && activeTab === 'graph' && (
        <details className="card">
          <summary className="px-5 py-3 cursor-pointer text-sm font-medium text-[#6B7280] hover:text-[#111827] transition-colors select-none">
            查看 Mermaid 源码
          </summary>
          <pre className="mx-5 mb-4 bg-[#F5F5F7] rounded-xl p-4 text-xs text-[#6B7280] overflow-x-auto font-mono max-h-64 overflow-y-auto">
            {mermaidCode}
          </pre>
        </details>
      )}

      {/* 内联CSS动画 */}
      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default KnowledgeGraphPage;
