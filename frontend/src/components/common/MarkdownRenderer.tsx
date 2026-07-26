import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

function InlineCodeRunner({ code }: { code: string }) {
  const [output, setOutput] = React.useState<string | null>(null);
  const [running, setRunning] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleRun = async () => {
    setRunning(true);
    setError(null);
    setOutput(null);
    try {
      const { API } = await import('../../config/api');
      const res = await fetch(API.SANDBOX_EXECUTE || `${API.BASE_URL}/api/sandbox/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language: 'python' }),
      });
      const data = await res.json();
      if (data.error) setError(data.error);
      else setOutput(data.output || data.result || '(无输出)');
    } catch (err: any) {
      setError(err.message || '执行失败');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="mt-2">
      <button
        onClick={handleRun}
        disabled={running}
        className="btn-primary text-xs !py-1.5 !px-3"
      >
        {running ? (
          <span className="flex items-center gap-1.5">
            <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            执行中...
          </span>
        ) : (
          <span className="flex items-center gap-1.5">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
            运行
          </span>
        )}
      </button>
      {(output || error) && (
        <div className={`mt-2 p-3 rounded-[14px] text-xs font-mono whitespace-pre-wrap border ${
          error ? 'bg-[#FF3B30]/5 border-[#FF3B30]/10 text-[#FF3B30]' : 'bg-[#1e293b] border-white/5 text-[#34C759]'
        }`}>
          {error || output}
        </div>
      )}
    </div>
  );
}

export default function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  return (
    <div className={`prose prose-sm max-w-none ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          code({ node: _node, className: codeClass, children, ...props }: any) {
            const match = /language-(\w+)/.exec(codeClass || '');
            const codeString = String(children).replace(/\n$/, '');
            const isBlock = codeString.includes('\n') || !!match;

            if (isBlock) {
              const lang = match?.[1] || '';
              const isPython = lang === 'python' || lang === 'py';

              return (
                <div className="relative group rounded-[16px] overflow-hidden border border-white/10">
                  <div className="flex items-center justify-between bg-[#1e293b] px-4 py-2">
                    <span className="text-xs text-[#94a3b8] font-mono">{lang || 'code'}</span>
                  </div>
                  <pre className="!bg-[#0f172a] !rounded-none !mt-0 !p-4 overflow-x-auto m-0">
                    <code className={codeClass} {...props}>{children}</code>
                  </pre>
                  {isPython && <div className="px-4 py-2 bg-[#1e293b] border-t border-white/5"><InlineCodeRunner code={codeString} /></div>}
                </div>
              );
            }

            return (
              <code className="bg-black/[0.04] text-[#111827] px-1.5 py-0.5 rounded-[8px] text-sm font-mono" {...props}>
                {children}
              </code>
            );
          },
          pre({ children }) { return <>{children}</>; },
          h1: ({ children }) => <h1 className="text-xl font-bold text-[#111827] mt-6 mb-3">{children}</h1>,
          h2: ({ children }) => <h2 className="text-lg font-bold text-[#111827] mt-5 mb-2">{children}</h2>,
          h3: ({ children }) => <h3 className="text-base font-semibold text-[#111827] mt-4 mb-2">{children}</h3>,
          p: ({ children }) => <p className="text-sm leading-relaxed text-[#6B7280] my-2">{children}</p>,
          ul: ({ children }) => <ul className="list-disc pl-5 space-y-1 my-2 text-sm text-[#6B7280]">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1 my-2 text-sm text-[#6B7280]">{children}</ol>,
          a: ({ children, href }) => <a href={href} className="text-[#007AFF] hover:underline">{children}</a>,
          blockquote: ({ children }) => <blockquote className="border-l-4 border-[#007AFF]/30 pl-4 py-1 my-3 text-sm text-[#6B7280] bg-black/[0.02] rounded-r-[12px]">{children}</blockquote>,
          hr: () => <hr className="my-6 border-black/[0.06]" />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
