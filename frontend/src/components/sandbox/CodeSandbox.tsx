import React, { useState } from 'react';
import { API } from '../../config/api';

interface CodeSandboxProps {
  code: string;
  language?: string;
}

export default function CodeSandbox({ code, language = 'python' }: CodeSandboxProps) {
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [showCode, setShowCode] = useState(true);

  const handleRun = async () => {
    setRunning(true);
    setError(null);
    setOutput(null);

    try {
      const res = await fetch(API.SANDBOX_EXECUTE || `${API.BASE_URL}/api/sandbox/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`服务器错误 (${res.status}): ${text}`);
      }

      const data = await res.json();
      if (data.error) setError(data.error);
      else setOutput(data.output || data.result || '(程序执行完毕，无输出)');
    } catch (err: any) {
      setError(err.message || '代码执行失败，请检查网络连接');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="rounded-[20px] overflow-hidden border border-white/10 bg-[#1e293b]">
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#0f172a]">
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#94a3b8] font-mono">{language}</span>
          <button onClick={() => setShowCode(!showCode)} className="text-xs text-[#64748b] hover:text-[#94a3b8] transition-colors">
            {showCode ? '隐藏代码' : '显示代码'}
          </button>
        </div>
        <button
          onClick={handleRun}
          disabled={running}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#34C759] hover:bg-[#2DB84E] disabled:opacity-50 rounded-[12px] transition-all duration-200"
        >
          {running ? (
            <>
              <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              执行中...
            </>
          ) : (
            <><svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg> 运行</>
          )}
        </button>
      </div>

      {showCode && (
        <div className="p-4 overflow-x-auto max-h-[400px] overflow-y-auto">
          <pre className="text-sm leading-relaxed">
            <code className="text-[#34C759] font-mono whitespace-pre">{code}</code>
          </pre>
        </div>
      )}

      {(output || error || running) && (
        <div className="border-t border-white/5">
          <div className="bg-[#0f172a] px-4 py-1.5 flex items-center gap-2">
            <svg className="w-3 h-3 text-[#64748b]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-xs text-[#64748b]">输出</span>
          </div>
          <div className="p-4 min-h-[60px] bg-[#1e293b]">
            {running && !output && !error && (
              <div className="flex items-center gap-2 text-[#94a3b8] text-sm">
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                正在执行...
              </div>
            )}
            {error && <pre className="text-sm text-[#FF3B30] font-mono whitespace-pre-wrap">{error}</pre>}
            {output && <pre className="text-sm text-[#34C759] font-mono whitespace-pre-wrap">{output}</pre>}
          </div>
        </div>
      )}
    </div>
  );
}
