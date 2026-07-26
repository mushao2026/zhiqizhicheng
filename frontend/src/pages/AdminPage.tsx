import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, PieChart, Pie, Cell,
} from 'recharts';
import { API } from '../config/api';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Dashboard {
  summary: {
    total_students: number; total_conversations: number;
    total_answers: number; accuracy: number;
    total_paths: number; active_paths: number;
  };
  student_knowledge: { name: string; knowledge: number; study_progress: number; homework: number; conversations: number }[];
  daily_conversations: { date: string; count: number }[];
  resource_distribution: { type: string; count: number }[];
  path_distribution: { status: string; count: number }[];
  new_users_trend: { date: string; count: number }[];
}

interface UserItem {
  id: string; username: string; email: string; role: string;
  created_at: string; profile_name: string | null; major: string | null;
  knowledge_level: number | null; path_count: number;
  answer_count: number; conv_count: number; accuracy: number;
}

interface UserDetail {
  user: { id: string; username: string; email: string; role: string; created_at: string };
  profile: { name: string; grade: string; school: string; major: string; learning_style: string; knowledge_level: number; learning_goal: string } | null;
  learning_paths: { id: string; title: string; subject: string; status: string; current_stage: number; total_stages: number }[];
  stats: { answer_count: number; correct_count: number; accuracy: number; resource_count: number; conv_count: number };
  daily_conversations: { date: string; count: number }[];
}

// ─── Constants ───────────────────────────────────────────────────────────────

const PIE_COLORS = ['#6366f1', '#22d3ee', '#f59e0b', '#10b981', '#f43f5e', '#8b5cf6'];
const STATUS_LABEL: Record<string, string> = { active: '进行中', completed: '已完成', paused: '已暂停' };
const RESOURCE_LABEL: Record<string, string> = {
  course_doc: '课程文档', mindmap: '思维导图', questions: '练习题',
  code_cases: '代码案例', ppt: 'PPT', video: '视频',
};

// ─── Main Component ──────────────────────────────────────────────────────────

const AdminPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const initialTab = new URLSearchParams(location.search).get('tab') === 'students' ? 'students' : 'dashboard';
  const [tab, setTab] = useState<'dashboard' | 'students'>(initialTab);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState('student');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserDetail | null>(null);
  const [today] = useState(new Date());

  useEffect(() => {
    const role = localStorage.getItem('userType');
    if (role !== 'admin') navigate('/app/profile');
  }, [navigate]);

  const auth = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await axios.get(API.ADMIN_DASHBOARD, auth());
      setDashboard(res.data);
    } catch (e) { console.error(e); }
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, page_size: 15 };
      if (roleFilter) params.role = roleFilter;
      if (keyword) params.keyword = keyword;
      const res = await axios.get(API.ADMIN_USERS, { ...auth(), params });
      setUsers(res.data.users);
      setTotalUsers(res.data.total);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [page, roleFilter, keyword]);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);
  useEffect(() => { if (tab === 'students') fetchUsers(); }, [tab, fetchUsers]);

  const viewDetail = async (uid: string) => {
    try {
      const res = await axios.get(API.ADMIN_USER_DETAIL(uid), auth());
      setSelectedUser(res.data);
    } catch (e) { console.error(e); }
  };

  const changeRole = async (uid: string, cur: string) => {
    const next = cur === 'admin' ? 'student' : 'admin';
    if (!confirm(`确定将该用户改为 ${next}？`)) return;
    try {
      await axios.put(`${API.ADMIN_USER_DETAIL(uid)}/role?new_role=${next}`, {}, auth());
      fetchUsers(); fetchDashboard();
    } catch (e: any) { alert(e.response?.data?.detail || '操作失败'); }
  };

  // Calendar helpers
  const calYear = today.getFullYear();
  const calMonth = today.getMonth();
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const weekLabels = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <div className="h-full bg-gray-50 flex flex-col">
      {/* Top bar */}
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between shadow-sm flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <span className="font-bold text-gray-800 text-lg">Cogito 管理平台</span>
        </div>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {([['dashboard', '数据概览'], ['students', '学生管理']] as const).map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${tab === key ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 p-4 overflow-auto min-h-0">
        {tab === 'dashboard' && dashboard && (
          <DashboardTab dashboard={dashboard} weekLabels={weekLabels} calYear={calYear}
            calMonth={calMonth} firstDay={firstDay} daysInMonth={daysInMonth} today={today} />
        )}
        {tab === 'students' && (
          <StudentsTab users={users} totalUsers={totalUsers} page={page} setPage={setPage}
            roleFilter={roleFilter} setRoleFilter={setRoleFilter} keyword={keyword}
            setKeyword={setKeyword} loading={loading} fetchUsers={fetchUsers}
            viewDetail={viewDetail} changeRole={changeRole}
            selectedUser={selectedUser} setSelectedUser={setSelectedUser} />
        )}
      </div>
    </div>
  );
};

