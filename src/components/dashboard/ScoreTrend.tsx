'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface ScoreTrendProps {
  data: Array<{ month: string; year: number; averageScore: number }> | null;
}

export function ScoreTrend({ data }: ScoreTrendProps) {
  const chartData = data?.map(item => ({
    name: `${item.month + 1}월`,
    score: item.averageScore,
  }));

  if (!chartData || chartData.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-[#888888]">
        데이터가 없습니다.
      </div>
    );
  }

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef0f2" />
          <XAxis dataKey="name" tick={{ fill: '#71717a', fontSize: 11 }} axisLine={{ stroke: '#e5e7eb' }} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fill: '#71717a', fontSize: 11 }} axisLine={{ stroke: '#e5e7eb' }} tickLine={false} />
          <Tooltip 
            contentStyle={{ fontSize: '12px', backgroundColor: '#ffffff', borderColor: '#e5e7eb', color: '#1a1a1a' }}
            itemStyle={{ fontSize: '12px', color: '#1a1a1a' }}
            labelStyle={{ color: '#737373' }}
          />
          <Line type="monotone" dataKey="score" stroke="#03C75A" strokeWidth={2} dot={{ r: 2, fill: '#03C75A' }} name="평균 점수" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
