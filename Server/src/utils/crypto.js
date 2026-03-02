import bcrypt, { hash } from "bcryptjs";

export const hashPassword = (password) => {
  const saltRounds = 12;
  return hash(password, saltRounds);
};
export const comparePassword = (password, hashedPassword) => {
  return bcrypt.compare(password, hashedPassword);
};