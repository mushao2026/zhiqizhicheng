import React, { useState, useRef } from 'react';
import axios from 'axios';
import { API } from '../config/api';

interface VirtualHumanPlayerProps {
  onClose: () => void;
}

type GenerateStatus = 'idle' | 'creating' | 'processing' | 'done' | 'error';

const VirtualHumanPlayer: React.FC<VirtualHumanPlayerProps> = ({ onClose }) => {
  const [genStatus, setGenStatus] = useState<GenerateStatus>('idle');
  const [genPrompt, setGenPrompt] = useState('');
  const [genWordCount, setGenWordCount] = useState<number | undefined>();
  const [genTaskId, setGenTaskId] = useState<string | null>(null);
  const [genResult, setGenResult] = useState<any>(null);
  const [genError, setGenError] = useState('');
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const createVideoTask = async () => {
    if (!genPrompt.trim()) return;
    setGenStatus('creating');
    setGenError('');
    setGenResult(null);

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        API.VIDEO_GENERATE_CREATE,
        {
          prompt: genPrompt,
          word_count: genWordCount || undefined,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const taskId = response.data?.header?.task_id;
      if (!taskId) {
        throw new Error('未获取到 task_id');
      }
      setGenTaskId(taskId);
      setGenStatus('processing');
      startPolling(taskId);
    } catch (err: any) {
      setGenError(err.response?.data?.detail || err.message || '创建任务失败');
      setGenStatus('error');
    }
  };

  const startPolling = (taskId: string) => {
    const poll = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get(
          API.VIDEO_GENERATE_STATUS(taskId),
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const header = response.data?.header || {};
        const taskStatus = header.task_status;

        if (taskStatus === '3' || taskStatus === '4') {
          if (pollRef.current) clearInterval(pollRef.current);
          setGenResult(response.data?.payload || response.data);
          setGenStatus('done');
        }
      } catch (err: any) {
        if (pollRef.current) clearInterval(pollRef.current);
        setGenError(err.response?.data?.detail || '查询状态失败');
        setGenStatus('error');
      }
    };

    poll();
    pollRef.current = setInterval(poll, 3000);
  };

  const resetGenerate = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    setGenStatus('idle');
    setGenTaskId(null);
    setGenResult(null);
    setGenError('');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-auto">
        {/* 头部 */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center space-x-3">
            <span className="text-3xl">🎥</span>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">数字人视频讲解</h2>
              <p className="text-sm text-gray-600">AI数字人为您讲解知识点，生成教学视频</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">
            ×
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* 输入区 */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                输入讲解内容（服务将自动扩写为播报文案）
              </label>
              <textarea
                value={genPrompt}
                onChange={(e) => setGenPrompt(e.target.value)}
                placeholder="例如：介绍量子计算的基本原理..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
                rows={4}
                disabled={genStatus === 'creating' || genStatus === 'processing'}
              />
            </div>

            <div className="flex items-center space-x-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  文案字数上限
                </label>
                <select
                  value={genWordCount ?? ''}
                  onChange={(e) => setGenWordCount(e.target.value ? Number(e.target.value) : undefined)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  disabled={genStatus === 'creating' || genStatus === 'processing'}
                >
                  <option value="">默认（80-150字）</option>
                  <option value="50">50字</option>
                  <option value="100">100字</option>
                  <option value="150">150字</option>
                  <option value="200">200字</option>
                  <option value="300">300字</option>
                </select>
              </div>

              {genStatus === 'idle' && (
                <button
                  onClick={createVideoTask}
                  disabled={!genPrompt.trim()}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-all disabled:opacity-50 mt-auto"
                >
                  生成视频
                </button>
              )}

              {(genStatus === 'done' || genStatus === 'error') && (
                <button
                  onClick={resetGenerate}
                  className="px-6 py-2 bg-gray-600 text-white rounded-lg font-medium hover:bg-gray-700 transition-all mt-auto"
                >
                  重新生成
                </button>
              )}
            </div>
          </div>

          {/* 状态展示 */}
          {genStatus === 'creating' && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
              <div className="text-4xl mb-3 animate-pulse">⏳</div>
              <p className="text-lg font-medium text-gray-800">正在创建视频生成任务...</p>
            </div>
          )}

          {genStatus === 'processing' && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
              <div className="text-4xl mb-3 animate-spin">🔄</div>
              <p className="text-lg font-medium text-gray-800">数字人视频生成中...</p>
              <p className="text-sm text-gray-600 mt-2">
                正在为您扩写文案、合成语音、渲染视频
              </p>
              {genTaskId && (
                <p className="text-xs text-gray-500 mt-1 font-mono">
                  任务ID: {genTaskId}
                </p>
              )}
            </div>
          )}

          {genStatus === 'done' && genResult && (
            <div className="space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                <div className="text-3xl mb-2">✅</div>
                <p className="font-medium text-green-800">视频生成完成</p>
              </div>

              {genResult.video && (
                <div className="bg-gray-900 rounded-xl overflow-hidden">
                  <video
                    src={genResult.video}
                    controls
                    autoPlay
                    className="w-full aspect-video"
                  >
                    您的浏览器不支持视频播放
                  </video>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                {genResult.text && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-xs font-medium text-gray-500 mb-1">播报文案</p>
                    <p className="text-sm text-gray-800 max-h-32 overflow-y-auto">{genResult.text}</p>
                  </div>
                )}
                {genResult.audio && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-xs font-medium text-gray-500 mb-2">语音音频</p>
                    <audio src={genResult.audio} controls className="w-full" />
                  </div>
                )}
                {genResult.bgm && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-xs font-medium text-gray-500 mb-2">背景音乐</p>
                    <audio src={genResult.bgm} controls className="w-full" />
                  </div>
                )}
                {genResult.image && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-xs font-medium text-gray-500 mb-2">封面图</p>
                    <img src={genResult.image} alt="封面" className="rounded max-h-40" />
                  </div>
                )}
              </div>
            </div>
          )}

          {genStatus === 'error' && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
              <div className="text-4xl mb-3">❌</div>
              <p className="text-lg font-medium text-red-800">生成失败</p>
              <p className="text-sm text-red-600 mt-2">{genError}</p>
            </div>
          )}

          {/* 提示 */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <span className="text-2xl">💡</span>
              <div className="flex-1 text-sm text-gray-700">
                <p className="font-medium mb-2">视频生成说明：</p>
                <ul className="space-y-1 list-disc list-inside">
                  <li>输入讲解主题或知识点，AI自动扩写为播报文案</li>
                  <li>生成过程需等待约30-90秒</li>
                  <li>最终产出：数字人讲解视频（MP4）+ 音频 + 封面图</li>
                  <li>文案字数可控制在50-300字之间</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VirtualHumanPlayer;
