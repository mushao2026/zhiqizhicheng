import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { API } from '../config/api';

interface Message {
  role: 'user' | 'ai';
  content: string;
  timestamp: Date;
}

const XfyunChatPage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 自动滚动到底部
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 快速问题
  const quickQuestions = [
    '介绍一下人工智能',
    '用Python写一个冒泡排序',
    '解释一下机器学习',
    '如何学习编程？',
    '讲一个有趣的故事',
  ];

  // 发送消息
  const sendMessage = async () => {
    const question = inputValue.trim();
    if (!question || isLoading) return;

    // 添加用户消息
    const userMessage: Message = {
      role: 'user',
      content: question,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      // 构建历史记录
      const history = messages.map((msg) => ({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content,
      }));

      // 调用讯飞API
      const token = localStorage.getItem('token');
      const response = await axios.post(
        API.XFYUN_CHAT,
        {
          question,
          history,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data.success) {
        const aiMessage: Message = {
          role: 'ai',
          content: response.data.answer,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, aiMessage]);
      } else {
        throw new Error(response.data.message);
      }
    } catch (error: any) {
      const errorMessage: Message = {
        role: 'ai',
        content: `❌ 调用失败: ${error.response?.data?.message || error.message}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // 快速问题点击
  const handleQuickQuestion = (question: string) => {
    setInputValue(question);
    textareaRef.current?.focus();
  };

  // 清空对话
  const clearChat = () => {
    if (window.confirm('确定要清空所有对话记录吗？')) {
      setMessages([]);
    }
  };

  // 键盘事件
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#F5F7FA]">
      {/* Header */}
      <div className="bg-white border-b border-black/[0.04] px-6 py-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#111827] flex items-center gap-2">
              <svg className="w-8 h-8 text-[#007AFF]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              讯飞AI智能回答
            </h1>
            <p className="text-sm text-[#6B7280] mt-1">基于讯飞星火大模型 · 专业智能对话助手</p>
          </div>
          <button
            onClick={clearChat}
            className="btn-danger text-sm px-4 py-2"
          >
            <svg className="w-4 h-4 mr-1.5 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            清空对话
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 min-h-0">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <svg className="w-20 h-20 text-[#D1D5DB] mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <h3 className="text-2xl font-semibold text-[#111827] mb-2">开始对话</h3>
            <p className="text-[#6B7280]">向讯飞AI提问任何问题，获取智能回答</p>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`flex items-start gap-3 max-w-[70%]`}>
                  {message.role === 'ai' && (
                    <div className="w-10 h-10 rounded-2xl bg-[#007AFF] flex items-center justify-center text-white text-xl flex-shrink-0 shadow-sm">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                      </svg>
                    </div>
                  )}
                  <div
                    className={`px-5 py-3 ${
                      message.role === 'user'
                        ? 'bg-[#007AFF] text-white rounded-2xl rounded-br-sm'
                        : 'card rounded-2xl rounded-bl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{message.content}</p>
                  </div>
                  {message.role === 'user' && (
                    <div className="w-10 h-10 rounded-2xl bg-[#F5F5F7] flex items-center justify-center text-[#6B7280] text-xl flex-shrink-0 border border-black/[0.04]">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="flex items-start gap-3 max-w-[70%]">
                  <div className="w-10 h-10 rounded-2xl bg-[#007AFF] flex items-center justify-center text-white text-xl flex-shrink-0 shadow-sm">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                    </svg>
                  </div>
                  <div className="px-5 py-4 card rounded-2xl rounded-bl-sm">
                    <div className="flex gap-1.5">
                      <span className="w-2 h-2 bg-[#007AFF] rounded-full animate-bounce"></span>
                      <span className="w-2 h-2 bg-[#007AFF] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                      <span className="w-2 h-2 bg-[#007AFF] rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-black/[0.04] px-6 py-4 flex-shrink-0">
        <div className="max-w-4xl mx-auto">
          {/* Quick Questions */}
          <div className="flex gap-2 mb-3 overflow-x-auto pb-2">
            {quickQuestions.map((question, index) => (
              <button
                key={index}
                onClick={() => handleQuickQuestion(question)}
                className="px-3 py-1.5 bg-[#F5F5F7] hover:bg-[#EBF5FF] hover:text-[#007AFF] text-[#6B7280] rounded-full text-sm whitespace-nowrap transition-all"
              >
                {question}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <div className="flex gap-3">
            <textarea
              ref={textareaRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入你的问题... (Ctrl+Enter发送)"
              className="textarea flex-1"
              rows={1}
              style={{ minHeight: '50px', maxHeight: '150px' }}
            />
            <button
              onClick={sendMessage}
              disabled={!inputValue.trim() || isLoading}
              className="btn-primary"
            >
              {isLoading ? '发送中...' : '发送'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default XfyunChatPage;
