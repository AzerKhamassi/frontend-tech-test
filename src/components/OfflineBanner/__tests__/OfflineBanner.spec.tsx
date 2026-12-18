import { act, render, screen } from '@testing-library/react'
import { OfflineBanner } from '../OfflineBanner'

afterEach(() => {
  jest.restoreAllMocks()
})

const goOffline = (offline: boolean) => {
  jest.spyOn(navigator, 'onLine', 'get').mockReturnValue(!offline)
  act(() => {
    window.dispatchEvent(new Event(offline ? 'offline' : 'online'))
  })
}

describe('OfflineBanner', () => {
  it('appears when the connection drops and goes away when it is back', () => {
    render(<OfflineBanner />)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    goOffline(true)
    expect(screen.getByRole('status')).toHaveTextContent('Vous êtes hors ligne')

    goOffline(false)
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })
})
