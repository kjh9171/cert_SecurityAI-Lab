'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { Check, Server, Download, Upload, Activity, CheckCircle } from 'lucide-react';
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
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const steps = [
    { id: 0, label: '자산 선택', Icon: Server },
    { id: 1, label: '스크립트 다운로드', Icon: Download },
    { id: 2, label: '결과 업로드', Icon: Upload },
    { id: 3, label: 'AI 분석', Icon: Activity },
    { id: 4, label: '완료', Icon: CheckCircle },
  ];

  // 분석 진행 시뮬레이션
  useEffect(() => {
    if (!isAnalyzing) return;

    const timer = setInterval(() => {
      setAnalysisProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setIsAnalyzing(false);
          onUploadComplete();
          return 100;
        }
        return prev + 2;
      });
    }, 60);

    return () => clearInterval(timer);
  }, [isAnalyzing, onUploadComplete]);

  const handleAssetSelect = (selectedAssetId: string) => {
    onStepChange(1);
    localStorage.setItem('selectedAssetId', selectedAssetId);
  };

  const handleStartAnalysis = () => {
    setAnalysisProgress(0);
    setIsAnalyzing(true);
    onStepChange(3);
  };

  return (
    <div className="space-y-6">
      {/* Progress Stepper */}
      <div className="flex items-center justify-between mb-6">
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
          const IconComponent = step.Icon;
          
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
                    <IconComponent className="h-5 w-5" />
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
          <StepFileUpload 
            assetId={assetId} 
            onUpload={handleStartAnalysis} 
          />
        )}
        
        {currentStep === 3 && (
          <StepAnalysisProgress progress={analysisProgress} />
        )}
        
        {currentStep === 4 && assetId && (
          <StepCompletion 
            assetId={assetId} 
            reportId="report_001"
            setPage={() => router.push('/diagnose/report')}
          />
        )}
      </div>
    </div>
  );
}
