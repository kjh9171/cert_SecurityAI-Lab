'use client';

import { useState } from 'react';
import { Button } from '@/app/(app)/ui/Button';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState(1);

  return (
    <div>
      <h1>Step {step}</h1>
      <Button onClick={() => setStep(s => s + 1)} variant="primary">Next</Button>
    </div>
  );
}