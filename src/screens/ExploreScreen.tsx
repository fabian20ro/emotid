import { Activity, Boxes, Crosshair, GraduationCap, ListTree } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'
import { ScreenHeader } from '../components/ScreenHeader'
import type { CheckInRoute } from '../navigation/types'

interface ExploreScreenProps {
  onChoose: (route: Exclude<CheckInRoute, 'quick'>) => void
  onPractice: () => void
}

export function ExploreScreen({ onChoose, onPractice }: ExploreScreenProps) {
  const { section } = useLanguage()
  const t = section('exploreScreen')
  const groups = [
    {
      id: 'naming', title: t.namingTitle,
      items: [
        { id: 'affect', label: t.affect, Icon: Crosshair, color: 'mustard' },
        { id: 'words', label: t.words, Icon: ListTree, color: 'blue' },
        { id: 'body', label: t.body, Icon: Activity, color: 'coral' },
      ],
    },
    {
      id: 'learning', title: t.learningTitle,
      items: [
        { id: 'plutchik', label: t.plutchik, Icon: Boxes, color: 'teal' },
        { id: 'practice', label: t.practice, Icon: GraduationCap, color: 'blue' },
      ],
    },
  ] as const

  return (
    <div className="screen explore-screen" data-testid="explore-screen">
      <ScreenHeader title={t.title} />
      {groups.map(group => (
        <section key={group.id} aria-labelledby={`explore-${group.id}-title`}>
          <h2 id={`explore-${group.id}-title`} className="section-heading">{group.title}</h2>
          <div className="route-grid explore-route-grid">
            {group.items.map(({ id, label, Icon, color }) => (
              <button
                type="button" className="route-card" key={id} data-testid={`explore-${id}`}
                onClick={() => id === 'practice' ? onPractice() : onChoose(id)}
              >
                <span className="route-icon" style={{ color: `var(--${color})`, background: `var(--${color}-soft)` }}>
                  <Icon size={22} aria-hidden="true" />
                </span>
                <strong>{label}</strong>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
