import React from 'react';
import { useNavigate } from 'react-router-dom';

const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex flex-col items-center justify-center px-4 animate-fadeInUp">
      {/* 大号 404 数字，渐变色，半透明背景 */}
      <div className="relative mb-6">
        <span
          className="text-[12rem] md:text-[16rem] font-black leading-none select-none
                     bg-gradient-to-br from-blue-200 to-purple-200 bg-clip-text text-transparent"
        >
          404
        </span>
      </div>

      {/* 标题 */}
      <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
        页面未找到
      </h1>

      {/* 说明 */}
      <p className="text-lg text-gray-600 mb-10 text-center max-w-md">
        您访问的页面不存在或已被移除
      </p>

      {/* 操作按钮 */}
      <div className="flex flex-col sm:flex-row gap-4">
        <button
          onClick={() => navigate('/')}
          className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white
                     text-lg font-semibold rounded-lg hover:from-blue-700 hover:to-purple-700
                     transition-all transform hover:scale-105 shadow-lg"
        >
          返回首页
        </button>
        <button
          onClick={() => navigate(-1)}
          className="px-8 py-3 bg-white text-blue-600 text-lg font-semibold rounded-lg
                     hover:bg-gray-50 transition-all border-2 border-blue-600"
        >
          返回上一页
        </button>
      </div>
    </div>
  );
};

export default NotFoundPage;
