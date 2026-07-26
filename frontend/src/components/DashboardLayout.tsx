import React, { Suspense, useEffect, useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import LoadingSpinner from './common/LoadingSpinner';
import DynamicAvatar from './common/DynamicAvatar';

type MenuItem = {
  path: string;
  icon: React.ReactNode;
  label: string;
  hint?: string;
};

const DashboardLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [userRole, setUserRole] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/auth');
      return;
    }
    setUserRole(localStorage.getItem('userType') || 'student');
    setUsername(localStorage.getItem('username') || '用户');
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('userType');
    localStorage.removeItem('userId');
    navigate('/auth');
  };

  const iconPaths = {
    profile: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>,
    workspace: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>,
    resources: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>,
    path: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" /></svg>,
    questions: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>,
    wrong: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    analytics: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
    knowledge: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>,
    video: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>,
    human: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>,
    chat: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" /></svg>,
    admin: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
    students: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
    questionBank: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>,
  };

  const mainMenuItems: MenuItem[] = [
    { path: '/app/profile', icon: iconPaths.profile, label: '岗位画像', hint: '多源数据驱动' },
    { path: '/app/workspace', icon: iconPaths.workspace, label: '分析工作台', hint: '核心图谱构建' },
    { path: '/app/resources', icon: iconPaths.resources, label: '数据源管理', hint: '多源异构采集' },
    { path: '/app/learning-path', icon: iconPaths.path, label: '演化趋势', hint: '动态时序分析' },
    { path: '/app/questions', icon: iconPaths.questions, label: '图谱构建', hint: '节点与关系管理' },
    { path: '/app/wrong-questions', icon: iconPaths.wrong, label: '匹配推荐', hint: '能力差距分析' },
    { path: '/app/analytics', icon: iconPaths.analytics, label: '数据分析', hint: '可视化仪表板' },
    { path: '/app/knowledge-graph', icon: iconPaths.knowledge, label: '知识图谱', hint: '交互式图谱网络' },
  ];

  const toolMenuItems: MenuItem[] = [
    { path: '/app/learning-videos', icon: iconPaths.video, label: '行业报告', hint: '报告检索与分析' },
    { path: '/app/virtual-human', icon: iconPaths.human, label: 'AI数字人', hint: '演示型输出' },
    { path: '/app/xfyun-chat', icon: iconPaths.chat, label: '讯飞AI对话', hint: '智能问答' },
  ];

  const adminMenuItems: MenuItem[] = [
    { path: '/app/admin', icon: iconPaths.admin, label: '数据中心', hint: '全局分析洞察' },
    { path: '/app/admin?tab=students', icon: iconPaths.students, label: '用户管理', hint: '账号与权限管理' },
    { path: '/app/admin-questions', icon: iconPaths.questionBank, label: '图谱管理', hint: '图谱资产治理' },
  ];

  const renderMenuLink = (item: MenuItem) => {
    const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
    return (
      <Link
        key={item.path}
        to={item.path}
        onClick={() => setSidebarOpen(false)}
        className={`group flex items-center gap-3 cursor-pointer rounded-[14px] px-3 py-2.5 transition-all duration-200 ${
          isActive
            ? 'bg-[#007AFF]/10 text-[#007AFF]'
            : 'text-[#6B7280] hover:bg-black/5 hover:text-[#111827]'
        }`}
      >
        <span className={`flex h-9 w-9 items-center justify-center rounded-[12px] transition-all duration-200 ${
          isActive
            ? 'bg-[#007AFF] text-white shadow-sm'
            : 'bg-black/5 text-[#6B7280] group-hover:bg-black/10 group-hover:text-[#111827]'
        }`}>
          {item.icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className={`text-sm font-medium ${isActive ? 'text-[#007AFF]' : 'text-[#111827]'}`}>{item.label}</div>
          {item.hint && (
            <div className={`mt-0.5 truncate text-[11px] ${isActive ? 'text-[#007AFF]/60' : 'text-[#9CA3AF]'}`}>{item.hint}</div>
          )}
        </div>
        {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#007AFF]" />}
      </Link>
    );
  };

  const sidebarContent = (
    <>
      <div className="px-5 pt-6 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-[14px] overflow-hidden bg-[#007AFF] shadow-sm">
            <img src="/images/eventtuxiang.png" alt="智启职程" className="w-full h-full object-cover" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#111827] tracking-tight">智启职程</h1>
            <p className="text-xs text-[#6B7280]">人岗匹配与学习规划</p>
          </div>
        </div>

        <div className="mt-5 rounded-[20px] bg-[#F5F7FA] p-4 border border-black/[0.04]">
          <div className="flex items-center gap-3">
            <DynamicAvatar name={username} size={40} />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-[#111827]">{username}</div>
              <div className="mt-1 inline-flex rounded-full bg-[#007AFF]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#007AFF]">
                {userRole === 'admin' ? '管理员' : '分析师'}
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-[14px] bg-white px-3 py-2.5">
              <div className="text-[11px] text-[#9CA3AF]">工作模式</div>
              <div className="mt-0.5 text-sm font-semibold text-[#111827]">多 Agent</div>
            </div>
            <div className="rounded-[14px] bg-white px-3 py-2.5">
              <div className="text-[11px] text-[#9CA3AF]">状态</div>
              <div className="mt-0.5 text-sm font-semibold text-[#34C759]">Ready</div>
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-2">
        {userRole === 'admin' ? (
          <>
            <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-[#9CA3AF]">Admin</p>
            <div className="space-y-0.5">{adminMenuItems.map(renderMenuLink)}</div>
          </>
        ) : (
          <>
            <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-[#9CA3AF]">分析</p>
            <div className="space-y-0.5">{mainMenuItems.map(renderMenuLink)}</div>
            <div className="mx-3 my-3 border-t border-black/[0.06]" />
            <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-[#9CA3AF]">工具</p>
            <div className="space-y-0.5">{toolMenuItems.map(renderMenuLink)}</div>
          </>
        )}
      </nav>

      <div className="px-4 py-4 border-t border-black/[0.06]">
        <button
          onClick={handleLogout}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border border-red-200/60 bg-red-50/60 px-4 py-3 text-sm font-semibold text-[#FF3B30] transition-all duration-200 hover:bg-red-100 hover:border-red-300"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span>退出登录</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="h-screen overflow-hidden bg-[#F5F7FA]">
      <div className="relative mx-auto flex h-screen max-w-[1680px] gap-5 p-4 md:p-5">
        {/* Background subtle gradient mesh + dot grid */}
        <div className="pointer-events-none fixed inset-0 bg-mesh-accent" />
        <div className="pointer-events-none fixed inset-0 bg-dot-grid opacity-30" />

        {/* Sidebar */}
        <div className="relative z-10 hidden lg:block lg:w-[280px] flex-shrink-0">
          <div className="glass flex h-full flex-col overflow-hidden rounded-[28px] shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
            {sidebarContent}
          </div>
        </div>

        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
            <div className="relative z-10 m-3 flex w-[280px] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-[28px] bg-white/90 backdrop-blur-xl border border-white/30 shadow-xl">
              <button
                onClick={() => setSidebarOpen(false)}
                className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/5 text-[#6B7280] transition-colors hover:text-[#111827]"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              {sidebarContent}
            </div>
          </div>
        )}

        {/* Main content */}
        <div className="relative z-10 flex min-w-0 flex-1 flex-col">
          <div className="card relative min-h-0 flex-1 overflow-y-auto rounded-[28px] p-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="absolute left-4 top-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-[12px] bg-white/90 backdrop-blur-sm border border-black/[0.06] text-[#6B7280] shadow-sm transition-all duration-200 hover:bg-white hover:text-[#111827] lg:hidden"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <Suspense fallback={<LoadingSpinner fullScreen text="加载中..." />}>
              <Outlet />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
