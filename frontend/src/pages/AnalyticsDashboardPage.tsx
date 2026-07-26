import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { getAuthHeaders } from '../config/api';
import {
  LineChart, Line, Bar, BarChart, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';
import {
  BookOpen, CheckCircle, Calendar, Flame,
  TrendingUp, Target, Clock, ChevronRight,
} from 'lucide-react';

/* ================================================================
   TypeScript Interfaces
   ================================================================ */

interface TrendItem {
  date: string;
  questions: number;
  accuracy: number;
}

interface KnowledgePoint {
  name: string;
  mastery: number;        // 0-100
  totalQuestions: number;
  correctCount: number;
}

interface DimensionScore {
  dimension: string;
  current: number;
  target: number;
}

interface LearningPathProgress {
  pathName: string;
  currentStage: number;
  totalStages: number;
  progress: number;       // 0-100
  status: 'active' | 'completed' | 'paused';
}

interface RecentRecord {
  id: string;
  questionSummary: string;
  type: string;
  isCorrect: boolean;
  timeSpent: number;      // seconds
  answeredAt: string;
}

interface DashboardData {
  totalQuestions: number;
  accuracy: number;
  studyDays: number;
  streak: number;
  trend: TrendItem[];
  knowledgePoints: KnowledgePoint[];
  dimensions: DimensionScore[];
  learningPaths: LearningPathProgress[];
  recentRecords: RecentRecord[];
}

/* ================================================================
   Mock Data
   ================================================================ */

const generateMockTrend = (): TrendItem[] => {
  const data: TrendItem[] = [];
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    data.push({
      date: `${mm}-${dd}`,
      questions: Math.floor(Math.random() * 40) + 10,
      accuracy: Math.floor(Math.random() * 30) + 60,
    });
  }
  return data;
};

const MOCK_DATA: DashboardData = {
  totalQuestions: 1234,
  accuracy: 78,
  studyDays: 45,
  streak: 7,
  trend: generateMockTrend(),
  knowledgePoints: [
    { name: '数据结构', mastery: 85, totalQuestions: 120, correctCount: 102 },
    { name: '算法设计', mastery: 72, totalQuestions: 98, correctCount: 71 },
    { name: '操作系统', mastery: 65, totalQuestions: 80, correctCount: 52 },
    { name: '计算机网络', mastery: 90, totalQuestions: 110, correctCount: 99 },
    { name: '数据库原理', mastery: 78, totalQuestions: 95, correctCount: 74 },
    { name: '编译原理', mastery: 45, totalQuestions: 60, correctCount: 27 },
    { name: '软件工程', mastery: 82, totalQuestions: 88, correctCount: 72 },
    { name: '人工智能', mastery: 55, totalQuestions: 70, correctCount: 39 },
    { name: '机器学习', mastery: 60, totalQuestions: 75, correctCount: 45 },
    { name: 'Web开发', mastery: 92, totalQuestions: 130, correctCount: 120 },
    { name: '信息安全', mastery: 48, totalQuestions: 55, correctCount: 26 },
    { name: '分布式系统', mastery: 38, totalQuestions: 40, correctCount: 15 },
    { name: '云计算', mastery: 70, totalQuestions: 65, correctCount: 46 },
    { name: '区块链', mastery: 30, totalQuestions: 30, correctCount: 9 },
    { name: '前端框架', mastery: 88, totalQuestions: 105, correctCount: 92 },
  ],
  dimensions: [
    { dimension: '知识理解', current: 78, target: 90 },
    { dimension: '实践能力', current: 65, target: 85 },
    { dimension: '创新思维', current: 58, target: 80 },
    { dimension: '学习效率', current: 82, target: 90 },
    { dimension: '问题解决', current: 70, target: 88 },
    { dimension: '团队协作', current: 75, target: 85 },
  ],
  learningPaths: [
    { pathName: 'Python 全栈开发', currentStage: 3, totalStages: 5, progress: 60, status: 'active' },
    { pathName: '数据结构与算法进阶', currentStage: 5, totalStages: 5, progress: 100, status: 'completed' },
    { pathName: '机器学习基础', currentStage: 2, totalStages: 6, progress: 33, status: 'paused' },
  ],
  recentRecords: Array.from({ length: 20 }, (_, i) => ({
    id: `rec-${i + 1}`,
    questionSummary: [
      '二叉树的中序遍历结果是？',
      'TCP三次握手的第二步发送什么？',
      'SQL中GROUP BY的作用是什么？',
      'Python中list和tuple的区别',
      'HTTP状态码304代表什么含义？',
      '什么是死锁？如何避免？',
      '快速排序的平均时间复杂度',
      'React中useEffect的依赖数组',
      'OSI七层模型中传输层的协议',
      '什么是RESTful API设计原则',
      'Git中rebase和merge的区别',
      '进程和线程的主要区别',
      '什么是内存泄漏？如何排查？',
      'CSS Flex布局中align-items属性',
      '数据库索引的作用和代价',
      '什么是微服务架构？',
      'Docker容器和虚拟机的区别',
      'Redis的数据结构有哪些？',
      '什么是设计模式中的观察者模式？',
      'JavaScript中闭包的概念',
    ][i],
    type: ['单选题', '多选题', '判断题', '简答题', '编程题'][i % 5],
    isCorrect: Math.random() > 0.3,
    timeSpent: Math.floor(Math.random() * 180) + 20,
    answeredAt: new Date(Date.now() - i * 3600000 * 2).toISOString(),
  })),
};

