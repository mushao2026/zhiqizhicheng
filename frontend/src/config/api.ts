/**
 * API配置文件
 * 统一管理所有API端点
 *
 * 架构说明:
 * - 前端: http://localhost:5175
 * - 后端: http://localhost:8000
 */

// API基础地址
export const API_BASE_URL = 'http://localhost:8000';

// 所有API端点
export const API = {
  // Base URL
  BASE_URL: API_BASE_URL,

  // 认证相关
  AUTH_REGISTER: `${API_BASE_URL}/api/auth/register`,
  AUTH_LOGIN: `${API_BASE_URL}/api/auth/login`,
  AUTH_ME: `${API_BASE_URL}/api/auth/me`,
  AUTH_LOGOUT: `${API_BASE_URL}/api/auth/logout`,

  // 学生画像相关
  PROFILE_CREATE: `${API_BASE_URL}/api/profile/create`,
  PROFILE_GET: (userId: string) => `${API_BASE_URL}/api/profile/${userId}`,
  PROFILE_UPDATE: (userId: string) => `${API_BASE_URL}/api/profile/${userId}`,
  PROFILE_CHART: (userId: string) => `${API_BASE_URL}/api/profile/${userId}/chart`,

  // 对话相关 (DeepSeek)
  CHAT_MESSAGE: `${API_BASE_URL}/api/chat/message`,
  CHAT_HISTORY: `${API_BASE_URL}/api/chat/history`,
  CHAT_ANALYZE: `${API_BASE_URL}/api/chat/analyze`,

  // 学习路径相关
  PATH_GENERATE: `${API_BASE_URL}/api/path/generate`,
  PATH_GET: (pathId: string) => `${API_BASE_URL}/api/path/${pathId}`,
  PATH_PROGRESS: (pathId: string, stage: string) =>
    `${API_BASE_URL}/api/path/${pathId}/progress?stage=${stage}`,
  PATH_USER: (userId: string) => `${API_BASE_URL}/api/path/user/${userId}`,

  // 题库相关
  QUESTIONS_GENERATE: `${API_BASE_URL}/api/questions/generate`,
  QUESTIONS_STAGE: (pathId: string, stage: number) =>
    `${API_BASE_URL}/api/questions/stage/${pathId}/${stage}`,
  QUESTIONS_SUBMIT: `${API_BASE_URL}/api/questions/submit`,
  QUESTIONS_WRONG: `${API_BASE_URL}/api/questions/wrong`,
  QUESTIONS_REVIEW: (questionId: string) =>
    `${API_BASE_URL}/api/questions/review/${questionId}`,
  QUESTIONS_SUMMARY_REPORT: `${API_BASE_URL}/api/questions/summary-report`,
  QUESTIONS_SEND_SUMMARY_EMAIL: `${API_BASE_URL}/api/questions/send-summary-email`,

  // 资源相关
  RESOURCES_PPT: `${API_BASE_URL}/api/resources/generate-ppt`,
  RESOURCES_VIDEOS: (subject: string) =>
    `${API_BASE_URL}/api/resources/videos/${encodeURIComponent(subject)}`,
  RESOURCES_STAGE: (pathId: string, stage: number) =>
    `${API_BASE_URL}/api/resources/stage/${pathId}/${stage}`,

  // 讯飞 AI
  XFYUN_CHAT: `${API_BASE_URL}/api/xfyun/chat`,

  // 视频生成
  VIDEO_GENERATE_CREATE: `${API_BASE_URL}/api/video-generate/create`,
  VIDEO_GENERATE_STATUS: (taskId: string) =>
    `${API_BASE_URL}/api/video-generate/status/${taskId}`,
  VIDEO_GENERATE_WAIT: `${API_BASE_URL}/api/video-generate/wait`,
  VIDEO_GENERATE_SCRIPT: `${API_BASE_URL}/api/video-generate/generate-script`,

  // 多类型学习资源
  LR_COURSE_DOC: `${API_BASE_URL}/api/learning-resources/course-document`,
  LR_MINDMAP: `${API_BASE_URL}/api/learning-resources/mindmap`,
  LR_KITY_MINDMAP: `${API_BASE_URL}/api/learning-resources/kity-mindmap`,
  LR_QUESTIONS: `${API_BASE_URL}/api/learning-resources/questions`,
  LR_EXTENDED_READING: `${API_BASE_URL}/api/learning-resources/extended-reading`,
  LR_CODE_CASES: `${API_BASE_URL}/api/learning-resources/code-cases`,
  LR_ASSESSMENT_REPORT: `${API_BASE_URL}/api/learning-resources/assessment-report`,
  LR_GENERATE_ALL: `${API_BASE_URL}/api/learning-resources/generate-all`,
  LR_SEND_REPORT_EMAIL: `${API_BASE_URL}/api/learning-resources/send-report-email`,
  LR_TYPES: `${API_BASE_URL}/api/learning-resources/types`,

  // 学习视频（B站搜索）
  LEARNING_VIDEOS_SEARCH: `${API_BASE_URL}/api/learning-videos/search`,
  LEARNING_VIDEOS_EMBED: `${API_BASE_URL}/api/learning-videos/embed`,

  // 数字人
  VIRTUAL_HUMAN_START: `${API_BASE_URL}/api/virtual-human/start`,
  VIRTUAL_HUMAN_SAY: `${API_BASE_URL}/api/virtual-human/say`,
  VIRTUAL_HUMAN_PING: `${API_BASE_URL}/api/virtual-human/ping`,
  VIRTUAL_HUMAN_STOP: `${API_BASE_URL}/api/virtual-human/stop`,

  // 多Agent流式协作
  AGENT_GENERATE: `${API_BASE_URL}/api/agent/generate`,
  AGENT_LIST: `${API_BASE_URL}/api/agent/agents`,

  // 管理后台
  ADMIN_USERS: `${API_BASE_URL}/api/admin/users`,
  ADMIN_USER_DETAIL: (userId: string) => `${API_BASE_URL}/api/admin/users/${userId}`,
  ADMIN_USER_TOGGLE: (userId: string) => `${API_BASE_URL}/api/admin/users/${userId}/toggle`,
  ADMIN_STATS: `${API_BASE_URL}/api/admin/stats`,
  ADMIN_DASHBOARD: `${API_BASE_URL}/api/admin/dashboard`,

  // 代码沙箱
  SANDBOX_EXECUTE: `${API_BASE_URL}/api/sandbox/execute`,
  SANDBOX_LANGUAGES: `${API_BASE_URL}/api/sandbox/languages`,

  // 学情分析
  ANALYTICS_DASHBOARD: `${API_BASE_URL}/api/analytics/dashboard`,
  ANALYTICS_TREND: (days: number) => `${API_BASE_URL}/api/analytics/trend?days=${days}`,
  ANALYTICS_KNOWLEDGE_MASTERY: `${API_BASE_URL}/api/analytics/knowledge-mastery`,

  // 艾宾浩斯复习
  REVIEW_DUE: `${API_BASE_URL}/api/review/due`,
  REVIEW_SUBMIT: `${API_BASE_URL}/api/review/submit`,
  REVIEW_VARIANT: `${API_BASE_URL}/api/review/variant`,

  // 语音识别
  VOICE_RECOGNIZE: `${API_BASE_URL}/api/voice/recognize`,

  // AI代码审查
  CODE_REVIEW_ANALYZE: `${API_BASE_URL}/api/code-review/analyze`,

  // PPT报告
  PPT_REPORT_GENERATE: `${API_BASE_URL}/api/ppt-report/generate`,

  // 自适应难度
  QUESTIONS_ADAPTIVE_DIFFICULTY: (knowledgePoint: string) =>
    `${API_BASE_URL}/api/questions/adaptive-difficulty/${encodeURIComponent(knowledgePoint)}`,

  // 健康检查
  HEALTH: `${API_BASE_URL}/health`,

  // 知识图谱
  KNOWLEDGE_GRAPH: `${API_BASE_URL}/api/knowledge-graph/graph`,
  KNOWLEDGE_GRAPH_ORDER: (target: string) => `${API_BASE_URL}/api/knowledge-graph/learning-order?target=${encodeURIComponent(target)}`,
  KNOWLEDGE_GRAPH_MERMAID: `${API_BASE_URL}/api/knowledge-graph/mermaid`,
  KNOWLEDGE_GRAPH_STATS: `${API_BASE_URL}/api/knowledge-graph/stats`,

  // 语音合成(TTS)
  TTS_SYNTHESIZE: `${API_BASE_URL}/api/tts/synthesize`,
};

// 默认请求配置
export const DEFAULT_CONFIG = {
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
};

// 获取认证头
export const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    ...DEFAULT_CONFIG.headers,
    Authorization: token ? `Bearer ${token}` : '',
  };
};

export default {
  API,
  API_BASE_URL,
  DEFAULT_CONFIG,
  getAuthHeaders,
};
