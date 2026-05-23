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
      <div className="text-center py-8 text-t2">
        데이터가 없습니다.
      </div>
    );
  }

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#162435" />
          <XAxis dataKey="name" tick={{ fill: '#8AA2B8' }} axisLine={{ stroke: '#1E3048' }} />
          <YAxis domain={[0, 100]} tick={{ fill: '#8AA2B8' }} axisLine={{ stroke: '#1E3048' }} />
          <Tooltip 
            contentStyle={{ fontSize: '12px', backgroundColor: '#0C1828', borderColor: '#162435' }}
            itemStyle={{ fontSize: '12px', color: '#D4E6F8' }}
          />
          <Line type="monotone" dataKey="score" stroke={C.acc} strokeWidth={2} name="평균 점수" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

const C = {
  acc: '#00D0FF',
};
