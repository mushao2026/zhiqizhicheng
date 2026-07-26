import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '../config/api';

/* ---------- Inline SVG Icon Components ---------- */

const ClockIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const CalendarClockIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
    <path d="M18 16a2 2 0 1 1-4 0 2 2 0 0 1 4 0z" />
    <path d="M18 22v-6" />
  </svg>
);

const TargetIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="6" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);

/* ---------- Interfaces ---------- */

interface WrongQuestion {
  record_id: string;
  question_id: string;
  path_id?: string;
  stage?: number;
  question_text: string;
  question_type: string;
  options?: { [key: string]: string };
  knowledge_points?: string[];
  difficulty?: number;
  user_answer: string;
  correct_answer: string;
  explanation: string;
  time_spent?: number;
  attempt_count?: number;
  created_at: string;
}

interface SummaryReport {
  type: string;
  topic: string;
  total_wrong_questions: number;
  generated_at: string;
  html_body: string;
  report_summary: {
    core_issue: string;
    accuracy_risk: string;
    top_weak_points: string[];
    top_mistake_patterns: string[];
  };
  knowledge_breakdown: Array<{
    knowledge_point: string;
    count: number;
    reason: string;
  }>;
  question_reviews: Array<{
    question_id: string;
    question_text: string;
    user_answer: string;
    correct_answer: string;
    mistake_reason: string;
    review_focus: string;
  }>;
  study_plan: {
    today: string[];
    this_week: string[];
    next_week: string[];
  };
  recommended_actions: string[];
}

interface EmailResult {
  success: boolean;
  mode: 'smtp' | 'preview';
  message: string;
  email_content?: {
    to: string;
    subject: string;
    html_body: string;
  };
}

