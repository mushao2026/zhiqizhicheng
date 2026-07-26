import React, { useState } from 'react';

interface StageData {
  stage_number: number;
  stage_name: string;
  learning_content: string;
  estimated_time: string;
  learning_resources: string[];
  assessment_method: string;
}

interface PathVisualProps {
  stages: StageData[];
  currentStage: number;
  onStageClick?: (stage: number) => void;
}

const PathVisual: React.FC<PathVisualProps> = ({ stages, currentStage, onStageClick }) => {
  const [expandedStage, setExpandedStage] = useState<number | null>(null);

  const getStageStatus = (stageNum: number) => {
    if (stageNum <= currentStage) return 'completed';
    if (stageNum === currentStage + 1) return 'current';
    return 'upcoming';
  };

  const handleStageClick = (stageNum: number) => {
    setExpandedStage(expandedStage === stageNum ? null : stageNum);
    onStageClick?.(stageNum);
  };

  const completedCount = stages.filter((s) => s.stage_number <= currentStage).length;
  const progressPercent = stages.length > 0 ? (completedCount / stages.length) * 100 : 0;

  return (
    <div className="space-y-0">
      {stages.map((stage, idx) => {
        const status = getStageStatus(stage.stage_number);
        const isExpanded = expandedStage === stage.stage_number;
        const isLast = idx === stages.length - 1;

        return (
          <div key={stage.stage_number} className="flex items-start">
            {/* Timeline dot + line */}
            <div className="flex flex-col items-center mr-5 flex-shrink-0">
              <div
                className={`relative flex items-center justify-center w-8 h-8 rounded-full border-2 transition-all cursor-pointer ${
                  status === 'completed' ? 'bg-[#34C759] border-[#34C759]' :
                  status === 'current' ? 'bg-[#007AFF] border-[#007AFF]' :
                  'bg-white border-black/[0.1]'
                }`}
                onClick={() => handleStageClick(stage.stage_number)}
              >
                {status === 'completed' && (
                  <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
                {status === 'current' && (
                  <>
                    <span className="absolute inline-flex h-full w-full rounded-full bg-[#007AFF] opacity-40 animate-ping" />
                    <span className="relative block w-2.5 h-2.5 bg-white rounded-full" />
                  </>
                )}
                {status === 'upcoming' && <span className="block w-2 h-2 bg-black/20 rounded-full" />}
              </div>
              {!isLast && (
                <div className={`w-0.5 flex-1 min-h-[2.5rem] ${status === 'completed' ? 'bg-[#34C759]' : 'bg-black/[0.06]'}`} />
              )}
            </div>

            {/* Stage card */}
            <div className="flex-1 pb-6 pt-0.5">
              <div
                onClick={() => handleStageClick(stage.stage_number)}
                className={`card p-4 cursor-pointer ${
                  status === 'current' ? 'ring-2 ring-[#007AFF]/20' : ''
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold text-sm text-[#111827]">
                        阶段 {stage.stage_number}: {stage.stage_name}
                      </h4>
                      {status === 'completed' && <span className="tag tag-green text-[11px]">已完成</span>}
                      {status === 'current' && <span className="tag tag-blue text-[11px] animate-pulse">进行中</span>}
                    </div>
                    <p className="text-xs text-[#6B7280] line-clamp-1">{stage.learning_content}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                    <span className="text-xs text-[#9CA3AF]">
                      <svg className="w-3.5 h-3.5 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {stage.estimated_time}
                    </span>
                    <svg className={`w-4 h-4 text-[#9CA3AF] transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-black/[0.04] space-y-3">
                    <div>
                      <p className="section-title">学习内容</p>
                      <p className="text-sm text-[#6B7280] leading-relaxed">{stage.learning_content}</p>
                    </div>
                    {stage.learning_resources && stage.learning_resources.length > 0 && (
                      <div>
                        <p className="section-title">学习资源</p>
                        <div className="flex flex-wrap gap-1.5">
                          {stage.learning_resources.map((res, i) => (
                            <span key={i} className="tag tag-gray">{res}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <p className="section-title">考核方式</p>
                      <p className="text-sm text-[#6B7280]">{stage.assessment_method}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* Progress bar */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-[#111827]">总体进度</span>
          <span className="text-sm font-medium text-[#007AFF]">{completedCount} / {stages.length} 阶段</span>
        </div>
        <div className="progress">
          <div className="progress-bar" style={{ width: `${progressPercent}%` }} />
        </div>
        <p className="text-xs text-[#9CA3AF] mt-1.5 text-right">{Math.round(progressPercent)}%</p>
      </div>
    </div>
  );
};

export default PathVisual;
