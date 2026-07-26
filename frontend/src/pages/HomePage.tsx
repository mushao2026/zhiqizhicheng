import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const HERO_IMAGES = [
  '/images/slide-1.jpg',
  '/images/slide-2.jpg',
  '/images/slide-3.jpg',
  '/images/slide-4.jpg',
];

function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect(); } },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

function RevealSection({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const { ref, visible } = useScrollReveal();
  return (
    <div ref={ref} className={`transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'} ${className}`}>
      {children}
    </div>
  );
}

function AnimatedCard({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const { ref, visible } = useScrollReveal();
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const heroRef = useRef<HTMLDivElement>(null);
  const [heroImage, setHeroImage] = useState(0);
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setHeroImage(prev => (prev + 1) % HERO_IMAGES.length), 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const heroOpacity = Math.max(1 - scrollY / 600, 0);

  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      {/* === HERO === */}
      <section ref={heroRef} className="relative h-screen flex items-center overflow-hidden">
        {HERO_IMAGES.map((img, i) => (
          <div
            key={img}
            className="absolute inset-0 transition-opacity duration-1000"
            style={{ opacity: i === heroImage ? 1 : 0 }}
          >
            <img src={img} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a]/80 via-[#0a0a0a]/50 to-[#0a0a0a]/30" />
          </div>
        ))}
        {/* Dot grid overlay */}
        <div className="absolute inset-0 bg-dot-grid opacity-[0.08]" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.15) 1px, transparent 1px)' }} />

        <div className="relative z-10 mx-auto max-w-7xl px-6 w-full" style={{ transform: `translateY(${scrollY * 0.15}px)`, opacity: heroOpacity }}>
          <nav className="flex items-center justify-between mb-16">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[14px] overflow-hidden bg-white/10 backdrop-blur-md border border-white/15">
                <img src="/images/eventtuxiang.png" alt="智启职程" className="w-full h-full object-cover" />
              </div>
              <span className="text-white/90 font-semibold text-sm">智启职程</span>
            </div>
            <div className="flex items-center gap-4">
              <button onClick={() => navigate('/auth')} className="text-sm text-white/70 hover:text-white transition-colors cursor-pointer">登录</button>
              <button onClick={() => navigate('/auth')} className="btn-primary text-sm !rounded-full !px-5 !py-2.5">开始使用</button>
            </div>
          </nav>

          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/10 px-4 py-1.5 mb-6">
              <span className="w-2 h-2 rounded-full bg-[#34C759] animate-pulse" />
              <span className="text-xs font-medium text-white/80">Multi-Agent 人岗匹配与学习规划系统</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-bold text-white leading-[1.05] tracking-tight">
              多智能体协同
              <span className="text-gradient-blue block mt-2">人岗匹配引擎</span>
            </h1>
            <p className="mt-6 text-lg text-white/60 max-w-2xl leading-relaxed">
              基于能力图谱动态演化，融合岗位分析、技能匹配、学习规划与智能推荐，构建从数据采集到人岗精准匹配的完整智能工作流。
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <button
                onClick={() => navigate('/auth')}
                className="inline-flex items-center gap-2 rounded-full bg-[#007AFF] px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-[#007AFF]/25 hover:shadow-xl hover:shadow-[#007AFF]/30 hover:-translate-y-0.5 transition-all duration-200"
              >
                进入平台
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
              </button>
              <button
                onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-7 py-3.5 text-base font-semibold text-white/80 hover:bg-white/20 hover:text-white transition-all duration-200"
              >
                了解更多
              </button>
            </div>
          </div>

          {/* Scroll indicator */}
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2" style={{ opacity: heroOpacity }}>
            <span className="text-xs text-white/40 font-medium">向下滚动</span>
            <div className="w-5 h-8 rounded-full border border-white/20 flex justify-center pt-1.5">
              <div className="w-1 h-2 rounded-full bg-white/40 animate-bounce" />
            </div>
          </div>
        </div>
      </section>

      {/* === STATS BANNER === */}
      <RevealSection className="py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid grid-cols-3 gap-6 md:gap-10">
            {[
              { value: '7+', label: '协作 Agent', desc: '画像/路径/题库/文档/导图/代码/辅导' },
              { value: '6维', label: '岗位画像', desc: '技能/职责/薪资/经验/学历/前景' },
              { value: '1键', label: '汇报输出', desc: '总结/评估/邮件/PPT 一键生成' },
            ].map((stat) => (
              <div key={stat.value} className="text-center">
                <div className="text-4xl md:text-5xl font-bold text-[#111827] tracking-tight">{stat.value}</div>
                <div className="mt-2 text-sm font-semibold text-[#6B7280]">{stat.label}</div>
                <div className="mt-1 text-xs text-[#9CA3AF] hidden md:block">{stat.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </RevealSection>

      {/* === FEATURES === */}
      <section id="features" className="py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <RevealSection>
            <div className="flex flex-col md:flex-row md:items-end md:justify-between mb-12">
              <div>
                <div className="section-title text-[#007AFF]">Core Capabilities</div>
                <h2 className="text-3xl md:text-4xl font-bold text-[#111827] tracking-tight max-w-xl">
                  不只是数据采集，而是完整的人岗匹配与学习规划工作流
                </h2>
              </div>
              <p className="mt-4 md:mt-0 text-sm text-[#6B7280] max-w-md leading-relaxed">
                从诊断到交付的完整闭环。7 个 AI Agent 协同工作，每个步骤都为你量身定制。
              </p>
            </div>
          </RevealSection>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { title: '多智能体协同引擎', desc: '画像、路径、题库、文档、导图、代码、辅导 7 个 Agent 协同执行，支持并发生成与任务编排。', icon: 'M7 8h10M7 12h6m-6 4h10M5 5h14a2 2 0 012 2v10a2 2 0 01-2 2h-5l-2 2-2-2H5a2 2 0 01-2-2V7a2 2 0 012-2z', gradient: 'from-[#007AFF] to-[#5856D6]' },
              { title: '动态岗位画像', desc: '从技能要求、薪资水平、经验门槛、发展前景等维度持续更新画像，让图谱和分析真正跟着市场走。', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z', gradient: 'from-[#34C759] to-[#30D158]' },
              { title: '错题闭环与评估报告', desc: '错题自动沉淀、复盘、总结、导出和邮件发送，直接支撑演示、复习和结果汇报。', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z', gradient: 'from-[#FF9500] to-[#FF9F0A]' },
              { title: '图谱即构建即分析', desc: '岗位-能力图谱、演化趋势、匹配推荐和分析报告统一生成，减少数据整合和人工分析成本。', icon: 'M4 6h16M4 12h16M4 18h7', gradient: 'from-[#AF52DE] to-[#BF5AF2]' },
            ].map((feature, i) => (
              <AnimatedCard key={feature.title} delay={i * 100}>
                <div className="card-glow p-7 md:p-8 group">
                  <div className={`inline-flex rounded-[16px] bg-gradient-to-r ${feature.gradient} p-[1px]`}>
                    <div className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-white">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: i === 0 ? '#007AFF' : i === 1 ? '#34C759' : i === 2 ? '#FF9500' : '#AF52DE' }}>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={feature.icon} />
                      </svg>
                    </div>
                  </div>
                  <h3 className="mt-5 text-xl font-bold text-[#111827]">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#6B7280]">{feature.desc}</p>
                  <div className="mt-5 h-1 w-full rounded-full bg-black/[0.04] overflow-hidden">
                    <div className={`h-full w-0 rounded-full bg-gradient-to-r ${feature.gradient} transition-all duration-700 group-hover:w-full`} />
                  </div>
                </div>
              </AnimatedCard>
            ))}
          </div>
        </div>
      </section>

      {/* === IMAGE BANNER === */}
      <RevealSection>
        <div className="mx-auto max-w-7xl px-6 py-8">
          <div className="relative rounded-[32px] overflow-hidden h-[400px] md:h-[500px]">
            <img src="/images/slide-5.jpg" alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12">
              <div className="inline-flex rounded-full bg-white/10 backdrop-blur-md border border-white/10 px-3 py-1 text-xs font-medium text-white/80 mb-4">
                Preview
              </div>
              <h3 className="text-2xl md:text-3xl font-bold text-white">从注册到汇报的最短闭环</h3>
              <p className="mt-2 text-white/60 text-sm max-w-lg">四个步骤，完成一次完整的图谱构建与分析循环</p>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* === WORKFLOW === */}
      <section id="workflow" className="py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <RevealSection>
            <div className="text-center mb-14">
              <div className="section-title text-[#007AFF]">Workflow</div>
              <h2 className="text-3xl md:text-4xl font-bold text-[#111827] tracking-tight">从用户进入到汇报输出的最短闭环</h2>
            </div>
          </RevealSection>

          <div className="relative grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              ['注册与画像', '快速建立初始岗位能力模型'],
              ['路径规划', '按目标拆分阶段与资源'],
              ['Agent 生成', '并发产出题库、文档、导图、案例'],
              ['复盘优化', '错题总结、评估报告、邮件分发'],
            ].map(([title, desc], i) => (
              <AnimatedCard key={title} delay={i * 120}>
                <div className="card-glow p-6 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[18px] bg-[#111827] text-lg font-bold text-white shadow-sm">
                    {i + 1}
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-[#111827]">{title}</h3>
                  <p className="mt-2 text-sm text-[#6B7280] leading-relaxed">{desc}</p>
                </div>
              </AnimatedCard>
            ))}
            {/* Connector line */}
            <div className="hidden md:block absolute top-1/3 left-[12.5%] right-[12.5%] h-px bg-gradient-to-r from-[#007AFF]/40 via-[#34C759]/40 to-[#AF52DE]/40 -z-10" />
          </div>
        </div>
      </section>

      {/* === TECH STACK === */}
      <RevealSection>
        <div className="mx-auto max-w-7xl px-6 pb-8">
          <div className="card-glow p-8 md:p-10">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
              <div>
                <div className="section-title text-[#6B7280]">Tech Stack</div>
                <h2 className="text-2xl md:text-3xl font-bold text-[#111827] tracking-tight">技术架构</h2>
              </div>
              <div className="inline-flex rounded-full bg-[#34C759]/10 border border-[#34C759]/20 px-3.5 py-1.5 text-xs font-medium text-[#34C759]">
                本地可运行 · 可展示 · 可扩展
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                ['React + Vite', '高响应前端交互'],
                ['FastAPI', '轻量后端编排'],
                ['DeepSeek / 讯飞', '双模型能力兜底'],
                ['SQLite', '本地可演示数据层'],
                ['Streaming', '实时生成与运行验证'],
              ].map(([name, desc]) => (
                <div key={name} className="p-5 rounded-[20px] border border-black/[0.04] bg-[#F5F7FA]">
                  <div className="w-10 h-1 rounded-full bg-[#007AFF] mb-4" />
                  <div className="text-base font-semibold text-[#111827]">{name}</div>
                  <div className="mt-1.5 text-xs text-[#6B7280] leading-relaxed">{desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </RevealSection>

      {/* === CTA === */}
      <RevealSection>
        <div className="mx-auto max-w-7xl px-6 pb-24 md:pb-32">
          <div className="relative overflow-hidden rounded-[32px] px-8 py-14 md:px-14 md:py-20 text-center">
            <img src="/images/slide-2.jpg" alt="" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-br from-[#111827]/95 via-[#111827]/90 to-[#111827]/85" />
            <div className="absolute inset-0 bg-dot-grid opacity-10" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)' }} />
            <div className="relative z-10">
              <div className="inline-flex rounded-full bg-white/10 backdrop-blur-md border border-white/10 px-4 py-1.5 text-xs font-medium text-white/80 mb-6">
                准备好了吗？
              </div>
              <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight max-w-3xl mx-auto">
                构建智能人岗匹配
                <span className="text-gradient-blue block mt-2">与学习规划生态系统</span>
              </h2>
              <p className="mt-5 text-white/50 max-w-xl mx-auto text-sm md:text-base leading-relaxed">
                多智能体协同驱动的能力图谱构建、动态演化分析、人岗精准匹配与个性化学习路径规划
              </p>
              <div className="mt-10 flex flex-wrap justify-center gap-4">
                <button
                  onClick={() => navigate('/auth')}
                  className="inline-flex items-center gap-2 rounded-full bg-[#007AFF] px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-[#007AFF]/25 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200"
                >
                  立即进入平台
                </button>
                <button
                  onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                  className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-7 py-3.5 text-base font-semibold text-white/80 hover:bg-white/20 hover:text-white transition-all duration-200"
                >
                  查看架构亮点
                </button>
              </div>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* === FOOTER === */}
      <footer className="border-t border-black/[0.04] py-8">
        <div className="mx-auto max-w-7xl px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[8px] overflow-hidden bg-[#007AFF]">
              <img src="/images/eventtuxiang.png" alt="智启职程" className="w-full h-full object-cover" />
            </div>
            <span className="text-sm text-[#6B7280]">智启职程</span>
          </div>
          <p className="text-xs text-[#9CA3AF]">基于多智能体协同与能力图谱动态演化的人岗匹配与学习规划系统</p>
        </div>
      </footer>
    </div>
  );
}
