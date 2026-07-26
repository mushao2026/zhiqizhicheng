import React from 'react';

const AVATAR_COLORS = [
  { bg: 'linear-gradient(135deg, #007AFF, #5856D6)', label: 'blue' },
  { bg: 'linear-gradient(135deg, #34C759, #30D158)', label: 'green' },
  { bg: 'linear-gradient(135deg, #FF9500, #FF9F0A)', label: 'orange' },
  { bg: 'linear-gradient(135deg, #AF52DE, #BF5AF2)', label: 'purple' },
  { bg: 'linear-gradient(135deg, #FF2D55, #FF375F)', label: 'pink' },
  { bg: 'linear-gradient(135deg, #5AC8FA, #64D2FF)', label: 'teal' },
  { bg: 'linear-gradient(135deg, #5856D6, #6B6BF0)', label: 'indigo' },
  { bg: 'linear-gradient(135deg, #FF6482, #FF8FA3)', label: 'rose' },
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

interface DynamicAvatarProps {
  name: string;
  size?: number;
  className?: string;
  imageUrl?: string;
}

export default function DynamicAvatar({ name, size = 40, className = '', imageUrl }: DynamicAvatarProps) {
  const colorIndex = hashString(name || 'User') % AVATAR_COLORS.length;
  const color = AVATAR_COLORS[colorIndex];
  const initials = (name || 'U')
    .split(' ')
    .map(s => s.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2);

  if (imageUrl) {
    return (
      <div
        className={`rounded-full overflow-hidden flex-shrink-0 shadow-sm ${className}`}
        style={{ width: size, height: size }}
      >
        <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
      </div>
    );
  }

  return (
    <div
      className={`rounded-full flex items-center justify-center flex-shrink-0 font-bold text-white shadow-sm ${className}`}
      style={{ width: size, height: size, background: color.bg, fontSize: size * 0.38 }}
      title={name}
    >
      {initials}
    </div>
  );
}
