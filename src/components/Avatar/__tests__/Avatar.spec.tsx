import { render } from '@testing-library/react'
import { Avatar } from '../Avatar'

const renderAvatar = (name: string) => render(<Avatar name={name} />).container.firstElementChild as HTMLElement

describe('Avatar', () => {
  it('shows the first letter in upper case, and keeps an emoji whole', () => {
    expect(renderAvatar(' élodie')).toHaveTextContent('É')
    expect(renderAvatar('🦊 Renard')).toHaveTextContent('🦊')
    expect(renderAvatar('  ')).toHaveTextContent('?')
  })

  it('always gives the same colour to the same name', () => {
    expect(renderAvatar('Jeremie').style.backgroundColor).toBe(renderAvatar('Jeremie').style.backgroundColor)
  })

  it('has a colour even for an extremely long name', () => {
    expect(renderAvatar('z'.repeat(5_000)).style.backgroundColor).not.toBe('')
  })
})
