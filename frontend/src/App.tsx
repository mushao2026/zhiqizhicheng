import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import ErrorBoundary from './components/common/ErrorBoundary';
import { ToastProvider } from './components/common/Toast';
import LoadingSpinner from './components/common/LoadingSpinner';

// 懒加载页面组件
const HomePage = lazy(() => import('./pages/HomePage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const DashboardLayout = lazy(() => import('./components/DashboardLayout'));
const NewProfilePage = lazy(() => import('./pages/NewProfilePage'));
const WorkspacePage = lazy(() => import('./pages/WorkspacePage'));
const LearningPathPage = lazy(() => import('./pages/LearningPathPage'));
const QuestionBankPage = lazy(() => import('./pages/QuestionBankPage'));
const ResourcesPage = lazy(() => import('./pages/ResourcesPage'));
const WrongQuestionsPage = lazy(() => import('./pages/WrongQuestionsPage'));
const XfyunChatPage = lazy(() => import('./pages/XfyunChatPage'));
const LearningVideosPage = lazy(() => import('./pages/LearningVideosPage'));
const VirtualHumanPage = lazy(() => import('./pages/VirtualHumanPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const AdminQuestionBankPage = lazy(() => import('./pages/AdminQuestionBankPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const AnalyticsDashboardPage = lazy(() => import('./pages/AnalyticsDashboardPage'));
const KnowledgeGraphPage = lazy(() => import('./pages/KnowledgeGraphPage'));

function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <Router>
          <Suspense fallback={<LoadingSpinner fullScreen text="加载中..." />}>
            <Routes>
            {/* 公开页面 */}
            <Route path="/" element={<HomePage />} />
            <Route path="/auth" element={<AuthPage />} />

            {/* 需要登录的页面 */}
            <Route path="/app" element={<DashboardLayout />}>
              <Route index element={<Navigate to="/app/profile" replace />} />
              <Route path="profile" element={<NewProfilePage />} />
              <Route path="workspace" element={<WorkspacePage />} />
              <Route path="learning-path" element={<LearningPathPage />} />
              <Route path="questions" element={<QuestionBankPage />} />
              <Route path="resources" element={<ResourcesPage />} />
              <Route path="wrong-questions" element={<WrongQuestionsPage />} />
              <Route path="xfyun-chat" element={<XfyunChatPage />} />
              <Route path="learning-videos" element={<LearningVideosPage />} />
              <Route path="virtual-human" element={<VirtualHumanPage />} />
              <Route path="admin" element={<AdminPage />} />
              <Route path="admin-questions" element={<AdminQuestionBankPage />} />
              <Route path="analytics" element={<AnalyticsDashboardPage />} />
              <Route path="knowledge-graph" element={<KnowledgeGraphPage />} />
            </Route>

            {/* 404 兜底路由 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          </Suspense>
        </Router>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
