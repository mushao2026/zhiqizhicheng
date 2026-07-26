import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../config/api';
import PathVisual from '../components/path/LearningPathVisual';

interface LearningPath {
  id: string;
  title: string;
  description: string;
  subject: string;
  difficulty: string;
  total_stages: number;
  current_stage: number;
  status: string;
  path_data: {
    stages: Array<{
      stage_number: number;
      stage_name: string;
      learning_content: string;
      estimated_time: string;
      learning_resources: string[];
      assessment_method: string;
    }>;
  };
}

const LearningPathPage: React.FC = () => {
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [selectedPath, setSelectedPath] = useState<LearningPath | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    learning_goal: '',
    subject: '',
    current_level: 5,
  });
  const [loading, setLoading] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    fetchPaths();
  }, []);

  const fetchPaths = async () => {
    try {
      const token = localStorage.getItem('token');
      const userResponse = await axios.get(API.AUTH_ME, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const userId = userResponse.data.id;

      const response = await axios.get(API.PATH_USER(userId), {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPaths(response.data);
      if (response.data.length > 0) {
        setSelectedPath(response.data[0]);
      }
    } catch (err) {
      console.error('Failed to fetch paths:', err);
    }
  };

  const handleCreatePath = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        API.PATH_GENERATE,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShowCreateForm(false);
      fetchPaths();
    } catch (err) {
      console.error('Failed to create path:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProgress = async (pathId: string, stage: number) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        API.PATH_PROGRESS(pathId, stage.toString()),
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchPaths();
    } catch (err) {
      console.error('Failed to update progress:', err);
    }
  };

  const handleCopyPathId = (pathId: string) => {
    navigator.clipboard.writeText(pathId).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    });
  };

  if (showCreateForm) {
    return (
      <div className="bg-[#F5F7FA] min-h-screen p-6 lg:p-8">
        <div className="max-w-2xl mx-auto card p-6 md:p-8">
          <h2 className="text-2xl font-bold text-[#111827] mb-6">生成学习路线</h2>
          <form onSubmit={handleCreatePath} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-[#6B7280] mb-2">学习目标</label>
              <textarea
                value={formData.learning_goal}
                onChange={(e) => setFormData({ ...formData, learning_goal: e.target.value })}
                className="textarea w-full"
                rows={4}
                placeholder="例如：我想学习Python编程，掌握基础语法和常用库"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#6B7280] mb-2">学科</label>
              <input
                type="text"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="input w-full"
                placeholder="例如：Python编程"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#6B7280] mb-2">
                当前水平 ({formData.current_level}/10)
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={formData.current_level}
                onChange={(e) =>
                  setFormData({ ...formData, current_level: parseInt(e.target.value) })
                }
                className="w-full accent-[#007AFF]"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex-1"
              >
                {loading ? '生成中...' : '生成路线'}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="btn-secondary flex-1"
              >
                取消
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F7FA] min-h-screen p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h2 className="text-2xl font-bold text-[#111827]">学习路线</h2>
          <button
            onClick={() => setShowCreateForm(true)}
            className="btn-primary"
          >
            <svg className="w-4 h-4 mr-1.5 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            生成新路线
          </button>
        </div>

        {paths.length === 0 ? (
          <div className="card p-8 md:p-10 text-center">
            <svg className="w-16 h-16 mx-auto mb-4 text-[#9CA3AF]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
            <h3 className="text-xl font-semibold text-[#111827] mb-2">还没有学习路线</h3>
            <p className="text-[#6B7280] mb-6">点击上方按钮生成您的第一条学习路线</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-6">
            <div className="space-y-4">
              {paths.map((path) => (
                <div
                  key={path.id}
                  onClick={() => setSelectedPath(path)}
                  className={`card p-4 cursor-pointer transition-all duration-300 ${
                    selectedPath?.id === path.id ? 'ring-2 ring-[#007AFF]' : ''
                  }`}
                >
                  <h3 className="font-semibold text-[#111827] mb-2">{path.title}</h3>
                  <div className="flex items-center justify-between text-sm text-[#6B7280]">
                    <span>{path.subject}</span>
                    <span className="tag-blue px-2 py-0.5 text-xs">
                      {path.difficulty}
                    </span>
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-[#6B7280] mb-1">
                      <span>进度</span>
                      <span>
                        {path.current_stage}/{path.total_stages}
                      </span>
                    </div>
                    <div className="progress">
                      <div
                        className="progress-bar bg-[#007AFF]"
                        style={{ width: `${(path.current_stage / path.total_stages) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-2">
              {selectedPath && (
                <div className="card p-6 md:p-8">
                  <h3 className="text-xl md:text-2xl font-bold text-[#111827] mb-3">{selectedPath.title}</h3>
                  <p className="text-[#6B7280] mb-4">{selectedPath.description}</p>

                  <div className="flex flex-wrap items-center gap-3 mb-5">
                    <span className={`tag ${
                      selectedPath.status === 'completed' ? 'tag-green' :
                      selectedPath.status === 'active' ? 'tag-blue' :
                      'tag-orange'
                    }`}>
                      <svg className="w-3.5 h-3.5 mr-1 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        {selectedPath.status === 'completed' ? (
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        ) : selectedPath.status === 'active' ? (
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        ) : (
                          <path strokeLinecap="round" strokeLinejoin="round" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        )}
                      </svg>
                      {selectedPath.status === 'completed' ? '已完成' :
                       selectedPath.status === 'active' ? '进行中' : '已暂停'}
                    </span>
                    {selectedPath.status !== 'completed' && (
                      <button
                        onClick={() => handleUpdateProgress(selectedPath.id, selectedPath.total_stages)}
                        className="btn-primary text-sm px-4 py-1.5"
                      >
                        <svg className="w-3.5 h-3.5 mr-1 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                        标记为已完成
                      </button>
                    )}
                  </div>

                  <div className="card bg-[#F0F7FF] border border-[#007AFF]/10 p-4 mb-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div className="flex-1 w-full">
                        <label className="block text-xs font-medium text-[#6B7280] mb-1.5">
                          学习路线 ID
                        </label>
                        <code className="text-sm text-[#111827] bg-white px-3 py-2 rounded-xl border border-black/[0.06] block w-full truncate">
                          {selectedPath.id}
                        </code>
                      </div>
                      <button
                        onClick={() => handleCopyPathId(selectedPath.id)}
                        className="btn-primary text-sm px-4 py-2 whitespace-nowrap flex-shrink-0"
                      >
                        <svg className="w-4 h-4 mr-1.5 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          {copySuccess ? (
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          ) : (
                            <>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </>
                          )}
                        </svg>
                        {copySuccess ? '已复制' : '复制ID'}
                      </button>
                    </div>
                    <p className="text-xs text-[#6B7280] mt-3 flex items-center gap-1">
                      <svg className="w-3.5 h-3.5 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      使用此 ID 在题库页面生成练习题和获取学习资源
                    </p>
                  </div>

                  <PathVisual
                    stages={selectedPath.path_data.stages}
                    currentStage={selectedPath.current_stage}
                    onStageClick={(stageNum) => {
                      if (stageNum === selectedPath.current_stage + 1) {
                        handleUpdateProgress(selectedPath.id, stageNum);
                      }
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LearningPathPage;
