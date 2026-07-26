import React from 'react';
import {
  PieChart, Pie, Cell,
  BarChart, Bar,
  LineChart, Line,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts';
import { BookOpen, Target, Clock, Rocket, Zap, BarChart3, PieChart as PieChartIcon, TrendingUp, AlertTriangle, Heart, Bot, Sparkles } from 'lucide-react';

interface ProfileData {
  // 8维画像数据
  learningStyle: string;
  knowledgeLevel: string;
  dailyStudyTime: number;
  motivationLevel: number;
  learningPace: string;
  learningGoals: string[];
  weaknesses: string[];
  preferredSubjects: string[];
  profile_data?: any;
}

interface ProfileVisualizationProps {
  profile: ProfileData;
}

const CHART_COLORS = ['#007AFF', '#AF52DE', '#FF6482', '#34C759', '#FF9500', '#5AC8FA', '#FFD60A', '#30D158'];
const STAT_CARDS_CONFIG = [
  { icon: BookOpen, label: '学习风格', color: 'var(--accent)', bg: 'rgba(0,122,255,0.08)' },
  { icon: Target, label: '知识水平', color: '#AF52DE', bg: 'rgba(175,82,222,0.08)' },
  { icon: Clock, label: '每日学习', color: '#34C759', bg: 'rgba(52,199,89,0.08)' },
  { icon: Rocket, label: '学习节奏', color: '#FF9500', bg: 'rgba(255,149,0,0.08)' },
  { icon: Zap, label: '学习动力', color: '#FF6482', bg: 'rgba(255,100,130,0.08)' },
];

// Simple card component used throughout
const StatCard: React.FC<{ icon: React.ComponentType<any>; label: string; value: string; color: string; bg: string }> = ({ icon: Icon, label, value, color, bg }) => (
  <div className="card p-3.5 sm:p-4 flex items-center gap-3 cursor-default" style={{ borderTop: `3px solid ${color}` }}>
    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: bg }}>
      <Icon className="w-4.5 h-4.5 sm:w-5 sm:h-5" style={{ color }} />
    </div>
    <div className="min-w-0">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-soft)] mb-0.5">{label}</div>
      <div className="text-sm font-bold text-[var(--ink-strong)] truncate">{value}</div>
    </div>
  </div>
);

// Section header
const SectionHeader: React.FC<{ icon: React.ComponentType<any>; title: string; color: string; bg: string }> = ({ icon: Icon, title, color, bg }) => (
  <div className="flex items-center gap-2 mb-4">
    <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: bg }}>
      <Icon className="w-3.5 h-3.5" style={{ color }} />
    </div>
    <h3 className="text-sm font-semibold text-[var(--ink-strong)]">{title}</h3>
  </div>
);

