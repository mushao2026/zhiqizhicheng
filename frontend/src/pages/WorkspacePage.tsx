import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MindMapGenerator from '../components/mindmap/MindMapGenerator';
import { API, API_BASE_URL } from '../config/api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const SparkIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.091-3.091L2.25 12l2.846-.813a4.5 4.5 0 003.091-3.091L9 5.25l.813 2.846a4.5 4.5 0 003.091 3.091L15.75 12l-2.846.813a4.5 4.5 0 00-3.091 3.091z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.456-2.456L14.25 6l1.035-.259a3.375 3.375 0 002.456-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
  </svg>
);

const MapIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 6.75l6-3m-6 3l-6-3v13.5l6 3m0-13.5v13.5m0 0l6-3m0-13.5l6 3v13.5l-6-3m0-13.5v13.5" />
  </svg>
);

const DocumentIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19.5 14.25v-7.5A2.25 2.25 0 0017.25 4.5H6.75A2.25 2.25 0 004.5 6.75v10.5A2.25 2.25 0 006.75 19.5h7.5M8.25 8.25h7.5M8.25 12h4.5m-4.5 3.75h3M16.5 18l1.5 1.5 3-3" />
  </svg>
);

const QuestionIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const MindIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 4.5a3 3 0 00-3 3v9a3 3 0 006 0v-9a3 3 0 00-3-3zM8.25 8.25H7.5a3 3 0 000 6h.75M15.75 8.25h.75a3 3 0 010 6h-.75M12 7.5v9" />
  </svg>
);

const CodeIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.25 6.75L21 12l-3.75 5.25M6.75 6.75L3 12l3.75 5.25M14.25 4.5l-4.5 15" />
  </svg>
);

const ChartIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 13.5l5.25-5.25 4.5 4.5L21 4.5M21 4.5h-5.25M21 4.5v5.25M4.5 19.5h15" />
  </svg>
);

const VideoIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15.75 10.5l4.72-2.36A.75.75 0 0121.5 8.81v6.38a.75.75 0 01-1.03.67l-4.72-2.36M5.25 18h8.25a2.25 2.25 0 002.25-2.25v-7.5A2.25 2.25 0 0013.5 6H5.25A2.25 2.25 0 003 8.25v7.5A2.25 2.25 0 005.25 18z" />
  </svg>
);