type DashboardDataPayload = Partial<Record<keyof DashboardData, unknown>>;

const toDisplayText = (value: unknown): string => {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map(toDisplayText).filter(Boolean).join('、');
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    const truthyKeys = entries.filter(([, v]) => Boolean(v)).map(([k]) => k);
    return (truthyKeys.length ? truthyKeys : entries.map(([k]) => k)).join('、');
  }
  return String(value);
};

const toSafeNumber = (value: unknown, fallback: number): number => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

const clampPercent = (value: unknown, fallback: number): number => {
  return Math.max(0, Math.min(100, Math.round(toSafeNumber(value, fallback))));
};

const normalizeDashboardData = (raw: unknown): DashboardData => {
  const payload = raw && typeof raw === 'object' ? (raw as DashboardDataPayload) : {};

  return {
    ...MOCK_DATA,
    totalQuestions: toSafeNumber(payload.totalQuestions, MOCK_DATA.totalQuestions),
    accuracy: clampPercent(payload.accuracy, MOCK_DATA.accuracy),
    studyDays: toSafeNumber(payload.studyDays, MOCK_DATA.studyDays),
    streak: toSafeNumber(payload.streak, MOCK_DATA.streak),
    trend: Array.isArray(payload.trend)
      ? payload.trend.map((item, index) => {
          const row = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
          return {
            date: toDisplayText(row.date) || MOCK_DATA.trend[index % MOCK_DATA.trend.length].date,
            questions: toSafeNumber(row.questions, 0),
            accuracy: clampPercent(row.accuracy, 0),
          };
        })
      : MOCK_DATA.trend,
    knowledgePoints: Array.isArray(payload.knowledgePoints)
      ? payload.knowledgePoints.map((item, index) => {
          const row = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
          return {
            name: toDisplayText(row.name) || `知识点 ${index + 1}`,
            mastery: clampPercent(row.mastery, 0),
            totalQuestions: toSafeNumber(row.totalQuestions, 0),
            correctCount: toSafeNumber(row.correctCount, 0),
          };
        })
      : MOCK_DATA.knowledgePoints,
    dimensions: Array.isArray(payload.dimensions)
      ? payload.dimensions.map((item, index) => {
          const row = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
          return {
            dimension: toDisplayText(row.dimension) || `维度 ${index + 1}`,
            current: clampPercent(row.current, 0),
            target: clampPercent(row.target, 100),
          };
        })
      : MOCK_DATA.dimensions,
    learningPaths: Array.isArray(payload.learningPaths)
      ? payload.learningPaths.map((item, index) => {
          const row = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
          const status = ['active', 'completed', 'paused'].includes(String(row.status))
            ? (String(row.status) as LearningPathProgress['status'])
            : 'active';
          return {
            pathName: toDisplayText(row.pathName) || `学习路径 ${index + 1}`,
            currentStage: toSafeNumber(row.currentStage, 0),
            totalStages: Math.max(1, toSafeNumber(row.totalStages, 1)),
            progress: clampPercent(row.progress, 0),
            status,
          };
        })
      : MOCK_DATA.learningPaths,
    recentRecords: Array.isArray(payload.recentRecords)
      ? payload.recentRecords.map((item, index) => {
          const row = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
          return {
            id: toDisplayText(row.id) || `record-${index + 1}`,
            questionSummary: toDisplayText(row.questionSummary) || '暂无题目摘要',
            type: toDisplayText(row.type) || '练习记录',
            isCorrect: Boolean(row.isCorrect),
            timeSpent: toSafeNumber(row.timeSpent, 0),
            answeredAt: toDisplayText(row.answeredAt) || new Date().toISOString(),
          };
        })
      : MOCK_DATA.recentRecords,
  };
};

