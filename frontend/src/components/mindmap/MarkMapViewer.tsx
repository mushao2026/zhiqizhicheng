/**
 * Markmap 思维导图组件
 *
 * 使用 markmap-lib 和 markmap-view 将 Markdown 内容转为 SVG 思维导图。
 * 支持自动展开、动画、缩放、导出等功能。
 */
import React, { useEffect, useRef, useState } from 'react';
import { Transformer } from 'markmap-lib';
import { Markmap, loadCSS, loadJS } from 'markmap-view';

interface MarkMapViewerProps {
  content: string;
  height?: number;
  className?: string;
}

const MarkMapViewer: React.FC<MarkMapViewerProps> = ({
  content,
  height = 500,
  className = '',
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const mmRef = useRef<Markmap | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!svgRef.current || !content) return;

    try {
      // 创建 transformer 实例
      const transformer = new Transformer();

      // 将 Markdown 转换为 Markmap 数据
      const { root, features } = transformer.transform(content);

      // 加载所需的 CSS 和 JS（如果有）
      const { styles, scripts } = transformer.getUsedAssets(features);
      if (styles) loadCSS(styles);
      if (scripts) loadJS(scripts);

      // 创建或更新 Markmap 实例
      if (!mmRef.current) {
        mmRef.current = Markmap.create(svgRef.current, {
          duration: 500,
          maxWidth: 300,
          initialExpandLevel: -1, // -1 表示全部展开
        });
      }

      // 渲染数据
      mmRef.current.setData(root);
      mmRef.current.fit();

      setError(null);
    } catch (err: any) {
      console.error('[MarkMapViewer] 渲染失败:', err);
      setError('思维导图渲染失败: ' + (err.message || '未知错误'));
    }

    return () => {
      if (mmRef.current) {
        try {
          mmRef.current.destroy();
        } catch {}
        mmRef.current = null;
      }
    };
  }, [content]);

  const handleExportSVG = () => {
    if (!svgRef.current) return;

    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mindmap_${Date.now()}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPNG = async () => {
    if (!svgRef.current) return;

    try {
      const svgData = new XMLSerializer().serializeToString(svgRef.current);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);

      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx?.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);

        canvas.toBlob((blob) => {
          if (blob) {
            const pngUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = pngUrl;
            link.download = `mindmap_${Date.now()}.png`;
            link.click();
            URL.revokeObjectURL(pngUrl);
          }
        });
      };

      img.src = url;
    } catch (e) {
      console.error('导出 PNG 失败:', e);
      alert('导出 PNG 失败，请尝试导出 SVG');
    }
  };

  const handleFit = () => {
    if (mmRef.current) {
      mmRef.current.fit();
    }
  };

  if (error) {
    return (
      <div
        className={`flex items-center justify-center border border-red-200 bg-red-50 rounded-xl ${className}`}
        style={{ height }}
      >
        <div className="text-center p-6">
          <p className="text-red-600 text-sm mb-2">{error}</p>
          <p className="text-gray-500 text-xs">请检查 Markdown 内容格式是否正确</p>
        </div>
      </div>
    );
  }

  if (!content) {
    return (
      <div
        className={`flex items-center justify-center border border-gray-200 bg-gray-50 rounded-xl ${className}`}
        style={{ height }}
      >
        <p className="text-gray-400 text-sm">暂无思维导图内容</p>
      </div>
    );
  }

  return (
    <div className={`markmap-wrapper ${className}`}>
      {/* 工具栏 */}
      <div className="flex items-center justify-between gap-2 mb-2 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-gray-500">Markmap 思维导图</span>
          <button
            type="button"
            onClick={handleFit}
            className="px-2 py-1 text-xs bg-white/90 hover:bg-white border border-gray-200 rounded shadow-sm text-gray-600 transition-colors"
          >
            🔄 适应画布
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportSVG}
            className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded text-gray-700 transition-colors"
          >
            导出 SVG
          </button>
          <button
            type="button"
            onClick={handleExportPNG}
            className="px-2 py-1 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
          >
            导出 PNG
          </button>
        </div>
      </div>

      {/* SVG 渲染区域 */}
      <div
        className="rounded-xl border border-gray-200 bg-white overflow-hidden"
        style={{ width: '100%', height }}
      >
        <svg
          ref={svgRef}
          style={{ width: '100%', height: '100%' }}
        />
      </div>
    </div>
  );
};

export default MarkMapViewer;
