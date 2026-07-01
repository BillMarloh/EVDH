import { useMemo } from 'react'
import { LineChart, Line, ResponsiveContainer, YAxis, Tooltip } from 'recharts'

interface SpeedChartProps {
  dataPoints: number[]    // 速度数据点 (bytes/sec)
  maxPoints?: number
  height?: number
}

export function SpeedChart({ dataPoints, maxPoints = 30, height = 40 }: SpeedChartProps) {
  const chartData = useMemo(() => {
    const points = dataPoints.slice(-maxPoints)
    return points.map((speed, i) => ({
      index: i,
      speed: speed ? speed / 1048576 : 0,  // 转为 MB/s
    }))
  }, [dataPoints, maxPoints])

  const hasData = chartData.some((d) => d.speed > 0)

  if (!hasData) return null

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="speedGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.4} />
              <stop offset="100%" stopColor="#7c3aed" stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={['dataMin', 'dataMax']} />
          <Tooltip
            contentStyle={{
              background: '#181825',
              border: '1px solid #2a2a3a',
              borderRadius: '8px',
              fontSize: '11px',
              padding: '2px 8px',
            }}
            labelStyle={{ display: 'none' }}
            formatter={(value: number) => [
              value >= 1
                ? `${value.toFixed(1)} MB/s`
                : `${(value * 1024).toFixed(0)} KB/s`,
              '速度',
            ]}
          />
          <Line
            type="monotone"
            dataKey="speed"
            stroke="#7c3aed"
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
            fill="url(#speedGradient)"
            fillOpacity={0.3}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

// 历史速度记录器
export function useSpeedHistory() {
  // 这是一个 hook，在组件中收集速度数据点
  return { SpeedChart }
}
