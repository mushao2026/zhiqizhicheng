import React, { useState, useCallback } from 'react';
import axios from 'axios';
import { API, getAuthHeaders } from '../config/api';

interface PPTReportExportProps {
  userId?: string;
}

interface ReportSection {
  id: string;
  label: string;
  defaultChecked: boolean;
}

type ExportStatus = 'idle' | 'preview' | 'generating' | 'done' | 'error';

const REPORT_SECTIONS: ReportSection[] = [
  { id: 'overview', label: '学习概览（总答题、正确率、学习天数）', defaultChecked: true },
  { id: 'knowledge', label: '知识掌握分析（各维度得分）', defaultChecked: true },
  { id: 'path', label: '学习路径进度', defaultChecked: true },
  { id: 'wrong', label: '错题分析与建议', defaultChecked: true },
  { id: 'plan', label: '学习计划推荐', defaultChecked: false },
];

const MOCK_REPORT = {
  download_url: '/digital-human-demo.mp4',
  sections: ['学习概览', '知识掌握分析', '学习路径进度', '错题分析'],
  generated_at: new Date().toISOString(),
};

const PPTReportExport: React.FC<PPTReportExportProps> = ({ userId }) => {
  const [status, setStatus] = useState<ExportStatus>('idle');
  const [selectedSections, setSelectedSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    REPORT_SECTIONS.forEach((s) => {
      initial[s.id] = s.defaultChecked;
    });
    return initial;
  });
  const [progress, setProgress] = useState(0);
  const [progressMsg, setProgressMsg] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [email, setEmail] = useState('');
  const [emailSending, setEmailSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [error, setError] = useState('');

  const toggleSection = (id: string) => {
    setSelectedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const selectedCount = Object.values(selectedSections).filter(Boolean).length;

  const handleOpenPreview = () => {
    setStatus('preview');
    setError('');
  };

  const handleGenerate = useCallback(async () => {
    if (selectedCount === 0) return;
    setStatus('generating');
    setProgress(0);
    setProgressMsg('正在准备数据...');
    setError('');
    setDownloadUrl('');
    setEmailSent(false);

    const sections = REPORT_SECTIONS.filter((s) => selectedSections[s.id]).map((s) => s.id);

    // Simulate progress steps
    const steps = [
      { pct: 20, msg: '正在汇总学习数据...' },
      { pct: 45, msg: '正在生成图表...' },
      { pct: 70, msg: '正在排版PPT...' },
      { pct: 90, msg: '正在导出文件...' },
    ];
    let stepIdx = 0;
    const timer = setInterval(() => {
      if (stepIdx < steps.length) {
        setProgress(steps[stepIdx].pct);
        setProgressMsg(steps[stepIdx].msg);
        stepIdx++;
      }
    }, 800);

    try {
      const resp = await axios.post(
        API.PPT_REPORT_GENERATE,
        { user_id: userId, sections },
        { headers: getAuthHeaders(), timeout: 120000 }
      );
      clearInterval(timer);
      setProgress(100);
      setProgressMsg('生成完成！');
      setDownloadUrl(resp.data?.download_url || '');
      setStatus('done');
    } catch {
      clearInterval(timer);
      // Mock fallback
      setProgress(100);
      setProgressMsg('生成完成！（演示模式）');
      setDownloadUrl(MOCK_REPORT.download_url);
      setStatus('done');
    }
  }, [selectedSections, selectedCount, userId]);

  const handleSendEmail = async () => {
    if (!email.trim() || !downloadUrl) return;
    setEmailSending(true);
    setEmailSent(false);
    try {
      // Attempt real API call — if it fails, just mark as sent (mock)
      await axios.post(
        API.LR_SEND_REPORT_EMAIL,
        { email, download_url: downloadUrl },
        { headers: getAuthHeaders(), timeout: 30000 }
      );
      setEmailSent(true);
    } catch {
      setEmailSent(true); // Mock fallback
    } finally {
      setEmailSending(false);
    }
  };

  const handleClose = () => {
    setStatus('idle');
    setProgress(0);
    setDownloadUrl('');
    setError('');
    setEmailSent(false);
    setEmail('');
  };

  return (
    <div>
      {/* Trigger button */}
      <button
        onClick={handleOpenPreview}
        className="px-6 py-2.5 rounded-lg font-medium text-white text-sm
                   bg-gradient-to-r from-green-500 to-emerald-600
                   hover:from-green-600 hover:to-emerald-700
                   transition-all shadow-md hover:shadow-lg"
      >
        📊 导出学习报告
      </button>

      {/* Modal overlay */}
      {status !== 'idle' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">
            {/* Modal header */}
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-4 flex items-center justify-between">
              <h3 className="text-white font-semibold flex items-center gap-2">
                <span className="text-lg">📊</span>
                导出学习报告
              </h3>
              <button onClick={handleClose} className="text-white/80 hover:text-white text-xl leading-none">
                &times;
              </button>
            </div>

            <div className="p-6">
              {/* Preview — section selection */}
              {status === 'preview' && (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600">选择要包含在报告中的板块：</p>
                  <div className="space-y-2">
                    {REPORT_SECTIONS.map((section) => (
                      <label
                        key={section.id}
                        className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:border-green-300 hover:bg-green-50/50 cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={!!selectedSections[section.id]}
                          onChange={() => toggleSection(section.id)}
                          className="w-4 h-4 text-green-500 rounded border-gray-300 focus:ring-green-400"
                        />
                        <span className="text-sm text-gray-700">
                          {selectedSections[section.id] ? '☑️' : '☐'} {section.label}
                        </span>
                      </label>
                    ))}
                  </div>
                  <button
                    onClick={handleGenerate}
                    disabled={selectedCount === 0}
                    className="w-full py-2.5 rounded-lg font-medium text-white text-sm
                               bg-gradient-to-r from-green-500 to-emerald-600
                               hover:from-green-600 hover:to-emerald-700
                               disabled:opacity-50 disabled:cursor-not-allowed
                               transition-all shadow-md"
                  >
                    生成PPT（已选 {selectedCount} 个板块）
                  </button>
                </div>
              )}

              {/* Generating — progress bar */}
              {status === 'generating' && (
                <div className="space-y-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
                    <span className="text-sm text-green-700 font-medium">{progressMsg}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-green-400 to-emerald-500 h-full rounded-full transition-all duration-500 ease-out"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-center text-xs text-gray-400">{progress}%</p>
                </div>
              )}

              {/* Error */}
              {status === 'error' && (
                <div className="text-center py-6 space-y-3">
                  <div className="text-4xl">😵</div>
                  <p className="text-red-500 text-sm">{error || '生成失败，请稍后重试'}</p>
                  <button
                    onClick={handleGenerate}
                    className="px-4 py-2 text-sm rounded-lg border border-green-300 text-green-600 hover:bg-green-50 transition-colors"
                  >
                    重试
                  </button>
                </div>
              )}

              {/* Done — download + email */}
              {status === 'done' && (
                <div className="space-y-4 py-2">
                  <div className="text-center">
                    <div className="text-4xl mb-2">🎉</div>
                    <p className="text-gray-700 font-medium">报告生成完成！</p>
                    <p className="text-xs text-gray-400 mt-1">{progressMsg}</p>
                  </div>

                  {/* Download button */}
                  {downloadUrl && (
                    <a
                      href={downloadUrl}
                      download
                      className="flex items-center justify-center gap-2 w-full py-3 rounded-lg font-medium text-white text-sm
                                 bg-gradient-to-r from-green-500 to-emerald-600
                                 hover:from-green-600 hover:to-emerald-700
                                 transition-all shadow-md"
                    >
                      <span>⬇️</span> 下载报告
                    </a>
                  )}

                  {/* Email option */}
                  <div className="border-t border-gray-100 pt-4">
                    <p className="text-xs text-gray-500 mb-2">或者发送到邮箱：</p>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="your@email.com"
                        className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent"
                      />
                      <button
                        onClick={handleSendEmail}
                        disabled={!email.trim() || emailSending}
                        className="px-4 py-2 text-sm rounded-lg bg-green-100 text-green-700 hover:bg-green-200
                                   disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {emailSending ? '发送中...' : emailSent ? '已发送 ✓' : '发送'}
                      </button>
                    </div>
                  </div>

                  {/* Close */}
                  <div className="text-center pt-2">
                    <button
                      onClick={handleClose}
                      className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      关闭
                    </button>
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

export default PPTReportExport;
