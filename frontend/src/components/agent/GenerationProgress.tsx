import React from 'react';

interface Step {
  name: string;
  icon: string;
  status: 'pending' | 'active' | 'complete';
}

interface GenerationProgressProps {
  steps: Step[];
}

export default function GenerationProgress({ steps }: GenerationProgressProps) {
  if (!steps || steps.length === 0) return null;

  return (
    <div className="flex flex-col gap-0 py-2">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;

        return (
          <div key={index} className="flex items-start gap-3">
            {/* 左侧：圆圈 + 竖线 */}
            <div className="flex flex-col items-center">
              {/* 状态圆圈 */}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0 transition-all duration-300 ${
                  step.status === 'complete'
                    ? 'bg-green-500 text-white'
                    : step.status === 'active'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-200 text-gray-400'
                }`}
              >
                {step.status === 'complete' ? (
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                ) : step.status === 'active' ? (
                  <svg
                    className="w-4 h-4 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                ) : (
                  <span className="text-xs">{step.icon}</span>
                )}
              </div>

              {/* 连接竖线 */}
              {!isLast && (
                <div
                  className={`w-0.5 h-8 transition-colors duration-300 ${
                    step.status === 'complete' ? 'bg-green-400' : 'bg-gray-200'
                  }`}
                />
              )}
            </div>

            {/* 右侧：步骤信息 */}
            <div className="pt-1.5 pb-2">
              <p
                className={`text-sm font-medium transition-colors duration-300 ${
                  step.status === 'complete'
                    ? 'text-green-700'
                    : step.status === 'active'
                    ? 'text-blue-700'
                    : 'text-gray-400'
                }`}
              >
                {step.icon} {step.name}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {step.status === 'complete'
                  ? '已完成'
                  : step.status === 'active'
                  ? '进行中...'
                  : '等待中'}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
