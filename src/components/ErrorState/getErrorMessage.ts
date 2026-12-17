import { ApiError } from '@/api/httpClient'

export interface ErrorMessage {
  title: string
  description: string
}

const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false

/** Turns any error into words a user can act on. Technical details stay out of the UI. */
export function getErrorMessage(error: unknown): ErrorMessage {
  if (error instanceof ApiError) {
    // A network error also happens when our server is down: blame the
    // connection only when the browser knows it is offline.
    if (error.kind === 'network' && isOffline()) {
      return {
        title: 'Connexion impossible',
        description: 'Vérifiez votre connexion internet, puis réessayez.',
      }
    }
    if (error.isServerUnavailable) {
      return {
        title: 'Nos serveurs font une petite pause',
        description: "Ce n'est pas vous, c'est nous. Réessayez dans quelques instants.",
      }
    }
    if (error.kind === 'invalid-response') {
      return {
        title: 'Réponse inattendue',
        description: 'Nous avons reçu des données incorrectes. Réessayez dans quelques instants.',
      }
    }
  }
  return {
    title: 'Une erreur est survenue',
    description: 'Réessayez dans quelques instants.',
  }
}