/* ================================================================
   Helper: mastery -> color
   ================================================================ */

const masteryColor = (v: number): string => {
  if (v >= 80) return 'bg-[#34C759]';
  if (v >= 60) return 'bg-[#30D158]';
  if (v >= 40) return 'bg-[#FF9F0A]';
  if (v >= 20) return 'bg-[#FF9500]';
  return 'bg-[#FF3B30]';
};

const masteryTextColor = (v: number): string => {
  if (v >= 80) return 'text-[#34C759]';
  if (v >= 60) return 'text-[#30D158]';
  if (v >= 40) return 'text-[#FF9F0A]';
  if (v >= 20) return 'text-[#FF9500]';
  return 'text-[#FF3B30]';
};

const masteryBg = (v: number): string => {
  if (v >= 80) return 'rgba(52,199,89,0.7)';
  if (v >= 60) return 'rgba(48,209,88,0.7)';
  if (v >= 40) return 'rgba(255,159,10,0.7)';
  if (v >= 20) return 'rgba(255,149,0,0.7)';
  return 'rgba(255,59,48,0.7)';
};

/* ================================================================
   Animated Counter Hook
   ================================================================ */

function useAnimatedNumber(target: number, duration = 1200) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let start = 0;
    const startTime = performance.now();
    let raf: number;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out quad
      const eased = 1 - (1 - progress) * (1 - progress);
      start = Math.round(eased * target);
      setValue(start);
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

/* ================================================================
   Sub-Components
   ================================================================ */

