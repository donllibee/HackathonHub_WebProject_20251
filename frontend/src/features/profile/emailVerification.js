export function verificationToken(hash) {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const value = params.get('token');
  return [...params.keys()].length === 1 && typeof value === 'string' && /^[a-f0-9]{64}$/.test(value) ? value : '';
}
export function shouldClearVerifiedSession(verifiedId, userId, generation, currentGeneration, token, currentToken) {
  return Boolean(userId && verifiedId === userId && generation === currentGeneration && token && token === currentToken);
}
