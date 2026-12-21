export interface AuthenticatedUser {
  id: string;
  email: string;
  role: "admin" | "operator" | "patient";
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export {};
