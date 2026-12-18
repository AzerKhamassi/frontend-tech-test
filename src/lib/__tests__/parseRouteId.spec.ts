import { parseRouteId } from '../parseRouteId'

describe('parseRouteId', () => {
  it('parses a positive integer', () => {
    expect(parseRouteId('42')).toBe(42)
  })

  it.each([undefined, '', '0', '-1', '1.5', '01', 'abc', '1e3', ' 1', '99999999999999999999', ['1', '2']])(
    'rejects %p',
    (value) => {
      expect(parseRouteId(value)).toBeNull()
    },
  )
})
