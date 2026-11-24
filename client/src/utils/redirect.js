// Où envoyer la personne une fois connectée : la page qu'elle voulait voir, sinon l'accueil
export function getRedirectTarget(from) {
  const path = from?.pathname

  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return '/'
  if (path === '/login' || path === '/register') return '/'

  return `${path}${typeof from.search === 'string' ? from.search : ''}`
}