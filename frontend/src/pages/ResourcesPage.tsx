import React, { useState, useCallback } from 'react';
import axios from 'axios';
import {
  Bot,
  BookOpen,
  BrainCircuit,
  Code2,
  FileText,
  GitBranch,
  Layers3,
  Mail,
  Play,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import { API } from '../config/api';
import MarkMapViewer from '../components/mindmap/MarkMapViewer';
import { useAgentStream } from '../hooks/useAgentStream';

// ─── 代码运行器 Hook ──────────────────────────────────────────────────────────
function useCodeRunner() {
  const [runningId, setRunningId] = useState<string | null>(null);
  const [runResults, setRunResults] = useState<Record<string, { output: string; error: string; time: number; success: boolean }>>({});

  const runCode = useCallback(async (id: string, code: string, language = 'python') => {
    setRunningId(id);
    const token = localStorage.getItem('token');
    try {
      const res = await axios.post(API.SANDBOX_EXECUTE,
        { code, language, input_data: '' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setRunResults(prev => ({ ...prev, [id]: res.data }));
    } catch (e: any) {
      setRunResults(prev => ({ ...prev, [id]: { success: false, output: '', error: e.message, time: 0 } }));
    } finally {
      setRunningId(null);
    }
  }, []);

  const clearResult = useCallback((id: string) => {
    setRunResults(prev => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  return { runningId, runResults, runCode, clearResult };
}
import AgentWorkPanel from '../components/agent/AgentWorkPanel';

type TabType = 'course_document' | 'mindmap' | 'questions' | 'extended_reading' | 'code_cases' | 'assessment' | 'all' | 'agent';

interface ResourceResult {
  type: string;
  content?: string;
  questions?: any[];
  cases?: any[];
  readings?: any[];
  [key: string]: any;
}

const questionTypes = [
  { value: 'choice', label: '选择题' },
  { value: 'fill', label: '填空题' },
  { value: 'essay', label: '简答题' },
  { value: 'true_false', label: '判断题' },
  { value: 'programming', label: '编程题' },
];

const codeCaseTypes = [
  { value: 'basic_syntax', label: '基础语法' },
  { value: 'algorithm', label: '算法实现' },
  { value: 'project', label: '小型项目' },
  { value: 'debugging', label: '调试案例' },
  { value: 'optimization', label: '性能优化' },
  { value: 'integration', label: '系统集成' },
];

const languages = ['python', 'javascript', 'java', 'cpp', 'go', 'rust', 'typescript'];

const ResourcesPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('course_document');
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResourceResult | null>(null);
  const [error, setError] = useState('');

  // Agent 协作流
  const agentStream = useAgentStream();
  // 代码在线运行
  const { runningId, runResults, runCode, clearResult } = useCodeRunner();

  // 各Tab参数
  const [knowledgeLevel, setKnowledgeLevel] = useState(5);
  const [learningStyle, setLearningStyle] = useState('综合');
  const [mindmapDepth, setMindmapDepth] = useState(3);
  const [difficulty, setDifficulty] = useState(3);
  const [questionCount, setQuestionCount] = useState(10);
  const [selectedQTypes, setSelectedQTypes] = useState<string[]>(['choice', 'fill', 'essay']);
  const [readingCount, setReadingCount] = useState(5);
  const [codeLang, setCodeLang] = useState('python');
  const [codeCount, setCodeCount] = useState(5);
  const [selectedCTypes, setSelectedCTypes] = useState<string[]>(['basic_syntax', 'algorithm', 'project']);
  const [assessmentAnswers, setAssessmentAnswers] = useState('');

  // QQ邮箱相关
  const [showEmailPanel, setShowEmailPanel] = useState(false);
  const [emailAddress, setEmailAddress] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailMsg, setEmailMsg] = useState('');

  const tabs = [
    { key: 'course_document' as TabType, label: '课程文档', desc: '专业课程讲解文档', icon: FileText },
    { key: 'mindmap' as TabType, label: '思维导图', desc: '知识结构可视化', icon: GitBranch },
    { key: 'questions' as TabType, label: '练习题', desc: '多类型练习题', icon: ScrollText },
    { key: 'extended_reading' as TabType, label: '拓展阅读', desc: '深度阅读材料', icon: BookOpen },
    { key: 'code_cases' as TabType, label: '代码案例', desc: '6种实操案例', icon: Code2 },
    { key: 'assessment' as TabType, label: '评估报告', desc: '能力分析与提升建议', icon: BrainCircuit },
    { key: 'all' as TabType, label: '一键生成', desc: '生成全部资源', icon: Layers3 },
    { key: 'agent' as TabType, label: '多Agent协作', desc: '多Agent协同生成', icon: Bot },
  ];
  const activeTabInfo = tabs.find(t => t.key === activeTab) || tabs[0];
  const ActiveTabIcon = activeTabInfo.icon;

  const generate = async () => {
    if (!topic.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);

    const token = localStorage.getItem('token');
    const headers = { Authorization: `Bearer ${token}` };

    try {
      let response;

      switch (activeTab) {
        case 'course_document':
          response = await axios.post(API.LR_COURSE_DOC, {
            topic, knowledge_level: knowledgeLevel, learning_style: learningStyle
          }, { headers });
          break;
        case 'mindmap':
          response = await axios.post(API.LR_MINDMAP, {
            topic, depth: mindmapDepth
          }, { headers });
          break;
        case 'questions':
          response = await axios.post(API.LR_QUESTIONS, {
            topic, difficulty, count: questionCount, question_types: selectedQTypes
          }, { headers });
          break;
        case 'extended_reading':
          response = await axios.post(API.LR_EXTENDED_READING, {
            topic, count: readingCount
          }, { headers });
          break;
        case 'code_cases':
          response = await axios.post(API.LR_CODE_CASES, {
            topic, language: codeLang, count: codeCount, case_types: selectedCTypes
          }, { headers });
          break;
        case 'assessment':
          let answers;
          try { answers = JSON.parse(assessmentAnswers); } catch { answers = []; }
          response = await axios.post(API.LR_ASSESSMENT_REPORT, {
            topic, user_answers: answers
          }, { headers });
          break;
        case 'all':
          response = await axios.post(API.LR_GENERATE_ALL, {
            topic, knowledge_level: knowledgeLevel, learning_style: learningStyle,
            question_count: questionCount, code_language: codeLang, save_resources: false
          }, { headers });
          break;
        default:
          response = await axios.post(API.LR_COURSE_DOC, {
            topic, knowledge_level: knowledgeLevel
          }, { headers });
      }

      setResult(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || '生成失败');
    } finally {
      setLoading(false);
    }
  };

  const sendReportEmail = async () => {
    if (!emailAddress.trim() || !result) return;
    setSendingEmail(true);
    setEmailMsg('');

    const token = localStorage.getItem('token');
    try {
      const response = await axios.post(API.LR_SEND_REPORT_EMAIL, {
        to_email: emailAddress,
        topic,
        user_answers: []
      }, { headers: { Authorization: `Bearer ${token}` } });

      setEmailMsg(response.data?.email?.success
        ? '报告已发送到您的邮箱！'
        : '发送失败: ' + (response.data?.email?.message || '未知错误'));
    } catch (err: any) {
      setEmailMsg('发送失败: ' + (err.response?.data?.detail || err.message));
    } finally {
      setSendingEmail(false);
    }
  };

  const toggleQType = (type: string) => {
    setSelectedQTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };

  const toggleCType = (type: string) => {
    setSelectedCTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };

  // 渲染Markdown内容
  const renderMarkdown = (content: string) => {
    if (!content) return null;
    return (
      <div className="card !p-8 mt-6 animate-fadeIn">
        <div className="whitespace-pre-wrap font-sans text-[#111827] leading-relaxed text-sm">{content}</div>
      </div>
    );
  };

  // 渲染思维导图（使用 Markmap）
  const renderMindmap = (resource: any) => {
    if (!resource) return null;

    console.log('🔍 renderMindmap 收到的 resource:', resource);

    // 获取 Markdown 内容
    const markdown = resource?.content || '';

    if (!markdown) {
      return (
        <div className="card !p-6 mt-6 animate-fadeIn">
          <h3 className="text-xl font-bold text-[#111827] mb-4">
            🧠 思维导图 - {resource.topic || ''}
          </h3>
          <p className="text-[#6B7280]">暂无思维导图内容</p>
        </div>
      );
    }

    return (
      <div className="card !p-6 mt-6 animate-fadeIn">
        <h3 className="text-xl font-bold text-[#111827] mb-4">
          🧠 思维导图 - {resource.topic || ''}
        </h3>
        {resource.warning && (
          <div className="mb-4 p-3 rounded-xl bg-[#FF9500]/10 border border-[#FF9500]/20 text-sm text-[#FF9500]">
            ⚠️ {resource.warning}
          </div>
        )}
        <MarkMapViewer content={markdown} height={560} />
      </div>
    );
  };

  // 渲染练习题
  const renderQuestions = (questions: any[]) => {
    if (!questions?.length) return null;
    return (
      <div className="mt-6 space-y-5 animate-fadeIn">
        <h3 className="section-title text-base text-[#9CA3AF] mb-3">练习题 ({questions.length}道)</h3>
        {questions.map((q: any, i: number) => (
          <div key={i} className="card !p-6">
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <span className="tag tag-blue">
                {q.question_type === 'choice' ? '选择题' : q.question_type === 'fill' ? '填空题' : q.question_type === 'essay' ? '简答题' : q.question_type === 'true_false' ? '判断题' : '编程题'}
              </span>
              <span className="tag tag-gray">
                分值: {q.score || 10}
              </span>
            </div>
            <p className="text-[#111827] font-medium mb-4 leading-relaxed">{i + 1}. {q.question_text}</p>
            {q.options && (
              <div className="mb-4 space-y-2">
                {Object.entries(q.options).map(([k, v]) => (
                  <div key={k} className="text-[#6B7280] ml-5 text-sm py-1">{k}. {v as string}</div>
                ))}
              </div>
            )}
            <details className="group">
              <summary className="text-sm text-[#007AFF] cursor-pointer font-medium list-none hover:text-[#0066D6] transition-colors flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 transition-transform group-open:rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
                查看答案和解析
              </summary>
              <div className="mt-3 p-4 rounded-2xl bg-[#34C759]/5 border border-[#34C759]/10">
                <p className="font-medium text-[#34C759]">正确答案: {q.correct_answer}</p>
                <p className="mt-2 text-[#6B7280] text-sm leading-relaxed">{q.explanation}</p>
              </div>
            </details>
          </div>
        ))}
      </div>
    );
  };

  // 渲染拓展阅读
  const renderReadings = (readings: any[]) => {
    if (!readings?.length) return null;
    return (
      <div className="mt-6 space-y-4 animate-fadeIn">
        <h3 className="section-title text-base text-[#9CA3AF] mb-3">拓展阅读材料 ({readings.length}篇)</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {readings.map((r: any, i: number) => (
            <div key={i} className="card !p-6">
              <div className="flex items-start justify-between mb-3">
                <span className="tag tag-purple">{r.category}</span>
                <span className="tag tag-gray">{r.difficulty}</span>
              </div>
              <h4 className="font-semibold text-[#111827] mb-2 text-base">{r.title}</h4>
              <p className="text-sm text-[#6B7280] mb-4 leading-relaxed">{r.summary}</p>
              {r.key_points && (
                <div className="flex flex-wrap gap-1.5">
                  {r.key_points.map((kp: string, j: number) => (
                    <span key={j} className="tag tag-blue text-xs">• {kp}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  // 渲染代码案例
  const renderCodeCases = (cases: any[]) => {
    if (!cases?.length) return null;
    const typeTags: Record<string, string> = {
      basic_syntax: 'tag-blue',
      algorithm: 'tag-green',
      project: 'tag-purple',
      debugging: 'tag-red',
      optimization: 'tag-orange',
      integration: 'tag-teal',
    };
    const typeLabels: Record<string, string> = {
      basic_syntax: '基础语法', algorithm: '算法实现', project: '小型项目',
      debugging: '调试案例', optimization: '性能优化', integration: '系统集成',
    };

    // 代码块组件（含运行按钮）
    const CodeBlock = ({ id, code, filename, language = 'python' }: { id: string; code: string; filename: string; language?: string }) => {
      const result = runResults[id];
      const isRunning = runningId === id;
      const canRun = language === 'python';

      return (
        <div className="rounded-2xl overflow-hidden border border-[#2C2C2E] shadow-lg">
          {/* 标题栏 */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#2C2C2E]">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full bg-[#FF5F57]" />
                <div className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
                <div className="w-3 h-3 rounded-full bg-[#28C840]" />
              </div>
              <span className="ml-2 text-xs text-[#8E8E93] font-medium tracking-wide">{filename}</span>
            </div>
            {canRun && (
              <button
                onClick={() => runCode(id, code, language)}
                disabled={isRunning}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#34C759] hover:bg-[#28A745] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs rounded-full font-medium transition-all"
              >
                {isRunning ? (
                  <>
                    <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                    运行中...
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" fill="currentColor" />
                    运行
                  </>
                )}
              </button>
            )}
          </div>
          {/* 代码 */}
          <div className="bg-[#1C1C1E]">
            <pre className="p-4 text-[#34C759] text-sm font-mono overflow-x-auto whitespace-pre leading-relaxed">{code}</pre>
          </div>
          {/* 运行结果输出 */}
          {result && (
            <div className="border-t border-[#2C2C2E] bg-[#1C1C1E]">
              <div className="flex items-center justify-between px-4 py-2 bg-[#2C2C2E] border-b border-[#38383A]">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${result.success ? 'bg-[#34C759]' : 'bg-[#FF5F57]'}`} />
                  <span className="text-xs text-[#8E8E93]">
                    {result.success ? '✓ 运行成功' : '✗ 运行出错'} · 耗时 {result.time}s
                  </span>
                </div>
                <button onClick={() => clearResult(id)} className="text-xs text-[#8E8E93] hover:text-[#F5F5F7] transition-colors">清除</button>
              </div>
              <pre className={`p-4 text-sm font-mono overflow-x-auto whitespace-pre leading-relaxed ${result.success ? 'text-[#F5F5F7]' : 'text-[#FF5F57]'}`}>
                {result.output || result.error || '(无输出)'}
              </pre>
            </div>
          )}
        </div>
      );
    };

    return (
      <div className="mt-6 space-y-6 animate-fadeIn">
        <h3 className="section-title text-base text-[#9CA3AF] mb-3">代码实操案例 ({cases.length}个)</h3>
        {cases.map((c: any, i: number) => (
          <div key={i} className="card !p-0 overflow-hidden">
            {/* Header */}
            <div className="px-6 py-5 border-b border-[rgba(0,0,0,0.06)] flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="text-lg font-bold text-[#D1D5DB]">#{i + 1}</span>
                <div>
                  <h4 className="font-semibold text-[#111827]">{c.title}</h4>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className={`tag ${typeTags[c.case_type] || 'tag-gray'}`}>
                      {typeLabels[c.case_type] || c.case_type}
                    </span>
                    <span className="text-xs text-[#6B7280]">{c.difficulty}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <p className="text-sm text-[#6B7280] leading-relaxed">{c.description}</p>

              {c.learning_objectives?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {c.learning_objectives.map((obj: string, j: number) => (
                    <span key={j} className="tag tag-blue text-xs">🎯 {obj}</span>
                  ))}
                </div>
              )}

              {/* ── 基础代码 ── */}
              {c.basic_code && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2 h-2 rounded-full bg-[#34C759]" />
                    <span className="text-sm font-semibold text-[#111827]">基础代码（入门版）</span>
                    <span className="text-xs text-[#9CA3AF]">— 核心概念最简实现</span>
                  </div>
                  <CodeBlock id={`basic-${i}`} code={c.basic_code} filename="basic.py" />
                  {/* 静态预期输出（生成时提供的） */}
                  {c.basic_output && !runResults[`basic-${i}`] && (
                    <div className="mt-2">
                      <div className="flex items-center gap-1.5 px-4 py-2 bg-[#2C2C2E] rounded-t-2xl border-b border-[#38383A]">
                        <span className="text-xs text-[#8E8E93]">预期输出</span>
                      </div>
                      <div className="bg-[#1C1C1E] rounded-b-2xl">
                        <pre className="p-4 text-[#8E8E93] text-sm font-mono whitespace-pre overflow-x-auto leading-relaxed">{c.basic_output}</pre>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── 完整进阶代码 ── */}
              {c.code && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2 h-2 rounded-full bg-[#007AFF]" />
                    <span className="text-sm font-semibold text-[#111827]">完整代码（进阶版）</span>
                    <span className="text-xs text-[#9CA3AF]">— 含注释的完整实现</span>
                  </div>
                  <CodeBlock id={`main-${i}`} code={c.code} filename="main.py" />
                  {c.expected_output && !runResults[`main-${i}`] && (
                    <div className="mt-2">
                      <div className="flex items-center gap-1.5 px-4 py-2 bg-[#2C2C2E] rounded-t-2xl border-b border-[#38383A]">
                        <span className="text-xs text-[#8E8E93]">预期输出</span>
                      </div>
                      <div className="bg-[#1C1C1E] rounded-b-2xl">
                        <pre className="p-4 text-[#8E8E93] text-sm font-mono whitespace-pre overflow-x-auto leading-relaxed">{c.expected_output}</pre>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 代码解释 */}
              {c.code_explanation && (
                <details className="group">
                  <summary className="flex items-center gap-2 text-sm text-[#007AFF] cursor-pointer hover:text-[#0066D6] font-medium list-none transition-colors">
                    <svg className="w-4 h-4 transition-transform group-open:rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                    代码逐段解释
                  </summary>
                  <div className="mt-3 p-5 rounded-2xl bg-[#007AFF]/5 border border-[#007AFF]/10 text-sm text-[#374151] leading-relaxed whitespace-pre-wrap">{c.code_explanation}</div>
                </details>
              )}

              {/* 常见错误 */}
              {c.common_mistakes?.length > 0 && (
                <details className="group">
                  <summary className="flex items-center gap-2 text-sm text-[#FF9500] cursor-pointer hover:text-[#E68A00] font-medium list-none transition-colors">
                    <svg className="w-4 h-4 transition-transform group-open:rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                    ⚠️ 常见错误 ({c.common_mistakes.length}个)
                  </summary>
                  <ul className="mt-3 space-y-1.5">
                    {c.common_mistakes.map((m: string, j: number) => (
                      <li key={j} className="flex items-start gap-2 text-sm text-[#6B7280]">
                        <span className="text-[#FF9500] mt-0.5 flex-shrink-0 font-bold">✗</span>{m}
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              {/* 扩展练习 */}
              {c.extensions?.length > 0 && (
                <div className="rounded-2xl bg-[#AF52DE]/5 border border-[#AF52DE]/10 p-5">
                  <p className="text-xs font-semibold text-[#AF52DE] mb-3">🚀 扩展练习</p>
                  <ul className="space-y-1.5">
                    {c.extensions.map((ext: string, j: number) => (
                      <li key={j} className="text-sm text-[#6B7280] flex items-start gap-2">
                        <span className="text-[#AF52DE] font-medium flex-shrink-0">{j + 1}.</span>{ext}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // 渲染评估报告
  const renderAssessment = (data: any) => {
    if (!data) return null;
    const summary = data.report_summary || {};
    const dims = data.dimension_analysis || {};
    const plan = data.improvement_plan || {};
    const suggestions = data.study_suggestions || [];

    return (
      <div className="mt-6 space-y-6 animate-fadeIn">
        {/* 综合评分 */}
        <div className="card !p-8 text-center">
          <div className="text-6xl font-bold" style={{ color: summary.overall_score >= 85 ? '#34C759' : summary.overall_score >= 70 ? '#007AFF' : summary.overall_score >= 60 ? '#FF9500' : '#FF3B30' }}>
            {summary.overall_score}
          </div>
          <p className="text-lg font-semibold text-[#111827] mt-2">{summary.rank}</p>
          <p className="text-[#6B7280] text-sm">正确率 {summary.accuracy}%</p>
        </div>

        {/* 维度分析 */}
        <div className="card !p-8">
          <h3 className="section-title text-base text-[#9CA3AF] mb-6">六维能力分析</h3>
          <div className="space-y-5">
            {Object.entries(dims).map(([key, val]: [string, any]) => (
              <div key={key}>
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-[#111827]">{key}</span>
                  <span className="text-[#6B7280]">{val.score}分</span>
                </div>
                <div className="progress">
                  <div
                    className="progress-bar"
                    style={{
                      width: `${val.score}%`,
                      backgroundColor: val.score >= 85 ? '#34C759' : val.score >= 70 ? '#007AFF' : val.score >= 60 ? '#FF9500' : '#FF3B30'
                    }}
                  />
                </div>
                <p className="text-xs text-[#6B7280] mt-1.5 leading-relaxed">{val.comment}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 提升计划 */}
        <div className="card !p-8">
          <h3 className="section-title text-base text-[#9CA3AF] mb-6">提升计划</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#FF3B30]/5 p-5">
              <h4 className="font-semibold text-[#FF3B30] mb-3">短期（1-2周）</h4>
              <ul className="space-y-1.5 text-sm text-[#6B7280]">
                {(plan.short_term || []).map((item: string, i: number) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-[#FF3B30] mt-1 flex-shrink-0">•</span><span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-[#FF9500]/5 p-5">
              <h4 className="font-semibold text-[#FF9500] mb-3">中期（1-2月）</h4>
              <ul className="space-y-1.5 text-sm text-[#6B7280]">
                {(plan.medium_term || []).map((item: string, i: number) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-[#FF9500] mt-1 flex-shrink-0">•</span><span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-[#34C759]/5 p-5">
              <h4 className="font-semibold text-[#34C759] mb-3">长期（3-6月）</h4>
              <ul className="space-y-1.5 text-sm text-[#6B7280]">
                {(plan.long_term || []).map((item: string, i: number) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-[#34C759] mt-1 flex-shrink-0">•</span><span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* 学习建议 */}
        {suggestions.length > 0 && (
          <div className="card !p-8">
            <h3 className="section-title text-base text-[#9CA3AF] mb-6">学习建议</h3>
            <div className="space-y-3">
              {suggestions.map((s: any, i: number) => (
                <div key={i} className="flex items-start gap-3 p-4 rounded-2xl bg-[#F5F7FA]">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium text-white ${
                    s.priority === '高' ? 'bg-[#FF3B30]' : s.priority === '中' ? 'bg-[#FF9500]' : 'bg-[#34C759]'
                  }`}>
                    {s.priority}
                  </span>
                  <div>
                    <span className="font-medium text-sm text-[#111827]">{s.aspect}: </span>
                    <span className="text-[#6B7280] text-sm">{s.suggestion}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // 渲染"一键生成"结果
  const renderAllResources = (data: any) => {
    if (!data?.resources) return null;
    const resources = data.resources;
    return (
      <div className="mt-6 space-y-5 animate-fadeIn">
        {Object.entries(resources).map(([key, val]: [string, any]) => {
          if (val.error) {
            return (
              <div key={key} className="rounded-2xl bg-[#FF3B30]/8 border border-[#FF3B30]/15 p-4">
                <span className="text-[#FF3B30] text-sm font-medium">生成 {key} 失败: {val.error}</span>
              </div>
            );
          }
          switch (key) {
            case 'course_document':
              return (
                <details key={key} className="card !p-0 overflow-hidden" open>
                  <summary className="px-6 py-5 cursor-pointer font-bold text-lg text-[#111827] border-b border-[rgba(0,0,0,0.06)] flex items-center gap-2">📖 课程文档</summary>
                  <div className="px-6 pb-6">{renderMarkdown(val.content)}</div>
                </details>
              );
            case 'mindmap':
              return (
                <details key={key} className="card !p-0 overflow-hidden">
                  <summary className="px-6 py-5 cursor-pointer font-bold text-lg text-[#111827] border-b border-[rgba(0,0,0,0.06)] flex items-center gap-2">🧠 思维导图</summary>
                  <div className="px-6 pb-6">{renderMindmap(val)}</div>
                </details>
              );
            case 'questions':
              return (
                <details key={key} className="card !p-0 overflow-hidden">
                  <summary className="px-6 py-5 cursor-pointer font-bold text-lg text-[#111827] border-b border-[rgba(0,0,0,0.06)] flex items-center gap-2">📝 练习题 ({val.total_count || 0}道)</summary>
                  <div className="px-6 pb-6">{renderQuestions(val.questions || [])}</div>
                </details>
              );
            case 'extended_reading':
              return (
                <details key={key} className="card !p-0 overflow-hidden">
                  <summary className="px-6 py-5 cursor-pointer font-bold text-lg text-[#111827] border-b border-[rgba(0,0,0,0.06)] flex items-center gap-2">📚 拓展阅读 ({val.total_count || 0}篇)</summary>
                  <div className="px-6 pb-6">{renderReadings(val.readings || [])}</div>
                </details>
              );
            case 'code_cases':
              return (
                <details key={key} className="card !p-0 overflow-hidden">
                  <summary className="px-6 py-5 cursor-pointer font-bold text-lg text-[#111827] border-b border-[rgba(0,0,0,0.06)] flex items-center gap-2">💻 代码案例 ({val.total_count || 0}个)</summary>
                  <div className="px-6 pb-6">{renderCodeCases(val.cases || [])}</div>
                </details>
              );
            default:
              return null;
          }
        })}
      </div>
    );
  };

  return (
    <div className="bg-[#F5F7FA] px-4 py-8 md:px-6 md:py-10 lg:py-12">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* ─── 头部面板 ───────────────────────────────────────────────────── */}
        <section className="card !rounded-[28px] overflow-hidden">
          <div className="grid grid-cols-1 gap-8 p-8 md:p-10 xl:grid-cols-[1.1fr_0.9fr]">
            <div className="animate-fadeIn">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#007AFF]/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#007AFF]">
                <Sparkles className="h-3.5 w-3.5" />
                Resource Studio
              </div>
              <h2 className="text-3xl font-bold text-[#111827] md:text-4xl tracking-tight">学习资源中心</h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#6B7280] md:text-base">
                以主题为核心生成课程文档、思维导图、练习题、代码案例和评估报告，支持多 Agent 协作流。
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                ['当前模式', activeTabInfo.label],
                ['资源类型', `${tabs.length} 类`],
                ['题目数量', `${questionCount} 道`],
                ['运行状态', loading || agentStream.state.status === 'streaming' ? '生成中' : '就绪'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-white px-4 py-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] border border-[rgba(0,0,0,0.06)]">
                  <div className="text-[11px] font-medium text-[#9CA3AF] tracking-wide">{label}</div>
                  <div className="mt-1 truncate text-lg font-bold text-[#111827]">{value}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="divider my-0" />

          <div className="px-6 py-4 md:px-8">
            <div className="flex gap-1.5 overflow-x-auto scrollbar-hide">
              {tabs.map(tab => {
                const TabIcon = tab.icon;
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => { setActiveTab(tab.key); setResult(null); setError(''); }}
                    className={`flex min-w-fit cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
                      isActive
                        ? 'bg-[#007AFF] text-white shadow-[0_4px_12px_rgba(0,122,255,0.3)]'
                        : 'bg-transparent text-[#6B7280] hover:bg-[#F5F7FA] hover:text-[#111827]'
                    }`}
                    title={tab.desc}
                  >
                    <TabIcon className="h-4 w-4" />
                    <span className="whitespace-nowrap">{tab.label}</span>
                    {tab.key === 'agent' && (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-[#007AFF]/10 text-[#007AFF]'}`}>NEW</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ─── 参数设置面板 ────────────────────────────────────────────────── */}
        <section className="card !rounded-[28px] p-6 md:p-8 space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#111827]">
                <ActiveTabIcon className="h-4 w-4 text-[#007AFF]" />
                学习主题
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={
                  activeTab === 'assessment'
                    ? '输入评估的主题...'
                    : activeTab === 'agent'
                      ? '输入学习主题，多Agent将协同生成全套资源...'
                      : '例如：Python机器学习、数据结构与算法、深度学习...'
                }
                className="input"
              />
            </div>
            <div className="rounded-2xl bg-[#F5F7FA] border border-[rgba(0,0,0,0.06)] px-5 py-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#9CA3AF]">Output</div>
              <div className="mt-0.5 text-sm font-semibold text-[#111827]">{activeTabInfo.desc}</div>
            </div>
          </div>

          {/* 课程文档 & 一键生成参数 */}
          {(activeTab === 'course_document' || activeTab === 'all') && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div>
                <label className="block text-sm font-medium text-[#111827] mb-2">
                  知识水平: {knowledgeLevel}/10
                </label>
                <input type="range" min="1" max="10" value={knowledgeLevel}
                  onChange={(e) => setKnowledgeLevel(parseInt(e.target.value))}
                  className="w-full accent-[#007AFF]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#111827] mb-2">学习风格</label>
                <select value={learningStyle}
                  onChange={(e) => setLearningStyle(e.target.value)}
                  className="select">
                  <option value="视觉">视觉型</option>
                  <option value="听觉">听觉型</option>
                  <option value="动手">动手型</option>
                  <option value="阅读">阅读型</option>
                  <option value="综合">综合型</option>
                </select>
              </div>
            </div>
          )}

          {activeTab === 'mindmap' && (
            <div className="pt-2">
              <label className="block text-sm font-medium text-[#111827] mb-2">
                层级深度: {mindmapDepth}
              </label>
              <input type="range" min="2" max="5" value={mindmapDepth}
                onChange={(e) => setMindmapDepth(parseInt(e.target.value))}
                className="w-full accent-[#007AFF]" />
            </div>
          )}

          {(activeTab === 'questions' || activeTab === 'all') && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div>
                <label className="block text-sm font-medium text-[#111827] mb-2">
                  难度: {difficulty}/5 ({['入门', '初级', '中级', '高级', '专家'][difficulty - 1]})
                </label>
                <input type="range" min="1" max="5" value={difficulty}
                  onChange={(e) => setDifficulty(parseInt(e.target.value))}
                  className="w-full accent-[#007AFF]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#111827] mb-2">
                  题目数量: {questionCount}
                </label>
                <input type="range" min="5" max="30" value={questionCount}
                  onChange={(e) => setQuestionCount(parseInt(e.target.value))}
                  className="w-full accent-[#007AFF]" />
              </div>
            </div>
          )}
          {activeTab === 'questions' && (
            <div className="pt-1">
              <label className="block text-sm font-medium text-[#111827] mb-3">题型选择</label>
              <div className="flex flex-wrap gap-2">
                {questionTypes.map(qt => (
                  <button
                    key={qt.value}
                    onClick={() => toggleQType(qt.value)}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 ${
                      selectedQTypes.includes(qt.value)
                        ? 'bg-[#007AFF] text-white shadow-[0_2px_8px_rgba(0,122,255,0.25)]'
                        : 'bg-[#F5F7FA] text-[#6B7280] hover:bg-[#E5E7EB] hover:text-[#111827] border border-[rgba(0,0,0,0.06)]'
                    }`}
                  >
                    {qt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'extended_reading' && (
            <div className="pt-2">
              <label className="block text-sm font-medium text-[#111827] mb-2">
                推荐篇数: {readingCount}
              </label>
              <input type="range" min="3" max="15" value={readingCount}
                onChange={(e) => setReadingCount(parseInt(e.target.value))}
                className="w-full accent-[#007AFF]" />
            </div>
          )}

          {(activeTab === 'code_cases' || activeTab === 'all') && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
              <div>
                <label className="block text-sm font-medium text-[#111827] mb-2">编程语言</label>
                <select value={codeLang} onChange={(e) => setCodeLang(e.target.value)}
                  className="select">
                  {languages.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-[#111827] mb-2">
                  案例数量: {codeCount}
                </label>
                <input type="range" min="3" max="12" value={codeCount}
                  onChange={(e) => setCodeCount(parseInt(e.target.value))}
                  className="w-full accent-[#007AFF]" />
              </div>
            </div>
          )}
          {activeTab === 'code_cases' && (
            <div className="pt-1">
              <label className="block text-sm font-medium text-[#111827] mb-3">案例类型（至少选1种）</label>
              <div className="flex flex-wrap gap-2">
                {codeCaseTypes.map(ct => (
                  <button
                    key={ct.value}
                    onClick={() => toggleCType(ct.value)}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 ${
                      selectedCTypes.includes(ct.value)
                        ? 'bg-[#007AFF] text-white shadow-[0_2px_8px_rgba(0,122,255,0.25)]'
                        : 'bg-[#F5F7FA] text-[#6B7280] hover:bg-[#E5E7EB] hover:text-[#111827] border border-[rgba(0,0,0,0.06)]'
                    }`}
                  >
                    {ct.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'assessment' && (
            <div className="pt-2">
              <label className="block text-sm font-medium text-[#111827] mb-2">
                答题记录（JSON格式，可选）
              </label>
              <textarea
                value={assessmentAnswers}
                onChange={(e) => setAssessmentAnswers(e.target.value)}
                className="textarea font-mono text-sm resize-none"
                rows={5}
                placeholder='[{"question_text":"...","question_type":"choice","user_answer":"A","correct_answer":"B","is_correct":false}]'
              />
              <p className="text-xs text-[#9CA3AF] mt-1.5">留空则生成模拟评估报告</p>
            </div>
          )}

          {/* 生成按钮 */}
          {activeTab === 'agent' ? (
            <button
              onClick={() => {
                if (!topic.trim()) return;
                agentStream.startStream({ topic, resourceType: 'all' });
              }}
              disabled={agentStream.state.status === 'connecting' || agentStream.state.status === 'streaming' || !topic.trim()}
              className="btn-primary w-full py-3.5 text-base disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Bot className="h-5 w-5" />
              {agentStream.state.status === 'connecting' || agentStream.state.status === 'streaming'
                ? 'Agent 协作进行中...'
                : '开始 Agent 协作'}
            </button>
          ) : (
            <button
              onClick={generate}
              disabled={loading || !topic.trim()}
              className="btn-primary w-full py-3.5 text-base disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  AI生成中...
                </>
              ) : (
                <>
                  <Play className="h-5 w-5" />
                  {activeTab === 'all' ? '一键生成全部资源' : '开始生成'}
                </>
              )}
            </button>
          )}
        </section>

        {/* ─── 错误提示 ─────────────────────────────────────────────────────── */}
        {error && (
          <div className="rounded-2xl bg-[#FF3B30]/8 border border-[#FF3B30]/15 px-5 py-4 animate-fadeIn">
            <p className="text-[#FF3B30] text-sm font-medium">{error}</p>
          </div>
        )}

        {/* ─── Agent 协作面板 ───────────────────────────────────────────────── */}
        {activeTab === 'agent' && agentStream.state.status !== 'idle' && (
          <div className="space-y-6 animate-fadeIn">
            <AgentWorkPanel streamState={agentStream.state} />

            {/* Agent 各自的输出结果 */}
            {Object.keys(agentStream.state.agentOutputs).length > 0 && (
              <div className="space-y-4">
                <h3 className="section-title text-base text-[#9CA3AF]">Agent 输出</h3>
                {Object.entries(agentStream.state.agentOutputs).map(([agentName, output]) => (
                  <details key={agentName} className="card !p-0 overflow-hidden" open>
                    <summary className="px-6 py-5 cursor-pointer font-bold text-lg text-[#111827] border-b border-[rgba(0,0,0,0.06)] flex items-center gap-2">
                      {agentName === 'profile_agent' ? '👤 画像分析' :
                       agentName === 'doc_agent' ? '📖 文档生成' :
                       agentName === 'mindmap_agent' ? '🧠 思维导图' :
                       agentName === 'question_agent' ? '📝 题目生成' :
                       agentName === 'code_agent' ? '💻 代码案例' :
                       agentName === 'path_agent' ? '🗺️ 路径规划' :
                       agentName === 'tutor_agent' ? '🎓 智能辅导' :
                       agentName === 'orchestrator' ? '🎯 编排器' : agentName}
                    </summary>
                    <div className="px-6 py-5">
                      <div className="whitespace-pre-wrap font-sans text-[#111827] leading-relaxed text-sm">{output}</div>
                    </div>
                  </details>
                ))}
              </div>
            )}

            {/* 停止按钮 */}
            {(agentStream.state.status === 'streaming' || agentStream.state.status === 'connecting') && (
              <button
                onClick={agentStream.stopStream}
                className="apple-btn-danger"
              >
                停止协作
              </button>
            )}
          </div>
        )}

        {/* ─── 结果展示 ─────────────────────────────────────────────────────── */}
        {result && (
          <>
            {activeTab === 'course_document' && renderMarkdown(result.content || '')}
            {activeTab === 'mindmap' && renderMindmap(result)}
            {activeTab === 'questions' && renderQuestions(result.questions || [])}
            {activeTab === 'extended_reading' && renderReadings(result.readings || [])}
            {activeTab === 'code_cases' && renderCodeCases(result.cases || [])}
            {activeTab === 'assessment' && renderAssessment(result)}
            {activeTab === 'all' && renderAllResources(result)}

            {/* 评估报告出现时显示发送邮件面板 */}
            {(activeTab === 'assessment' || activeTab === 'all') && result && (
              <div className="card !p-6 mt-6 animate-fadeIn">
                <button
                  onClick={() => setShowEmailPanel(!showEmailPanel)}
                  className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#007AFF] transition-colors duration-200 hover:text-[#0066D6]"
                >
                  <Mail className="h-4 w-4" />
                  <span>{showEmailPanel ? '收起' : '发送报告到QQ邮箱'}</span>
                </button>
                {showEmailPanel && (
                  <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
                    <input
                      type="email"
                      value={emailAddress}
                      onChange={(e) => setEmailAddress(e.target.value)}
                      placeholder="your-email@qq.com"
                      className="input flex-1"
                    />
                    <button
                      onClick={sendReportEmail}
                      disabled={sendingEmail || !emailAddress.trim()}
                      className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {sendingEmail ? '发送中...' : '发送'}
                    </button>
                    {emailMsg && (
                      <span className={`text-sm font-medium ${emailMsg.includes('成功') ? 'text-[#34C759]' : 'text-[#FF3B30]'}`}>
                        {emailMsg}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ─── 空状态 ───────────────────────────────────────────────────────── */}
        {!result && !error && (activeTab !== 'agent' || agentStream.state.status === 'idle') && (
          <div className="card !rounded-[28px] p-10 text-center md:p-16 animate-fadeIn">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#007AFF]/10 text-[#007AFF]">
              <ActiveTabIcon className="h-8 w-8" />
            </div>
            <h3 className="mb-2 text-2xl font-bold text-[#111827] tracking-tight">
              {activeTabInfo.desc}
            </h3>
            <p className="text-[#6B7280] text-sm">输入学习主题并配置参数后开始生成。</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResourcesPage;
