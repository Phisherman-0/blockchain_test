// Placeholder for Auth service
export const hashPassword = async (password) => password; // Use bcrypt in real app
export const comparePassword = async (password, hash) => password === hash;
export default { hashPassword, comparePassword };
