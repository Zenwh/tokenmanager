interface LogoMarkProps {
  size?: number;
  className?: string;
}

/**
 * 模型管家 logo mark — 抽象的盾牌 + 内部"M"字勾笔，
 * 既体现"管理/守护"的语义，又能在小尺寸下保持识别度。
 * 使用 currentColor + 渐变定义，背景由父容器决定。
 */
export function LogoMark({ size = 32, className }: LogoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="模型管家"
    >
      <defs>
        <linearGradient id="lm-grad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#lm-grad)" />
      <path
        d="M8.5 22 V11.5 L13 14 L16 11 L19 14 L23.5 11.5 V22"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx="16" cy="20" r="1.2" fill="white" />
    </svg>
  );
}
