export default function SkeletonRow({ cols = 6 }: { cols?: number }) {
  return (
    <tr style={{ borderBottom: '1px solid #F3F4F6' }}>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} style={{ padding: '14px 16px' }}>
          <div
            className="skeleton"
            style={{
              height: '14px',
              width: i === 0 ? '80%' : i === cols - 1 ? '60px' : '70%',
              borderRadius: '6px',
            }}
          />
        </td>
      ))}
    </tr>
  )
}
