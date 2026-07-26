import React, { useState } from 'react';
import axios from 'axios';
import { API } from '../../config/api';

interface RegisterFormProps {
  userType: 'student' | 'admin';
  onSuccess: (user: any) => void;
}

interface StudentProfileData {
  username: string;
  password: string;
  confirmPassword: string;
  name: string;
  email: string;
  phone: string;
  age: number;
  grade: string;
  school: string;
  major: string;
  learningStyle: string;
  knowledgeLevel: string;
  learningGoals: string[];
  weaknesses: string[];
  dailyStudyTime: number;
  preferredSubjects: string[];
  learningPace: string;
  motivationLevel: number;
}

const RegisterForm: React.FC<RegisterFormProps> = ({ userType, onSuccess }) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState<StudentProfileData>({
    username: '', password: '', confirmPassword: '', name: '', email: '', phone: '',
    age: 18, grade: '', school: '', major: '',
    learningStyle: 'visual', knowledgeLevel: 'beginner',
    learningGoals: [], weaknesses: [], dailyStudyTime: 60,
    preferredSubjects: [], learningPace: 'medium', motivationLevel: 5,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setError('');
  };

  const handleMultiSelect = (field: keyof StudentProfileData, value: string) => {
    const currentValues = formData[field] as string[];
    setFormData({
      ...formData,
      [field]: currentValues.includes(value) ? currentValues.filter(v => v !== value) : [...currentValues, value],
    });
  };

  const validateStep1 = () => {
    if (!formData.username || !formData.password || !formData.name) { setError('请填写所有必填项'); return false; }
    if (formData.password !== formData.confirmPassword) { setError('两次密码输入不一致'); return false; }
    if (formData.password.length < 6) { setError('密码长度至少6位'); return false; }
    return true;
  };

  const validateStep2 = () => {
    if (userType === 'student') {
      if (!formData.grade || !formData.school || !formData.major) { setError('请填写所有必填项'); return false; }
    }
    return true;
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    setStep(step + 1);
    setError('');
  };

  const handlePrev = () => { setStep(step - 1); setError(''); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const registerResponse = await axios.post(API.AUTH_REGISTER, {
        username: formData.username, password: formData.password, email: formData.email, role: userType,
      });

      const token = registerResponse.data.access_token;
      const userId = registerResponse.data.user?.id;
      if (!token || !userId) { setError('注册失败，请重试'); setLoading(false); return; }

      localStorage.setItem('token', token);

      if (userType === 'student') {
        await axios.post(
          API.PROFILE_CREATE,
          {
            name: formData.name, age: formData.age, grade: formData.grade,
            school: formData.school, major: formData.major,
            learning_style: formData.learningStyle,
            knowledge_level: parseInt(formData.knowledgeLevel === 'beginner' ? '3' : formData.knowledgeLevel === 'intermediate' ? '6' : '9'),
            learning_goal: formData.learningGoals.join(', '),
            profile_data: {
              goals: formData.learningGoals, weaknesses: formData.weaknesses,
              daily_study_time: formData.dailyStudyTime, preferred_subjects: formData.preferredSubjects,
              learning_pace: formData.learningPace, motivation_level: formData.motivationLevel,
            },
          },
          { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
        );
      }

      onSuccess({ id: userId, username: formData.username, role: userType });
    } catch (err: any) {
      if (err.response) setError(err.response.data?.detail || '注册失败');
      else if (err.request) setError('服务器无响应，请检查后端服务是否启动');
      else setError(err.message || '未知错误');
    } finally {
      setLoading(false);
    }
  };

  const totalSteps = userType === 'student' ? 3 : 2;

  const inputClass = "input";
  const selectClass = "select";
  const tagSelectClass = (selected: boolean) =>
    `px-3.5 py-2 rounded-[14px] text-sm font-medium border cursor-pointer transition-all duration-200 ${
      selected
        ? 'bg-[#007AFF]/10 border-[#007AFF]/30 text-[#007AFF]'
        : 'bg-white border-black/[0.06] text-[#6B7280] hover:border-[#007AFF]/30 hover:text-[#007AFF]'
    }`;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Step indicator */}
      <div className="flex items-center justify-center gap-2">
        {Array.from({ length: totalSteps }, (_, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold transition-all duration-300 ${
              step > i + 1 ? 'bg-[#34C759] text-white' :
              step === i + 1 ? 'bg-[#007AFF] text-white' : 'bg-black/[0.04] text-[#9CA3AF]'
            }`}>{i + 1}</div>
            <span className={`text-xs font-medium ${
              step === i + 1 ? 'text-[#111827]' : 'text-[#9CA3AF]'
            }`}>
              {i === 0 && '基本信息'}
              {i === 1 && (userType === 'student' ? '学习信息' : '确认信息')}
              {i === 2 && '学习画像'}
            </span>
            {i < totalSteps - 1 && <div className="w-6 h-px bg-black/[0.06]" />}
          </div>
        ))}
      </div>

      {/* Step 1: Basic Info */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#111827]">用户名 <span className="text-[#FF3B30]">*</span></label>
            <input type="text" name="username" value={formData.username} onChange={handleChange} placeholder="请输入用户名" required className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#111827]">姓名 <span className="text-[#FF3B30]">*</span></label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="请输入真实姓名" required className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#111827]">密码 <span className="text-[#FF3B30]">*</span></label>
              <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="至少6位" required className={inputClass} />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#111827]">确认密码 <span className="text-[#FF3B30]">*</span></label>
              <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} placeholder="再次输入" required className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#111827]">邮箱</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="请输入邮箱" className={inputClass} />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#111827]">手机号</label>
              <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="请输入手机号" className={inputClass} />
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Learning Info */}
      {step === 2 && (
        userType === 'admin' ? (
          <div className="card p-8 text-center">
            <div className="flex items-center justify-center mx-auto h-12 w-12 rounded-[16px] bg-[#34C759]/10 text-[#34C759] mb-4">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-sm text-[#6B7280]">管理员账号无需填写额外信息</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-[#111827]">年龄 <span className="text-[#FF3B30]">*</span></label>
                <input type="number" name="age" value={formData.age} onChange={handleChange} min="10" max="100" className={inputClass} />
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-[#111827]">年级 <span className="text-[#FF3B30]">*</span></label>
                <select name="grade" value={formData.grade} onChange={handleChange} required className={selectClass}>
                  <option value="">请选择</option>
                  {['大一','大二','大三','大四','研一','研二','研三'].map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#111827]">学校 <span className="text-[#FF3B30]">*</span></label>
              <input type="text" name="school" value={formData.school} onChange={handleChange} placeholder="请输入学校名称" required className={inputClass} />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#111827]">专业 <span className="text-[#FF3B30]">*</span></label>
              <input type="text" name="major" value={formData.major} onChange={handleChange} placeholder="请输入专业名称" required className={inputClass} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-[#111827]">学习风格</label>
                <select name="learningStyle" value={formData.learningStyle} onChange={handleChange} className={selectClass}>
                  <option value="visual">视觉型（图表、视频）</option>
                  <option value="auditory">听觉型（讲解、音频）</option>
                  <option value="kinesthetic">动手型（实践、操作）</option>
                  <option value="reading">阅读型（文字、文档）</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-[#111827]">知识水平</label>
                <select name="knowledgeLevel" value={formData.knowledgeLevel} onChange={handleChange} className={selectClass}>
                  <option value="beginner">初学者</option>
                  <option value="intermediate">中级</option>
                  <option value="advanced">高级</option>
                </select>
              </div>
            </div>
          </div>
        )
      )}

      {/* Step 3: Profile (student only) */}
      {step === 3 && userType === 'student' && (
        <div className="space-y-5">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-[#111827]">学习目标（可多选）</label>
            <div className="flex flex-wrap gap-2">
              {['掌握机器学习','提升编程能力','准备考研','找实习工作','学术研究','兴趣爱好'].map(goal => (
                <button key={goal} type="button" onClick={() => handleMultiSelect('learningGoals', goal)} className={tagSelectClass(formData.learningGoals.includes(goal))}>
                  {goal}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-[#111827]">薄弱环节（可多选）</label>
            <div className="flex flex-wrap gap-2">
              {['数学基础','编程基础','算法理论','项目实践','英语阅读','时间管理'].map(w => (
                <button key={w} type="button" onClick={() => handleMultiSelect('weaknesses', w)} className={tagSelectClass(formData.weaknesses.includes(w))}>
                  {w}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-[#111827]">偏好科目（可多选）</label>
            <div className="flex flex-wrap gap-2">
              {['数学','计算机','物理','英语','经济','管理'].map(s => (
                <button key={s} type="button" onClick={() => handleMultiSelect('preferredSubjects', s)} className={tagSelectClass(formData.preferredSubjects.includes(s))}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-[#111827]">每日学习时间：{formData.dailyStudyTime} 分钟</label>
            <input type="range" name="dailyStudyTime" value={formData.dailyStudyTime} onChange={handleChange} min="30" max="480" step="30"
              className="w-full h-1.5 bg-black/[0.06] rounded-full appearance-none cursor-pointer accent-[#007AFF]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#111827]">学习节奏</label>
              <select name="learningPace" value={formData.learningPace} onChange={handleChange} className={selectClass}>
                <option value="slow">慢速（稳扎稳打）</option>
                <option value="medium">中速（循序渐进）</option>
                <option value="fast">快速（快速迭代）</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#111827]">学习动力：{formData.motivationLevel} 分</label>
              <input type="range" name="motivationLevel" value={formData.motivationLevel} onChange={handleChange} min="1" max="10" step="1"
                className="w-full h-1.5 bg-black/[0.06] rounded-full appearance-none cursor-pointer accent-[#007AFF]" />
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-[14px] bg-[#FF3B30]/5 border border-[#FF3B30]/10">
          <svg className="w-4 h-4 text-[#FF3B30] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-sm text-[#FF3B30] font-medium">{error}</span>
        </div>
      )}

      {/* Buttons */}
      <div className="flex gap-3">
        {step > 1 && (
          <button type="button" onClick={handlePrev} className="btn-tertiary flex-1 py-3">
            上一步
          </button>
        )}
        {step < totalSteps ? (
          <button type="button" onClick={handleNext} className="btn-primary flex-1 py-3">
            下一步
          </button>
        ) : (
          <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                注册中...
              </span>
            ) : '完成注册'}
          </button>
        )}
      </div>
    </form>
  );
};

export default RegisterForm;