/** Stat card with Apple styling */
const StatCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string | number;
  suffix?: string;
  accent: string;
}> = ({ icon, label, value, suffix, accent }) => {
  const numVal = typeof value === 'number' ? value : null;
  const animated = useAnimatedNumber(numVal ?? 0);

  return (
    <div className="card p-5 relative overflow-hidden">
      <div className="flex items-center gap-3 mb-3">
        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${accent}`}>
          {icon}
        </div>
        <span className="text-sm font-medium text-[#6B7280]">{label}</span>
      </div>
      <div className="text-3xl font-bold tracking-tight text-[#111827]">
        {numVal !== null ? animated.toLocaleString() : value}
        {suffix && <span className="text-lg ml-1 text-[#6B7280]">{suffix}</span>}
      </div>
    </div>
  );
};

/** Knowledge heatmap cell */
const HeatmapCell: React.FC<{
  kp: KnowledgePoint;
  hovered: string | null;
  setHovered: (n: string | null) => void;
}> = ({ kp, hovered, setHovered }) => {
  const name = toDisplayText(kp.name) || '未命名知识点';

  return (
    <div
      className="relative cursor-pointer transition-transform hover:scale-110 hover:z-10"
      onMouseEnter={() => setHovered(name)}
      onMouseLeave={() => setHovered(null)}
    >
      <div
        className="w-full aspect-square rounded-2xl flex items-center justify-center text-xs font-bold text-white shadow-md"
        style={{ backgroundColor: masteryBg(kp.mastery) }}
      >
        {kp.mastery}%
      </div>
    <p className="mt-1.5 text-[10px] text-center text-[#6B7280] truncate">{name}</p>
    {hovered === name && (
        <div className="absolute z-20 bottom-full left-1/2 -translate-x-1/2 mb-2 w-40 p-3 rounded-2xl bg-white border border-black/[0.06] text-xs text-[#6B7280] shadow-[0_8px_30px_rgba(0,0,0,0.08)] pointer-events-none">
          <p className="font-semibold text-[#111827] mb-1">{name}</p>
          <p>掌握度: <span className={masteryTextColor(kp.mastery)}>{kp.mastery}%</span></p>
          <p>答题数: {kp.totalQuestions}</p>
          <p>正确数: {kp.correctCount}</p>
        </div>
      )}
    </div>
  );
};

/* ================================================================
   Main Page Component
   ================================================================ */

const AnalyticsDashboardPage: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredKP, setHoveredKP] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:8889/api/analytics/dashboard', {
        headers: getAuthHeaders(),
      });
      setData(normalizeDashboardData(res.data));
    } catch {
      // backend not ready — fall back to mock data
      setData(normalizeDashboardData(null));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  /* ---- Loading skeleton ---- */
  if (loading || !data) {
    return (
      <div className="bg-[#F5F7FA] min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#007AFF] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#007AFF] text-lg font-semibold">加载学情数据中...</p>
        </div>
      </div>
    );
  }

  /* ---- Render ---- */
  return (
    <div className="bg-[#F5F7FA] min-h-screen p-6 lg:p-8">
      {/* Header */}
      <header className="mb-6">
        <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-3 text-[#111827]">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#007AFF] text-white shadow-lg">
            <TrendingUp className="h-6 w-6" />
          </span>
          学情分析大屏
        </h1>
        <p className="mt-2 text-[#6B7280] text-sm md:text-base">
          全面追踪你的学习轨迹，用数据驱动每一步成长
        </p>
      </header>

      {/* ── Stat Cards ── */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <StatCard
          icon={<BookOpen className="w-5 h-5 text-white" />}
          label="总答题数"
          value={data.totalQuestions}
          accent="bg-[#007AFF]"
        />
        <StatCard
          icon={<CheckCircle className="w-5 h-5 text-white" />}
          label="正确率"
          value={data.accuracy}
          suffix="%"
          accent="bg-[#34C759]"
        />
        <StatCard
          icon={<Calendar className="w-5 h-5 text-white" />}
          label="学习天数"
          value={data.studyDays}
          suffix="天"
          accent="bg-[#007AFF]"
        />
        <StatCard
          icon={<Flame className="w-5 h-5 text-white" />}
          label="连续学习"
          value={`${data.streak}天`}
          accent="bg-[#FF9F0A]"
        />
      </section>

      {/* ── Row 2: Trend + Heatmap ── */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Learning Trend */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-[#111827]">
            <TrendingUp className="w-5 h-5 text-[#007AFF]" /> 学习趋势
            <span className="text-xs text-[#6B7280] ml-auto">最近30天</span>
          </h2>
          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.trend} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  tickLine={false}
                  axisLine={{ stroke: 'rgba(0,0,0,0.06)' }}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  label={{ value: '答题数', angle: -90, position: 'insideLeft', fill: '#9CA3AF', fontSize: 11 }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 100]}
                  tick={{ fill: '#9CA3AF', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  label={{ value: '正确率%', angle: 90, position: 'insideRight', fill: '#9CA3AF', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255,255,255,0.96)',
                    border: '1px solid rgba(0,0,0,0.06)',
                    borderRadius: '0.75rem',
                    color: '#111827',
                    fontSize: 13,
                    boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: 12, color: '#6B7280' }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="questions"
                  name="答题数"
                  fill="rgba(0,122,255,0.4)"
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="accuracy"
                  name="正确率%"
                  stroke="#34C759"
                  strokeWidth={2}
                  dot={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Knowledge Heatmap */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-[#111827]">
            <Target className="w-5 h-5 text-[#34C759]" /> 知识点掌握热力图
          </h2>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {data.knowledgePoints.map((kp) => (
              <HeatmapCell
                key={kp.name}
                kp={kp}
                hovered={hoveredKP}
                setHovered={setHoveredKP}
              />
            ))}
          </div>
          {/* Legend */}
          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-[#6B7280]">
            <span>差</span>
            <div className="flex gap-1">
              {['bg-[#FF3B30]', 'bg-[#FF9500]', 'bg-[#FF9F0A]', 'bg-[#30D158]', 'bg-[#34C759]'].map((c) => (
                <div key={c} className={`w-5 h-3 rounded ${c}`} />
              ))}
            </div>
            <span>好</span>
          </div>
        </div>
      </section>

      {/* ── Row 3: Radar + Learning Path ── */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Radar Chart */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-[#111827]">
            <Target className="w-5 h-5 text-[#007AFF]" /> 薄弱维度分析
          </h2>
          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data.dimensions}>
                <PolarGrid stroke="rgba(0,0,0,0.06)" />
                <PolarAngleAxis
                  dataKey="dimension"
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  tick={{ fill: '#9CA3AF', fontSize: 10 }}
                  axisLine={false}
                />
                <Radar
                  name="当前"
                  dataKey="current"
                  stroke="#007AFF"
                  fill="#007AFF"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
                <Radar
                  name="目标"
                  dataKey="target"
                  stroke="#9CA3AF"
                  fill="#9CA3AF"
                  fillOpacity={0.08}
                  strokeWidth={2}
                  strokeDasharray="5 5"
                />
                <Legend
                  wrapperStyle={{ fontSize: 12, color: '#6B7280' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255,255,255,0.96)',
                    border: '1px solid rgba(0,0,0,0.06)',
                    borderRadius: '0.75rem',
                    color: '#111827',
                    fontSize: 13,
                    boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Learning Path Progress */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-[#111827]">
            <TrendingUp className="w-5 h-5 text-[#FF9F0A]" /> 学习路径进度
          </h2>
          <div className="space-y-6">
            {data.learningPaths.map((lp) => {
              const barColor =
                lp.status === 'completed'
                  ? 'bg-[#34C759]'
                  : lp.status === 'paused'
                    ? 'bg-[#FF9F0A]'
                    : 'bg-[#007AFF]';
              const statusLabel =
                lp.status === 'completed'
                  ? '已完成'
                  : lp.status === 'paused'
                    ? '已暂停'
                    : '进行中';
              const statusColor =
                lp.status === 'completed'
                  ? 'text-[#34C759]'
                  : lp.status === 'paused'
                    ? 'text-[#FF9F0A]'
                    : 'text-[#007AFF]';

              return (
                <div key={lp.pathName}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-[#111827]">{lp.pathName}</span>
                    <span className={`text-xs font-semibold ${statusColor}`}>
                      {statusLabel} · {lp.progress}%
                    </span>
                  </div>
                  <div className="progress">
                    <div
                      className={`progress-bar ${barColor}`}
                      style={{ width: `${lp.progress}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-[#6B7280]">
                    阶段 {lp.currentStage} / {lp.totalStages}
                    <ChevronRight className="inline w-3 h-3 ml-1" />
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Recent Records Table ── */}
      <section className="card p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-[#111827]">
          <Clock className="w-5 h-5 text-[#007AFF]" /> 最近答题记录
          <span className="text-xs text-[#6B7280] ml-auto">最近20条</span>
        </h2>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/[0.06] text-[#6B7280]">
                <th className="text-left py-3 px-3 font-medium">题目</th>
                <th className="text-left py-3 px-3 font-medium">类型</th>
                <th className="text-center py-3 px-3 font-medium">结果</th>
                <th className="text-right py-3 px-3 font-medium">用时</th>
                <th className="text-right py-3 px-3 font-medium">时间</th>
              </tr>
            </thead>
            <tbody>
              {data.recentRecords.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-black/[0.04] hover:bg-[#F5F7FA] transition-colors"
                >
                  <td className="py-3 px-3 max-w-xs truncate text-[#111827]">
                    {r.questionSummary}
                  </td>
                  <td className="py-3 px-3">
                    <span className="tag-blue text-xs">
                      {r.type}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    {r.isCorrect ? (
                      <span className="text-[#34C759] font-semibold">正确</span>
                    ) : (
                      <span className="text-[#FF3B30] font-semibold">错误</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right text-[#6B7280]">
                    {r.timeSpent}s
                  </td>
                  <td className="py-3 px-3 text-right text-[#6B7280]">
                    {new Date(r.answeredAt).toLocaleString('zh-CN', {
                      month: '2-digit',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile card list */}
        <div className="md:hidden space-y-3">
          {data.recentRecords.map((r) => (
            <div
              key={r.id}
              className="card p-3"
            >
              <p className="text-sm text-[#111827] mb-2 line-clamp-2">
                {r.questionSummary}
              </p>
              <div className="flex items-center justify-between text-xs text-[#6B7280]">
                <span className="tag-blue text-xs">
                  {r.type}
                </span>
                {r.isCorrect ? (
                  <span className="text-[#34C759] font-semibold">正确</span>
                ) : (
                  <span className="text-[#FF3B30] font-semibold">错误</span>
                )}
                <span>{r.timeSpent}s</span>
                <span>
                  {new Date(r.answeredAt).toLocaleString('zh-CN', {
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="text-center text-xs text-[#9CA3AF] py-4">
        Cogito · 我学习，故我在成长 &copy; {new Date().getFullYear()}
      </footer>
    </div>
  );
};

export default AnalyticsDashboardPage;
