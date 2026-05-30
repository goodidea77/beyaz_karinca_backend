import jwt from "jsonwebtoken";
import { SessionPayload } from "../types/account.types";
import config from "../config";

export const generateJwt = (sessionPayload: SessionPayload): string => {
  if (!config.securityKey) {
    throw new Error("SECURITY_KEY environment variable is not set");
  }
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
  return jwt.sign(sessionPayload, config.securityKey, {
    expiresIn: "7d",
  });
};
