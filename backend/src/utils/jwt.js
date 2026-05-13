export const signToken = (payload) => 'mock-jwt-token';
export const verifyToken = (token) => ({ id: 'mock-user-id' });
export default { signToken, verifyToken };
