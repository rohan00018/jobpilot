export default function Spinner({ size = 16, white = true }: { size?: number; white?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      style={{ animation: 'spin 600ms linear infinite', flexShrink: 0 }}
    >
      <circle
        cx="12" cy="12" r="10"
        stroke={white ? 'rgba(255,255,255,0.3)' : 'rgba(37,99,235,0.2)'}
        strokeWidth="2.5"
      />
      <path
        d="M12 2a10 10 0 0 1 10 10"
        stroke={white ? '#FFFFFF' : '#2563EB'}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </svg>
  )
}
