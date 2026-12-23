import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, SlidersHorizontal } from 'lucide-react'
import type { OrderResponse, ScenarioId } from '../shared/api'
import { statusTitles } from './scenarios'

interface DemoSwitchProps {
  current: ScenarioId
  scenarios: OrderResponse['scenarios']
  totalCount: number
  onChange: (scenario: ScenarioId) => void
}

export function DemoSwitch({ current, scenarios, totalCount, onChange }: DemoSwitchProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function dismiss(event: Event) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <div
      className="demo"
      ref={root}
      onKeyDown={event => {
        if (open && event.key === 'Escape') close()
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="button demo-trigger"
        aria-expanded={open}
        aria-controls="demo-options"
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal size={17} />
        Демо
        <ChevronDown size={16} />
      </button>
      <div id="demo-options" className="demo-options" role="group" aria-labelledby="demo-heading" hidden={!open}>
        <p id="demo-heading">Состояние заявки</p>
        {scenarios.map(scenario => (
          <button
            type="button"
            key={scenario.id}
            aria-pressed={scenario.id === current}
            onClick={() => {
              if (scenario.id !== current) onChange(scenario.id)
              close()
            }}
          >
            <span>
              {statusTitles[scenario.id]}
              <span className="demo-count">
                Подобрано {scenario.processedCount} из {totalCount}
              </span>
            </span>
            {scenario.id === current && <Check size={18} />}
          </button>
        ))}
      </div>
    </div>
  )
}
