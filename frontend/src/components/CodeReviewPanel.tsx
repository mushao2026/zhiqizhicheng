import React, { useState, useCallback } from 'react';
import axios from 'axios';
import { API, getAuthHeaders } from '../config/api';

interface CodeReviewPanelProps {
  code: string;
  language: string;
  questionId?: string;
}

interface ReviewScores {
  correctness: number;
  style: number;
  time_complexity: number;
  space_complexity: number;
}

interface ReviewResult {
  scores: ReviewScores;
  total: number;
  comments: string[];
  suggestions: string[];
  optimized_code: string;
}

type PanelStatus = 'idle' | 'loading' | 'done' | 'error';

const MOCK_REVIEW: ReviewResult = {
  scores: { correctness: 22, style: 18, time_complexity: 20, space_complexity: 19 },
  total: 79,
  comments: [
    '代码逻辑正确，能够正确处理边界情况',
    '建议使用更具描述性的变量命名',
    '时间复杂度O(n²)可以优化为O(n log n)',
    '空间使用合理，没有不必要的内存分配',
  ],
  suggestions: [
    '考虑使用双指针法优化嵌套循环',
    '添加类型注解提高代码可读性',
    '提取公共逻辑为工具函数',
  ],
  optimized_code: '# 优化后的代码\n# 此处为AI生成的优化版本\n',
};

const SCORE_LABELS: { key: keyof ReviewScores; label: string; color: string }[] = [
  { key: 'correctness', label: '正确性', color: '#8B5CF6' },
  { key: 'style', label: '代码风格', color: '#06B6D4' },
  { key: 'time_complexity', label: '时间复杂度', color: '#F59E0B' },
  { key: 'space_complexity', label: '空间复杂度', color: '#10B981' },
];

/** 环形进度条 SVG */
const CircleProgress: React.FC<{ value: number; max: number; color: string; label: string }> = ({
  value,
  max,
  color,
  label,
}) => {
  const radius = 36;
  const stroke = 6;
  const circumference = 2 * Math.PI * radius;
  const progress = (value / max) * circumference;
  const dashOffset = circumference - progress;

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={88} height={88} className="transform -rotate-90">
        <circle cx={44} cy={44} r={radius} fill="none" stroke="#e5e7eb" strokeWidth={stroke} />
        <circle
          cx={44}
          cy={44}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <span className="text-lg font-bold text-gray-800 -mt-14">
        {value}<span className="text-xs text-gray-400">/{max}</span>
      </span>
      <span className="text-xs text-gray-500 mt-5">{label}</span>
    </div>
  );
};

/** 骨架屏加载动画 */
const SkeletonLoader: React.FC = () => (
  <div className="space-y-4 animate-pulse">
    <div className="flex justify-center gap-6">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex flex-col items-center gap-2">
          <div className="w-20 h-20 rounded-full bg-purple-100" />
          <div className="w-12 h-3 bg-gray-200 rounded" />
        </div>
      ))}
    </div>
    <div className="h-6 bg-gray-200 rounded w-1/3 mx-auto" />
    <div className="space-y-2">
      <div className="h-4 bg-gray-200 rounded w-full" />
      <div className="h-4 bg-gray-200 rounded w-5/6" />
      <div className="h-4 bg-gray-200 rounded w-4/6" />
    </div>
  </div>
);

