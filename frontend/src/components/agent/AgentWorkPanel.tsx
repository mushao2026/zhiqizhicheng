import React, { useState } from 'react';
import {
  Bot,
  BrainCircuit,
  CheckCircle2,
  Code2,
  FileText,
  GitBranch,
  GraduationCap,
  Map,
  MessageSquare,
  Network,
  Radio,
  Route,
  ScrollText,
  Terminal,
  UserRound,
} from 'lucide-react';

interface AgentEvent {
  event: string;
  agent: string;
  data?: any;
  message?: string;
  timestamp?: string;
}

interface AgentStreamState {
  status: 'idle' | 'connecting' | 'streaming' | 'complete' | 'error';
  events: AgentEvent[];
  agentOutputs: Record<string, string>;
  currentAgent: string | null;
  results: Record<string, any> | null;
  error: string | null;
}

interface AgentWorkPanelProps {
  streamState: AgentStreamState;
}

type PanelTab = 'terminal' | 'thinking' | 'discussion';
type AgentStatus = 'idle' | 'active' | 'done';

const AGENT_META: Record<string, { icon: React.ElementType; label: string; tone: string }> = {
  profile_agent: { icon: UserRound, label: '数据采集', tone: 'from-violet-500 to-indigo-500' },
  data_collector_agent: { icon: UserRound, label: '数据采集', tone: 'from-violet-500 to-indigo-500' },
  doc_agent: { icon: FileText, label: '岗位分析', tone: 'from-sky-500 to-blue-600' },
  job_analysis_agent: { icon: FileText, label: '岗位分析', tone: 'from-sky-500 to-blue-600' },
  mindmap_agent: { icon: GitBranch, label: '能力抽取', tone: 'from-emerald-500 to-teal-500' },
  skill_extract_agent: { icon: GitBranch, label: '能力抽取', tone: 'from-emerald-500 to-teal-500' },
  question_agent: { icon: ScrollText, label: '图谱构建', tone: 'from-amber-500 to-orange-500' },
  graph_build_agent: { icon: ScrollText, label: '图谱构建', tone: 'from-amber-500 to-orange-500' },
  code_agent: { icon: Code2, label: '演化分析', tone: 'from-cyan-500 to-blue-500' },
  evolution_agent: { icon: Code2, label: '演化分析', tone: 'from-cyan-500 to-blue-500' },
  path_agent: { icon: Route, label: '匹配推荐', tone: 'from-pink-500 to-rose-500' },
  match_agent: { icon: Route, label: '匹配推荐', tone: 'from-pink-500 to-rose-500' },
  tutor_agent: { icon: GraduationCap, label: '报告生成', tone: 'from-indigo-500 to-purple-500' },
  report_agent: { icon: GraduationCap, label: '报告生成', tone: 'from-indigo-500 to-purple-500' },
  orchestrator: { icon: Network, label: '编排器', tone: 'from-slate-700 to-slate-950' },
};

