/**
 * KityMinder 思维导图组件
 *
 * 通过 <script> 动态加载 public/vendor/kityminder/ 下的 kity.min.js 与 kityminder.core.js，
 * 把全局变量 kity / kityminder 暴露后，再用 ref 挂载到一个容器上渲染。
 *
 * 数据格式：KityMinder 的 importJson 接受 { root, template, theme } 结构，
 * 其中 root 是嵌套的 { data: {text}, children: [] } 树。
 */
import React, { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    kity?: any;
    kityminder?: any;
    __kityminderLoading?: Promise<void>;
  }
}

export interface KityNode {
  data: { text: string; [k: string]: any };
  children?: KityNode[];
}

export interface KityMindMapData {
  root: KityNode;
  template?: string;
  theme?: string;
  version?: string;
}

interface Props {
  data?: KityMindMapData | null;
  height?: number | string;
  className?: string;
}

const VENDOR_BASE = '/vendor/kityminder';
const CSS_HREF = `${VENDOR_BASE}/kityminder.core.css`;
const KITY_SRC = `${VENDOR_BASE}/kity.min.js`;
const MINDER_SRC = `${VENDOR_BASE}/kityminder.core.js`;

const ensureStylesheet = (href: string): void => {
  if (typeof document === 'undefined') return;
  if (document.querySelector(`link[data-kityminder][href="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.dataset.kityminder = 'true';
  document.head.appendChild(link);
};

const loadScript = (src: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)));
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.dataset.src = src;
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve();
    };
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
};

const ensureKityMinder = (): Promise<void> => {
  if (window.kityminder?.Minder) return Promise.resolve();
  if (window.__kityminderLoading) return window.__kityminderLoading;
  ensureStylesheet(CSS_HREF);
  window.__kityminderLoading = (async () => {
    await loadScript(KITY_SRC);
    await loadScript(MINDER_SRC);
    if (!window.kityminder?.Minder) {
      throw new Error('kityminder 加载失败，未找到 window.kityminder.Minder');
    }
  })();
  return window.__kityminderLoading;
};

const KityMindMap: React.FC<Props> = ({ data, height = 520, className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const minderRef = useRef<any>(null);
  const [error, setError] = useState<string>('');
  const [loaded, setLoaded] = useState(false);

  // 初始化 minder 实例（只在挂载时执行一次）
  useEffect(() => {
    console.log('🚀 KityMindMap 组件挂载，开始初始化');
    let cancelled = false;
    ensureKityMinder()
      .then(() => {
        if (cancelled || !containerRef.current) {
          console.log('⏭️ 初始化被取消或容器不存在');
          return;
        }
        console.log('✅ KityMinder 库加载成功');
        const Minder = window.kityminder.Minder;
        const km = new Minder();
        console.log('✅ Minder 实例创建成功');
        km.setup(containerRef.current);
        console.log('✅ Minder setup 完成');
        // 默认进入"hand"模式（拖拽 + 缩放，不可编辑），更接近"展示用脑图"
        try {
          km.execCommand('hand');
          console.log('✅ hand 模式设置成功');
        } catch (e) {
          console.warn('⚠️ hand 模式设置失败:', e);
        }
        minderRef.current = km;
        setLoaded(true);
        console.log('✅ KityMindMap 初始化完成');
      })
      .catch((err: Error) => {
        if (!cancelled) {
          console.error('❌ KityMinder 初始化失败:', err);
          setError(err.message);
        }
      });
    return () => {
      cancelled = true;
      if (minderRef.current?.destroy) {
        try {
          minderRef.current.destroy();
        } catch {
          /* ignore */
        }
      }
      minderRef.current = null;
    };
  }, []);

  // 当数据变化时调用 importJson 重新渲染
  useEffect(() => {
    console.log('🎨 KityMindMap useEffect 触发:', { loaded, hasData: !!data, hasMinder: !!minderRef.current });

    if (!loaded || !data || !minderRef.current) {
      console.log('⏭️ 跳过渲染');
      return;
    }

    console.log('✅ 开始渲染思维导图，数据:', data);

    try {
      const km = minderRef.current;
      const importData = {
        root: data.root,
        template: data.template || 'default',
        theme: data.theme || 'fresh-blue',
      };

      console.log('📥 调用 importJson，参数:', importData);
      km.importJson(importData);
      console.log('✅ importJson 成功');

      // 渲染完后自适应到画布
      setTimeout(() => {
        try {
          km.execCommand('camera');
          console.log('📷 camera 命令执行成功');
        } catch (e) {
          console.error('❌ camera 命令失败:', e);
        }
      }, 50);
    } catch (e: any) {
      console.error('❌ 思维导图渲染失败:', e);
      setError(e?.message || '思维导图渲染失败');
    }
  }, [data, loaded]);

  const exportPng = async () => {
    if (!minderRef.current) return;
    try {
      const dataUrl: string = await minderRef.current.exportData('png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `mindmap_${Date.now()}.png`;
      link.click();
    } catch (e: any) {
      alert('导出 PNG 失败: ' + (e?.message || e));
    }
  };

  const exportSvg = async () => {
    if (!minderRef.current) return;
    try {
      const svgString: string = await minderRef.current.exportData('svg');
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `mindmap_${Date.now()}.svg`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      alert('导出 SVG 失败: ' + (e?.message || e));
    }
  };

  const setTheme = (theme: string) => {
    if (!minderRef.current) return;
    try {
      minderRef.current.useTheme(theme);
      minderRef.current.execCommand('camera');
    } catch {
      /* ignore */
    }
  };

  const setTemplate = (template: string) => {
    if (!minderRef.current) return;
    try {
      minderRef.current.useTemplate(template);
      minderRef.current.execCommand('camera');
    } catch {
      /* ignore */
    }
  };

  return (
    <div className={`kity-mindmap-wrapper ${className}`}>
      <div className="flex items-center justify-between gap-2 mb-2 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-gray-500">主题</span>
          <select
            onChange={(e) => setTheme(e.target.value)}
            defaultValue="fresh-blue"
            className="px-2 py-1 border border-gray-200 rounded bg-white"
          >
            <option value="fresh-blue">清新蓝</option>
            <option value="fresh-green">清新绿</option>
            <option value="fresh-pink">清新粉</option>
            <option value="fresh-red">清新红</option>
            <option value="fresh-soil">大地黄</option>
            <option value="classic">经典</option>
            <option value="snow">白雪</option>
            <option value="fish">深邃</option>
          </select>
          <span className="text-gray-500 ml-2">布局</span>
          <select
            onChange={(e) => setTemplate(e.target.value)}
            defaultValue="default"
            className="px-2 py-1 border border-gray-200 rounded bg-white"
          >
            <option value="default">思维导图</option>
            <option value="structure">组织结构</option>
            <option value="filetree">目录树</option>
            <option value="right">向右逻辑图</option>
            <option value="fish-bone">鱼骨图</option>
            <option value="tianpan">天盘图</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportSvg}
            className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded text-gray-700"
          >
            导出 SVG
          </button>
          <button
            type="button"
            onClick={exportPng}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded"
          >
            导出 PNG
          </button>
        </div>
      </div>
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: typeof height === 'number' ? `${height}px` : height,
          border: '1px solid #e5e7eb',
          borderRadius: '12px',
          background: '#fafafa',
          overflow: 'hidden',
        }}
      />
      {error && (
        <p className="mt-2 text-sm text-red-600">⚠️ {error}</p>
      )}
      {!loaded && !error && (
        <p className="mt-2 text-sm text-gray-500">思维导图引擎加载中...</p>
      )}
    </div>
  );
};

export default KityMindMap;
