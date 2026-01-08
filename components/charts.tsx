'use client';

import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface SparklineProps {
  data: number[];
  color?: string;
  height?: number;
}

export function Sparkline({ data, color = '#4169E1', height = 40 }: SparklineProps) {
  const chartData = data.map((value, index) => ({ value, index }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={chartData}>
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          dot={false}
          animationDuration={300}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

interface TrendChartData {
  label: string;
  value: number;
  value2?: number;
  value3?: number;
}

interface TrendChartProps {
  data: TrendChartData[];
  lines: {
    dataKey: string;
    name: string;
    color: string;
  }[];
  height?: number;
}

export function TrendChart({ data, lines, height = 300 }: TrendChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#3a3f4b" />
        <XAxis
          dataKey="label"
          stroke="#6b7280"
          style={{ fontSize: '12px' }}
        />
        <YAxis
          stroke="#6b7280"
          style={{ fontSize: '12px' }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: '#1a1f2e',
            border: '1px solid #3a3f4b',
            borderRadius: '8px',
            color: '#fff',
          }}
          labelStyle={{ color: '#9ca3af' }}
        />
        <Legend
          wrapperStyle={{ color: '#9ca3af', fontSize: '12px' }}
        />
        {lines.map((line) => (
          <Line
            key={line.dataKey}
            type="monotone"
            dataKey={line.dataKey}
            name={line.name}
            stroke={line.color}
            strokeWidth={2}
            dot={{ fill: line.color, r: 4 }}
            activeDot={{ r: 6 }}
            animationDuration={500}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

interface AreaChartData {
  label: string;
  value: number;
  value2?: number;
}

interface AreaChartWithBarsProps {
  data: AreaChartData[];
  areaDataKey: string;
  areaName: string;
  areaColor: string;
  barDataKey?: string;
  barName?: string;
  barColor?: string;
  height?: number;
}

export function AreaChartWithBars({
  data,
  areaDataKey,
  areaName,
  areaColor,
  barDataKey,
  barName,
  barColor,
  height = 350,
}: AreaChartWithBarsProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="colorArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={areaColor} stopOpacity={0.3} />
            <stop offset="95%" stopColor={areaColor} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#3a3f4b" />
        <XAxis
          dataKey="label"
          stroke="#6b7280"
          style={{ fontSize: '12px' }}
        />
        <YAxis
          stroke="#6b7280"
          style={{ fontSize: '12px' }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: '#1a1f2e',
            border: '1px solid #3a3f4b',
            borderRadius: '8px',
            color: '#fff',
          }}
          labelStyle={{ color: '#9ca3af' }}
        />
        <Legend
          wrapperStyle={{ color: '#9ca3af', fontSize: '12px' }}
        />
        <Area
          type="monotone"
          dataKey={areaDataKey}
          name={areaName}
          stroke={areaColor}
          strokeWidth={2}
          fillOpacity={1}
          fill="url(#colorArea)"
          animationDuration={500}
        />
        {barDataKey && (
          <Bar
            dataKey={barDataKey}
            name={barName}
            fill={barColor}
            opacity={0.6}
            animationDuration={500}
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}

interface MiniBarChartProps {
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
}

export function MiniBarChart({ data, color = '#4169E1', height = 60 }: MiniBarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data}>
        <Bar
          dataKey="value"
          fill={color}
          radius={[4, 4, 0, 0]}
          animationDuration={300}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

interface PerformanceBarChartProps {
  data: { label: string; value: number; target?: number }[];
  height?: number;
}

export function PerformanceBarChart({ data, height = 300 }: PerformanceBarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="horizontal" margin={{ top: 5, right: 20, bottom: 5, left: 60 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#3a3f4b" horizontal={true} vertical={false} />
        <XAxis type="number" stroke="#6b7280" style={{ fontSize: '12px' }} />
        <YAxis
          type="category"
          dataKey="label"
          stroke="#6b7280"
          style={{ fontSize: '12px' }}
          width={50}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: '#1a1f2e',
            border: '1px solid #3a3f4b',
            borderRadius: '8px',
            color: '#fff',
          }}
          labelStyle={{ color: '#9ca3af' }}
        />
        <Bar
          dataKey="value"
          fill="#4169E1"
          radius={[0, 4, 4, 0]}
          animationDuration={500}
        />
        {data[0]?.target !== undefined && (
          <Bar
            dataKey="target"
            fill="#6b7280"
            radius={[0, 4, 4, 0]}
            opacity={0.3}
            animationDuration={500}
          />
        )}
      </BarChart>
    </ResponsiveContainer>
  );
}

interface CircularProgressProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  backgroundColor?: string;
  showValue?: boolean;
}

export function CircularProgress({
  value,
  max = 100,
  size = 120,
  strokeWidth = 8,
  color = '#4169E1',
  backgroundColor = '#2a2e3a',
  showValue = true,
}: CircularProgressProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const percentage = (value / max) * 100;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={backgroundColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
        />
      </svg>
      {showValue && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-white">{Math.round(percentage)}%</span>
        </div>
      )}
    </div>
  );
}
