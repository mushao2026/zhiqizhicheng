/**
 * useAgentStream - 消费后端多Agent SSE流式接口的React Hook
 *
 * 使用 fetch API + ReadableStream 解析 SSE，逐事件更新状态。
 * 支持 agent_chunk 累积、currentAgent 切换、orchestration_complete 结果提取。
 */

import { useCallback, useRef, useState } from 'react';
import { API } from '../config/api';

/* ------------------------------------------------------------------ */
/*  类型定义                                                          */
/* ------------------------------------------------------------------ */

export interface AgentEvent {
  event: string;
  agent: string;
  data?: any;
  message?: string;
  timestamp?: string;
}

export interface AgentStreamState {
  status: 'idle' | 'connecting' | 'streaming' | 'complete' | 'error';
  events: AgentEvent[];
  agentOutputs: Record<string, string>; // agent_name -> 累积文本（流式拼接）
  currentAgent: string | null;          // 当前活跃Agent，用于UI高亮
  results: Record<string, any> | null;  // 最终汇总结果
  error: string | null;
}

interface GenerateParams {
  topic: string;
  resourceType?: string; // 默认 "all"
  knowledgeLevel?: number; // 默认 5
  learningStyle?: string; // 默认 "综合"
}

/* ------------------------------------------------------------------ */
/*  初始状态                                                          */
/* ------------------------------------------------------------------ */

const initialState: AgentStreamState = {
  status: 'idle',
  events: [],
  agentOutputs: {},
  currentAgent: null,
  results: null,
  error: null,
};

/* ------------------------------------------------------------------ */
/*  Hook                                                              */
/* ------------------------------------------------------------------ */

export function useAgentStream() {
  const [state, setState] = useState<AgentStreamState>(initialState);
  const abortRef = useRef<AbortController | null>(null);

  /**
   * 启动 SSE 流
   */
  const startStream = useCallback(async (params: GenerateParams) => {
    // 重置状态
    setState({
      ...initialState,
      status: 'connecting',
    });

    const controller = new AbortController();
    abortRef.current = controller;

    const token = localStorage.getItem('token');

    try {
      const response = await fetch(`${API.BASE_URL}/api/agent/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          topic: params.topic,
          resource_type: params.resourceType ?? 'all',
          knowledge_level: params.knowledgeLevel ?? 5,
          learning_style: params.learningStyle ?? '综合',
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`HTTP ${response.status}: ${text}`);
      }

      // 流式读取：fetch + ReadableStream 解析SSE协议
      const reader = response.body?.getReader();
      if (!reader) throw new Error('无法获取响应流');

      const decoder = new TextDecoder();
      let buffer = '';

      setState((prev) => ({ ...prev, status: 'streaming' }));

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        // SSE行解析：按换行分割，提取"data: "前缀的JSON事件
        const lines = buffer.split('\n');
        // 最后一段可能不完整，保留到下一次
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data: ')) continue;

          const jsonStr = trimmed.slice(6); // 去掉 "data: " 前缀
          let event: AgentEvent;
          try {
            event = JSON.parse(jsonStr);
          } catch {
            continue; // 跳过解析失败的行
          }

          setState((prev) => {
            const newEvents = [...prev.events, event];
            const updates: Partial<AgentStreamState> = {
              events: newEvents,
            };

            // agent_chunk: 流式文本累积到对应Agent的输出缓冲区（实现打字机效果）
            if (event.event === 'agent_chunk' && event.agent) {
              const current = prev.agentOutputs[event.agent] ?? '';
              updates.agentOutputs = {
                ...prev.agentOutputs,
                [event.agent]: current + (event.data ?? event.message ?? ''),
              };
            }

            // agent_start / agent_thinking: 切换当前活跃Agent
            if (
              event.event === 'agent_start' ||
              event.event === 'agent_thinking'
            ) {
              updates.currentAgent = event.agent;
            }

            // agent_complete: 标记该Agent完成，不再高亮
            if (event.event === 'agent_complete') {
              if (prev.currentAgent === event.agent) {
                updates.currentAgent = null;
              }
              // 将最终结果写入 agentOutputs
              if (event.data) {
                const finalText =
                  typeof event.data === 'string'
                    ? event.data
                    : JSON.stringify(event.data, null, 2);
                updates.agentOutputs = {
                  ...(updates.agentOutputs ?? prev.agentOutputs),
                  [event.agent]: finalText,
                };
              }
            }

            // orchestration_complete: 所有Agent完成，提取最终结果
            if (event.event === 'orchestration_complete') {
              updates.status = 'complete';
              updates.results = event.data ?? null;
              updates.currentAgent = null;
            }

            return { ...prev, ...updates };
          });
        }
      }

      // 流正常结束，如果还没有 orchestration_complete，手动标记完成
      setState((prev) => {
        if (prev.status === 'streaming') {
          return { ...prev, status: 'complete' };
        }
        return prev;
      });
    } catch (err: any) {
      if (err.name === 'AbortError') return; // 用户主动取消
      setState((prev) => ({
        ...prev,
        status: 'error',
        error: err.message ?? '未知错误',
      }));
    } finally {
      abortRef.current = null;
    }
  }, []);

  /**
   * 停止当前流
   */
  const stopStream = useCallback(() => {
    abortRef.current?.abort();
    setState((prev) => ({
      ...prev,
      status: 'idle',
      currentAgent: null,
    }));
  }, []);

  return { state, startStream, stopStream };
}
