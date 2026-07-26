import React from 'react';

interface SkeletonLoaderProps {
  type?: 'document' | 'questions' | 'code' | 'default';
}

function SkeletonBlock({ className = '' }: { className?: string }) {
  return <div className={`apple-skeleton ${className}`} />;
}

function DocumentSkeleton() {
  return (
    <div className="space-y-4 p-6">
      <SkeletonBlock className="h-6 w-2/3" />
      <SkeletonBlock className="h-4 w-full" />
      <SkeletonBlock className="h-4 w-5/6" />
      <SkeletonBlock className="h-4 w-4/6" />
      <div className="pt-4"><SkeletonBlock className="h-5 w-1/3" /></div>
      <SkeletonBlock className="h-4 w-full" />
      <SkeletonBlock className="h-4 w-3/4" />
      <div className="pt-2"><SkeletonBlock className="h-40 w-full" /></div>
      <SkeletonBlock className="h-4 w-full" />
      <SkeletonBlock className="h-4 w-2/3" />
    </div>
  );
}

function QuestionsSkeleton() {
  return (
    <div className="space-y-6 p-6">
      {[1, 2, 3].map((i) => (
        <div key={i} className="space-y-3">
          <SkeletonBlock className="h-5 w-3/4" />
          <div className="space-y-2 pl-4">
            <SkeletonBlock className="h-4 w-2/3" />
            <SkeletonBlock className="h-4 w-1/2" />
            <SkeletonBlock className="h-4 w-3/5" />
            <SkeletonBlock className="h-4 w-2/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

function CodeSkeleton() {
  return (
    <div className="p-6 space-y-3">
      <SkeletonBlock className="h-5 w-1/4" />
      <div className="bg-[#1e293b] rounded-[16px] p-4 space-y-2">
        <SkeletonBlock className="h-3 w-3/4 bg-white/5" />
        <SkeletonBlock className="h-3 w-1/2 bg-white/5" />
        <SkeletonBlock className="h-3 w-5/6 bg-white/5" />
        <SkeletonBlock className="h-3 w-2/3 bg-white/5" />
        <SkeletonBlock className="h-3 w-1/3 bg-white/5" />
        <SkeletonBlock className="h-3 w-4/5 bg-white/5" />
      </div>
      <SkeletonBlock className="h-4 w-1/3" />
      <div className="bg-[#1e293b] rounded-[16px] p-4 space-y-2">
        <SkeletonBlock className="h-3 w-2/3 bg-white/5" />
        <SkeletonBlock className="h-3 w-4/5 bg-white/5" />
        <SkeletonBlock className="h-3 w-1/2 bg-white/5" />
      </div>
    </div>
  );
}

function DefaultSkeleton() {
  return (
    <div className="space-y-3 p-6">
      <SkeletonBlock className="h-5 w-1/2" />
      <SkeletonBlock className="h-4 w-full" />
      <SkeletonBlock className="h-4 w-5/6" />
      <SkeletonBlock className="h-4 w-3/4" />
      <SkeletonBlock className="h-4 w-2/3" />
    </div>
  );
}

export default function SkeletonLoader({ type = 'default' }: SkeletonLoaderProps) {
  switch (type) {
    case 'document': return <DocumentSkeleton />;
    case 'questions': return <QuestionsSkeleton />;
    case 'code': return <CodeSkeleton />;
    default: return <DefaultSkeleton />;
  }
}
