import React, { useState, useEffect, useRef } from 'react';
import { Markmap } from 'markmap-view';
import { Transformer } from 'markmap-lib';
import './MindMapGenerator.css';

interface MindMapGeneratorProps {
  initialContent?: string;
  onClose?: () => void;
}

interface AIResult {
  markdown: string;
  root: any;
}

const MindMapGenerator: React.FC<MindMapGeneratorProps> = ({ initialContent = '', onClose }) => {
  const [content, setContent] = useState(initialContent);
  const [currentMarkdown, setCurrentMarkdown] = useState('');
  const [aiResults, setAiResults] = useState<AIResult[]>([]);
  const [activeResultIndex, setActiveResultIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'input' | 'markdown'>('input');
  const [versionCount, setVersionCount] = useState(3);
  const [elapsedTime, setElapsedTime] = useState(0);

  // API 配置
  const [apiUrl, setApiUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gpt-4o-mini');
  const [showSettings, setShowSettings] = useState(false);
  const [showApiKeyPassword, setShowApiKeyPassword] = useState(false);

  const svgRef = useRef<SVGSVGElement>(null);
  const mmRef = useRef<Markmap | null>(null);
  const transformerRef = useRef<Transformer | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 加载配置
  useEffect(() => {
    const savedConfig = localStorage.getItem('mindmap-config');
    if (savedConfig) {
      try {
        const config = JSON.parse(savedConfig);
        setApiUrl(config.apiUrl || '');
        setApiKey(config.apiKey || '');
        setModel(config.model || 'gpt-4o-mini');
        setVersionCount(config.versionCount || 3);
      } catch (e) {
        console.error('Failed to load config:', e);
      }
    }
  }, []);

  // 初始化 Markmap
  useEffect(() => {
    if (svgRef.current && !mmRef.current) {
      transformerRef.current = new Transformer();
      mmRef.current = Markmap.create(svgRef.current, {
        duration: 500,
        nodeMinHeight: 16,
        spacingVertical: 5,
        spacingHorizontal: 80,
        autoFit: true,
        fitRatio: 0.95,
      });

      // 显示默认内容
      const defaultMarkdown = `# 🤖 AI思维导图生成

## ✨ 使用方法
### 📝 输入内容
- 在左侧输入框描述你想学习的内容
- 或直接粘贴Markdown格式

### 🤖 AI处理
- 选择生成版本数量（1-5个）
- 点击"AI生成"按钮

### 🎨 查看结果
- 点击版本标签切换不同版本
- 右键点击节点可编辑或删除
- 导出为SVG或PNG图片`;

      setCurrentMarkdown(defaultMarkdown);
      updateMarkmap(defaultMarkdown);
    }
  }, []);

  // 保存配置
  const saveConfig = () => {
    const config = {
      apiUrl,
      apiKey,
      model,
      versionCount,
    };
    localStorage.setItem('mindmap-config', JSON.stringify(config));
  };

  // 更新思维导图
  const updateMarkmap = (markdown: string) => {
    if (!mmRef.current || !transformerRef.current) return;
    try {
      const { root } = transformerRef.current.transform(markdown);
      mmRef.current.setData(root);
      mmRef.current.fit();
    } catch (error) {
      console.error('Failed to render markmap:', error);
    }
  };

  // AI 生成
  const generateWithAI = async () => {
    if (!content.trim()) {
      alert('请先输入内容！');
      return;
    }

    if (!apiUrl || !apiKey) {
      alert('请先配置API地址和密钥！');
      setShowSettings(true);
      return;
    }

    setLoading(true);
    setElapsedTime(0);
    setAiResults([]);
    setActiveResultIndex(-1);

    // 启动计时器
    const startTime = Date.now();
    timerRef.current = setInterval(() => {
      setElapsedTime(((Date.now() - startTime) / 1000));
    }, 100);

    try {
      const promises = [];
      for (let i = 0; i < versionCount; i++) {
        promises.push(
          fetch(apiUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model: model,
              messages: [
                {
                  role: 'user',
                  content: `请将以下内容转换为思维导图的Markdown格式：\n\n"${content}"\n\n要求：\n1. 使用#、##、###等标题表示层级\n2. 至少3级层级\n3. 使用列表展示内容\n4. 适当使用Emoji增强可读性\n5. 保持结构清晰\n6. 只输出Markdown文本，不要用代码块包裹`,
                },
              ],
              max_tokens: 2000,
              temperature: 0.6 + i * 0.15,
            }),
          })
        );
      }

      const responses = await Promise.allSettled(promises);
      const newResults: AIResult[] = [];

      for (const result of responses) {
        if (result.status === 'fulfilled') {
          const response = result.value;
          if (response.ok) {
            try {
              const data = await response.json();
              const markdownContent = data.choices?.[0]?.message?.content;
              if (markdownContent && transformerRef.current) {
                const { root } = transformerRef.current.transform(markdownContent.trim());
                newResults.push({
                  markdown: markdownContent.trim(),
                  root: root,
                });
              }
            } catch (e) {
              console.error('Failed to parse AI response:', e);
            }
          }
        }
      }

      if (newResults.length > 0) {
        setAiResults(newResults);
        setActiveResultIndex(0);
        setCurrentMarkdown(newResults[0].markdown);
        updateMarkmap(newResults[0].markdown);
        setViewMode('markdown');
      } else {
        alert('所有AI生成请求均失败，请检查API配置和网络。');
      }
    } catch (error) {
      console.error('AI generation failed:', error);
      alert(`AI生成失败: ${error}`);
    } finally {
      setLoading(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  // 切换版本
  const switchToResult = (index: number) => {
    if (index < 0 || index >= aiResults.length) return;
    setActiveResultIndex(index);
    const result = aiResults[index];
    setCurrentMarkdown(result.markdown);
    if (mmRef.current) {
      mmRef.current.setData(result.root);
      mmRef.current.fit();
    }
  };

  // 导出 SVG
  const exportSVG = () => {
    if (!svgRef.current) return;

    const svgElement = svgRef.current;
    const serializer = new XMLSerializer();
    let svgString = serializer.serializeToString(svgElement);

    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mindmap_${Date.now()}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // 导出 PNG
  const exportPNG = async () => {
    if (!svgRef.current) return;

    const svgElement = svgRef.current;
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgElement);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    img.onload = () => {
      canvas.width = img.width * 2;
      canvas.height = img.height * 2;
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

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
      URL.revokeObjectURL(url);
    };

    img.src = url;
  };

  return (
    <div className="mindmap-generator">
      {/* 头部 */}
      <div className="mindmap-header">
        <h3 className="mindmap-title">🧠 AI思维导图生成器</h3>
        <div className="mindmap-actions">
          <button onClick={() => setShowSettings(true)} className="btn-settings">
            ⚙️ 设置
          </button>
          {onClose && (
            <button onClick={onClose} className="btn-close">
              ✕
            </button>
          )}
        </div>
      </div>

      <div className="mindmap-content">
        {/* 左侧编辑区 */}
        <div className="mindmap-editor">
          <div className="editor-controls">
            <div className="control-group">
              <label>生成版本数：</label>
              <input
                type="range"
                min="1"
                max="5"
                value={versionCount}
                onChange={(e) => {
                  setVersionCount(parseInt(e.target.value));
                  saveConfig();
                }}
                className="version-slider"
              />
              <span className="version-count">{versionCount}</span>
            </div>
          </div>

          <div className="editor-buttons">
            <button
              onClick={generateWithAI}
              disabled={loading || !content.trim()}
              className="btn-generate"
            >
              {loading ? '生成中...' : '🚀 AI生成'}
            </button>
            <button
              onClick={() => setViewMode('input')}
              className={`btn-view ${viewMode === 'input' ? 'active' : ''}`}
            >
              📄 输入
            </button>
            <button
              onClick={() => setViewMode('markdown')}
              disabled={!currentMarkdown}
              className={`btn-view ${viewMode === 'markdown' ? 'active' : ''}`}
            >
              📝 Markdown
            </button>
          </div>

          <div className="editor-input">
            {viewMode === 'input' ? (
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="输入你想学习的内容，例如：&#10;&#10;我想学习机器学习的基础知识，包括监督学习、无监督学习和深度学习..."
                className="content-textarea"
              />
            ) : (
              <textarea
                value={currentMarkdown}
                onChange={(e) => {
                  setCurrentMarkdown(e.target.value);
                  updateMarkmap(e.target.value);
                }}
                placeholder="Markdown内容..."
                className="content-textarea"
              />
            )}
          </div>
        </div>

        {/* 右侧预览区 */}
        <div className="mindmap-preview">
          <div className="preview-header">
            <span className="preview-title">思维导图预览</span>
            <div className="preview-tabs">
              {aiResults.length > 1 &&
                aiResults.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => switchToResult(index)}
                    className={`tab-btn ${index === activeResultIndex ? 'active' : ''}`}
                  >
                    版本 {index + 1}
                  </button>
                ))}
            </div>
            <div className="preview-actions">
              <button onClick={exportSVG} className="btn-export" title="导出SVG">
                📥 SVG
              </button>
              <button onClick={exportPNG} className="btn-export" title="导出PNG">
                📥 PNG
              </button>
            </div>
          </div>

          <div className="preview-container">
            <svg ref={svgRef} className="mindmap-svg"></svg>

            {loading && (
              <div className="loading-overlay">
                <div className="loading-spinner"></div>
                <div className="loading-time">{elapsedTime.toFixed(1)}s</div>
                <div className="loading-text">AI正在思考中...</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 设置弹窗 */}
      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>⚙️ API 设置</h3>
              <button onClick={() => setShowSettings(false)} className="modal-close">
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>API地址：</label>
                <input
                  type="text"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="https://api.openai.com/v1/chat/completions"
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label>API密钥：</label>
                <div className="password-input-wrapper">
                  <input
                    type={showApiKeyPassword ? 'text' : 'password'}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="sk-..."
                    className="form-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKeyPassword(!showApiKeyPassword)}
                    className="password-toggle"
                  >
                    {showApiKeyPassword ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label>模型：</label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="gpt-4o-mini"
                  className="form-input"
                />
              </div>
              <div className="form-actions">
                <button
                  onClick={() => {
                    saveConfig();
                    setShowSettings(false);
                  }}
                  className="btn-save"
                >
                  💾 保存并关闭
                </button>
              </div>
              <div className="form-tip">
                💡 提示：配置信息仅保存在您的浏览器本地，不会上传到服务器。
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MindMapGenerator;