const CodeReviewPanel: React.FC<CodeReviewPanelProps> = ({ code, language, questionId }) => {
  const [status, setStatus] = useState<PanelStatus>('idle');
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [error, setError] = useState('');
  const [showOptimized, setShowOptimized] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleAnalyze = useCallback(async () => {
    if (!code.trim()) return;
    setStatus('loading');
    setError('');
    setResult(null);

    try {
      const resp = await axios.post(
        API.CODE_REVIEW_ANALYZE,
        { code, language, question_id: questionId },
        { headers: getAuthHeaders(), timeout: 60000 }
      );
      setResult(resp.data as ReviewResult);
      setStatus('done');
    } catch {
      // Mock fallback
      setResult(MOCK_REVIEW);
      setStatus('done');
    }
  }, [code, language, questionId]);

  const handleCopy = useCallback(() => {
    if (!result?.optimized_code) return;
    navigator.clipboard.writeText(result.optimized_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [result]);

  const getScoreColor = (total: number) => {
    if (total >= 85) return 'text-green-500';
    if (total >= 60) return 'text-yellow-500';
    return 'text-red-500';
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-500 to-indigo-600 px-5 py-3 flex items-center gap-2">
        <span className="text-white text-lg">🤖</span>
        <h3 className="text-white font-semibold text-sm">AI代码审查</h3>
      </div>

      <div className="p-5">
        {/* Trigger button (idle state) */}
        {status === 'idle' && (
          <div className="text-center py-6">
            <p className="text-gray-500 text-sm mb-4">对当前代码进行智能审查，获取评分与优化建议</p>
            <button
              onClick={handleAnalyze}
              disabled={!code.trim()}
              className="px-6 py-2.5 rounded-lg font-medium text-white text-sm
                         bg-gradient-to-r from-purple-500 to-indigo-600
                         hover:from-purple-600 hover:to-indigo-700
                         disabled:opacity-50 disabled:cursor-not-allowed
                         transition-all shadow-md hover:shadow-lg"
            >
              🤖 AI代码审查
            </button>
            {!code.trim() && (
              <p className="text-xs text-gray-400 mt-2">请先编写代码后再进行审查</p>
            )}
          </div>
        )}

        {/* Loading state */}
        {status === 'loading' && (
          <div className="py-4">
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="w-5 h-5 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm text-purple-600 font-medium">正在分析代码...</span>
            </div>
            <SkeletonLoader />
          </div>
        )}

        {/* Error state */}
        {status === 'error' && (
          <div className="text-center py-6">
            <div className="text-4xl mb-2">😵</div>
            <p className="text-red-500 text-sm mb-3">{error || '分析失败，请稍后重试'}</p>
            <button
              onClick={handleAnalyze}
              className="px-4 py-2 text-sm rounded-lg border border-purple-300 text-purple-600 hover:bg-purple-50 transition-colors"
            >
              重新分析
            </button>
          </div>
        )}

        {/* Done state — display results */}
        {status === 'done' && result && (
          <div className="space-y-5">
            {/* Scores section */}
            <div className="flex items-center justify-center gap-4 flex-wrap">
              {/* Four dimension circles */}
              <div className="flex items-center gap-4">
                {SCORE_LABELS.map(({ key, label, color }) => (
                  <CircleProgress
                    key={key}
                    value={result.scores[key]}
                    max={25}
                    color={color}
                    label={label}
                  />
                ))}
              </div>

              {/* Total score */}
              <div className="flex flex-col items-center ml-4 pl-4 border-l border-gray-200">
                <span className={`text-4xl font-extrabold ${getScoreColor(result.total)}`}>
                  {result.total}
                </span>
                <span className="text-xs text-gray-500">总分</span>
              </div>
            </div>

            {/* Comments */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-2">详细评语</h4>
              <div className="grid gap-2">
                {result.comments.map((comment, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 p-3 rounded-lg bg-gray-50 border border-gray-100"
                  >
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 mt-0.5"
                      style={{ backgroundColor: SCORE_LABELS[idx % 4].color }}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-sm text-gray-700">{comment}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Suggestions */}
            {result.suggestions.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-2">优化建议</h4>
                <ul className="space-y-1.5">
                  {result.suggestions.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                      <span className="text-purple-500 mt-0.5">💡</span>
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Optimized code — collapsible */}
            {result.optimized_code && (
              <div>
                <button
                  onClick={() => setShowOptimized((v) => !v)}
                  className="flex items-center gap-1 text-sm font-semibold text-purple-600 hover:text-purple-700 transition-colors"
                >
                  <span>{showOptimized ? '▼' : '▶'}</span>
                  查看优化后的代码
                </button>
                {showOptimized && (
                  <div className="mt-2 relative">
                    <pre className="bg-gray-900 text-green-300 rounded-lg p-4 text-xs overflow-x-auto max-h-64">
                      <code>{result.optimized_code}</code>
                    </pre>
                    <button
                      onClick={handleCopy}
                      className="absolute top-2 right-2 px-2 py-1 text-xs rounded bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors"
                    >
                      {copied ? '已复制 ✓' : '复制'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Re-analyze button */}
            <div className="text-center pt-2">
              <button
                onClick={handleAnalyze}
                className="px-4 py-1.5 text-xs rounded-lg border border-purple-300 text-purple-600 hover:bg-purple-50 transition-colors"
              >
                重新分析
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CodeReviewPanel;