const WrongQuestionsPage: React.FC = () => {
  const [wrongQuestions, setWrongQuestions] = useState<WrongQuestion[]>([]);
  const [selectedQuestion, setSelectedQuestion] = useState<WrongQuestion | null>(null);
  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([]);
  const [analysis, setAnalysis] = useState<any>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summary, setSummary] = useState<SummaryReport | null>(null);
  const [summaryError, setSummaryError] = useState('');
  const [reportTopic, setReportTopic] = useState('错题复盘');
  const [emailAddress, setEmailAddress] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailResult, setEmailResult] = useState<EmailResult | null>(null);

  // 艾宾浩斯复习状态
  const [dueReviews, setDueReviews] = useState<any[]>([]);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);
  const [currentReviewIndex, setCurrentReviewIndex] = useState(0);
  const [reviewAnswer, setReviewAnswer] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<number | null>(null);

  useEffect(() => {
    fetchWrongQuestions();
    fetchDueReviews();
  }, []);

  const fetchDueReviews = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(API.REVIEW_DUE, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDueReviews(response.data?.items || response.data || []);
    } catch (err) {
      // mock data
      setDueReviews([
        { knowledge_point: 'Python列表推导式', last_accuracy: 0.6, review_count: 2, interval_days: 3 },
        { knowledge_point: '递归算法基础', last_accuracy: 0.4, review_count: 1, interval_days: 7 },
        { knowledge_point: 'SQL JOIN语句', last_accuracy: 0.75, review_count: 4, interval_days: 14 },
        { knowledge_point: 'TCP三次握手', last_accuracy: 0.5, review_count: 3, interval_days: 5 },
      ]);
    }
  };

  const startReviewMode = () => {
    if (dueReviews.length === 0) return;
    setReviewMode(true);
    setCurrentReviewIndex(0);
    setReviewAnswer('');
    setReviewSubmitted(false);
    setReviewFeedback(null);
  };

  const submitReviewRating = async (rating: number) => {
    setReviewFeedback(rating);
    try {
      const token = localStorage.getItem('token');
      await axios.post(API.REVIEW_SUBMIT, {
        knowledge_point: dueReviews[currentReviewIndex]?.knowledge_point,
        quality: rating,
      }, { headers: { Authorization: `Bearer ${token}` } });
    } catch (err) {
      console.error('Review submit failed (mock):', err);
    }
  };

  const nextReviewItem = () => {
    if (currentReviewIndex < dueReviews.length - 1) {
      setCurrentReviewIndex(prev => prev + 1);
      setReviewAnswer('');
      setReviewSubmitted(false);
      setReviewFeedback(null);
    } else {
      setReviewMode(false);
      fetchDueReviews();
    }
  };

  const fetchWrongQuestions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(API.QUESTIONS_WRONG, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data: WrongQuestion[] = response.data || [];
      setWrongQuestions(data);
      setSelectedQuestion(data[0] || null);
      setSelectedRecordIds(data.map((item) => item.record_id));
    } catch (err) {
      console.error('Failed to fetch wrong questions:', err);
    }
  };

  const analyzeQuestion = async (questionId: string) => {
    setAnalysisLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        API.QUESTIONS_REVIEW(questionId),
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAnalysis(response.data);
    } catch (err) {
      console.error('Failed to analyze question:', err);
    } finally {
      setAnalysisLoading(false);
    }
  };

  const toggleRecordSelection = (recordId: string) => {
    setSelectedRecordIds((prev) =>
      prev.includes(recordId)
        ? prev.filter((item) => item !== recordId)
        : [...prev, recordId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedRecordIds.length === wrongQuestions.length) {
      setSelectedRecordIds([]);
      return;
    }
    setSelectedRecordIds(wrongQuestions.map((item) => item.record_id));
  };

  const generateSummary = async () => {
    if (selectedRecordIds.length === 0) {
      setSummaryError('请至少选择一道错题后再生成总结。');
      return;
    }

    setSummaryLoading(true);
    setSummaryError('');
    setEmailResult(null);

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        API.QUESTIONS_SUMMARY_REPORT,
        {
          topic: reportTopic.trim() || '错题复盘',
          record_ids: selectedRecordIds,
          limit: selectedRecordIds.length,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSummary(response.data);
    } catch (err: any) {
      setSummaryError(err.response?.data?.detail || err.message || '生成总结失败');
    } finally {
      setSummaryLoading(false);
    }
  };

  const downloadSummary = () => {
    if (!summary?.html_body) {
      return;
    }

    const blob = new Blob([summary.html_body], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    anchor.href = url;
    anchor.download = `错题学习总结-${today}.html`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const sendSummaryEmail = async () => {
    if (!emailAddress.trim() || selectedRecordIds.length === 0) {
      return;
    }

    setSendingEmail(true);
    setSummaryError('');

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        API.QUESTIONS_SEND_SUMMARY_EMAIL,
        {
          to_email: emailAddress.trim(),
          topic: reportTopic.trim() || '错题复盘',
          record_ids: selectedRecordIds,
          limit: selectedRecordIds.length,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSummary(response.data.report);
      setEmailResult(response.data.email);
    } catch (err: any) {
      setEmailResult({
        success: false,
        mode: 'preview',
        message: err.response?.data?.detail || err.message || '发送失败',
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const formatQuestionType = (type: string) => {
    return {
      choice: '选择题',
      fill: '填空题',
      essay: '简答题',
      true_false: '判断题',
      programming: '编程题',
    }[type] || type;
  };

  const formatGeneratedTime = (value?: string) => {
    if (!value) return '已生成总结';
    return `最近生成：${new Date(value).toLocaleString()}`;
  };

  const getAccuracyTone = (accuracy = 0) => {
    if (accuracy >= 0.7) return 'text-[#34C759] bg-[#34C759]/5 border-[#34C759]/20';
    if (accuracy >= 0.5) return 'text-[#FF9500] bg-[#FF9500]/5 border-[#FF9500]/20';
    return 'text-[#FF3B30] bg-[#FF3B30]/5 border-[#FF3B30]/20';
  };

  const renderPlanBlock = (
    title: string,
    items: string[],
    Icon: React.ElementType,
    toneClass: string
  ) => (
    <div className={`card p-5 ${toneClass}`}>
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/80 shadow-sm">
          <Icon className="h-5 w-5" />
        </span>
        <h4 className="font-semibold text-[#111827]">{title}</h4>
      </div>
      <ul className="space-y-3 text-sm text-[#6B7280]">
        {(items?.length ? items : ['暂无安排']).map((item, index) => (
          <li key={`${title}-${index}`} className="flex items-start gap-3">
            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
            <span className="leading-6">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  const allSelected = wrongQuestions.length > 0 && selectedRecordIds.length === wrongQuestions.length;

  return (
    <div className="bg-[#F5F7FA] min-h-screen p-3 md:p-4">
      <div className="max-w-7xl mx-auto space-y-5">

        {/* -------- Header Card -------- */}
        <div className="card p-6 md:p-8">
          <div className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-6">
            <div>
              <h2 className="text-3xl font-bold text-[#111827] tracking-tight">错题巩固</h2>
              <p className="text-[#6B7280] mt-2">保留单题 AI 分析，同时支持整份错题学习总结、下载和邮箱发送。</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 min-w-fit">
              <div className="card !shadow-sm px-4 py-3 !bg-[#FF3B30]/5">
                <div className="text-2xl font-bold text-[#FF3B30]">{wrongQuestions.length}</div>
                <div className="text-xs text-[#FF3B30]/70 mt-1">总错题</div>
              </div>
              <div className="card !shadow-sm px-4 py-3 !bg-[#007AFF]/5">
                <div className="text-2xl font-bold text-[#007AFF]">{selectedRecordIds.length}</div>
                <div className="text-xs text-[#007AFF]/70 mt-1">已选题目</div>
              </div>
              <div className="card !shadow-sm px-4 py-3 !bg-[#FF9500]/5">
                <div className="text-2xl font-bold text-[#FF9500]">{summary?.knowledge_breakdown?.length || 0}</div>
                <div className="text-xs text-[#FF9500]/70 mt-1">薄弱点</div>
              </div>
              <div className="card !shadow-sm px-4 py-3 !bg-[#34C759]/5">
                <div className="text-2xl font-bold text-[#34C759]">{summary?.question_reviews?.length || 0}</div>
                <div className="text-xs text-[#34C759]/70 mt-1">重点复盘</div>
              </div>
            </div>
          </div>

          {wrongQuestions.length > 0 && (
            <div className="mt-6 grid grid-cols-1 xl:grid-cols-[1.2fr_1fr_auto_auto] gap-3">
              <input
                type="text"
                value={reportTopic}
                onChange={(e) => setReportTopic(e.target.value)}
                placeholder="错题总结主题，例如：Python基础错题复盘"
                className="input"
              />
              <input
                type="email"
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                placeholder="演示或发送到 QQ 邮箱"
                className="input"
              />
              <button
                onClick={generateSummary}
                disabled={summaryLoading || selectedRecordIds.length === 0}
                className="btn-primary disabled:opacity-40"
              >
                {summaryLoading ? '生成中...' : '生成学习总结'}
              </button>
              <button
                onClick={sendSummaryEmail}
                disabled={sendingEmail || !emailAddress.trim() || selectedRecordIds.length === 0}
                className="btn-primary !bg-[#34C759] hover:!bg-[#2DB84E] disabled:opacity-40"
              >
                {sendingEmail ? '发送中...' : '发送到邮箱'}
              </button>
            </div>
          )}

          {summary && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                onClick={downloadSummary}
                className="btn-secondary"
              >
                下载学习文档
              </button>
              <div className="text-sm text-[#6B7280]">
                {formatGeneratedTime(summary.generated_at)}
              </div>
            </div>
          )}

          {summaryError && (
            <div className="mt-4 rounded-2xl border border-[#FF3B30]/20 bg-[#FF3B30]/5 px-4 py-3 text-sm text-[#FF3B30]">
              {summaryError}
            </div>
          )}

          {emailResult && (
            <div className={`mt-4 rounded-2xl px-4 py-3 text-sm border ${
              emailResult.success ? 'bg-[#34C759]/5 border-[#34C759]/20 text-[#34C759]' : 'bg-[#FF3B30]/5 border-[#FF3B30]/20 text-[#FF3B30]'
            }`}>
              {emailResult.success && emailResult.mode === 'preview'
                ? `演示模式：${emailResult.message}`
                : emailResult.message}
            </div>
          )}
        </div>

        {/* -------- Ebbinghaus Review Section -------- */}
        {dueReviews.length > 0 && !reviewMode && (
          <div className="glass p-6 rounded-[24px]">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-[#111827] flex items-center gap-2">
                  <span className="text-2xl">📅</span>
                  今日待复习: {dueReviews.length} 个知识点
                </h3>
                <p className="text-[#6B7280] text-sm mt-1">
                  基于艾宾浩斯遗忘曲线，系统已为你安排今日复习内容
                </p>
              </div>
              <button
                onClick={startReviewMode}
                className="btn-primary whitespace-nowrap"
              >
                开始复习
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {dueReviews.map((item: any, idx: number) => (
                <div key={idx} className="card !shadow-sm p-4">
                  <p className="text-sm font-semibold text-[#111827] truncate">{item.knowledge_point}</p>
                  <div className="mt-2 flex items-center justify-between text-xs text-[#6B7280]">
                    <span>上次正确率</span>
                    <span className={`font-bold ${
                      (item.last_accuracy || 0) >= 0.7 ? 'text-[#34C759]' :
                      (item.last_accuracy || 0) >= 0.5 ? 'text-[#FF9500]' : 'text-[#FF3B30]'
                    }`}>
                      {Math.round((item.last_accuracy || 0) * 100)}%
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-[#6B7280]">
                    <span>间隔天数</span>
                    <span className="font-medium text-[#007AFF]">{item.interval_days || '-'}天</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-[#6B7280]">
                    <span>复习次数</span>
                    <span className="font-medium text-[#111827]">{item.review_count || 0}次</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* -------- Review Mode -------- */}
        {reviewMode && dueReviews.length > 0 && (
          <div className="card p-6 md:p-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-[#111827] flex items-center gap-2">
                <span className="text-2xl">🧠</span>
                艾宾浩斯复习模式
              </h3>
              <div className="flex items-center gap-3">
                <span className="text-sm text-[#6B7280]">
                  {currentReviewIndex + 1} / {dueReviews.length}
                </span>
                <button
                  onClick={() => setReviewMode(false)}
                  className="text-sm text-[#6B7280] hover:text-[#111827] transition-colors"
                >
                  退出复习
                </button>
              </div>
            </div>

            <div className="progress mb-6">
              <div
                className="progress-bar !bg-[#007AFF]"
                style={{ width: `${((currentReviewIndex + 1) / dueReviews.length) * 100}%` }}
              />
            </div>

            <div className="text-center mb-6">
              <p className="text-sm text-[#6B7280] mb-2">请回忆以下知识点的内容：</p>
              <h4 className="text-2xl font-bold text-[#111827]">
                {dueReviews[currentReviewIndex]?.knowledge_point}
              </h4>
              <p className="text-sm text-[#6B7280] mt-2">
                上次正确率: {Math.round((dueReviews[currentReviewIndex]?.last_accuracy || 0) * 100)}%
                &nbsp;·&nbsp;
                已复习 {dueReviews[currentReviewIndex]?.review_count || 0} 次
              </p>
            </div>

            {!reviewSubmitted ? (
              <div className="space-y-4">
                <textarea
                  value={reviewAnswer}
                  onChange={(e) => setReviewAnswer(e.target.value)}
                  placeholder="请写出你对该知识点的理解..."
                  className="textarea"
                  rows={4}
                />
                <button
                  onClick={() => setReviewSubmitted(true)}
                  disabled={!reviewAnswer.trim()}
                  className="btn-primary w-full disabled:opacity-40"
                >
                  提交回忆
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#007AFF]/20 bg-[#007AFF]/5 p-5">
                  <p className="text-sm text-[#007AFF] font-medium mb-3">你的回答：</p>
                  <p className="text-[#111827]">{reviewAnswer}</p>
                </div>

                {reviewFeedback === null ? (
                  <div>
                    <p className="text-sm text-[#6B7280] mb-3 text-center">SM-2 难度评级：你觉得这个知识点掌握得如何？</p>
                    <div className="flex gap-2 justify-center">
                      {[
                        { val: 1, label: '完全忘了', color: 'bg-[#FF3B30]' },
                        { val: 2, label: '模糊', color: 'bg-[#FF9500]' },
                        { val: 3, label: '有印象', color: 'bg-[#FFCC00]' },
                        { val: 4, label: '基本记住', color: 'bg-[#34C759]' },
                        { val: 5, label: '完全掌握', color: 'bg-[#30D158]' },
                      ].map(({ val, label, color }) => (
                        <button
                          key={val}
                          onClick={() => submitReviewRating(val)}
                          className={`flex-1 py-3 ${color} text-white rounded-2xl text-sm font-medium hover:opacity-90 transition-all shadow-sm`}
                        >
                          {val}. {label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center space-y-3">
                    <div className="rounded-2xl border border-[#34C759]/20 bg-[#34C759]/5 p-4">
                      <p className="text-[#34C759] font-medium">
                        已记录评级 {reviewFeedback}/5
                      </p>
                      <p className="text-sm text-[#34C759] mt-1">
                        {reviewFeedback <= 2
                          ? '系统将在较短间隔后再次安排复习'
                          : reviewFeedback <= 4
                          ? '复习间隔将适度延长'
                          : '掌握良好！间隔将大幅延长'}
                      </p>
                    </div>
                    <button
                      onClick={nextReviewItem}
                      className="btn-primary w-full"
                    >
                      {currentReviewIndex < dueReviews.length - 1 ? '下一个知识点' : '完成复习'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* -------- Empty State / Main Content -------- */}
        {wrongQuestions.length === 0 ? (
          <div className="card p-12 text-center">
            <div className="text-6xl mb-4">🎉</div>
            <h3 className="text-xl font-semibold text-[#111827] mb-2">太棒了</h3>
            <p className="text-[#6B7280]">您还没有错题记录。</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-6">
            {/* -------- Sidebar: Wrong Question List -------- */}
            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-[#111827]">错题列表</h3>
                <button
                  onClick={toggleSelectAll}
                  className="text-sm text-[#007AFF] hover:text-[#007AFF]/80 font-medium transition-colors"
                >
                  {allSelected ? '清空选择' : '全选'}
                </button>
              </div>

              <div className="space-y-3 max-h-[760px] overflow-y-auto pr-1">
                {wrongQuestions.map((question) => {
                  const isSelected = selectedRecordIds.includes(question.record_id);
                  const isActive = selectedQuestion?.record_id === question.record_id;
                  return (
                    <div
                      key={question.record_id}
                      onClick={() => {
                        setSelectedQuestion(question);
                        setAnalysis(null);
                      }}
                      className={`card !shadow-sm p-4 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 ${
                        isActive ? 'ring-2 ring-[#007AFF]/30' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRecordSelection(question.record_id)}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-1 h-4 w-4 rounded border-gray-300 text-[#007AFF] focus:ring-[#007AFF]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-[#111827] leading-6 line-clamp-3">{question.question_text}</p>
                          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                            <span className="tag tag-gray">
                              {formatQuestionType(question.question_type)}
                            </span>
                            {question.knowledge_points?.slice(0, 2).map((point) => (
                              <span key={point} className="tag tag-orange">
                                {point}
                              </span>
                            ))}
                          </div>
                          <div className="mt-3 text-xs text-[#6B7280] flex items-center justify-between">
                            <span>{new Date(question.created_at).toLocaleDateString()}</span>
                            <span>难度 {question.difficulty || '-'}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* -------- Main Content -------- */}
            <div className="space-y-6">
              {selectedQuestion ? (
                <div className="card p-6 md:p-8">
                  <div className="flex flex-wrap items-center gap-2 mb-5">
                    <span className="tag tag-blue text-sm font-medium">
                      {formatQuestionType(selectedQuestion.question_type)}
                    </span>
                    <span className="tag tag-red text-sm font-medium">
                      我的答案：{selectedQuestion.user_answer}
                    </span>
                    <span className="tag tag-green text-sm font-medium">
                      正确答案：{selectedQuestion.correct_answer}
                    </span>
                  </div>

                  <h3 className="text-2xl font-semibold text-[#111827] leading-9">{selectedQuestion.question_text}</h3>

                  {selectedQuestion.options && (
                    <div className="mt-6 space-y-3">
                      {Object.entries(selectedQuestion.options).map(([key, value]) => {
                        const isCorrect = key === selectedQuestion.correct_answer;
                        const isUserAnswer = key === selectedQuestion.user_answer;
                        return (
                          <div
                            key={key}
                            className={`rounded-2xl border px-4 py-3 transition-all ${
                              isCorrect
                                ? 'border-[#34C759] bg-[#34C759]/5'
                                : isUserAnswer
                                ? 'border-[#FF3B30] bg-[#FF3B30]/5'
                                : 'border-gray-200 bg-white'
                            }`}
                          >
                            <span className="font-medium text-[#111827]">{key}.</span>{' '}
                            <span className="text-[#111827]">{value}</span>
                            {isCorrect && <span className="ml-2 text-[#34C759] font-medium">✓ 正确答案</span>}
                            {isUserAnswer && <span className="ml-2 text-[#FF3B30] font-medium">✗ 你的答案</span>}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {!selectedQuestion.options && (
                    <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-2xl border border-[#FF3B30]/20 bg-[#FF3B30]/5 p-4">
                        <div className="text-sm text-[#FF3B30] mb-2 font-medium">你的答案</div>
                        <div className="text-[#111827]">{selectedQuestion.user_answer}</div>
                      </div>
                      <div className="rounded-2xl border border-[#34C759]/20 bg-[#34C759]/5 p-4">
                        <div className="text-sm text-[#34C759] mb-2 font-medium">正确答案</div>
                        <div className="text-[#111827]">{selectedQuestion.correct_answer}</div>
                      </div>
                    </div>
                  )}

                  {selectedQuestion.explanation && (
                    <div className="mt-6 rounded-2xl border border-[#007AFF]/20 bg-[#007AFF]/5 p-5">
                      <h4 className="font-semibold text-[#007AFF] mb-2">题目解析</h4>
                      <p className="text-[#111827] leading-7">{selectedQuestion.explanation}</p>
                    </div>
                  )}

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => analyzeQuestion(selectedQuestion.question_id)}
                      disabled={analysisLoading}
                      className="btn-primary disabled:opacity-40"
                    >
                      {analysisLoading ? 'AI分析中...' : 'AI深度分析'}
                    </button>
                    <div className="text-sm text-[#6B7280]">
                      勾选左侧题目后，可直接生成整份错题学习总结。
                    </div>
                  </div>

                  {analysis && (
                    <div className="mt-6 rounded-2xl border border-[#007AFF]/20 bg-[#007AFF]/5 p-6">
                      <h4 className="font-semibold text-[#111827] mb-3 flex items-center gap-2">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#007AFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 2a10 10 0 1 0 10 10h-10V2z" />
                          <path d="M12 12 20 12" />
                          <path d="M12 16 16 16" />
                          <path d="M12 8 16 8" />
                        </svg>
                        AI分析报告
                      </h4>
                      <div className="text-[#111827] whitespace-pre-wrap leading-7">{analysis.analysis}</div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="card p-12 text-center">
                  <div className="text-6xl mb-4">👈</div>
                  <h3 className="text-xl font-semibold text-[#111827] mb-2">选择一道错题</h3>
                  <p className="text-[#6B7280]">从左侧列表中选择要复习的错题。</p>
                </div>
              )}

              {/* -------- Summary Report -------- */}
              {summary && (
                <div className="space-y-6">

                  {/* Summary Header */}
                  <div className="card p-6 md:p-8">
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                      <div>
                        <h3 className="text-2xl font-semibold text-[#111827]">错题学习总结</h3>
                        <p className="text-[#6B7280] mt-2">
                          {summary.report_summary?.core_issue}
                        </p>
                      </div>
                      <div className={`tag text-sm font-semibold ${
                        summary.report_summary?.accuracy_risk === '高'
                          ? 'tag-red'
                          : summary.report_summary?.accuracy_risk === '中'
                          ? 'tag-orange'
                          : 'tag-green'
                      }`}>
                        风险等级：{summary.report_summary?.accuracy_risk || '中'}
                      </div>
                    </div>

                    <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="rounded-2xl bg-[#F5F7FA] p-5">
                        <h4 className="font-semibold text-[#111827] mb-3">高频薄弱点</h4>
                        <ul className="space-y-2 text-sm text-[#6B7280]">
                          {(summary.report_summary?.top_weak_points || []).map((item, index) => (
                            <li key={`weak-${index}`} className="flex items-start gap-2">
                              <span className="mt-1 text-[#FF9500]">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-2xl bg-[#F5F7FA] p-5">
                        <h4 className="font-semibold text-[#111827] mb-3">共性错误模式</h4>
                        <ul className="space-y-2 text-sm text-[#6B7280]">
                          {(summary.report_summary?.top_mistake_patterns || []).map((item, index) => (
                            <li key={`pattern-${index}`} className="flex items-start gap-2">
                              <span className="mt-1 text-[#FF3B30]">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Knowledge Breakdown */}
                  <div className="card p-6 md:p-8">
                    <h3 className="text-xl font-semibold text-[#111827] mb-5">知识点拆解</h3>
                    <div className="space-y-4">
                      {(summary.knowledge_breakdown || []).map((item, index) => (
                        <div key={`${item.knowledge_point}-${index}`} className="card !shadow-sm p-5">
                          <div className="flex items-center justify-between gap-4">
                            <div className="font-semibold text-[#111827]">{item.knowledge_point}</div>
                            <div className="tag tag-blue text-sm font-medium">
                              {item.count} 次
                            </div>
                          </div>
                          <p className="text-sm text-[#6B7280] mt-3 leading-6">{item.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Question Reviews */}
                  <div className="card p-6 md:p-8">
                    <h3 className="text-xl font-semibold text-[#111827] mb-5">重点错题复盘</h3>
                    <div className="space-y-4">
                      {(summary.question_reviews || []).map((item, index) => (
                        <div key={`${item.question_id}-${index}`} className="rounded-2xl border border-gray-200 bg-[#F5F7FA] p-5">
                          <div className="font-semibold text-[#111827] leading-7">{item.question_text}</div>
                          <div className="mt-3 text-sm text-[#6B7280]"><strong className="text-[#111827]">你的答案：</strong>{item.user_answer}</div>
                          <div className="mt-2 text-sm text-[#34C759]"><strong className="text-[#111827]">正确答案：</strong>{item.correct_answer}</div>
                          <div className="mt-3 text-sm text-[#FF9500]"><strong className="text-[#111827]">错因分析：</strong>{item.mistake_reason}</div>
                          <div className="mt-2 text-sm text-[#007AFF]"><strong className="text-[#111827]">复习重点：</strong>{item.review_focus}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Study Plan */}
                  <div className="card p-6 md:p-8">
                    <h3 className="text-xl font-semibold text-[#111827] mb-5">复习计划</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      {renderPlanBlock('今天', summary.study_plan?.today || [], ClockIcon, '!bg-[#007AFF]/[0.04] border-[#007AFF]/20 text-[#007AFF]')}
                      {renderPlanBlock('本周', summary.study_plan?.this_week || [], CalendarClockIcon, '!bg-[#FF9500]/[0.04] border-[#FF9500]/20 text-[#FF9500]')}
                      {renderPlanBlock('下周', summary.study_plan?.next_week || [], TargetIcon, '!bg-[#34C759]/[0.04] border-[#34C759]/20 text-[#34C759]')}
                    </div>
                  </div>

                  {/* Recommended Actions */}
                  <div className="card p-6 md:p-8">
                    <h3 className="text-xl font-semibold text-[#111827] mb-5">下一步行动</h3>
                    <ol className="space-y-3 text-sm text-[#6B7280]">
                      {(summary.recommended_actions || []).map((item, index) => (
                        <li key={`action-${index}`} className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#007AFF] text-white text-xs font-semibold">
                            {index + 1}
                          </span>
                          <span className="leading-6 text-[#111827]">{item}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}

              {/* -------- Email Preview -------- */}
              {emailResult?.mode === 'preview' && emailResult.email_content?.html_body && (
                <div className="card p-6 md:p-8">
                  <div className="flex items-center justify-between gap-4 mb-5">
                    <div>
                      <h3 className="text-xl font-semibold text-[#111827]">邮件预览</h3>
                      <p className="text-sm text-[#6B7280] mt-1">
                        演示模式下未真实发送邮件，这里展示将要发送到邮箱的内容。
                      </p>
                    </div>
                    <div className="text-sm text-[#6B7280]">
                      收件人：{emailResult.email_content.to}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-gray-200 overflow-hidden">
                    <div
                      className="max-h-[720px] overflow-auto bg-white"
                      dangerouslySetInnerHTML={{ __html: emailResult.email_content.html_body }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WrongQuestionsPage;
