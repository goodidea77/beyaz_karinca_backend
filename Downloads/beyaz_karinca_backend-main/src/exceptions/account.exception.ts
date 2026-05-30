// Packages
import { StatusCodes } from "http-status-codes";

// Exceptions
import { CustomException, InternalAPIError } from "./custom.exception";

export type AccountErrorCodes = "NOT_FOUND" | "UNAUTHORIZED" | "ALREADY_EXIST" | "WRONG_PASSWORD" | "PASSWORD_NOT_MATCH";

export class AccountException extends CustomException {
  statusCode = StatusCodes.INTERNAL_SERVER_ERROR;

  constructor(public errorCode: AccountErrorCodes) {
    super(errorCode);
    switch (errorCode) {
      case "NOT_FOUND":
        this.statusCode = StatusCodes.NOT_FOUND;
        break;
      case "ALREADY_EXIST":
        this.statusCode = StatusCodes.CONFLICT;
        break;
      case "WRONG_PASSWORD":
      case "PASSWORD_NOT_MATCH":
        this.statusCode = StatusCodes.BAD_REQUEST;
        break;
      case "UNAUTHORIZED":
        this.statusCode = StatusCodes.UNAUTHORIZED;
        break;
    }
  }

  serializeErrors(): InternalAPIError {
    return {
      error: {
        status: this.statusCode,
        errorCode: this.errorCode,
      },
    };
  }
}
