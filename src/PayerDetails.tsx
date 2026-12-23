import { useEffect, useRef, useState } from 'react'
import { Building2, Check, ChevronDown, Copy, X } from 'lucide-react'
import type { Payer } from '../shared/order'

interface CopyButtonProps {
  text: string
  label: string
  iconOnly?: boolean
}

export function CopyButton({ text, label, iconOnly }: CopyButtonProps) {
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 2200)
    return () => clearTimeout(timer)
  }, [message])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setMessage('Скопировано')
    } catch {
      setMessage('Не удалось скопировать')
    }
  }

  return (
    <button
      type="button"
      className={`copy-button ${iconOnly ? 'icon-button' : 'button'}`}
      aria-label={label}
      title={iconOnly ? label : undefined}
      onClick={copy}
    >
      {message === 'Скопировано' ? <Check size={18} /> : <Copy size={18} />}
      {!iconOnly && label}
      <span className="copy-message" role="status">{message}</span>
    </button>
  )
}

export function PayerDetails({ payer }: { payer: Payer }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const fields = [
    ['ИНН', payer.inn],
    ['КПП', payer.kpp],
    ['Адрес', payer.address],
    ['Эл. почта', payer.email],
  ]
  const details = [payer.name, ...fields.map(field => field.join(' '))].join('\n')

  return (
    <>
      <button
        type="button"
        className="payer-trigger"
        title="Открыть реквизиты плательщика"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <span className="payer-icon"><Building2 size={20} /></span>
        <span><span className="payer-label">Плательщик</span>{payer.name}</span>
        <span className="visually-hidden">Открыть реквизиты</span>
        <ChevronDown size={16} />
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="payer-heading"
        onClick={event => {
          if (event.target === event.currentTarget) dialog.current?.close()
        }}
      >
        <div className="payer-panel">
          <div className="payer-heading">
            <h2 id="payer-heading">Реквизиты плательщика</h2>
            <button type="button" className="icon-button" aria-label="Закрыть" onClick={() => dialog.current?.close()}>
              <X size={21} />
            </button>
          </div>
          <p className="payer-name">{payer.name}</p>
          <dl className="payer-fields">
            {fields.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="payer-note">{payer.note}</p>
          <CopyButton text={details} label="Скопировать реквизиты" />
        </div>
      </dialog>
      <div className="print-payer">{details}</div>
    </>
  )
}
