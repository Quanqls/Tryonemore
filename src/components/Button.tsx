import React from 'react'

type Look = { variant?: 'primary' | 'outline' | 'yellow' | 'green' | 'coral' | 'ghost'; big?: boolean; full?: boolean }

const cls = ({ variant = 'primary', big, full }: Look, extra = '') =>
  `btn btn-${variant}${big ? ' big' : ''}${full ? ' full' : ''} ${extra}`

export const Button: React.FC<React.ComponentProps<'button'> & Look> = ({ variant, big, full, className, ...p }) => (
  <button type="button" className={cls({ variant, big, full }, className)} {...p} />
)

/** Trông như nút nhưng là liên kết chuyển trang */
export const LinkButton: React.FC<React.ComponentProps<'a'> & Look> = ({ variant, big, full, className, ...p }) => (
  <a className={cls({ variant, big, full }, className)} {...p} />
)
