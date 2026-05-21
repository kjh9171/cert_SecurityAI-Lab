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
      <div className="text-center py-8 text-neutral-textSecondary">
        데이터가 없습니다.
      </div>
    );
  }

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis domain={[0, 100]} />
          <Tooltip 
            contentStyle={{ fontSize: '12px', backgroundColor: '#fff' }}
            itemStyle={{ fontSize: '12px' }}
          />
          <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={2} name="평균 점수" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