const WorkspacePage: React.FC = () => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showMindMap, setShowMindMap] = useState(false);
  const [mindMapContent, setMindMapContent] = useState('');
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = { role: 'user', content: input };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const token = localStorage.getItem('token');

      const assistantMessage: Message = { role: 'assistant', content: '' };
      setMessages((prev) => [...prev, assistantMessage]);

      const response = await fetch(`${API_BASE_URL}/api/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: input,
          session_id: sessionId,
          stream: true,
        }),
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const reader = response.body?.getReader();
      if (!reader) throw new Error('无法获取响应流');

      const decoder = new TextDecoder();
      let buffer = '';
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data: ')) continue;

          const jsonStr = trimmed.slice(6);
          try {
            const data = JSON.parse(jsonStr);

            if (data.session_id) setSessionId(data.session_id);

            if (data.content) {
              fullContent += data.content;
              setMessages((prev) => {
                const updated = [...prev];
                const lastIndex = updated.length - 1;
                if (updated[lastIndex]?.role === 'assistant') {
                  updated[lastIndex] = { ...updated[lastIndex], content: fullContent };
                }
                return updated;
              });
            }

            if (data.done) break;
          } catch { /* skip parse errors */ }
        }
      }

      if (!fullContent) {
        try {
          const fallbackResponse = await fetch(API.CHAT_MESSAGE, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ content: input, session_id: sessionId }),
          });
          const fallbackData = await fallbackResponse.json();
          setMessages((prev) => {
            const updated = [...prev];
            const lastIndex = updated.length - 1;
            if (updated[lastIndex]?.role === 'assistant') {
              updated[lastIndex] = { ...updated[lastIndex], content: fallbackData.message || '抱歉，未能获取回复。' };
            }
            return updated;
          });
          if (fallbackData.session_id) setSessionId(fallbackData.session_id);
        } catch {
          setMessages((prev) => {
            const updated = [...prev];
            const lastIndex = updated.length - 1;
            if (updated[lastIndex]?.role === 'assistant') {
              updated[lastIndex] = { ...updated[lastIndex], content: '抱歉，发送消息失败，请重试。' };
            }
            return updated;
          });
        }
      }
    } catch (err) {
      console.error('Failed to send message:', err);
      setMessages((prev) => [...prev, { role: 'assistant', content: '抱歉，发送消息失败，请重试。' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenMindMap = () => {
    const recentContent = messages.length > 0 ? messages[messages.length - 1].content : '';
    setMindMapContent(recentContent);
    setShowMindMap(true);
  };

  const quickActions = [
    { label: '生成学习路线', hint: '阶段规划', icon: <MapIcon />, action: () => setInput('请为我生成一份详细的个性化学习路线') },
    { label: '生成课程文档', hint: '结构化讲义', icon: <DocumentIcon />, action: () => setInput('请为我生成一份专业的课程讲解文档') },
    { label: '生成练习题', hint: '题型组合', icon: <QuestionIcon />, action: () => setInput('请为我生成一套练习题，包含选择题、填空题和简答题') },
    { label: '生成思维导图', hint: '知识拆解', icon: <MindIcon />, action: () => handleOpenMindMap() },
    { label: '生成代码案例', hint: '实操样例', icon: <CodeIcon />, action: () => setInput('请为我生成相关的代码实操案例') },
    { label: '评估我的水平', hint: '诊断建议', icon: <ChartIcon />, action: () => setInput('请评估我当前的知识水平并给出提升建议') },
    { label: '数字人视频', hint: '演示输出', icon: <VideoIcon />, action: () => navigate('/app/virtual-human') },
  ];

  const pcmToWav = (pcmData: ArrayBuffer, sampleRate = 16000): Blob => {
    const numChannels = 1;
    const bitsPerSample = 16;
    const bytesPerSample = bitsPerSample / 8;
    const blockAlign = numChannels * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = pcmData.byteLength;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    const writeString = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);

    const pcmBytes = new Uint8Array(pcmData);
    const wavBytes = new Uint8Array(buffer);
    wavBytes.set(pcmBytes, 44);

    return new Blob([wavBytes], { type: 'audio/wav' });
  };

  const handleSpeak = async (text: string, index: number) => {
    if (playingIndex === index) {
      if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
      setPlayingIndex(null);
      return;
    }

    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }

    setPlayingIndex(index);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(API.TTS_SYNTHESIZE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text, vcn: 'xiaoyan' }),
      });

      if (!response.ok) throw new Error(`TTS 请求失败: ${response.status}`);

      const pcmBuffer = await response.arrayBuffer();
      const wavBlob = pcmToWav(pcmBuffer);
      const audioUrl = URL.createObjectURL(wavBlob);

      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.onended = () => { setPlayingIndex(null); URL.revokeObjectURL(audioUrl); };
      audio.onerror = () => { setPlayingIndex(null); URL.revokeObjectURL(audioUrl); };

      await audio.play();
    } catch (err) {
      console.error('朗读失败:', err);
      setPlayingIndex(null);
    }
  };

  return (
    <div className="min-h-full bg-[#F5F7FA] bg-mesh-accent">
      {showMindMap ? (
        <MindMapGenerator initialContent={mindMapContent} onClose={() => setShowMindMap(false)} />
      ) : (
        <div className="flex flex-col min-h-full p-6 lg:p-8 gap-6">
          {/* Header */}
          <div className="card-glow p-6 lg:p-8">
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#007AFF]/10 px-3.5 py-1.5 text-xs font-semibold text-[#007AFF]">
                  <SparkIcon className="h-3.5 w-3.5" />
                  AI Learning Workspace
                </div>
                <h1 className="text-3xl font-bold text-[#111827] tracking-tight text-gradient-blue">学习工作台</h1>
                <p className="text-[#6B7280] max-w-xl text-sm leading-relaxed">
                  将提问、内容生成、语音朗读、思维导图和数字人演示收束在一个操作台里，快速把学习需求转成可执行资源。
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="apple-tag tag-blue">流式问答</span>
                  <span className="apple-tag tag-green">TTS Ready</span>
                  <span className="apple-tag tag-gray">{sessionId ? '会话已建立' : '新会话'}</span>
                </div>
              </div>
              <div className="flex gap-3 shrink-0">
                <div className="card-glow p-4 min-w-[140px]">
                  <div className="text-[11px] font-semibold tracking-wider text-[#9CA3AF] uppercase">对话消息</div>
                  <div className="text-2xl font-bold text-[#111827] mt-1">{messages.length}</div>
                </div>
                <div className="card-glow p-4 min-w-[140px]">
                  <div className="text-[11px] font-semibold tracking-wider text-[#9CA3AF] uppercase">快捷编排</div>
                  <div className="text-2xl font-bold text-[#007AFF] mt-1">{quickActions.length}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-1 gap-6 min-h-0 flex-col lg:flex-row">
            {/* Quick Actions Sidebar */}
            <div className="lg:w-[260px] shrink-0">
              <div className="card p-5 lg:sticky lg:top-0 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#111827]">快捷编排</h3>
                  <p className="text-xs text-[#6B7280] mt-1">选择一个任务模板，继续微调后发送。</p>
                </div>
                <div className="space-y-2">
                  {quickActions.map((action) => (
                    <button
                      key={action.label}
                      onClick={action.action}
                      className="group flex cursor-pointer items-center gap-3 w-full rounded-[20px] border border-black/[0.04] bg-[#F5F7FA] px-4 py-3 text-left transition-all duration-300 hover:translate-y-[-2px] hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)]"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-white text-[#007AFF] shadow-sm transition-all duration-300 group-hover:bg-[#007AFF] group-hover:text-white">
                        {action.icon}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-[#111827]">{action.label}</span>
                        <span className="mt-0.5 block text-xs text-[#6B7280]">{action.hint}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Chat Section */}
            <div className="flex-1 flex flex-col card overflow-hidden min-h-[500px]">
              <div className="flex items-center justify-between px-6 py-4 border-b border-black/[0.04]">
                <div>
                  <h3 className="text-sm font-semibold text-[#111827]">AI 对话流</h3>
                  <p className="text-xs text-[#6B7280] mt-0.5">支持连续上下文、流式输出和语音朗读。</p>
                </div>
                <button
                  onClick={handleOpenMindMap}
                  className="btn-secondary text-sm"
                >
                  <MindIcon className="h-4 w-4" />
                  <span>思维导图</span>
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-6 py-6">
                <div className="max-w-3xl mx-auto space-y-5">
                  {messages.length === 0 && (
                    <div className="card-glow p-8 text-center border-dashed border-2 border-black/[0.04]">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[20px] bg-[#007AFF] text-white shadow-lg">
                        <SparkIcon className="h-8 w-8" />
                      </div>
                      <h3 className="mt-5 text-xl font-bold text-[#111827]">从一个学习目标开始</h3>
                      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#6B7280]">
                        输入课程主题、薄弱知识点或项目目标，AI 助手会生成讲解、路线、练习和可视化材料。
                      </p>
                      <div className="mt-6 grid gap-3 text-left sm:grid-cols-3">
                        <div className="card p-4">
                          <div className="text-sm font-semibold text-[#111827]">1. 描述目标</div>
                          <div className="mt-1 text-xs text-[#6B7280]">例如 Python 入门、数据结构复习。</div>
                        </div>
                        <div className="card p-4">
                          <div className="text-sm font-semibold text-[#111827]">2. 获取资源</div>
                          <div className="mt-1 text-xs text-[#6B7280]">自动产出路线、文档和练习。</div>
                        </div>
                        <div className="card p-4">
                          <div className="text-sm font-semibold text-[#111827]">3. 延展输出</div>
                          <div className="mt-1 text-xs text-[#6B7280]">继续生成导图、语音或视频。</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {messages.map((message, index) => (
                    <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
                      <div className={`max-w-[min(100%,42rem)] rounded-[20px] px-5 py-4 ${
                        message.role === 'user'
                          ? 'bg-[#007AFF] text-white'
                          : 'card'
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[12px] text-xs font-bold ${
                            message.role === 'user'
                              ? 'bg-white/20 text-white'
                              : 'bg-[#007AFF] text-white'
                          }`}>
                            {message.role === 'user' ? 'U' : 'AI'}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className={`text-[11px] font-semibold uppercase tracking-wider ${
                              message.role === 'user' ? 'text-white/60' : 'text-[#007AFF]'
                            }`}>
                              {message.role === 'user' ? '您' : 'AI 助手'}
                            </div>
                            <p className={`mt-2 whitespace-pre-wrap text-sm leading-relaxed ${
                              message.role === 'user' ? 'text-white/90' : 'text-[#111827]'
                            }`}>
                              {message.content}
                            </p>
                            {message.role === 'assistant' && message.content && (
                              <div className="mt-3 flex justify-end">
                                <button
                                  onClick={() => handleSpeak(message.content, index)}
                                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all duration-200 ${
                                    playingIndex === index
                                      ? 'bg-[#007AFF]/10 text-[#007AFF]'
                                      : 'text-[#9CA3AF] hover:bg-[#007AFF]/5 hover:text-[#007AFF]'
                                  }`}
                                >
                                  {playingIndex === index ? (
                                    <>
                                      <svg className="h-3 w-3 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M10 2a1 1 0 011 1v1.323l3.954 1.582a1 1 0 01.646.927v5.344a1 1 0 01-.646.927L11 14.677V17a1 1 0 11-2 0v-2.323l-3.954-1.582a1 1 0 01-.646-.927V6.832a1 1 0 01.646-.927L9 4.323V3a1 1 0 011-1z" />
                                      </svg>
                                      <span>播放中</span>
                                    </>
                                  ) : (
                                    <>
                                      <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M10 2a1 1 0 011 1v1.323l3.954 1.582a1 1 0 01.646.927v5.344a1 1 0 01-.646.927L11 14.677V17a1 1 0 11-2 0v-2.323l-3.954-1.582a1 1 0 01-.646-.927V6.832a1 1 0 01.646-.927L9 4.323V3a1 1 0 011-1z" />
                                      </svg>
                                      <span>朗读</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {loading && (
                    <div className="flex justify-start animate-fadeIn">
                      <div className="card px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-[12px] bg-[#007AFF] text-xs font-bold text-white">AI</div>
                          <div>
                            <div className="text-xs font-semibold text-[#007AFF]">生成中</div>
                            <div className="mt-2 flex gap-1.5">
                              <div className="h-2 w-2 animate-bounce rounded-full bg-[#007AFF]/60" />
                              <div className="h-2 w-2 animate-bounce rounded-full bg-[#007AFF]/60 delay-100" />
                              <div className="h-2 w-2 animate-bounce rounded-full bg-[#007AFF]/60 delay-200" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Input */}
              <div className="border-t border-black/[0.04] p-4 bg-white">
                <div className="max-w-3xl mx-auto">
                  <div className="flex items-center gap-2 bg-[#F5F7FA] rounded-[20px] border border-black/[0.04] p-2 transition-all duration-300 focus-within:border-[#007AFF]/30 focus-within:shadow-[0_0_0_3px_rgba(0,122,255,0.1)]">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                      placeholder="试着输入：帮我讲讲数据结构、Python 入门学习路线..."
                      className="flex-1 bg-transparent border-none outline-none px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF]"
                      disabled={loading}
                    />
                    <button
                      onClick={handleOpenMindMap}
                      className="flex shrink-0 cursor-pointer items-center justify-center rounded-[14px] w-9 h-9 bg-white border border-black/[0.04] text-[#6B7280] hover:text-[#007AFF] transition-all duration-200"
                    >
                      <MindIcon className="h-4 w-4" />
                    </button>
                    <button
                      onClick={handleSend}
                      disabled={loading || !input.trim()}
                      className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-[#007AFF] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#0066D6] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M6 12L3.269 3.125A59.77 59.77 0 0121.485 12 59.77 59.77 0 013.27 20.875L6 12zm0 0h7.5" />
                      </svg>
                      <span>发送</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkspacePage;
