export async function fetchApiJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(input, init)
  let payload: unknown

  try {
    payload = await response.json()
  } catch {
    throw new Error('Le serveur a renvoyé une réponse invalide.')
  }

  if (!response.ok) {
    const message =
      payload &&
      typeof payload === 'object' &&
      'error' in payload &&
      typeof payload.error === 'string'
        ? payload.error
        : 'La requête a échoué.'
    throw new Error(message)
  }

  return payload as T
}
