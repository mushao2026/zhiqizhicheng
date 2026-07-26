import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { User, BookOpen, Target, Clock, Award, Zap, AlertTriangle, Heart, Bot, BarChart3, Lightbulb, ChevronDown, Pencil, X, Check, Save, GraduationCap, School, Hash, Layers, Sparkles } from 'lucide-react';
import ProfileVisualization from '../components/profile/ProfileVisualization';
import DynamicAvatar from '../components/common/DynamicAvatar';
import { API } from '../config/api';

interface ProfileData {
  id: string;
  name: string;
  age: number;
  grade: string;
  school: string;
  major: string;
  learning_style: string;
  knowledge_level: number;
  learning_goal: string;
  profile_data?: any;
}

interface EditFormData {
  name: string;
  age: number;
  grade: string;
  school: string;
  major: string;
  learning_style: string;
  knowledge_level: number;
  learning_goal: string;
}

const learningStyles = [
  { value: 'visual', label: '视觉型 - 喜欢通过看图、图表学习' },
  { value: 'auditory', label: '听觉型 - 喜欢通过听讲学习' },
  { value: 'kinesthetic', label: '动手型 - 喜欢通过实践操作学习' },
  { value: 'reading', label: '阅读型 - 喜欢通过阅读文字学习' },
  { value: '综合', label: '综合型 - 多种方式结合学习' },
];

const grades = [
  '小学', '初中', '高中', '大一', '大二', '大三', '大四',
  '研一', '研二', '研三', '博士', '已工作'
];

function getLearningStyleAdvice(style?: string): string {
  const map: Record<string, string> = {
    visual: '你偏好视觉学习，系统会为你推荐图表丰富的文档和思维导图类资源。',
    auditory: '你偏好听觉学习，系统会为你推荐视频讲解和音频内容。',
    kinesthetic: '你偏好动手实践，系统会为你推荐代码案例和实操练习。',
    reading: '你偏好阅读学习，系统会为你推荐详细的文字文档和拓展阅读材料。',
    '综合': '你采用综合学习方式，系统会为你均衡推荐各类学习资源。',
  };
  return map[style || '综合'] || map['综合'];
}

function getKnowledgeLevelAdvice(level?: number): string {
  if (!level) return '暂无知识水平数据。';
  if (level <= 3) return `你的知识水平为${level}/10（入门级），系统会从基础概念开始，循序渐进地安排学习内容。`;
  if (level <= 6) return `你的知识水平为${level}/10（中级），系统会平衡基础巩固和进阶拓展。`;
  return `你的知识水平为${level}/10（高级），系统会为你安排深度内容和高难度练习。`;
}

const ProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<EditFormData>({
    name: '',
    age: 18,
    grade: '',
    school: '',
    major: '',
    learning_style: 'visual',
    knowledge_level: 5,
    learning_goal: '',
  });
  const [saveMessage, setSaveMessage] = useState('');
  const [dimensions, setDimensions] = useState([
    { name: '知识掌握', value: 60, max: 100 },
    { name: '学习态度', value: 70, max: 100 },
    { name: '实践能力', value: 50, max: 100 },
    { name: '理解深度', value: 55, max: 100 },
    { name: '学习效率', value: 65, max: 100 },
    { name: '进步速度', value: 60, max: 100 },
  ]);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const userId = localStorage.getItem('userId');
      const token = localStorage.getItem('token');
      if (!userId || !token) {
        setLoading(false);
        return;
      }

      const response = await axios.get(API.PROFILE_GET(userId), {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data) {
        setProfile(response.data);
        setFormData({
          name: response.data.name || '',
          age: response.data.age || 18,
          grade: response.data.grade || '',
          school: response.data.school || '',
          major: response.data.major || '',
          learning_style: response.data.learning_style || 'visual',
          knowledge_level: response.data.knowledge_level || 5,
          learning_goal: response.data.learning_goal || '',
        });
        // 加载已有的维度数据
        if (response.data.profile_data?.dimensions) {
          setDimensions(response.data.profile_data.dimensions);
        }
      }
    } catch (err: any) {
      if (err.response?.status === 404) {
        console.log('画像不存在，需要创建');
      } else {
        console.error('获取画像失败:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    setSaveMessage('');
    try {
      const userId = localStorage.getItem('userId');
      const token = localStorage.getItem('token');
      if (!userId || !token) return;

      await axios.put(
        API.PROFILE_UPDATE(userId),
        { ...formData, profile_data: { ...profile?.profile_data, dimensions } },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSaveMessage('画像更新成功！');
      setIsEditing(false);
      // 刷新画像数据
      await fetchProfile();
    } catch (err: any) {
      setSaveMessage('保存失败: ' + (err.response?.data?.detail || err.message));
    } finally {
      setSaving(false);
      setTimeout(() => setSaveMessage(''), 3000);
    }
  };

  const handleInputChange = (field: keyof EditFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-5 animate-fadeIn">
        <div className="w-10 h-10 border-[3px] border-[var(--line-soft)] border-t-[var(--accent)] rounded-full animate-spin" />
        <p className="text-sm text-[var(--ink-soft)] font-medium">加载学生画像中...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex justify-center items-center py-16 animate-fadeIn">
        <div className="card p-12 max-w-md text-center">
          <div className="w-16 h-16 rounded-full bg-[var(--accent-soft)] flex items-center justify-center mx-auto mb-5">
            <User className="w-7 h-7 text-[var(--accent)]" />
          </div>
          <h2 className="text-xl font-semibold text-[var(--ink-strong)] mb-2">还没有学生画像</h2>
          <p className="text-sm text-[var(--ink-body)] leading-relaxed mb-7">
            请先完成注册并填写学习信息，系统将为你生成个性化学习画像
          </p>
          <button
            className="btn-primary"
            onClick={() => window.location.href = '/auth'}
          >
            前往注册
          </button>
        </div>
      </div>
    );
  }

  const visualizationData = {
    learningStyle: profile.learning_style || 'visual',
    knowledgeLevel: profile.knowledge_level >= 7 ? 'advanced' : profile.knowledge_level >= 4 ? 'intermediate' : 'beginner',
    dailyStudyTime: 60,
    motivationLevel: profile.knowledge_level || 5,
    learningPace: 'medium' as const,
    learningGoals: profile.learning_goal ? [profile.learning_goal] : [],
    weaknesses: [],
    preferredSubjects: [profile.major || ''],
    profile_data: profile.profile_data,
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 animate-fadeIn">
      {/* 页面头部 - Apple style hero */}
      <div className="card overflow-hidden mb-6 sm:mb-8 p-0">
        <div className="relative overflow-hidden px-6 sm:px-8 pt-8 sm:pt-10 pb-24 sm:pb-28">
          <div className="absolute inset-0">
            <img src="/images/profile-bg.jpg" alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-br from-[var(--accent)]/92 via-[#0066D6]/90 to-[#5856D6]/92" />
          </div>
          <div className="absolute inset-0 bg-dot-grid opacity-20" />
          <div className="absolute inset-0 pointer-events-none" style={{
            background: 'radial-gradient(circle at 0% 0%, rgba(255,255,255,0.15) 0%, transparent 50%), radial-gradient(circle at 100% 100%, rgba(255,255,255,0.08) 0%, transparent 40%)'
          }} />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-4">
            <DynamicAvatar name={profile.name || 'Student'} size={80} className="ring-2 ring-white/25" />
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-1">
                {profile.name || '未命名'}
              </h1>
              <p className="text-sm sm:text-base text-white/75 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{profile.school || '未知学校'}</span>
                <span className="w-1 h-1 rounded-full bg-white/30 inline-block" />
                <span>{profile.major || '未知专业'}</span>
                <span className="w-1 h-1 rounded-full bg-white/30 inline-block" />
                <span>{profile.grade || '未知年级'}</span>
              </p>
            </div>
          </div>

          <button
            className="absolute bottom-6 sm:bottom-8 right-6 sm:right-8 z-10 inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-btn)] bg-white/20 backdrop-blur-md text-white text-sm font-semibold border border-white/25 hover:bg-white/30 transition-all duration-300 cursor-pointer"
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? <X className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
            {isEditing ? '取消编辑' : '编辑画像'}
          </button>
        </div>
      </div>

      {/* 编辑表单 */}
      {isEditing && (
        <div className="card p-6 sm:p-8 mb-6 sm:mb-8 animate-scaleIn">
          <div className="flex items-center gap-3 mb-7">
            <div className="w-9 h-9 rounded-full bg-[var(--accent-soft)] flex items-center justify-center">
              <Pencil className="w-4 h-4 text-[var(--accent)]" />
            </div>
            <h3 className="text-lg font-semibold text-[var(--ink-strong)]">编辑学生画像</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--ink-body)] uppercase tracking-wider">姓名</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className="input"
                placeholder="你的姓名"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--ink-body)] uppercase tracking-wider">年龄</label>
              <input
                type="number"
                value={formData.age}
                onChange={(e) => handleInputChange('age', parseInt(e.target.value) || 0)}
                className="input"
                min={1} max={100}
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--ink-body)] uppercase tracking-wider">年级</label>
              <select
                value={formData.grade}
                onChange={(e) => handleInputChange('grade', e.target.value)}
                className="select"
              >
                <option value="">选择年级</option>
                {grades.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--ink-body)] uppercase tracking-wider">学校</label>
              <input
                type="text"
                value={formData.school}
                onChange={(e) => handleInputChange('school', e.target.value)}
                className="input"
                placeholder="学校名称"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--ink-body)] uppercase tracking-wider">专业</label>
              <input
                type="text"
                value={formData.major}
                onChange={(e) => handleInputChange('major', e.target.value)}
                className="input"
                placeholder="所学专业"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--ink-body)] uppercase tracking-wider">学习风格</label>
              <select
                value={formData.learning_style}
                onChange={(e) => handleInputChange('learning_style', e.target.value)}
                className="select"
              >
                {learningStyles.map(ls => (
                  <option key={ls.value} value={ls.value}>{ls.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--ink-body)] uppercase tracking-wider">
                知识水平: {formData.knowledge_level}/10
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="1" max="10"
                  value={formData.knowledge_level}
                  onChange={(e) => handleInputChange('knowledge_level', parseInt(e.target.value))}
                  className="flex-1 h-2 rounded-full appearance-none cursor-pointer bg-[var(--line-soft)] accent-[var(--accent)] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--accent)] [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer"
                />
                <span className="tag tag-blue min-w-[32px] text-center">
                  {formData.knowledge_level}
                </span>
              </div>
            </div>
            <div className="md:col-span-2 space-y-2">
              <label className="block text-xs font-semibold text-[var(--ink-body)] uppercase tracking-wider">学习目标</label>
              <textarea
                value={formData.learning_goal}
                onChange={(e) => handleInputChange('learning_goal', e.target.value)}
                className="textarea"
                rows={3}
                placeholder="描述你的学习目标..."
              />
            </div>
          </div>

          {/* 6维度滑块编辑器 */}
          <hr className="divider my-6" />
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-full bg-[var(--accent-soft)] flex items-center justify-center">
                <BarChart3 className="w-4 h-4 text-[var(--accent)]" />
              </div>
              <h4 className="text-base font-semibold text-[var(--ink-strong)]">学习维度评估</h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {dimensions.map((dim, index) => (
                <div key={dim.name} className="flex items-center gap-3 sm:gap-4">
                  <span className="w-16 text-xs font-semibold text-[var(--ink-body)] shrink-0">{dim.name}</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={dim.value}
                    onChange={(e) => {
                      const newDims = [...dimensions];
                      newDims[index] = { ...dim, value: parseInt(e.target.value) };
                      setDimensions(newDims);
                    }}
                    className="flex-1 h-2 rounded-full appearance-none cursor-pointer bg-[var(--line-soft)] accent-[var(--accent)] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--accent)] [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer"
                  />
                  <span className="w-8 text-right text-xs font-semibold text-[var(--ink-strong)]">{dim.value}</span>
                </div>
              ))}
            </div>
          </div>

          <hr className="divider my-6" />
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <button
              onClick={handleSaveProfile}
              disabled={saving}
              className="btn-primary"
            >
              {saving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  保存画像
                </>
              )}
            </button>
            {saveMessage && (
              <span className={`text-sm font-medium flex items-center gap-1.5 ${
                saveMessage.includes('成功') ? 'text-[var(--success)]' : 'text-[var(--danger)]'
              }`}>
                {saveMessage.includes('成功') ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                {saveMessage}
              </span>
            )}
          </div>
        </div>
      )}

      {/* 画像可视化 */}
      <ProfileVisualization profile={visualizationData} />

      {/* 推荐依据区域 */}
      <div className="card p-6 sm:p-8 mt-6 sm:mt-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-full bg-[var(--accent-soft)] flex items-center justify-center">
            <Lightbulb className="w-4 h-4 text-[var(--accent)]" />
          </div>
          <h3 className="text-lg font-semibold text-[var(--ink-strong)]">AI推荐依据</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          <div className="rounded-[20px] p-5 bg-gradient-to-br from-[var(--accent-soft)] to-white border border-[var(--line-soft)]">
            <div className="flex items-center gap-2.5 mb-2.5">
              <div className="w-8 h-8 rounded-full bg-[var(--accent-soft)] flex items-center justify-center">
                <BookOpen className="w-3.5 h-3.5 text-[var(--accent)]" />
              </div>
              <h4 className="text-sm font-semibold text-[var(--ink-strong)]">基于你的学习风格</h4>
            </div>
            <p className="text-xs sm:text-sm text-[var(--ink-body)] leading-relaxed ml-[42px]">
              {getLearningStyleAdvice(profile?.learning_style)}
            </p>
          </div>

          <div className="rounded-[20px] p-5 bg-gradient-to-br from-[rgba(175,82,222,0.06)] to-white border border-[var(--line-soft)]">
            <div className="flex items-center gap-2.5 mb-2.5">
              <div className="w-8 h-8 rounded-full bg-[rgba(175,82,222,0.1)] flex items-center justify-center">
                <Award className="w-3.5 h-3.5 text-[#AF52DE]" />
              </div>
              <h4 className="text-sm font-semibold text-[var(--ink-strong)]">基于你的知识水平</h4>
            </div>
            <p className="text-xs sm:text-sm text-[var(--ink-body)] leading-relaxed ml-[42px]">
              {getKnowledgeLevelAdvice(profile?.knowledge_level)}
            </p>
          </div>

          <div className="rounded-[20px] p-5 bg-gradient-to-br from-[rgba(52,199,89,0.06)] to-white border border-[var(--line-soft)]">
            <div className="flex items-center gap-2.5 mb-2.5">
              <div className="w-8 h-8 rounded-full bg-[rgba(52,199,89,0.1)] flex items-center justify-center">
                <AlertTriangle className="w-3.5 h-3.5 text-[var(--success)]" />
              </div>
              <h4 className="text-sm font-semibold text-[var(--ink-strong)]">重点关注领域</h4>
            </div>
            <div className="ml-[42px] flex flex-wrap gap-2">
              {(profile?.profile_data?.weaknesses || []).map((w: string, i: number) => (
                <span key={i} className="tag tag-green">{w}</span>
              ))}
              {(!profile?.profile_data?.weaknesses?.length) && (
                <span className="text-xs sm:text-sm text-[var(--ink-soft)]">暂无薄弱环节数据</span>
              )}
            </div>
          </div>

          <div className="rounded-[20px] p-5 bg-gradient-to-br from-[rgba(255,149,0,0.06)] to-white border border-[var(--line-soft)]">
            <div className="flex items-center gap-2.5 mb-2.5">
              <div className="w-8 h-8 rounded-full bg-[rgba(255,149,0,0.1)] flex items-center justify-center">
                <Heart className="w-3.5 h-3.5 text-[var(--warning)]" />
              </div>
              <h4 className="text-sm font-semibold text-[var(--ink-strong)]">兴趣领域</h4>
            </div>
            <div className="ml-[42px] flex flex-wrap gap-2">
              {(profile?.profile_data?.interests || []).map((interest: string, i: number) => (
                <span key={i} className="tag tag-orange">{interest}</span>
              ))}
              {(!profile?.profile_data?.interests?.length) && (
                <span className="text-xs sm:text-sm text-[var(--ink-soft)]">暂无兴趣数据，请多与AI对话以完善画像</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
