import React, { useState } from 'react';
import axios from 'axios';
import { API } from '../config/api';

interface VideoItem {
  bvid: string;
  aid?: number;
  title: string;
  author: string;
  description: string;
  pic: string;
  duration: string;
  play: number;
  video_review: number;
  favorites: number;
  pubdate?: number;
  tag?: string;
  video_url: string;
  player_url: string;
}

interface SearchResult {
  keyword: string;
  page: number;
  page_size: number;
  total: number;
  num_pages: number;
  order: string;
  videos: VideoItem[];
}

const ORDER_OPTIONS = [
  { value: 'totalrank', label: '综合排序' },
  { value: 'click', label: '播放最多' },
  { value: 'pubdate', label: '最新发布' },
  { value: 'dm', label: '弹幕最多' },
  { value: 'stow', label: '收藏最多' },
];

const PRESET_KEYWORDS = ['Python入门', '机器学习', '数据结构与算法', 'React教程', '高等数学', '线性代数', 'C++ STL', '英语口语'];

const formatNumber = (n: number): string => {
  if (!n && n !== 0) return '0';
  if (n >= 100000000) return (n / 100000000).toFixed(1) + '亿';
  if (n >= 10000) return (n / 10000).toFixed(1) + '万';
  return String(n);
};

const formatDate = (ts?: number): string => {
  if (!ts) return '';
  const d = new Date(ts * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const LearningVideosPage: React.FC = () => {
  const [keyword, setKeyword] = useState('');
  const [order, setOrder] = useState('totalrank');
  const [pageSize] = useState(20);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<SearchResult | null>(null);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [showDanmaku, setShowDanmaku] = useState(false);

  const doSearch = async (kw?: string, p?: number, ord?: string) => {
    const finalKw = (kw ?? keyword).trim();
    if (!finalKw) {
      setError('请输入想学的内容');
      return;
    }
    const finalPage = p ?? 1;
    const finalOrder = ord ?? order;
    setLoading(true);
    setError('');
    setActiveVideo(null);

    const token = localStorage.getItem('token');
    try {
      const resp = await axios.get<SearchResult>(API.LEARNING_VIDEOS_SEARCH, {
        params: { keyword: finalKw, page: finalPage, page_size: pageSize, order: finalOrder },
        headers: { Authorization: `Bearer ${token}` },
      });
      setResult(resp.data);
      setPage(resp.data.page || finalPage);
      if (resp.data.videos?.length) {
        setActiveVideo(resp.data.videos[0]);
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || '搜索失败');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    doSearch(keyword, 1, order);
  };

  const onPickPreset = (kw: string) => {
    setKeyword(kw);
    setPage(1);
    doSearch(kw, 1, order);
  };

  const onChangeOrder = (newOrder: string) => {
    setOrder(newOrder);
    if (result?.keyword) {
      setPage(1);
      doSearch(result.keyword, 1, newOrder);
    }
  };

  const goPage = (p: number) => {
    if (!result) return;
    if (p < 1 || p > (result.num_pages || 1)) return;
    setPage(p);
    doSearch(result.keyword, p, order);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const buildPlayerSrc = (v: VideoItem | null): string => {
    if (!v) return '';
    return `https://player.bilibili.com/player.html?bvid=${v.bvid}&high_quality=1&danmaku=${showDanmaku ? 1 : 0}&autoplay=0`;
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <h2 className="text-2xl font-bold text-[#111827] mb-1">学习视频</h2>
        <p className="text-[#6B7280] text-sm mb-6">AI 全网检索知识内容，即搜即播，无需跳转</p>

        {/* 搜索栏 */}
        <form
          onSubmit={onSubmit}
          className="card p-6 mb-6"
        >
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="flex-1 flex items-center gap-2">
              <svg className="w-5 h-5 text-[#9CA3AF] flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="例如：我想学Python、数据结构与算法、考研英语..."
                className="input flex-1"
              />
            </div>
            <select
              value={order}
              onChange={(e) => onChangeOrder(e.target.value)}
              className="px-3 py-2.5 rounded-xl border-1.5 border-[rgba(0,0,0,0.06)] bg-white text-sm text-[#111827] outline-none cursor-pointer transition-all focus:border-[#007AFF] focus:ring-[3px] focus:ring-[#007AFF]/15 appearance-none bg-no-repeat pr-8 flex-shrink-0"
              style={{ backgroundPosition: 'right 10px center', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")` }}
            >
              {ORDER_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={loading || !keyword.trim()}
              className="btn-primary"
            >
              {loading ? '搜索中...' : '搜索视频'}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm text-[#6B7280]">推荐：</span>
            {PRESET_KEYWORDS.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => onPickPreset(kw)}
                className="px-3 py-1 bg-[#F5F5F7] text-[#6B7280] rounded-full text-xs hover:bg-[#EBF5FF] hover:text-[#007AFF] transition-all"
              >
                {kw}
              </button>
            ))}
          </div>
        </form>

        {error && (
          <div className="bg-[#FFF5F5] border border-[#FF3B30]/20 rounded-2xl p-4 mb-6">
            <p className="text-[#FF3B30] text-sm flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </p>
          </div>
        )}

        {/* 播放器 + 列表 */}
        {result && result.videos.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 左侧：播放器 */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-black rounded-2xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.12)]">
                <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
                  {activeVideo ? (
                    <iframe
                      key={`${activeVideo.bvid}-${showDanmaku}`}
                      src={buildPlayerSrc(activeVideo)}
                      className="absolute top-0 left-0 w-full h-full"
                      scrolling="no"
                      frameBorder="0"
                      allowFullScreen
                      allow="autoplay; encrypted-media; fullscreen"
                      title={activeVideo.title}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-[#9CA3AF]">
                      点击右侧视频开始播放
                    </div>
                  )}
                </div>
              </div>

              {activeVideo && (
                <div className="card p-6">
                  <h3 className="text-xl font-bold text-[#111827] mb-2">{activeVideo.title}</h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#6B7280] mb-3">
                    <span className="flex items-center gap-1">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      {activeVideo.author || '未知UP主'}
                    </span>
                    <span>▶ {formatNumber(activeVideo.play)} 播放</span>
                    <span>💬 {formatNumber(activeVideo.video_review)} 弹幕</span>
                    <span>⭐ {formatNumber(activeVideo.favorites)} 收藏</span>
                    {activeVideo.duration && <span>⏱ {activeVideo.duration}</span>}
                    {activeVideo.pubdate && <span>📅 {formatDate(activeVideo.pubdate)}</span>}
                  </div>
                  {activeVideo.description && (
                    <p className="text-[#6B7280] text-sm leading-relaxed mb-3 line-clamp-3">
                      {activeVideo.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 text-sm text-[#6B7280] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showDanmaku}
                        onChange={(e) => setShowDanmaku(e.target.checked)}
                        className="w-4 h-4 accent-[#007AFF]"
                      />
                      显示弹幕
                    </label>
                    <a
                      href={activeVideo.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[#007AFF] hover:underline ml-auto"
                    >
                      去原站观看 ↗
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* 右侧：视频列表 */}
            <div className="lg:col-span-1">
              <div className="card p-4 mb-4">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-bold text-[#111827]">搜索结果</h3>
                  <span className="text-xs text-[#6B7280]">
                    共 {formatNumber(result.total)} 个，第 {result.page}/{result.num_pages || 1} 页
                  </span>
                </div>
                <p className="text-xs text-[#6B7280]">关键词：{result.keyword}</p>
              </div>

              <div className="space-y-3 max-h-[80vh] overflow-y-auto pr-1">
                {result.videos.map((v) => {
                  const isActive = activeVideo?.bvid === v.bvid;
                  return (
                    <button
                      key={v.bvid}
                      onClick={() => setActiveVideo(v)}
                      className={`w-full text-left flex gap-3 p-3 rounded-2xl transition-all duration-200 ${
                        isActive
                          ? 'bg-[#EBF5FF] ring-1 ring-[#007AFF] shadow-sm'
                          : 'card hover:shadow-md'
                      }`}
                    >
                      <div className="relative w-32 flex-shrink-0">
                        {v.pic ? (
                          <img
                            src={v.pic}
                            alt={v.title}
                            className="w-32 h-20 object-cover rounded-xl"
                            referrerPolicy="no-referrer"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-32 h-20 bg-[#F5F5F7] rounded-xl" />
                        )}
                        {v.duration && (
                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 bg-black/70 text-white text-[10px] rounded-md">
                            {v.duration}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium line-clamp-2 ${isActive ? 'text-[#007AFF]' : 'text-[#111827]'}`}>
                          {v.title}
                        </p>
                        <p className="text-xs text-[#6B7280] mt-1 truncate">
                          <svg className="w-3 h-3 inline mr-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                          {v.author || '未知UP主'}
                        </p>
                        <p className="text-xs text-[#9CA3AF] mt-0.5">
                          ▶ {formatNumber(v.play)} · 💬 {formatNumber(v.video_review)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* 分页 */}
              {result.num_pages && result.num_pages > 1 && (
                <div className="flex items-center justify-between mt-4 card p-3">
                  <button
                    onClick={() => goPage(page - 1)}
                    disabled={page <= 1 || loading}
                    className="btn-tertiary text-sm px-3 py-1.5"
                  >
                    <svg className="w-4 h-4 mr-1 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                    上一页
                  </button>
                  <span className="text-sm text-[#6B7280]">
                    第 {page} / {result.num_pages} 页
                  </span>
                  <button
                    onClick={() => goPage(page + 1)}
                    disabled={page >= (result.num_pages || 1) || loading}
                    className="btn-tertiary text-sm px-3 py-1.5"
                  >
                    下一页
                    <svg className="w-4 h-4 ml-1 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 空状态 */}
        {!loading && !error && (!result || result.videos.length === 0) && (
          <div className="card p-12 text-center">
            <svg className="w-16 h-16 mx-auto mb-4 text-[#9CA3AF]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-xl font-semibold text-[#111827] mb-2">想学什么？输入关键词试试</h3>
            <p className="text-[#6B7280] text-sm">
              {result
                ? '没有找到相关视频，换个关键词或排序方式试试。'
                : '例如：我想学Python、考研数学、计算机网络...'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LearningVideosPage;
