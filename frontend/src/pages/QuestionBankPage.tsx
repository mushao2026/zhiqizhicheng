import React, { useState } from 'react';
import axios from 'axios';
import { API } from '../config/api';

interface Question {
  id: string;
  question_text: string;
  question_type: string;
  options?: { [key: string]: string };
  explanation?: string;
}

const QuestionBankPage: React.FC = () => {
  const [pathId, setPathId] = useState('');
  const [stage, setStage] = useState(1);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [showResult, setShowResult] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const generateQuestions = async () => {
    if (!pathId) {
      alert('请先输入学习路线ID');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        API.QUESTIONS_GENERATE,
        { path_id: pathId, stage, count: 5 },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setQuestions(response.data);
      setCurrentIndex(0);
      setShowResult(false);
    } catch (err) {
      console.error('Failed to generate questions:', err);
      alert('生成题目失败，请检查路线ID是否正确');
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!userAnswer.trim()) {
      alert('请输入答案');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        API.QUESTIONS_SUBMIT,
        {
          question_id: questions[currentIndex].id,
          user_answer: userAnswer,
          time_spent: 60,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setResult(response.data);
      setShowResult(true);
    } catch (err) {
      console.error('Failed to submit answer:', err);
    }
  };

  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setUserAnswer('');
      setShowResult(false);
      setResult(null);
    }
  };

  const currentQuestion = questions[currentIndex];

  return (
    <div className="bg-[#F5F7FA] min-h-screen p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-3xl font-bold text-[#111827] mb-6">练习题库</h2>

        {questions.length === 0 ? (
          <div className="card p-8">
            <h3 className="text-xl font-semibold text-[#111827] mb-6">生成练习题</h3>
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-[#6B7280] mb-2">
                  学习路线ID
                </label>
                <input
                  type="text"
                  value={pathId}
                  onChange={(e) => setPathId(e.target.value)}
                  className="input w-full"
                  placeholder="从学习路线页面复制路线ID"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#6B7280] mb-2">
                  阶段 ({stage})
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={stage}
                  onChange={(e) => setStage(parseInt(e.target.value))}
                  className="w-full accent-[#007AFF]"
                />
              </div>

              <button
                onClick={generateQuestions}
                disabled={loading}
                className="btn-primary w-full"
              >
                {loading ? '生成中...' : '生成5道题目'}
              </button>
            </div>
          </div>
        ) : (
          <div className="card p-8">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-[#111827]">
                题目 {currentIndex + 1} / {questions.length}
              </h3>
              <button
                onClick={() => {
                  setQuestions([]);
                  setPathId('');
                }}
                className="btn-tertiary text-sm"
              >
                <svg className="w-4 h-4 mr-1 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                重新生成
              </button>
            </div>

            <div className="mb-6">
              <div className="progress mb-4">
                <div
                  className="progress-bar bg-[#007AFF]"
                  style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                ></div>
              </div>
            </div>

            <div className="mb-6">
              <p className="text-lg text-[#111827] mb-4">{currentQuestion.question_text}</p>

              {currentQuestion.options && (
                <div className="space-y-3 mb-4">
                  {Object.entries(currentQuestion.options).map(([key, value]) => (
                    <button
                      key={key}
                      onClick={() => setUserAnswer(key)}
                      disabled={showResult}
                      className={`w-full text-left px-5 py-3.5 rounded-2xl border transition-all duration-200 ${
                        userAnswer === key
                          ? 'border-[#007AFF] bg-[#007AFF]/5 ring-1 ring-[#007AFF]/20'
                          : 'border-black/[0.06] hover:bg-[#F5F7FA] bg-white'
                      } ${showResult ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                      <span className="font-medium text-[#111827]">{key}.</span>{' '}
                      <span className="text-[#6B7280]">{value}</span>
                    </button>
                  ))}
                </div>
              )}

              {currentQuestion.question_type !== 'choice' && (
                <textarea
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  disabled={showResult}
                  className="textarea w-full"
                  rows={4}
                  placeholder="请输入您的答案"
                />
              )}
            </div>

            {showResult && result && (
              <div
                className={`mb-6 p-5 rounded-2xl border ${
                  result.is_correct ? 'bg-[#F0FFF4] border-[#34C759]/20' : 'bg-[#FFF5F5] border-[#FF3B30]/20'
                }`}
              >
                <p className={`font-semibold mb-2 flex items-center gap-1.5 ${
                  result.is_correct ? 'text-[#34C759]' : 'text-[#FF3B30]'
                }`}>
                  {result.is_correct ? (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  )}
                  {result.is_correct ? '回答正确！' : '回答错误'}
                </p>
                {!result.is_correct && (
                  <p className="text-sm text-[#6B7280] mb-1">
                    正确答案：{result.correct_answer}
                  </p>
                )}
                {result.explanation && (
                  <p className="text-sm text-[#6B7280]">解析：{result.explanation}</p>
                )}
              </div>
            )}

            <div className="flex space-x-4">
              {!showResult ? (
                <button
                  onClick={submitAnswer}
                  className="btn-primary flex-1"
                >
                  提交答案
                </button>
              ) : (
                <button
                  onClick={nextQuestion}
                  disabled={currentIndex === questions.length - 1}
                  className="btn-primary flex-1"
                >
                  {currentIndex === questions.length - 1 ? '已完成所有题目' : '下一题'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuestionBankPage;
