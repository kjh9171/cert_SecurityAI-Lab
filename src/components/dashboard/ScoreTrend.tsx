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
      <div className="py-8 text-center text-sm text-white/30">
        데이터가 없습니다.
      </div>
    );
  }

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="name" tick={{ fill: '#71717a', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.12)' }} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fill: '#71717a', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.12)' }} tickLine={false} />
          <Tooltip 
            contentStyle={{ fontSize: '12px', backgroundColor: '#17171a', borderColor: 'rgba(255,255,255,0.1)', color: '#ededef' }}
            itemStyle={{ fontSize: '12px', color: '#ededef' }}
            labelStyle={{ color: '#a1a1aa' }}
          />
          <Line type="monotone" dataKey="score" stroke="#EDEDEF" strokeWidth={2} dot={{ r: 2, fill: '#EDEDEF' }} name="평균 점수" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
