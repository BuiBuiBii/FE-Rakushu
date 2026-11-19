"use client";

import React from "react";

export interface MiniBarItem {
  label: string;
  count: number;
  color: string;
  tooltip: string;
}

interface MiniColumnChartProps {
  items: MiniBarItem[];
  ariaLabel: string;
}

/**
 * Biểu đồ cột SVG thuần kích thước lớn, hạ sát đáy khung để tận dụng tối đa chiều cao thẻ KPI.
 */
export const SrsMiniColumnChart: React.FC<MiniColumnChartProps> = ({
  items,
  ariaLabel,
}) => {
  const count = items.length;
  const viewW = 168;
  const viewH = 96;
  const maxBarH = 54;
  const baseY = 78;
  const padX = count <= 2 ? 14 : 6;
  const slotW = (viewW - padX * 2) / Math.max(1, count);
  const barW = count <= 2 ? 40 : 26;
  const maxVal = Math.max(1, ...items.map((item) => item.count));

  return (
    <svg
      viewBox={`0 0 ${viewW} ${viewH}`}
      className="w-full h-full select-none"
      role="img"
      aria-label={ariaLabel}
    >
      {/* Đường nền hạ sát đáy */}
      <line
        x1={padX}
        y1={baseY + 0.5}
        x2={viewW - padX}
        y2={baseY + 0.5}
        className="stroke-slate-300/80 dark:stroke-slate-700"
        strokeWidth="1.3"
      />

      {items.map((item, idx) => {
        const cx = padX + idx * slotW + slotW / 2;
        const x = cx - barW / 2;
        const hasValue = item.count > 0;
        const h = hasValue
          ? Math.max(8, Math.round((item.count / maxVal) * maxBarH))
          : 3;
        const y = baseY - h;

        return (
          <g key={`${item.label}-${idx}`}>
            <text
              x={cx}
              y={Math.max(13, y - 5)}
              textAnchor="middle"
              className={
                hasValue
                  ? "fill-slate-800 dark:fill-slate-100 font-mono font-extrabold"
                  : "fill-slate-400 dark:fill-slate-500 font-mono font-bold"
              }
              fontSize="12"
            >
              {item.count > 999 ? "999+" : item.count}
            </text>

            <rect
              x={x}
              y={y}
              width={barW}
              height={h}
              rx={hasValue ? 5 : 1.5}
              fill={hasValue ? item.color : undefined}
              className={
                hasValue
                  ? "transition-all duration-500"
                  : "fill-slate-200 dark:fill-slate-700/80"
              }
            />

            <text
              x={cx}
              y={92}
              textAnchor="middle"
              className="fill-slate-600 dark:fill-slate-400 font-bold"
              fontSize="10.5"
            >
              {item.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

interface RetentionGaugeProps {
  rate: number;
  totalReviews: number;
  successfulReviews: number;
}

/**
 * Đồng hồ bán nguyệt lớn (Semi-circle Gauge) tận dụng trọn chiều cao thẻ KPI,
 * hiển thị Tỉ lệ nhớ 30 ngày kèm vạch mốc chuẩn > 80%.
 */
export const SrsRetentionGauge: React.FC<RetentionGaugeProps> = ({
  rate,
  totalReviews,
  successfulReviews,
}) => {
  const clamped = Math.min(100, Math.max(0, rate));
  const r = 58;
  const cx = 84;
  const cy = 76;
  const arcLen = Math.PI * r;
  const dashOffset = arcLen * (1 - clamped / 100);

  // Vạch mốc chuẩn 80% trên cung bán nguyệt
  const targetAngle = Math.PI * (1 - 0.8);
  const cosA = Math.cos(targetAngle);
  const sinA = Math.sin(targetAngle);
  const tickX1 = cx + (r - 8) * cosA;
  const tickY1 = cy - (r - 8) * sinA;
  const tickX2 = cx + (r + 8) * cosA;
  const tickY2 = cy - (r + 8) * sinA;

  const strokeColor =
    totalReviews === 0
      ? "#94a3b8"
      : clamped >= 80
      ? "#2E90D9"
      : clamped >= 50
      ? "#E8A33D"
      : "#e11d48";

  const tooltip =
    totalReviews > 0
      ? `Tỉ lệ nhớ 30 ngày là ${successfulReviews}/${totalReviews} lượt đúng`
      : "Chưa có lượt ôn tập trong 30 ngày qua";

  return (
    <svg
      viewBox="0 0 168 92"
      className="w-full h-full select-none"
      role="img"
      aria-label={tooltip}
    >
      {/* Track nền */}
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none"
        strokeWidth="11.5"
        strokeLinecap="round"
        className="stroke-sky-200/75 dark:stroke-slate-700/80"
      />

      {/* Cung giá trị thực tế */}
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none"
        stroke={strokeColor}
        strokeWidth="11.5"
        strokeLinecap="round"
        strokeDasharray={arcLen}
        strokeDashoffset={dashOffset}
        className="transition-all duration-700 ease-out"
      />

      {/* Vạch mốc mục tiêu 80% */}
      <line
        x1={tickX1}
        y1={tickY1}
        x2={tickX2}
        y2={tickY2}
        className="stroke-slate-700 dark:stroke-slate-200"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Nhãn mục tiêu bên trong cung */}
      <text
        x={cx}
        y={cy - 16}
        textAnchor="middle"
        className="fill-slate-500 dark:fill-slate-400 font-bold"
        fontSize="10.5"
      >
        Mục tiêu
      </text>
      <text
        x={cx}
        y={cy + 1}
        textAnchor="middle"
        className="fill-slate-800 dark:fill-slate-100 font-mono font-extrabold"
        fontSize="13.5"
      >
        &gt; 80%
      </text>
    </svg>
  );
};

interface DonutChartProps {
  value: number;
  total: number;
  activeColor: string;
  trackColorClass?: string;
  centerLabel: string;
  centerSubLabel?: string;
  tooltip: string;
}

/**
 * Biểu đồ vòng tròn Donut lớn (96x96) biểu diễn tỉ trọng từ hay quên.
 */
export const SrsDonutChart: React.FC<DonutChartProps> = ({
  value,
  total,
  activeColor,
  trackColorClass = "stroke-emerald-200/80 dark:stroke-slate-700/80",
  centerLabel,
  centerSubLabel,
  tooltip,
}) => {
  const pct = total > 0 ? Math.min(100, Math.max(0, (value / total) * 100)) : 0;
  const r = 38;
  const cx = 48;
  const cy = 48;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - pct / 100);

  return (
    <svg
      viewBox="0 0 96 96"
      className="w-[94px] h-[94px] shrink-0 select-none"
      role="img"
      aria-label={tooltip}
    >
      {/* Vòng nền */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        strokeWidth="10"
        className={trackColorClass}
      />

      {/* Cung giá trị */}
      {pct > 0 && (
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={activeColor}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${cx} ${cy})`}
          className="transition-all duration-700 ease-out"
        />
      )}

      {/* Tỉ lệ % ở tâm */}
      <text
        x={cx}
        y={centerSubLabel ? cy - 1 : cy + 5}
        textAnchor="middle"
        className="fill-slate-800 dark:fill-slate-100 font-mono font-black"
        fontSize="16"
      >
        {centerLabel}
      </text>
      {centerSubLabel && (
        <text
          x={cx}
          y={cy + 14}
          textAnchor="middle"
          className="fill-slate-500 dark:fill-slate-400 font-bold"
          fontSize="9"
        >
          {centerSubLabel}
        </text>
      )}
    </svg>
  );
};
