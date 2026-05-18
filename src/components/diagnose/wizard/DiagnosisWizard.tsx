'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import StepAssetSelection from '../StepAssetSelection';
import StepScriptDownload from '../StepScriptDownload';
import StepFileUpload from '../StepFileUpload';
import StepAnalysisProgress from '../StepAnalysisProgress';
import StepCompletion from '../StepCompletion';

interface DiagnosisWizardProps {
  currentStep: number;
  totalSteps: number;
  assetId?: string;
  onStepChange: (step: number) => void;
  onUploadComplete: () => void;
}

export default function DiagnosisWizard({ 
  currentStep, 
  totalSteps, 
  assetId,
  onStepChange,
  onUploadComplete 
}: DiagnosisWizardProps) {
  const router = useRouter();
  const { data: session } = useSession();

  const steps = [
    { id: 0, label: '자산 선택', icon: 'Server' },
    { id: 1, label: '스크립트 다운로드', icon: 'Download' },
    { id: 2, label: '결과 업로드', icon: 'Upload' },
    { id: 3, label: 'AI 분석', icon: 'Activity' },
    { id: 4, label: '완료', icon: 'CheckCircle' },
  ];

  const handleAssetSelect = (assetId: string) => {
    onStepChange(1);
    // Mock asset ID 저장
    localStorage.setItem('selectedAssetId', assetId);
  };

  const handleUpload = () => {
    // 분석 진행 시뮬레이션
    const progressInterval = setInterval(() => {
      let progress = 0;
      const interval = setInterval(() => {
        progress += 5;
        if (progress >= 100) {
          clearInterval(interval);
          clearInterval(progressInterval);
          onUploadComplete();
        }
      }, 50);
    }, 100);
  };

  return (
    <div className="space-y-6">
      {/* Progress Stepper */}
      <div className="flex items-center justify-between mb-6">
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
          
          return (
            <React.Fragment key={step.id}>
              <div className="flex flex-col items-center gap-2">
                <div 
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    isCompleted ? 'bg-cyan-600 text-white' :
                    isCurrent ? 'bg-slate-800 border-2 border-cyan-500 text-cyan-400' :
                    'bg-slate-800 text-slate-500'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <span className="text-xs font-medium">{step.id + 1}</span>
                  )}
                </div>
                <span 
                  className={`text-xs ${isCurrent ? 'text-cyan-400 font-medium' : 'text-slate-500'}`}
                  style={{ color: isCurrent ? '#0ea5e9' : '#64748b' }}
                >
                  {step.label}
                </span>
              </div>
              
              {/* Connector line */}
              {index < steps.length - 1 && (
                <div 
                  className={`flex-1 h-0.5 mx-2 mb-3 ${isCompleted ? 'bg-cyan-600' : 'bg-slate-800'}`}
                  style={{ background: isCompleted ? '#0ea5e9' : '#1e293b' }}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* 단계별 콘텐츠 */}
      <div className="min-h-[400px]">
        {currentStep === 0 && (
          <StepAssetSelection onSelect={handleAssetSelect} />
        )}
        
        {currentStep === 1 && assetId && (
          <StepScriptDownload assetId={assetId} onNext={() => onStepChange(2)} />
        )}
        
        {currentStep === 2 && assetId && (
          <StepFileUpload assetId={assetId} onUpload={handleUpload} />
        )}
        
        {currentStep === 3 && (
          <StepAnalysisProgress progress={Math.min(100, currentStep * 25)} />
        )}
        
        {currentStep === 4 && assetId && (
          <StepCompletion 
            assetId={assetId} 
            reportId="report_001"
            setPage={() => router.push('/diagnose/report')}
          />
        )}
      </div>

      {/* 다음 단계 버튼 */}
      {currentStep < totalSteps - 1 && (
        <button 
          onClick={() => onStepChange(currentStep + 1)}
          disabled={currentStep === 1 && !assetId}
          className="w-full rounded-lg bg-cyan-600 hover:bg-cyan-500 px-4 py-3 text-sm font-medium text-white transition-colors disabled:bg-slate-800 disabled:text-slate-500"
        >
          다음 단계
        </button>
      )}
    </div>
  );
}
