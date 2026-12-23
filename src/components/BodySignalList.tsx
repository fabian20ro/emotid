type Signal = { region: string; sensation: string; intensity?: string }

export function BodySignalList({ signals }: { signals: Signal[] }) {
  return (
    <ul className="detail-signals" role="list">
      {signals.map((signal, index) => (
        <li key={`${signal.region}-${index}`}>
          <strong>{signal.region}</strong>
          <span>{signal.sensation}{signal.intensity ? ` · ${signal.intensity}` : ''}</span>
        </li>
      ))}
    </ul>
  )
}
