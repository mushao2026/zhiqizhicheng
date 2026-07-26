import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LoginForm from '../components/auth/LoginForm';
import RegisterForm from '../components/auth/RegisterForm';

type AuthMode = 'login' | 'register';
type UserType = 'student' | 'admin';

const CAROUSEL_ITEMS = [
  {
    image: '/images/slide-1.jpg',
    quote: '7 个 AI Agent 协同工作，从诊断到交付形成完整闭环。',
    author: '多智能体引擎',
    role: 'Cogito Core',
  },
  {
    image: '/images/slide-3.jpg',
    quote: '画像驱动个性化学习，每个学生都能获得量身定制的学习路径。',
    author: '动态学生画像',
    role: '6 维度能力建模',
  },
  {
    image: '/images/slide-4.jpg',
    quote: '错题自动沉淀、复盘、总结，形成持续进化的知识体系。',
    author: '错题闭环系统',
    role: 'SM-2 间隔重复',
  },
  {
    image: '/images/slide-2.jpg',
    quote: '从学习资源生成到汇报输出，一键完成，聚焦学习本身。',
    author: '全流程自动化',
    role: 'Generate & Deliver',
  },
];

const AuthPage: React.FC = () => {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [userType, setUserType] = useState<UserType>('student');
  const [carouselIndex, setCarouselIndex] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const interval = setInterval(() => {
      setCarouselIndex(prev => (prev + 1) % CAROUSEL_ITEMS.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleLoginSuccess = (user: any) => {
    localStorage.setItem('userType', user.role || userType);
    localStorage.setItem('userId', user.id);
    localStorage.setItem('username', user.username || '');
    if (user.role === 'admin' || userType === 'admin') {
      navigate('/app/admin');
    } else {
      navigate('/app/profile');
    }
  };

  const handleRegisterSuccess = (user: any) => {
    localStorage.setItem('userType', user.role || userType);
    localStorage.setItem('userId', user.id);
    localStorage.setItem('username', user.username || '');
    navigate('/app/profile');
  };

  const currentItem = CAROUSEL_ITEMS[carouselIndex];

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex">
      {/* Left dynamic panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center">
        {/* Background images with crossfade */}
        {CAROUSEL_ITEMS.map((item, i) => (
          <div
            key={item.image}
            className="absolute inset-0 transition-all duration-1000"
            style={{ opacity: i === carouselIndex ? 1 : 0, transform: `scale(${i === carouselIndex ? 1 : 1.05})` }}
          >
            <img src={item.image} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-br from-[#007AFF]/85 via-[#0066D6]/80 to-[#5856D6]/85" />
          </div>
        ))}
        {/* Dot grid overlay */}
        <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

        {/* Content */}
        <div className="relative z-10 text-center px-12 max-w-lg">
          <div className="inline-flex h-20 w-20 items-center justify-center rounded-[28px] overflow-hidden mb-8 shadow-lg border border-white/10">
            <img src="/images/eventtuxiang.png" alt="Cogito" className="w-full h-full object-cover" />
          </div>
          <h1 className="text-5xl font-bold text-white tracking-tight">Cogito</h1>
          <p className="mt-4 text-xl text-white/80 font-medium">我学习，故我在成长</p>

          {/* Quote */}
          <div className="mt-10 min-h-[100px] transition-all duration-500">
            <p className="text-white/90 text-sm leading-relaxed italic">"{currentItem.quote}"</p>
            <div className="mt-4">
              <div className="text-white font-semibold text-sm">{currentItem.author}</div>
              <div className="text-white/50 text-xs">{currentItem.role}</div>
            </div>
          </div>

          {/* Carousel dots */}
          <div className="mt-8 flex items-center justify-center gap-2">
            {CAROUSEL_ITEMS.map((_, i) => (
              <button
                key={i}
                onClick={() => setCarouselIndex(i)}
                className={`rounded-full transition-all duration-500 cursor-pointer ${
                  i === carouselIndex ? 'w-8 h-2 bg-white' : 'w-2 h-2 bg-white/30 hover:bg-white/50'
                }`}
              />
            ))}
          </div>

          {/* Feature tags */}
          <div className="mt-10 flex items-center justify-center gap-2 flex-wrap">
            {['个性化学习', 'AI驱动', '全方位成长'].map(tag => (
              <span key={tag} className="px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/10 text-white/80 text-xs font-medium">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-[420px] space-y-6">
          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-[20px] overflow-hidden shadow-lg mb-4">
              <img src="/images/eventtuxiang.png" alt="Cogito" className="w-full h-full object-cover" />
            </div>
            <h1 className="text-2xl font-bold text-[#111827]">Cogito</h1>
            <p className="text-sm text-[#6B7280] mt-1">我学习，故我在成长</p>
          </div>

          <div className="card p-8">
            {/* Tab switch */}
            <div className="flex bg-[#F5F7FA] rounded-[16px] p-1 mb-6">
              <button
                className={`flex-1 py-2.5 text-sm font-semibold rounded-[14px] transition-all duration-200 ${
                  authMode === 'login' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#6B7280] hover:text-[#111827]'
                }`}
                onClick={() => setAuthMode('login')}
              >
                登录
              </button>
              <button
                className={`flex-1 py-2.5 text-sm font-semibold rounded-[14px] transition-all duration-200 ${
                  authMode === 'register' ? 'bg-white text-[#111827] shadow-sm' : 'text-[#6B7280] hover:text-[#111827]'
                }`}
                onClick={() => setAuthMode('register')}
              >
                注册
              </button>
            </div>

            {/* User type selector */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <button
                className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-[16px] text-sm font-semibold border transition-all duration-200 ${
                  userType === 'student'
                    ? 'border-[#007AFF] bg-[#007AFF]/5 text-[#007AFF]'
                    : 'border-black/[0.06] bg-white text-[#6B7280] hover:border-[#007AFF]/30 hover:text-[#007AFF]'
                }`}
                onClick={() => setUserType('student')}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l9-5-9-5-9 5 9 5z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                </svg>
                <span>学生</span>
              </button>
              <button
                className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-[16px] text-sm font-semibold border transition-all duration-200 ${
                  userType === 'admin'
                    ? 'border-[#007AFF] bg-[#007AFF]/5 text-[#007AFF]'
                    : 'border-black/[0.06] bg-white text-[#6B7280] hover:border-[#007AFF]/30 hover:text-[#007AFF]'
                }`}
                onClick={() => setUserType('admin')}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span>管理员</span>
              </button>
            </div>

            {/* Form content */}
            {authMode === 'login' ? (
              <LoginForm userType={userType} onSuccess={handleLoginSuccess} />
            ) : (
              <RegisterForm userType={userType} onSuccess={handleRegisterSuccess} />
            )}

            {/* Footer switch */}
            <div className="mt-6 text-center">
              {authMode === 'login' ? (
                <p className="text-sm text-[#6B7280]">
                  还没有账号？{' '}
                  <button
                    onClick={() => setAuthMode('register')}
                    className="text-[#007AFF] font-semibold hover:underline cursor-pointer"
                  >
                    立即注册
                  </button>
                </p>
              ) : (
                <p className="text-sm text-[#6B7280]">
                  已有账号？{' '}
                  <button
                    onClick={() => setAuthMode('login')}
                    className="text-[#007AFF] font-semibold hover:underline cursor-pointer"
                  >
                    立即登录
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
