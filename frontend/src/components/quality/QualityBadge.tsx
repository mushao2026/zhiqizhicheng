import React, { useState } from 'react';

interface QualityBadgeProps {
  score: number;
  dimensions?: Record<string, number>;
  suggestions?: string[];
}

function getScoreMeta(score: number): { color: string; bg: string; label: string } {
  if (score >= 80) return { color: '#34C759', bg: 'bg-[#34C759]/5 border-[#34C759]/20', label: '优秀' };
  if (score >= 60) return { color: '#FF9500', bg: 'bg-[#FF9500]/5 border-[#FF9500]/20', label: '良好' };
  return { color: '#FF3B30', bg: 'bg-[#FF3B30]/5 border-[#FF3B30]/20', label: '需改进' };
}

function ScoreCircle({ score }: { score: number }) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  const meta = getScoreMeta(score);

  return (
    <div className="relative w-16 h-16 flex items-center justify-center">
      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="rgba(0,0,0,0.06)" strokeWidth="5" />
        <circle cx="32" cy="32" r={radius} fill="none" stroke={meta.color} strokeWidth="5" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference - progress} className="transition-all duration-700 ease-out" />
      </svg>
      <span className="absolute text-sm font-bold" style={{ color: meta.color }}>{score}</span>
    </div>
  );
}

function getDimensionLabel(key: string): string {
  const labels: Record<string, string> = {
    completeness: '完整性', accuracy: '准确性', relevance: '相关性',
    clarity: '清晰度', depth: '深度', creativity: '创意性',
    structure: '结构性', coverage: '覆盖面',
  };
  return labels[key] || key;
}

function DimensionBar({ label, value }: { label: string; value: number }) {
  const barColor = value >= 80 ? '#34C759' : value >= 60 ? '#FF9500' : '#FF3B30';

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-[#6B7280] w-16 shrink-0">{label}</span>
      <div className="flex-1 h-2 bg-black/[0.06] rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${value}%`, backgroundColor: barColor }} />
      </div>
      <span className="text-xs font-medium text-[#111827] w-8 text-right">{value}</span>
    </div>
  );
}

export default function QualityBadge({ score, dimensions, suggestions }: QualityBadgeProps) {
  const [expanded, setExpanded] = useState(false);
  const hasDetails = (dimensions && Object.keys(dimensions).length > 0) || (suggestions && suggestions.length > 0);
  const meta = getScoreMeta(score);

  return (
    <div className={`inline-block rounded-[20px] border transition-all ${meta.bg} ${expanded ? 'p-4' : 'p-2'}`}>
      <div className={`flex items-center gap-3 ${hasDetails ? 'cursor-pointer' : ''}`} onClick={() => hasDetails && setExpanded(!expanded)}>
        <ScoreCircle score={score} />
        <div>
          <div className="text-lg font-bold text-[#111827]">{score} 分</div>
          <div className="text-xs text-[#6B7280]">{meta.label}</div>
        </div>
        {hasDetails && (
          <svg className={`w-4 h-4 text-[#9CA3AF] transition-transform ml-auto ${expanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </div>

      {expanded && (
        <div className="mt-4 space-y-3">
          {dimensions && Object.keys(dimensions).length > 0 && (
            <div className="space-y-2">
              <h4 className="section-title">维度评分</h4>
              {Object.entries(dimensions).map(([key, value]) => (
                <DimensionBar key={key} label={getDimensionLabel(key)} value={value} />
              ))}
            </div>
          )}
          {suggestions && suggestions.length > 0 && (
            <div>
              <h4 className="section-title">改进建议</h4>
              <ul className="space-y-1">
                {suggestions.map((s, i) => (
                  <li key={i} className="text-xs text-[#6B7280] flex items-start gap-1.5">
                    <svg className="w-3.5 h-3.5 text-[#FF9500] shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
