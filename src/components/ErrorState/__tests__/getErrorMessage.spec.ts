import { ApiError } from '@/api/httpClient'
import { getErrorMessage } from '../getErrorMessage'

describe('getErrorMessage', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('tells the user to check their connection when the browser is offline', () => {
    jest.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)

    expect(getErrorMessage(new ApiError('network', 'x')).title).toBe('Connexion impossible')
  })

  it.each([new ApiError('network', 'x'), new ApiError('timeout', 'x'), new ApiError('http', 'x', 503)])(
    'blames the server when it is down and the browser is online (%p)',
    (error) => {
      expect(getErrorMessage(error).description).toContain("Ce n'est pas vous, c'est nous")
    },
  )

  it('handles unexpected data', () => {
    expect(getErrorMessage(new ApiError('invalid-response', 'x')).title).toBe('Réponse inattendue')
  })

  it('never shows technical details for unknown errors', () => {
    const message = getErrorMessage(new Error('TypeError: cannot read property x of undefined'))
    expect(message).toEqual({ title: 'Une erreur est survenue', description: 'Réessayez dans quelques instants.' })
  })
})
