import React, { useState } from 'react';
import axios from 'axios';
import { API } from '../../config/api';

interface LoginFormProps {
  userType: 'student' | 'admin';
  onSuccess: (user: any) => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ userType, onSuccess }) => {
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await axios.post(API.AUTH_LOGIN, {
        username: formData.username,
        password: formData.password,
      });

      const token = response.data.access_token;
      if (token) {
        localStorage.setItem('token', token);
        const userResponse = await axios.get(API.AUTH_ME, {
          headers: { Authorization: `Bearer ${token}` },
        });
        onSuccess(userResponse.data);
      } else {
        setError('登录失败');
      }
    } catch (err: any) {
      if (err.response) {
        setError(err.response.data?.detail || '登录失败');
      } else if (err.request) {
        setError('服务器无响应，请检查后端服务是否启动');
      } else {
        setError(err.message || '未知错误');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-[#111827]">用户名</label>
        <input
          type="text"
          name="username"
          value={formData.username}
          onChange={handleChange}
          placeholder={userType === 'student' ? '请输入学号或用户名' : '请输入管理员账号'}
          required
          className="input"
        />
      </div>

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-[#111827]">密码</label>
        <input
          type="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          placeholder="请输入密码"
          required
          className="input"
        />
      </div>

      {error && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-[14px] bg-[#FF3B30]/5 border border-[#FF3B30]/10">
          <svg className="w-4 h-4 text-[#FF3B30] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-sm text-[#FF3B30] font-medium">{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="btn-primary w-full py-3"
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            登录中...
          </span>
        ) : '登录'}
      </button>

      <div className="text-center">
        <a href="#" onClick={(e) => e.preventDefault()} className="text-sm text-[#9CA3AF] hover:text-[#007AFF] transition-colors">
          忘记密码？
        </a>
      </div>
    </form>
  );
};

export default LoginForm;