const STATUS_LABELS: Record<AgentStreamState['status'], { text: string; className: string }> = {
  idle: { text: '空闲', className: 'bg-slate-100 text-slate-600 border-slate-200' },
  connecting: { text: '连接中', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  streaming: { text: '生成中', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  complete: { text: '已完成', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  error: { text: '异常', className: 'bg-red-50 text-red-700 border-red-200' },
};

const tabItems: Array<{ key: PanelTab; label: string; icon: React.ElementType }> = [
  { key: 'terminal', label: '输出终端', icon: Terminal },
  { key: 'thinking', label: '思考链', icon: BrainCircuit },
  { key: 'discussion', label: '协作流', icon: MessageSquare },
];

function getAgentMeta(agentId: string) {
  return AGENT_META[agentId] || { icon: Bot, label: agentId || '未知 Agent', tone: 'from-slate-500 to-slate-700' };
}

function getAgentStatus(
  agentId: string,
  currentAgent: string | null,
  agentOutputs: Record<string, string>,
  status: string
): AgentStatus {
  if (currentAgent === agentId && (status === 'streaming' || status === 'connecting')) return 'active';
  if (agentOutputs[agentId]) return 'done';
  return 'idle';
}

function formatTime(timestamp?: string) {
  return timestamp ? new Date(timestamp).toLocaleTimeString('zh-CN') : '--:--:--';
}

export default function AgentWorkPanel({ streamState }: AgentWorkPanelProps) {
  const { status, events, agentOutputs, currentAgent, error } = streamState;
  const [activeTab, setActiveTab] = useState<PanelTab>('terminal');
  const [thinkingExpanded, setThinkingExpanded] = useState<Record<string, boolean>>({});
  const statusInfo = STATUS_LABELS[status] || STATUS_LABELS.idle;
  const activeMeta = currentAgent ? getAgentMeta(currentAgent) : null;
  const currentOutput = currentAgent ? agentOutputs[currentAgent] || '' : '';
  const completedCount = Object.keys(agentOutputs).length;
  const agentEntries = Object.entries(AGENT_META);

  const timelineEvents = events.filter(
    (event) => event.event === 'agent_chunk' || event.event === 'agent_start' || event.event === 'agent_complete'
  );

  const thinkingEvents = events.filter(
    (event) =>
      event.event === 'agent_thinking' ||
      event.event === 'agent_start' ||
      event.event === 'agent_reasoning' ||
      event.event === 'agent_chunk'
  );

  const agentThinkingChain: Record<string, Array<{ step: string; content: string; timestamp?: string }>> = {};
  thinkingEvents.forEach((event) => {
    if (!agentThinkingChain[event.agent]) agentThinkingChain[event.agent] = [];
    if (event.event === 'agent_start') {
      agentThinkingChain[event.agent].push({
        step: '接收任务',
        content: event.message || '读取上下文，准备执行。',
        timestamp: event.timestamp,
      });
    } else if (event.event === 'agent_thinking' || event.event === 'agent_reasoning') {
      agentThinkingChain[event.agent].push({
        step: '策略判断',
        content: event.message || event.data?.reasoning || '分析任务结构和输出策略。',
        timestamp: event.timestamp,
      });
    } else if (event.event === 'agent_chunk') {
      agentThinkingChain[event.agent].push({
        step: '生成输出',
        content: event.message || '持续生成内容。',
        timestamp: event.timestamp,
      });
    }
  });

  if (Object.keys(agentThinkingChain).length === 0 && completedCount > 0) {
    Object.entries(agentOutputs).forEach(([agentId, output]) => {
      agentThinkingChain[agentId] = [
        { step: '接收任务', content: `执行 ${getAgentMeta(agentId).label} 任务。` },
        { step: '组织结果', content: output.slice(0, 220) + (output.length > 220 ? '...' : '') },
      ];
    });
  }

  const discussions: Array<{ from: string; to: string; message: string; timestamp?: string; type: 'handoff' | 'done' }> = [];
  events.forEach((event, index) => {
    if (event.event === 'agent_start' && index > 0) {
      const previousComplete = events.slice(0, index).reverse().find((item) => item.event === 'agent_complete');
      if (previousComplete && previousComplete.agent !== event.agent) {
        discussions.push({
          from: previousComplete.agent,
          to: event.agent,
          message: `${getAgentMeta(previousComplete.agent).label} 的输出已交接给 ${getAgentMeta(event.agent).label}`,
          timestamp: event.timestamp,
          type: 'handoff',
        });
      }
    }
    if (event.event === 'agent_complete') {
      discussions.push({
        from: event.agent,
        to: 'orchestrator',
        message: `${getAgentMeta(event.agent).label} 已完成产出，等待编排器整合。`,
        timestamp: event.timestamp,
        type: 'done',
      });
    }
  });

  const visibleDiscussions = discussions.length > 0
    ? discussions
    : completedCount > 0
      ? Object.keys(agentOutputs).slice(0, 4).map((agentId) => ({
          from: agentId,
          to: 'orchestrator',
          message: `${getAgentMeta(agentId).label} 已生成可用结果。`,
          timestamp: undefined,
          type: 'done' as const,
        }))
      : [];

  return (
    <section className="glass-panel-strong overflow-hidden rounded-[30px]">
      <div className="border-b border-indigo-100/80 bg-white/55 px-5 py-5 md:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/80 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-indigo-700">
              <Radio className="h-3.5 w-3.5" />
              Agent Control
            </div>
            <h2 className="text-2xl font-bold text-slate-950">多 Agent 协作面板</h2>
            <p className="mt-1 text-sm text-slate-500">实时查看 Agent 状态、流式输出、思考步骤和结果交接。</p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:min-w-[360px]">
            <div className="rounded-[18px] border border-slate-100 bg-white/85 px-4 py-3 shadow-sm">
              <div className="text-[11px] text-slate-500">总 Agent</div>
              <div className="mt-1 text-xl font-bold text-slate-950">{agentEntries.length}</div>
            </div>
            <div className="rounded-[18px] border border-slate-100 bg-white/85 px-4 py-3 shadow-sm">
              <div className="text-[11px] text-slate-500">已完成</div>
              <div className="mt-1 text-xl font-bold text-emerald-600">{completedCount}</div>
            </div>
            <div className={`rounded-[18px] border px-4 py-3 shadow-sm ${statusInfo.className}`}>
              <div className="text-[11px] opacity-75">状态</div>
              <div className="mt-1 text-lg font-bold">{statusInfo.text}</div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mx-5 mt-5 rounded-[18px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="p-5 md:p-6">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {agentEntries.map(([agentId, meta]) => {
            const Icon = meta.icon;
            const agentStatus = getAgentStatus(agentId, currentAgent, agentOutputs, status);
            return (
              <div
                key={agentId}
                className={`rounded-[22px] border bg-white/86 p-4 shadow-sm transition-all duration-200 ${
                  agentStatus === 'active'
                    ? 'border-indigo-300 shadow-[0_18px_34px_rgba(79,70,229,0.16)]'
                    : agentStatus === 'done'
                      ? 'border-emerald-200'
                      : 'border-slate-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${meta.tone} text-white shadow-sm`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-slate-900">{meta.label}</div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <span className={`h-2 w-2 rounded-full ${
                        agentStatus === 'active' ? 'animate-pulse bg-indigo-500' : agentStatus === 'done' ? 'bg-emerald-500' : 'bg-slate-300'
                      }`} />
                      {agentStatus === 'active' ? '运行中' : agentStatus === 'done' ? '已完成' : '等待中'}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto rounded-[20px] border border-slate-100 bg-white/70 p-2 scrollbar-hide">
          {tabItems.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex min-w-fit flex-1 cursor-pointer items-center justify-center gap-2 rounded-[16px] px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
                  active ? 'bg-slate-950 text-white shadow-sm' : 'text-slate-600 hover:bg-white hover:text-slate-950'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'terminal' && (
          <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1fr_320px]">
            <div className="overflow-hidden rounded-[24px] bg-slate-950 shadow-[0_18px_46px_rgba(15,23,42,0.18)]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Terminal className="h-4 w-4" />
                  {activeMeta ? `${activeMeta.label} 输出` : '等待输出'}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
              </div>
              <div className="min-h-[280px] max-h-[480px] overflow-y-auto p-5 font-mono text-sm">
                {currentOutput ? (
                  <div className="whitespace-pre-wrap break-words leading-7 text-emerald-200">
                    {currentOutput}
                    {status === 'streaming' && <span className="ml-1 inline-block h-4 w-2 animate-pulse bg-emerald-300" />}
                  </div>
                ) : (
                  <div className="text-slate-500">
                    {status === 'idle' ? '等待任务启动...' : status === 'connecting' ? '正在建立 SSE 连接...' : '暂无流式输出'}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-[24px] border border-slate-100 bg-white/86 p-4 shadow-sm">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                <Map className="h-4 w-4 text-indigo-600" />
                执行时间线
              </h3>
              <div className="max-h-[450px] space-y-3 overflow-y-auto pr-1">
                {timelineEvents.length > 0 ? timelineEvents.map((event, index) => {
                  const meta = getAgentMeta(event.agent);
                  const Icon = meta.icon;
                  return (
                    <div key={`${event.agent}-${event.event}-${index}`} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
                          <Icon className="h-4 w-4" />
                        </div>
                        {index < timelineEvents.length - 1 && <div className="mt-1 h-full min-h-5 w-px bg-indigo-100" />}
                      </div>
                      <div className="min-w-0 pb-2">
                        <div className="text-xs font-semibold text-slate-900">{meta.label}</div>
                        <div className="mt-0.5 text-[11px] text-slate-400">{formatTime(event.timestamp)}</div>
                        <div className="mt-1 truncate text-xs text-slate-500">
                          {event.event === 'agent_start' ? '开始执行' : event.event === 'agent_complete' ? '执行完成' : event.message || '生成中'}
                        </div>
                      </div>
                    </div>
                  );
                }) : (
                  <div className="rounded-[18px] border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-400">
                    运行后显示事件时间线
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'thinking' && (
          <div className="mt-5 max-h-[560px] space-y-3 overflow-y-auto pr-1">
            {Object.keys(agentThinkingChain).length > 0 ? Object.entries(agentThinkingChain).map(([agentId, chain]) => {
              const meta = getAgentMeta(agentId);
              const Icon = meta.icon;
              const expanded = thinkingExpanded[agentId] !== false;
              return (
                <div key={agentId} className="overflow-hidden rounded-[22px] border border-slate-100 bg-white/88 shadow-sm">
                  <button
                    onClick={() => setThinkingExpanded((prev) => ({ ...prev, [agentId]: !expanded }))}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left transition-colors duration-200 hover:bg-indigo-50/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br ${meta.tone} text-white`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900">{meta.label}</div>
                        <div className="text-xs text-slate-500">{chain.length} 个步骤</div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-indigo-600">{expanded ? '收起' : '展开'}</span>
                  </button>
                  {expanded && (
                    <div className="border-t border-slate-100 px-5 py-4">
                      <div className="space-y-4">
                        {chain.map((step, index) => (
                          <div key={`${step.step}-${index}`} className="grid grid-cols-[32px_1fr] gap-3">
                            <div className="flex flex-col items-center">
                              <div className={`flex h-8 w-8 items-center justify-center rounded-2xl text-xs font-bold ${
                                index === chain.length - 1 ? 'bg-emerald-50 text-emerald-700' : 'bg-indigo-50 text-indigo-700'
                              }`}>
                                {index === chain.length - 1 ? <CheckCircle2 className="h-4 w-4" /> : index + 1}
                              </div>
                              {index < chain.length - 1 && <div className="mt-1 h-full min-h-5 w-px bg-slate-200" />}
                            </div>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-slate-900">{step.step}</span>
                                <span className="text-[11px] text-slate-400">{formatTime(step.timestamp)}</span>
                              </div>
                              <p className="mt-1 text-sm leading-6 text-slate-600">{step.content}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            }) : (
              <div className="rounded-[24px] border border-dashed border-slate-200 bg-white/70 px-6 py-12 text-center text-sm text-slate-400">
                等待 Agent 启动后显示思考链
              </div>
            )}
          </div>
        )}

        {activeTab === 'discussion' && (
          <div className="mt-5 max-h-[560px] space-y-4 overflow-y-auto pr-1">
            {visibleDiscussions.length > 0 ? visibleDiscussions.map((discussion, index) => {
              const fromMeta = getAgentMeta(discussion.from);
              const toMeta = getAgentMeta(discussion.to);
              const FromIcon = fromMeta.icon;
              const ToIcon = toMeta.icon;
              return (
                <div key={`${discussion.from}-${discussion.to}-${index}`} className="rounded-[24px] border border-slate-100 bg-white/88 p-4 shadow-sm">
                  <div className="mb-3 flex items-center gap-2 text-xs text-slate-500">
                    <span className={`flex h-8 w-8 items-center justify-center rounded-2xl bg-gradient-to-br ${fromMeta.tone} text-white`}>
                      <FromIcon className="h-4 w-4" />
                    </span>
                    <span className="font-semibold text-slate-900">{fromMeta.label}</span>
                    <span className="text-slate-300">→</span>
                    <span className={`flex h-8 w-8 items-center justify-center rounded-2xl bg-gradient-to-br ${toMeta.tone} text-white`}>
                      <ToIcon className="h-4 w-4" />
                    </span>
                    <span className="font-semibold text-slate-900">{toMeta.label}</span>
                    <span className="ml-auto">{formatTime(discussion.timestamp)}</span>
                  </div>
                  <p className="text-sm leading-7 text-slate-700">{discussion.message}</p>
                </div>
              );
            }) : (
              <div className="rounded-[24px] border border-dashed border-slate-200 bg-white/70 px-6 py-12 text-center text-sm text-slate-400">
                等待 Agent 产生交接事件
              </div>
            )}

            {status === 'complete' && completedCount > 0 && (
              <div className="rounded-[24px] border border-emerald-200 bg-emerald-50 px-5 py-4">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  最终整合完成
                </div>
                <p className="mt-2 text-sm text-emerald-700">全部 {completedCount} 个 Agent 的结果已进入最终输出区。</p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
