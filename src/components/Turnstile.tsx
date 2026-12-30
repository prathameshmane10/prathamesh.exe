import { useEffect, useRef } from 'react'
import { contactAction } from '../../shared/contact'

export type VerificationState = 'loading' | 'waiting' | 'verified' | 'failed'

interface TurnstileApi {
  render(target: HTMLElement, options: {
    sitekey: string
    action: string
    theme: 'light'
    size: 'compact'
    appearance: 'interaction-only'
    retry: 'never'
    'response-field': false
    callback: (token: string) => void
    'error-callback': () => void
    'expired-callback': () => void
    'timeout-callback': () => void
  }): string
  remove(widget: string): void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

let scriptLoad: Promise<TurnstileApi> | undefined

function loadScript() {
  if (window.turnstile) return Promise.resolve(window.turnstile)

  scriptLoad ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true

    function fail() {
      window.clearTimeout(timer)
      script.remove()
      reject(new Error('Could not load verification.'))
    }

    const timer = window.setTimeout(fail, 12000)
    script.onerror = fail
    script.onload = () => {
      window.clearTimeout(timer)
      if (window.turnstile) resolve(window.turnstile)
      else fail()
    }
    document.head.append(script)
  }).catch((error: unknown) => {
    scriptLoad = undefined
    throw error
  })

  return scriptLoad
}

interface Props {
  siteKey: string
  onToken: (token: string | null) => void
  onStatus: (status: VerificationState) => void
}

export function Turnstile({ siteKey, onToken, onStatus }: Props) {
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    let removeWidget: (() => void) | undefined

    function fail() {
      if (!active) return
      onToken(null)
      onStatus('failed')
    }

    void loadScript().then((api) => {
      if (!active || !container.current) return
      onStatus('waiting')
      const widget = api.render(container.current, {
        sitekey: siteKey,
        action: contactAction,
        theme: 'light',
        size: 'compact',
        appearance: 'interaction-only',
        retry: 'never',
        'response-field': false,
        callback: (token) => {
          if (!active) return
          onToken(token)
          onStatus('verified')
        },
        'error-callback': fail,
        'expired-callback': fail,
        'timeout-callback': fail,
      })
      removeWidget = () => api.remove(widget)
    }).catch(fail)

    return () => {
      active = false
      removeWidget?.()
    }
  }, [siteKey, onStatus, onToken])

  return <div ref={container} className="turnstile-widget" />
}
