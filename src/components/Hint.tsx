import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { PLANETS, type PlanetId } from '@/components/planets'

/** Nút nào chỉ có hình thì hiện chú thích; `data-hint` để đặt chữ riêng, `data-hint-note` là dòng phụ, `data-hint-orb` là hành tinh của trang */
const TARGETS = '[data-hint], .round[aria-label]:not(.speak), .panel .go[aria-label]'
/** Chờ một chút mới hiện để lướt chuột ngang qua không bị nháy */
const WAIT = 220
const GAP = 12
const EDGE = 10

interface Shown { el: HTMLElement; label: string; note?: string; orb?: PlanetId | 'eclipse' }

const read = (el: HTMLElement): Shown | null => {
  const { hint, hintNote, hintOrb } = el.dataset
  // Mục đang mở trên thanh điều hướng đã có chữ sẵn
  if (el.matches('.side a') && parseFloat(getComputedStyle(el).fontSize)) return null
  const label = hint ?? el.getAttribute('aria-label')
  return label ? { el, label, note: hintNote, orb: hintOrb as Shown['orb'] } : null
}

/** Ô chú thích chung cho cả app, thay cho ô trắng mặc định của trình duyệt. Trình đọc màn hình đã có tên nút nên không đọc lại. */
export const Hint: React.FC = () => {
  const box = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState<Shown | null>(null)
  const open = useRef(false)

  useEffect(() => {
    let over: HTMLElement | null = null
    let timer = 0
    let closedAt = 0
    const hide = () => {
      clearTimeout(timer)
      if (open.current) closedAt = performance.now()
      open.current = false
      box.current?.classList.remove('on')
    }
    const point = (el: HTMLElement | null) => {
      if (el === over) return
      over = el
      clearTimeout(timer)
      const next = el && read(el)
      if (!next) return hide()
      // Đang xem ô này mà sang ô bên cạnh thì đổi ngay, khỏi chờ
      const warm = open.current || performance.now() - closedAt < 300
      timer = window.setTimeout(() => setShown(next), warm ? 0 : WAIT)
    }
    const find = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>(TARGETS) : null)
    const onOver = (e: PointerEvent) => e.pointerType === 'mouse' && point(find(e.target))
    const onFocus = (e: FocusEvent) => e.target instanceof Element && e.target.matches(':focus-visible') && point(find(e.target))
    const onBlur = () => point(null)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && hide()
    const off = new AbortController()
    const on = { signal: off.signal, passive: true }
    document.addEventListener('pointerover', onOver, on)
    document.documentElement.addEventListener('pointerleave', onBlur, on)
    document.addEventListener('focusin', onFocus, on)
    document.addEventListener('focusout', onBlur, on)
    document.addEventListener('pointerdown', hide, on)
    document.addEventListener('keydown', onKey, on)
    window.addEventListener('scroll', hide, { ...on, capture: true })
    window.addEventListener('hashchange', hide, on)
    return () => {
      off.abort()
      hide()
    }
  }, [])

  // Chữ mới đã vào khung rồi mới đo và đặt chỗ
  useLayoutEffect(() => {
    const el = box.current
    if (!el || !shown?.el.isConnected) return
    if (!open.current) {
      // Mở lại để luôn nằm trên hộp thoại đang mở
      if (el.matches(':popover-open')) el.hidePopover()
      el.showPopover()
      el.classList.add('still')
    }
    const at = shown.el.getBoundingClientRect()
    const { offsetWidth: w, offsetHeight: h } = el
    const middle = at.left + at.width / 2
    const below = at.bottom + GAP + h < innerHeight - EDGE
    const x = Math.max(EDGE, Math.min(innerWidth - EDGE - w, middle - w / 2))
    const y = below ? at.bottom + GAP : at.top - GAP - h
    el.style.translate = `${Math.round(x)}px ${Math.round(y)}px`
    el.style.setProperty('--from', `${Math.round(middle - x)}px`)
    el.dataset.side = below ? 'below' : 'above'
    void el.offsetWidth
    el.classList.remove('still')
    el.classList.add('on')
    open.current = true
  }, [shown])

  const orb = shown?.orb
  const map = orb && orb !== 'eclipse' ? PLANETS[orb].map : ''
  return (
    <div ref={box} popover="manual" className="hint" aria-hidden="true">
      {orb && <i className={`hint-orb ${orb}`}>{map && <i style={{ backgroundImage: `url(${map})` }} />}</i>}
      <span>
        <b>{shown?.label}</b>
        {shown?.note && <small>{shown.note}</small>}
      </span>
    </div>
  )
}