// ─── Dashboard Tab ────────────────────────────────────────────────────────────

const DashboardTab: React.FC<{
  dashboard: Dashboard; weekLabels: string[]; calYear: number;
  calMonth: number; firstDay: number; daysInMonth: number; today: Date;
}> = ({ dashboard, weekLabels, calYear, calMonth, firstDay, daysInMonth, today }) => {
  const { summary, student_knowledge, daily_conversations, resource_distribution, path_distribution, new_users_trend } = dashboard;

  const radarData = resource_distribution.length > 0
    ? resource_distribution.map(r => ({ subject: RESOURCE_LABEL[r.type] || r.type, value: r.count }))
    : [
        { subject: 'PPT生成', value: 0 }, { subject: '试题生成', value: 0 },
        { subject: '视频生成', value: 0 }, { subject: '图片生成', value: 0 }, { subject: 'word生成', value: 0 },
      ];

  const pieData = path_distribution.length > 0
    ? path_distribution.map(p => ({ name: STATUS_LABEL[p.status] || p.status, value: p.count }))
    : [{ name: '暂无数据', value: 1 }];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
      {/* Left 3 cols */}
      <div className="xl:col-span-3 space-y-5">
        {/* Summary cards */}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {[
            { label: '班级学生', value: summary.total_students, color: 'text-gray-800' },
            { label: 'AI对话总数', value: summary.total_conversations, color: 'text-gray-800' },
            { label: '答题总数', value: summary.total_answers, color: 'text-gray-800' },
            { label: '平均正确率', value: `${summary.accuracy}%`, color: 'text-gray-800' },
            { label: '学习路线', value: summary.total_paths, color: 'text-gray-800' },
            { label: '进行中路线', value: summary.active_paths, color: 'text-orange-500 font-bold' },
          ].map(c => (
            <div key={c.label} className="bg-white rounded-xl border px-4 py-3 shadow-sm">
              <div className={`text-2xl font-bold ${c.color}`}>{c.value}</div>
              <div className="text-xs text-gray-500 mt-0.5">{c.label}</div>
            </div>
          ))}
        </div>

        {/* 学生知识掌握度 bar chart */}
        <div className="bg-white rounded-xl border shadow-sm p-5">
          <h3 className="font-semibold text-gray-800 mb-4">学生知识掌握程度</h3>
          {student_knowledge.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">暂无学生数据</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={student_knowledge} margin={{ top: 5, right: 20, bottom: 20, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis yAxisId="left" domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} unit="次" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar yAxisId="left" dataKey="knowledge" name="知识掌握情况" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                <Bar yAxisId="left" dataKey="study_progress" name="学习进度" fill="#22c55e" radius={[3, 3, 0, 0]} />
                <Bar yAxisId="left" dataKey="homework" name="作业完成情况" fill="#6366f1" radius={[3, 3, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="conversations" name="AI对话次数" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* 资源使用 + 路线状态 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl border shadow-sm p-5">
            <h3 className="font-semibold text-gray-800 mb-4">资源使用情况</h3>
            {radarData.every(d => d.value === 0) ? (
              <div className="flex items-center justify-center h-48 text-gray-400 text-sm">暂无资源数据</div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
                  <PolarRadiusAxis tick={{ fontSize: 10 }} />
                  <Radar name="使用量" dataKey="value" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.4} />
                </RadarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="bg-white rounded-xl border shadow-sm p-5">
            <h3 className="font-semibold text-gray-800 mb-4">学习路线状态分布</h3>
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="60%" height={180}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75}
                    dataKey="value" nameKey="name" paddingAngle={3}>
                    {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 flex-1">
                {pieData.map((d, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="text-gray-600">{d.name}</span>
                    <span className="font-semibold text-gray-800 ml-auto">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right 1 col */}
      <div className="space-y-5">
        {/* Calendar */}
        <div className="bg-white rounded-xl border shadow-sm p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="font-semibold text-gray-800 text-sm">{calYear}年{calMonth + 1}月</span>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-xs text-gray-500 mb-1">
            {weekLabels.map(w => <div key={w} className="py-1">{w}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-xs">
            {Array.from({ length: firstDay }).map((_, i) => <div key={`e-${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(d => (
              <div key={d} className={`py-1.5 rounded-lg ${d === today.getDate() ? 'bg-blue-500 text-white font-bold' : 'text-gray-700 hover:bg-gray-100 cursor-pointer'}`}>
                {d}
              </div>
            ))}
          </div>
        </div>

        {/* AI对话趋势 */}
        <div className="bg-white rounded-xl border shadow-sm p-4">
          <h3 className="font-semibold text-gray-800 text-sm mb-3">近7天AI对话趋势</h3>
          <ResponsiveContainer width="100%" height={130}>
            <LineChart data={daily_conversations} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Line type="monotone" dataKey="count" name="对话数" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* 新增用户趋势 */}
        <div className="bg-white rounded-xl border shadow-sm p-4">
          <h3 className="font-semibold text-gray-800 text-sm mb-3">近7天新增用户</h3>
          <ResponsiveContainer width="100%" height={130}>
            <LineChart data={new_users_trend} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="count" name="新增用户" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

// ─── Students Tab ─────────────────────────────────────────────────────────────

const StudentsTab: React.FC<{
  users: UserItem[]; totalUsers: number; page: number; setPage: (p: number) => void;
  roleFilter: string; setRoleFilter: (r: string) => void;
  keyword: string; setKeyword: (k: string) => void;
  loading: boolean; fetchUsers: () => void;
  viewDetail: (id: string) => void; changeRole: (id: string, role: string) => void;
  selectedUser: UserDetail | null; setSelectedUser: (u: UserDetail | null) => void;
}> = ({ users, totalUsers, page, setPage, roleFilter, setRoleFilter, keyword, setKeyword,
        loading, fetchUsers, viewDetail, changeRole, selectedUser, setSelectedUser }) => {

  const totalPages = Math.ceil(totalUsers / 15);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border shadow-sm p-4 flex flex-wrap gap-3 items-center">
        <input type="text" value={keyword} placeholder="搜索姓名/用户名..."
          onChange={e => { setKeyword(e.target.value); setPage(1); }}
          className="flex-1 min-w-48 px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
        <select value={roleFilter} onChange={e => { setRoleFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm">
          <option value="">全部角色</option>
          <option value="student">学生</option>
          <option value="admin">管理员</option>
        </select>
        <button onClick={fetchUsers}
          className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-all">
          搜索
        </button>
        <span className="text-sm text-gray-500 ml-auto">共 {totalUsers} 名学生</span>
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {['学生', '专业', '知识水平', 'AI对话', '答题数', '正确率', '路线数', '操作'].map(h => (
                  <th key={h} className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={8} className="text-center py-16 text-gray-400">加载中...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-16 text-gray-400">暂无数据</td></tr>
              ) : users.map(u => (
                <tr key={u.id} className="hover:bg-blue-50/30 transition-colors cursor-pointer"
                  onClick={() => viewDetail(u.id)}>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {(u.profile_name || u.username).charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{u.profile_name || u.username}</div>
                        <div className="text-xs text-gray-400">{u.username}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-600 text-xs">{u.major || '-'}</td>
                  <td className="py-3 px-4">
                    {u.knowledge_level != null ? (
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-100 rounded-full h-1.5 w-16">
                          <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${u.knowledge_level * 10}%` }} />
                        </div>
                        <span className="text-xs text-gray-600">{u.knowledge_level}/10</span>
                      </div>
                    ) : <span className="text-gray-400 text-xs">-</span>}
                  </td>
                  <td className="py-3 px-4"><span className="font-medium text-indigo-600">{u.conv_count}</span></td>
                  <td className="py-3 px-4"><span className="font-medium text-gray-700">{u.answer_count}</span></td>
                  <td className="py-3 px-4">
                    <span className={`font-semibold text-sm ${u.accuracy >= 80 ? 'text-green-600' : u.accuracy >= 60 ? 'text-yellow-600' : 'text-red-500'}`}>
                      {u.answer_count > 0 ? `${u.accuracy}%` : '-'}
                    </span>
                  </td>
                  <td className="py-3 px-4"><span className="text-gray-700">{u.path_count}</span></td>
                  <td className="py-3 px-4" onClick={e => e.stopPropagation()}>
                    <button onClick={() => changeRole(u.id, u.role)}
                      className="text-xs text-orange-500 hover:text-orange-700 border border-orange-200 rounded px-2 py-0.5 hover:bg-orange-50 transition-all">
                      {u.role === 'admin' ? '设为学生' : '设为管理员'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t bg-gray-50">
            <span className="text-xs text-gray-500">第 {page}/{totalPages} 页</span>
            <div className="flex gap-1">
              <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1}
                className="px-3 py-1 text-xs border rounded-lg disabled:opacity-40 hover:bg-white">上一页</button>
              <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page >= totalPages}
                className="px-3 py-1 text-xs border rounded-lg disabled:opacity-40 hover:bg-white">下一页</button>
            </div>
          </div>
        )}
      </div>

      {selectedUser && (
        <div className="fixed inset-0 bg-black/40 z-50 flex justify-end" onClick={() => setSelectedUser(null)}>
          <div className="w-full max-w-lg bg-white h-full overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="font-bold text-gray-800 text-lg">学生详情</h2>
              <button onClick={() => setSelectedUser(null)} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
            </div>
            <div className="p-6 space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white text-xl font-bold">
                  {(selectedUser.profile?.name || selectedUser.user.username).charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="font-bold text-gray-900 text-lg">{selectedUser.profile?.name || selectedUser.user.username}</div>
                  <div className="text-sm text-gray-500">{selectedUser.user.email || '未填写邮箱'}</div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${selectedUser.user.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                    {selectedUser.user.role === 'admin' ? '管理员' : '学生'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                {[
                  { label: 'AI对话', value: selectedUser.stats.conv_count, bg: 'bg-indigo-50', text: 'text-indigo-600' },
                  { label: '答题数', value: selectedUser.stats.answer_count, bg: 'bg-green-50', text: 'text-green-600' },
                  { label: '正确率', value: `${selectedUser.stats.accuracy}%`, bg: 'bg-yellow-50', text: 'text-yellow-600' },
                  { label: '资源数', value: selectedUser.stats.resource_count, bg: 'bg-pink-50', text: 'text-pink-600' },
                ].map(s => (
                  <div key={s.label} className={`rounded-xl p-3 text-center ${s.bg}`}>
                    <div className={`text-xl font-bold ${s.text}`}>{s.value}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
                  </div>
                ))}
              </div>

              {selectedUser.profile && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">学习画像</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      ['学校', selectedUser.profile.school], ['专业', selectedUser.profile.major],
                      ['年级', selectedUser.profile.grade], ['学习风格', selectedUser.profile.learning_style],
                      ['学习目标', selectedUser.profile.learning_goal],
                      ['知识水平', selectedUser.profile.knowledge_level ? `${selectedUser.profile.knowledge_level}/10` : null],
                    ] as [string, string | number | null][]).map(([label, val]) => (
                      <div key={label} className="bg-gray-50 rounded-lg px-3 py-2">
                        <div className="text-xs text-gray-400">{label}</div>
                        <div className="text-sm font-medium text-gray-800">{val ?? '-'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">近7天学习活跃度</h3>
                <ResponsiveContainer width="100%" height={120}>
                  <LineChart data={selectedUser.daily_conversations} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" name="对话次数" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {selectedUser.learning_paths.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">学习路线 ({selectedUser.learning_paths.length})</h3>
                  <div className="space-y-2">
                    {selectedUser.learning_paths.map(p => (
                      <div key={p.id} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
                        <div>
                          <div className="font-medium text-gray-800 text-sm">{p.title}</div>
                          <div className="text-xs text-gray-400">{p.subject}</div>
                        </div>
                        <div className="text-right">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            p.status === 'active' ? 'bg-green-100 text-green-700' :
                            p.status === 'completed' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                          }`}>{STATUS_LABEL[p.status] || p.status}</span>
                          <div className="flex items-center gap-1 mt-1">
                            <div className="bg-gray-200 rounded-full h-1 w-16">
                              <div className="bg-blue-500 h-1 rounded-full" style={{ width: `${p.total_stages > 0 ? (p.current_stage / p.total_stages) * 100 : 0}%` }} />
                            </div>
                            <span className="text-xs text-gray-400">{p.current_stage}/{p.total_stages}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPage;
