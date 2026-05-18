'use client';

import { Check, ChevronRight } from 'lucide-react';

interface StepProps {
  icon: string;
  label: string;
  completed?: boolean;
}

export default function Step({ icon, label, completed }: StepProps) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div 
        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
          completed ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-500'
        }`}
      >
        {completed ? (
          <Check className="h-5 w-5" />
        ) : (
          <span className="text-xs font-medium">{icon}</span>
        )}
      </div>
      <span 
        className={`text-xs ${completed ? 'text-cyan-400 font-medium' : 'text-slate-500'}`}
        style={{ color: completed ? '#0ea5e9' : '#64748b', fontWeight: completed ? 500 : 400 }}
      >
        {label}
      </span>
    </div>
  );
}
