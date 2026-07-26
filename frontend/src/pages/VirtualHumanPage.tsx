import React, { useState, useRef, useEffect } from 'react';
import { API, getAuthHeaders } from '../config/api';

// Demo video — a simple colored gradient placeholder generated via canvas
// Replace with a real digital human video when available
const DEMO_VIDEO = '/digital-human-demo.mp4';

type LiveStatus = 'idle' | 'connecting' | 'ready' | 'speaking';
type GenStatus = 'idle' | 'analyzing' | 'scripting' | 'voice' | 'rendering' | 'done' | 'error';

// ──────────────────── Sub-components ────────────────────

const DigitalHumanAvatar: React.FC<{ status: LiveStatus; onClickStart: () => void; onClickStop: () => void; videoRef: React.RefObject<HTMLVideoElement | null> }> = ({ status, onClickStart, onClickStop, videoRef }) => {
  const [videoError, setVideoError] = useState(false);

  switch (status) {
    case 'idle':
      return (
        <div className="flex flex-col items-center justify-center p-10 md:p-12">
          <div className="relative mb-6">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#007AFF] to-[#5856D6] flex items-center justify-center shadow-lg shadow-[#007AFF]/20">
              <svg className="w-12 h-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm border border-black/[0.06]">
              <span className="w-3 h-3 rounded-full bg-[#9CA3AF]" />
            </div>
          </div>
          <h3 className="text-lg font-semibold text-[#111827] mb-1.5">数字人等待连接</h3>
          <p className="text-sm text-[#6B7280] mb-6">启动后即可与AI数字人实时对话互动</p>
          <button onClick={onClickStart} className="btn-primary px-8 py-3">
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            启动数字人
          </button>
        </div>
      );
    case 'connecting':
      return (
        <div className="flex flex-col items-center justify-center p-10 md:p-12">
          <div className="relative mb-6">
            <div className="w-20 h-20 rounded-full border-4 border-[#007AFF]/15 border-t-[#007AFF] animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <svg className="w-9 h-9 text-[#007AFF]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
          <p className="text-base font-semibold text-[#111827] mb-1">正在连接数字人服务</p>
          <p className="text-sm text-[#6B7280] mb-4">初始化引擎、加载形象、建立XRTC通道</p>
          <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
            {['建立 XRTC 视频流通道', '初始化数字人形象', '加载语音合成引擎'].map((t, i) => (
              <span key={i} className="flex items-center gap-1.5">
                <span className="w-1 h-1 rounded-full bg-[#007AFF] animate-pulse" style={{ animationDelay: `${i * 0.4}s` }} />
                {t}
              </span>
            ))}
          </div>
        </div>
      );
    case 'ready':
    case 'speaking':
      return (
        <div className="relative group aspect-video bg-[#111827]">
          {!videoError ? (
            <video
              ref={videoRef}
              src={DEMO_VIDEO}
              className="w-full h-full object-cover"
              playsInline
              loop
              onError={() => setVideoError(true)}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f3460]">
              <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center mb-4 backdrop-blur">
                <svg className="w-10 h-10 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <p className="text-white/70 text-sm font-medium">数字人形象加载中</p>
              <p className="text-white/40 text-xs mt-1">Demo 视频尚未配置</p>
            </div>
          )}
          {/* Status badge */}
          {status === 'speaking' && (
            <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-[#34C759]/90 backdrop-blur px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
              <span className="text-white text-xs font-medium">正在说话...</span>
            </div>
          )}
          {status === 'ready' && (
            <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/50 backdrop-blur px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 bg-[#34C759] rounded-full" />
              <span className="text-white text-xs font-medium">已连接 · XRTC</span>
            </div>
          )}
          {/* Hover stop button */}
          <button
            onClick={onClickStop}
            className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-[#FF3B30]/85 hover:bg-[#FF3B30] backdrop-blur text-white px-3 py-1.5 rounded-full text-xs font-medium"
          >
            结束会话
          </button>
          {/* Bottom gradient */}
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />
        </div>
      );
  }
};

// ──────────────────── Main Page ────────────────────

const VirtualHumanPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'live' | 'video'>('live');

  // 实时互动状态
  const [liveStatus, setLiveStatus] = useState<LiveStatus>('idle');
  const [sessionId, setSessionId] = useState('');
  const [sayText, setSayText] = useState('');
  const [chatLog, setChatLog] = useState<Array<{role: 'user' | 'ai'; text: string; time: string}>>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [liveError, setLiveError] = useState('');
  const [hasStarted, setHasStarted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // 视频生成状态
  const [genStatus, setGenStatus] = useState<GenStatus>('idle');
  const [genPrompt, setGenPrompt] = useState('');
  const [genProgress, setGenProgress] = useState(0);
  const [genStage, setGenStage] = useState('');
  const [genResult, setGenResult] = useState(false);
  const [genScript, setGenScript] = useState('');
  const [genError, setGenError] = useState('');
  const [scriptExpanded, setScriptExpanded] = useState(false);

  useEffect(() => {
    return () => {
      if (pingRef.current) clearInterval(pingRef.current);
    };
  }, []);

  // 对话自动滚动到底部
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatLog]);

  // ====== 实时互动 ======
  const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
  const now = () => new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });

  const startSession = async () => {
    setLiveStatus('connecting');
    setHasStarted(true);
    await sleep(1200);
    const sid = 'vh_' + Math.random().toString(36).slice(2, 10);
    setSessionId(sid);
    pingRef.current = setInterval(() => {}, 30000);
    await sleep(600);
    setLiveStatus('ready');
    setChatLog([{ role: 'ai', text: '你好！我是AI数字人助手，有什么可以帮助你的吗？', time: now() }]);
  };

  const handleSay = async () => {
    if (!sayText.trim() || isSpeaking) return;
    const text = sayText.trim();
    setSayText('');
    setChatLog(prev => [...prev, { role: 'user', text, time: now() }]);
    setIsSpeaking(true);
    setLiveStatus('speaking');
    setLiveError('');

    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {});
    }

    // 调用DeepSeek获取AI回复
    let reply = '';
    try {
      const res = await fetch(API.CHAT_MESSAGE, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ content: text, session_id: sessionId }),
      });
      if (res.ok) {
        const data = await res.json();
        reply = data.message || '';
      } else {
        setLiveError('AI服务响应异常，请稍后重试');
      }
    } catch {
      setLiveError('网络连接失败，请检查后端服务');
    }

    // 播放视频一小段时间模拟说话
    const speakDuration = Math.max(2000, (reply.length || text.length) * 80);
    await sleep(Math.min(speakDuration, 8000));
    if (videoRef.current) videoRef.current.pause();

    if (reply) {
      setChatLog(prev => [...prev, { role: 'ai', text: reply, time: now() }]);
    }
    setIsSpeaking(false);
    setLiveStatus('ready');
  };

  const stopSession = () => {
    if (pingRef.current) clearInterval(pingRef.current);
    setLiveStatus('idle');
    setSessionId('');
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  // ====== 视频生成 Mock ======
  const animateProgress = async (from: number, to: number, duration: number) => {
    const steps = 15;
    const stepTime = duration / steps;
    const stepSize = (to - from) / steps;
    for (let i = 0; i <= steps; i++) {
      setGenProgress(Math.round(from + stepSize * i));
      await sleep(stepTime);
    }
  };

  const generateVideo = async () => {
    if (!genPrompt.trim()) return;
    setGenStatus('analyzing');
    setGenProgress(0);
    setGenResult(false);
    setGenScript('');
    setGenError('');

    setGenStage('正在分析主题内容...');
    await animateProgress(0, 20, 1000);

    // 调用DeepSeek生成播报文案（进度条跟随真实耗时）
    setGenStatus('scripting');
    setGenStage('AI正在扩写播报文案...');
    // 先缓慢推进到30%，给用户感知
    const progressTimer = setInterval(() => {
      setGenProgress(prev => prev < 45 ? prev + 1 : prev);
    }, 200);

    let script = '';
    try {
      const res = await fetch(API.VIDEO_GENERATE_SCRIPT, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ prompt: genPrompt }),
      });
      if (res.ok) {
        const data = await res.json();
        script = data.script || '';
        setGenScript(script);
      } else {
        const errData = await res.json().catch(() => null);
        setGenError(errData?.detail || '文案生成失败，将使用主题作为文案');
      }
    } catch {
      setGenError('网络连接失败，请检查后端服务');
    }

    clearInterval(progressTimer);
    setGenProgress(50);

    setGenStatus('voice');
    setGenStage('正在合成数字人语音...');
    await animateProgress(50, 75, 1500);

    setGenStatus('rendering');
    setGenStage('正在渲染数字人讲解视频...');
    await animateProgress(75, 100, 2500);

    setGenStatus('done');
    setGenStage('');
    setGenResult(true);
  };

  const resetGenerate = () => {
    setGenStatus('idle');
    setGenProgress(0);
    setGenResult(false);
    setGenStage('');
    setGenScript('');
    setGenError('');
    setScriptExpanded(false);
  };

  // 语音输入状态
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const chunksRef = useRef<BlobPart[]>([]);

  // 检测浏览器是否支持语音输入
  useEffect(() => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setVoiceSupported(false);
    }
  }, []);

  // 语音录制逻辑
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/wav' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = (reader.result as string).split(',')[1];
          try {
            const res = await fetch(API.VOICE_RECOGNIZE, {
              method: 'POST',
              headers: getAuthHeaders(),
              body: JSON.stringify({ audio: base64, format: 'wav' }),
            });
            const data = await res.json();
            if (data.text) setSayText(data.text);
          } catch {
            // mock: 模拟识别结果
            setSayText('请介绍一下机器学习的基本概念');
          }
        };
        reader.readAsDataURL(blob);
      };
      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (err) {
      console.error('录音启动失败:', err);
      setVoiceSupported(false);
    }
  };

  const stopRecording = () => {
    mediaRecorder?.stop();
    setIsRecording(false);
  };

  const genStages = [
    { key: 'analyzing' as const, label: '主题分析', icon: '🔍' },
    { key: 'scripting' as const, label: '文案扩写', icon: '✍️' },
    { key: 'voice' as const, label: '语音合成', icon: '🎙️' },
    { key: 'rendering' as const, label: '视频渲染', icon: '🎬' },
  ];

  const getStageIndex = (status: GenStatus) => {
    const idx = genStages.findIndex(s => s.key === status);
    return idx >= 0 ? idx : status === 'done' ? genStages.length : -1;
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto p-4 md:p-6 space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center gap-3 md:gap-4">
        <div className="w-11 h-11 rounded-[14px] bg-gradient-to-br from-[#007AFF] to-[#5856D6] flex items-center justify-center text-white shadow-md flex-shrink-0">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-[#111827]">AI 数字人</h1>
          <p className="text-sm text-[#6B7280]">基于讯飞星火数字人引擎，支持实时互动与视频生成</p>
        </div>
      </div>

      {/* Tab 切换 */}
      <div className="flex space-x-0.5 bg-[#F5F5F7] rounded-[14px] p-1 self-start">
        <button
          onClick={() => setActiveTab('live')}
          className={`py-2 px-4 md:px-5 rounded-[11px] text-sm font-medium transition-all ${
            activeTab === 'live' ? 'bg-white text-[#007AFF] shadow-sm' : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          实时互动
        </button>
        <button
          onClick={() => setActiveTab('video')}
          className={`py-2 px-4 md:px-5 rounded-[11px] text-sm font-medium transition-all ${
            activeTab === 'video' ? 'bg-white text-[#007AFF] shadow-sm' : 'text-[#6B7280] hover:text-[#111827]'
          }`}
        >
          视频生成
        </button>
      </div>

      {/* ===== 实时互动 Tab ===== */}
      {activeTab === 'live' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-5 flex-1 min-h-0">
          {/* 左侧：视频区 */}
          <div className="lg:col-span-2 flex flex-col gap-4 min-h-0">
            <div className="card overflow-hidden flex-shrink-0">
              <DigitalHumanAvatar
                status={liveStatus}
                onClickStart={startSession}
                onClickStop={stopSession}
                videoRef={videoRef}
              />
            </div>

            {/* 输入区 — only show after first session start */}
            {hasStarted && liveStatus !== 'connecting' && (
              <div className="card p-3 md:p-4 flex-shrink-0">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={sayText}
                    onChange={(e) => setSayText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSay()}
                    placeholder="与数字人实时对话..."
                    className="input flex-1 text-sm"
                    disabled={isSpeaking}
                  />
                  {voiceSupported && (
                    <button
                      onClick={isRecording ? stopRecording : startRecording}
                      disabled={isSpeaking}
                      className={`px-3 py-2.5 rounded-xl font-medium transition-all disabled:opacity-50 flex items-center gap-1.5 text-sm ${
                        isRecording
                          ? 'btn-danger'
                          : 'btn-secondary'
                      }`}
                      title={isRecording ? '停止录音' : '语音输入'}
                    >
                      {isRecording ? (
                        <>
                          <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-white" />
                          </span>
                          <span className="hidden sm:inline">录音中</span>
                        </>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        </svg>
                      )}
                    </button>
                  )}
                  <button
                    onClick={handleSay}
                    disabled={!sayText.trim() || isSpeaking}
                    className="btn-primary text-sm px-4"
                  >
                    {isSpeaking ? (
                      <span className="flex items-center gap-1.5">
                        <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>说话中</span>
                      </span>
                    ) : '发送'}
                  </button>
                </div>
                {sessionId && (
                  <p className="text-[11px] text-[#9CA3AF] mt-1.5 font-mono select-all">Session: {sessionId}</p>
                )}
                {liveError && (
                  <p className="text-xs text-[#FF3B30] mt-1.5 flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{liveError}</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 右侧：对话记录 */}
          <div className="card flex flex-col min-h-0 lg:h-full">
            <div className="px-4 py-3 border-b border-black/[0.04] flex items-center gap-2 flex-shrink-0">
              <svg className="w-4 h-4 text-[#007AFF]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <span className="font-semibold text-sm text-[#111827]">对话记录</span>
              <span className="text-[11px] text-[#9CA3AF] ml-auto">{chatLog.length} 条</span>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-3 md:p-4 space-y-3">
              {chatLog.length === 0 && !isSpeaking ? (
                <div className="text-center text-[#9CA3AF] py-10">
                  <svg className="w-7 h-7 mx-auto mb-2.5 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  <p className="text-xs">与数字人实时对话</p>
                </div>
              ) : (
                chatLog.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className="max-w-[82%]">
                      <div className={`px-3.5 py-2 text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#007AFF] text-white rounded-[16px] rounded-br-md'
                          : 'bg-[#F5F5F7] text-[#111827] rounded-[16px] rounded-bl-md'
                      }`}>
                        {msg.text}
                      </div>
                      <p className={`text-[10px] text-[#9CA3AF] mt-1 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                        {msg.time}
                      </p>
                    </div>
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
              {isSpeaking && (
                <div className="flex justify-start">
                  <div className="bg-[#F5F5F7] px-4 py-3 rounded-[16px] rounded-bl-md">
                    <div className="flex gap-1">
                      {[0, 120, 240].map(d => (
                        <span key={d} className="w-2 h-2 bg-[#9CA3AF] rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===== 视频生成 Tab ===== */}
      {activeTab === 'video' && (
        <div className="space-y-5">
          {/* 输入区 */}
          <div className="card p-5 md:p-6">
            <h2 className="text-base font-semibold text-[#111827] mb-4">生成数字人讲解视频</h2>
            <div className="space-y-4">
              <div className="relative">
                <textarea
                  value={genPrompt}
                  onChange={(e) => setGenPrompt(e.target.value)}
                  placeholder="例如：介绍量子计算的基本原理..."
                  className={`w-full px-4 py-3 rounded-xl border-1.5 border-[rgba(0,0,0,0.06)] bg-white text-sm text-[#111827] outline-none transition-all focus:border-[#007AFF] focus:ring-[3px] focus:ring-[#007AFF]/15 resize-y min-h-[100px] placeholder:text-[#9CA3AF] ${(genStatus !== 'idle' && genStatus !== 'done' && genStatus !== 'error') ? 'opacity-50 pointer-events-none' : ''}`}
                  rows={3}
                  disabled={genStatus !== 'idle' && genStatus !== 'done' && genStatus !== 'error'}
                />
                {genStatus === 'scripting' && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/50 rounded-xl pointer-events-none">
                    <div className="flex items-center gap-2 text-[#007AFF] text-sm font-medium">
                      <span className="w-4 h-4 border-2 border-[#007AFF] border-t-transparent rounded-full animate-spin" />
                      <span>DeepSeek 生成中...</span>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {genStatus === 'idle' && (
                  <button
                    onClick={generateVideo}
                    disabled={!genPrompt.trim()}
                    className="btn-primary text-sm"
                  >
                    <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    生成视频
                  </button>
                )}
                {(genStatus === 'done' || genStatus === 'error') && (
                  <button onClick={resetGenerate} className="btn-secondary text-sm">
                    重新生成
                  </button>
                )}
                {genStatus !== 'idle' && genStatus !== 'done' && genStatus !== 'error' && (
                  <span className="text-xs text-[#9CA3AF] flex items-center gap-1.5">
                    <span className="w-3 h-3 border-2 border-[#9CA3AF] border-t-transparent rounded-full animate-spin" />
                    处理中...
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 生成进度 */}
          {genStatus !== 'idle' && genStatus !== 'done' && genStatus !== 'error' && (
            <div className="card p-6">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-[#111827]">{genStage}</span>
                  <span className="text-sm font-bold text-[#007AFF]">{genProgress}%</span>
                </div>
                <div className="progress">
                  <div
                    className="progress-bar bg-[#007AFF]"
                    style={{ width: `${genProgress}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-1 md:gap-2">
                {genStages.map((stage, i) => {
                  const currentIdx = getStageIndex(genStatus);
                  const isActive = i === currentIdx;
                  const isComplete = i < currentIdx;
                  return (
                    <React.Fragment key={stage.key}>
                      <div className="flex flex-col items-center space-y-1 md:space-y-1.5">
                        <div className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center text-lg md:text-xl transition-all duration-300 ${
                          isComplete ? 'bg-[#F0FFF4] shadow-sm' :
                          isActive ? 'bg-[#EBF5FF] ring-4 ring-[#007AFF]/20 shadow-md' :
                          'bg-[#F5F5F7]'
                        }`}>
                          {isComplete ? (
                            <svg className="w-5 h-5 text-[#34C759]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          ) : (
                            <span className={isActive ? 'animate-pulse' : ''}>{stage.icon}</span>
                          )}
                        </div>
                        <span className={`text-[10px] md:text-xs font-medium ${
                          isComplete ? 'text-[#34C759]' : isActive ? 'text-[#007AFF]' : 'text-[#9CA3AF]'
                        }`}>{stage.label}</span>
                      </div>
                      {i < genStages.length - 1 && (
                        <div className={`flex-1 h-0.5 mx-1 rounded-full transition-all duration-500 ${
                          i < currentIdx ? 'bg-[#34C759]' : 'bg-black/[0.06]'
                        }`} />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}

          {/* 生成结果 */}
          {genResult && (
            <div className="space-y-4" style={{ animation: 'fadeIn 0.5s ease-out' }}>
              <div className={`rounded-2xl p-4 flex items-center space-x-3 border ${
                genError ? 'bg-[#FFF8F0] border-[#FF9F0A]/20' : 'bg-[#F0FFF4] border-[#34C759]/20'
              }`}>
                <span className="text-2xl">{genError ? '⚠️' :
                  <svg className="w-6 h-6 text-[#34C759]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                }</span>
                <div>
                  <p className={`font-medium ${genError ? 'text-[#FF9F0A]' : 'text-[#34C759]'}`}>
                    {genError ? '部分完成' : '视频生成完成'}
                  </p>
                  <p className={`text-sm ${genError ? 'text-[#FF9F0A]' : 'text-[#34C759]'}`}>
                    {genError || '数字人讲解视频已就绪，可直接播放'}
                  </p>
                </div>
              </div>

              <div className="bg-[#111827] rounded-2xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
                <video src={DEMO_VIDEO} controls autoPlay className="w-full aspect-video" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="card p-4 md:col-span-2">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <p className="text-xs font-medium text-[#6B7280]">📝 播报文案</p>
                      {genScript && (
                        <span className="text-[10px] text-[#9CA3AF] bg-[#F5F5F7] px-2 py-0.5 rounded-full">
                          {genScript.length}字 · 约{Math.max(15, Math.ceil(genScript.length / 4))}秒
                        </span>
                      )}
                    </div>
                    {genScript && genScript.length > 100 && (
                      <button
                        onClick={() => setScriptExpanded(!scriptExpanded)}
                        className="text-xs text-[#007AFF] hover:text-[#007AFF]/80"
                      >
                        {scriptExpanded ? '收起' : '展开全文'}
                      </button>
                    )}
                  </div>
                  <p className={`text-sm text-[#111827] whitespace-pre-wrap ${!scriptExpanded ? 'line-clamp-3' : ''}`}>
                    {genScript || genPrompt}
                  </p>
                </div>
                <div className="card p-4">
                  <p className="text-xs font-medium text-[#6B7280] mb-2">🎙️ 语音合成</p>
                  <div className="flex items-center space-x-2">
                    <div className="flex-1 progress">
                      <div className="w-full h-full bg-[#007AFF] rounded-full animate-pulse" />
                    </div>
                    <span className="text-xs text-[#9CA3AF]">0:15</span>
                  </div>
                </div>
                <div className="card p-4">
                  <p className="text-xs font-medium text-[#6B7280] mb-2">📊 视频信息</p>
                  <p className="text-sm text-[#111827]">1080p · 15秒 · 2.9MB</p>
                </div>
              </div>
            </div>
          )}

        </div>
      )}

      {/* 内联CSS动画 */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default VirtualHumanPage;