const ProfileVisualization: React.FC<ProfileVisualizationProps> = ({ profile }) => {
  // 准备雷达图数据 - 8维画像
  const radarData = [
    {
      dimension: '学习动力',
      value: profile.motivationLevel * 10,
      fullMark: 100,
    },
    {
      dimension: '知识水平',
      value: profile.knowledgeLevel === 'beginner' ? 30 : profile.knowledgeLevel === 'intermediate' ? 60 : 90,
      fullMark: 100,
    },
    {
      dimension: '学习时长',
      value: (profile.dailyStudyTime / 480) * 100,
      fullMark: 100,
    },
    {
      dimension: '目标明确度',
      value: (profile.learningGoals.length / 6) * 100,
      fullMark: 100,
    },
    {
      dimension: '学习节奏',
      value: profile.learningPace === 'slow' ? 40 : profile.learningPace === 'medium' ? 70 : 100,
      fullMark: 100,
    },
    {
      dimension: '科目广度',
      value: (profile.preferredSubjects.length / 6) * 100,
      fullMark: 100,
    },
    {
      dimension: '自我认知',
      value: (profile.weaknesses.length / 6) * 100,
      fullMark: 100,
    },
    {
      dimension: '学习风格',
      value: 75,
      fullMark: 100,
    },
  ];

  // 准备饼图数据 - 学习时间分配
  const pieData = [
    { name: '每日学习', value: profile.dailyStudyTime },
    { name: '其他活动', value: Math.max(0, 1440 - profile.dailyStudyTime - 480) },
    { name: '睡眠休息', value: 480 },
  ];

  // 准备条形图数据 - 学习维度评估（优先使用真实维度数据）
  const realDimensions = (profile as any).profile_data?.dimensions;
  const barData = realDimensions?.length
    ? realDimensions.map((dim: any) => ({
        name: dim.name,
        进度: dim.value,
        目标: dim.max || 100,
      }))
    : profile.learningGoals.map((goal, index) => ({
        name: goal,
        进度: 50 + index * 5,
        目标: 100,
      }));

  // 准备折线图数据 - 学习趋势
  const baseTime = profile.dailyStudyTime || 60;
  const lineData = Array.from({ length: 7 }, (_, i) => ({
    day: `第${i + 1}天`,
    学习时长: Math.round(baseTime * (0.85 + i * 0.04)),
    目标时长: baseTime,
  }));

  // 学习风格映射
  const learningStyleMap: { [key: string]: string } = {
    visual: '视觉型',
    auditory: '听觉型',
    kinesthetic: '动手型',
    reading: '阅读型',
    '综合': '综合型',
  };

  // 知识水平映射
  const knowledgeLevelMap: { [key: string]: string } = {
    beginner: '初学者',
    intermediate: '中级',
    advanced: '高级',
  };

  // 学习节奏映射
  const learningPaceMap: { [key: string]: string } = {
    slow: '慢速',
    medium: '中速',
    fast: '快速',
  };

  // 获取统计卡片的values
  const statValues = [
    learningStyleMap[profile.learningStyle] || '未设置',
    knowledgeLevelMap[profile.knowledgeLevel] || '未知',
    `${profile.dailyStudyTime}分钟`,
    learningPaceMap[profile.learningPace] || '未知',
    `${profile.motivationLevel}/10`,
  ];

  // Custom tooltip for charts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white rounded-xl shadow-lg border border-[var(--line-soft)] px-3 py-2 text-xs">
          <p className="font-semibold text-[var(--ink-strong)] mb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="font-medium">
              {entry.name}: {entry.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-5 sm:space-y-6 animate-fadeIn">
      {/* 顶部统计卡片 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {STAT_CARDS_CONFIG.map((config, index) => (
          <StatCard key={config.label} {...config} value={statValues[index]} />
        ))}
      </div>

      {/* 图表区域 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {/* 雷达图 - 8维画像 */}
        <div className="card p-4 sm:p-5">
          <SectionHeader icon={BarChart3} title="8维学习画像" color="var(--accent)" bg="rgba(0,122,255,0.08)" />
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="var(--line-soft)" />
              <PolarAngleAxis dataKey="dimension" tick={{ fill: '#6B7280', fontSize: 11 }} />
              <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#9CA3AF', fontSize: 10 }} />
              <Radar
                name="当前水平"
                dataKey="value"
                stroke="var(--accent)"
                fill="var(--accent)"
                fillOpacity={0.3}
              />
              <Tooltip content={<CustomTooltip />} />
            </RadarChart>
          </ResponsiveContainer>
          <p className="mt-3 text-xs text-center text-[var(--ink-soft)]">
            全方位展示你的学习特征，帮助AI为你定制个性化学习方案
          </p>
        </div>

        {/* 饼图 - 时间分配 */}
        <div className="card p-4 sm:p-5">
          <SectionHeader icon={Clock} title="每日时间分配" color="var(--warning)" bg="rgba(255,149,0,0.08)" />
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <p className="mt-3 text-xs text-center text-[var(--ink-soft)]">
            合理的时间分配是高效学习的基础
          </p>
        </div>

        {/* 条形图 - 学习目标进度 */}
        <div className="card p-4 sm:p-5 md:col-span-2">
          <SectionHeader icon={Target} title={realDimensions?.length ? '学习维度评估' : '学习目标进度'} color="#AF52DE" bg="rgba(175,82,222,0.08)" />
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line-soft)" />
              <XAxis dataKey="name" tick={{ fill: '#6B7280', fontSize: 11 }} />
              <YAxis tick={{ fill: '#6B7280', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              />
              <Bar dataKey="进度" fill="var(--accent)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="目标" fill="var(--line-soft)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-3 text-xs text-center text-[var(--ink-soft)]">
            根据你的学习目标，系统会推荐相应的学习资源和路径
          </p>
        </div>

        {/* 折线图 - 学习趋势 */}
        <div className="card p-4 sm:p-5 md:col-span-2">
          <SectionHeader icon={TrendingUp} title="学习时长趋势（近7天）" color="var(--success)" bg="rgba(52,199,89,0.08)" />
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={lineData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line-soft)" />
              <XAxis dataKey="day" tick={{ fill: '#6B7280', fontSize: 11 }} />
              <YAxis tick={{ fill: '#6B7280', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              />
              <Line
                type="monotone"
                dataKey="学习时长"
                stroke="var(--accent)"
                strokeWidth={3}
                dot={{ fill: 'var(--accent)', r: 5 }}
                activeDot={{ r: 8 }}
              />
              <Line
                type="monotone"
                dataKey="目标时长"
                stroke="var(--line-soft)"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
          <p className="mt-3 text-xs text-center text-[var(--ink-soft)]">
            保持稳定的学习节奏，持续进步
          </p>
        </div>
      </div>

      {/* 标签云 - 学习特征 */}
      <div className="card p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-lg bg-[rgba(90,200,250,0.08)] flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-[#5AC8FA]" />
          </div>
          <h3 className="text-sm font-semibold text-[var(--ink-strong)]">学习特征标签</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Target className="w-3.5 h-3.5 text-[var(--accent)]" />
              <h4 className="text-xs font-semibold text-[var(--ink-body)] uppercase tracking-wider">学习目标</h4>
            </div>
            <div className="flex flex-wrap gap-2">
              {profile.learningGoals.map((goal, index) => (
                <span key={index} className="tag tag-blue">{goal}</span>
              ))}
              {profile.learningGoals.length === 0 && (
                <span className="text-xs text-[var(--ink-soft)]">暂无学习目标</span>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-3.5 h-3.5 text-[var(--danger)]" />
              <h4 className="text-xs font-semibold text-[var(--ink-body)] uppercase tracking-wider">薄弱环节</h4>
            </div>
            <div className="flex flex-wrap gap-2">
              {profile.weaknesses.map((weakness, index) => (
                <span key={index} className="tag tag-red">{weakness}</span>
              ))}
              {profile.weaknesses.length === 0 && (
                <span className="text-xs text-[var(--ink-soft)]">暂无薄弱环节</span>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-3">
              <Heart className="w-3.5 h-3.5 text-[var(--danger)]" />
              <h4 className="text-xs font-semibold text-[var(--ink-body)] uppercase tracking-wider">偏好科目</h4>
            </div>
            <div className="flex flex-wrap gap-2">
              {profile.preferredSubjects.map((subject, index) => (
                <span key={index} className="tag tag-green">{subject}</span>
              ))}
              {profile.preferredSubjects.length === 0 && (
                <span className="text-xs text-[var(--ink-soft)]">暂无偏好科目</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* AI建议 */}
      <div className="card p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-7 h-7 rounded-lg bg-[rgba(0,122,255,0.08)] flex items-center justify-center">
            <Bot className="w-3.5 h-3.5 text-[var(--accent)]" />
          </div>
          <h3 className="text-sm font-semibold text-[var(--ink-strong)]">AI个性化建议</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl p-4 bg-[var(--accent-soft)] border border-[var(--line-soft)]">
            <div className="flex items-center gap-2 mb-1.5">
              <BookOpen className="w-4 h-4 text-[var(--accent)] flex-shrink-0" />
              <h4 className="text-sm font-semibold text-[var(--ink-strong)]">学习资源推荐</h4>
            </div>
            <p className="text-xs text-[var(--ink-body)] leading-relaxed ml-[26px]">
              根据你的{learningStyleMap[profile.learningStyle]}学习风格，我们为你推荐视频教程和图文并茂的学习资料。
            </p>
          </div>

          <div className="rounded-xl p-4 bg-[rgba(175,82,222,0.04)] border border-[var(--line-soft)]">
            <div className="flex items-center gap-2 mb-1.5">
              <Target className="w-4 h-4 text-[#AF52DE] flex-shrink-0" />
              <h4 className="text-sm font-semibold text-[var(--ink-strong)]">学习路径规划</h4>
            </div>
            <p className="text-xs text-[var(--ink-body)] leading-relaxed ml-[26px]">
              基于你的{knowledgeLevelMap[profile.knowledgeLevel]}水平，建议从基础概念开始，循序渐进。
            </p>
          </div>

          <div className="rounded-xl p-4 bg-[rgba(52,199,89,0.04)] border border-[var(--line-soft)]">
            <div className="flex items-center gap-2 mb-1.5">
              <Clock className="w-4 h-4 text-[var(--success)] flex-shrink-0" />
              <h4 className="text-sm font-semibold text-[var(--ink-strong)]">时间管理建议</h4>
            </div>
            <p className="text-xs text-[var(--ink-body)] leading-relaxed ml-[26px]">
              每日{profile.dailyStudyTime}分钟的学习时间很好！建议采用番茄工作法，25分钟学习+5分钟休息。
            </p>
          </div>

          <div className="rounded-xl p-4 bg-[rgba(255,100,130,0.04)] border border-[var(--line-soft)]">
            <div className="flex items-center gap-2 mb-1.5">
              <Zap className="w-4 h-4 text-[#FF6482] flex-shrink-0" />
              <h4 className="text-sm font-semibold text-[var(--ink-strong)]">薄弱环节强化</h4>
            </div>
            <p className="text-xs text-[var(--ink-body)] leading-relaxed ml-[26px]">
              针对你的薄弱环节（{profile.weaknesses.join('、') || '待发现'}），系统会推送针对性练习题。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileVisualization;
