import jwt from 'jsonwebtoken';
import { IUserPayload } from '../types';

export const generateToken = (payload: IUserPayload): string => {
  const jwtSecret = process.env.JWT_SECRET;
  const jwtExpire = process.env.JWT_EXPIRE || '7d';

  if (!jwtSecret) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }

  return jwt.sign(payload, jwtSecret, {
    expiresIn: jwtExpire,
  });
};

export const verifyToken = (token: string): IUserPayload | null => {
  try {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      return null;
    }
    return jwt.verify(token, jwtSecret) as IUserPayload;
  } catch (error) {
    return null;
  }
};

