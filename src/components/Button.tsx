import React from 'react'

type Look = { variant?: 'primary' | 'outline' }

export const Button: React.FC<React.ComponentProps<'button'> & Look> = ({ variant = 'primary', className = '', ...p }) => (
  <button type="button" className={`btn btn-${variant} ${className}`} {...p} />
)

/** Trông như nút nhưng là liên kết chuyển trang */
export const LinkButton: React.FC<React.ComponentProps<'a'> & Look> = ({ variant = 'primary', className = '', ...p }) => (
  <a className={`btn btn-${variant} ${className}`} {...p} />
)
