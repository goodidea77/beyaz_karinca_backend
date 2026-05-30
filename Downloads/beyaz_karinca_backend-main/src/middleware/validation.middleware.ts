import { Request, Response, NextFunction } from "express";
import { body, validationResult, ValidationChain } from "express-validator";
import { StatusCodes } from "http-status-codes";

export const validate = (validations: ValidationChain[]) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    for (const validation of validations) {
      await validation.run(req);
    }
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(StatusCodes.BAD_REQUEST).json({
        error: {
          status: StatusCodes.BAD_REQUEST,
          errorCode: "VALIDATION_ERROR",
          details: errors.array(),
        },
      });
      return;
    }
    next();
  };
};

export const signInValidation = validate([
  body("username")
    .notEmpty().withMessage("Kullanıcı adı zorunludur")
    .isString().withMessage("Kullanıcı adı metin olmalıdır")
    .trim(),
  body("password")
    .notEmpty().withMessage("Şifre zorunludur")
    .isLength({ min: 6 }).withMessage("Şifre en az 6 karakter olmalıdır"),
]);

export const signUpValidation = validate([
  body("name")
    .notEmpty().withMessage("Ad zorunludur")
    .isLength({ max: 50 }).withMessage("Ad en fazla 50 karakter olabilir")
    .trim(),
  body("surname")
    .notEmpty().withMessage("Soyad zorunludur")
    .isLength({ max: 50 }).withMessage("Soyad en fazla 50 karakter olabilir")
    .trim(),
  body("email")
    .notEmpty().withMessage("E-posta zorunludur")
    .isEmail().withMessage("Geçerli bir e-posta adresi giriniz")
    .isLength({ max: 50 }).withMessage("E-posta en fazla 50 karakter olabilir")
    .normalizeEmail(),
  body("username")
    .notEmpty().withMessage("Kullanıcı adı zorunludur")
    .isLength({ min: 3, max: 50 }).withMessage("Kullanıcı adı 3-50 karakter arasında olmalıdır")
    .matches(/^[a-zA-Z0-9_.-]+$/).withMessage("Kullanıcı adı sadece harf, rakam, alt çizgi, nokta veya tire içerebilir")
    .trim(),
  body("password")
    .notEmpty().withMessage("Şifre zorunludur")
    .isLength({ min: 8 }).withMessage("Şifre en az 8 karakter olmalıdır")
    .matches(/[A-Z]/).withMessage("Şifre en az bir büyük harf içermelidir")
    .matches(/[0-9]/).withMessage("Şifre en az bir rakam içermelidir"),
  body("role")
    .notEmpty().withMessage("Rol zorunludur")
    .isIn(["ADMIN", "DEALER", "PERSONNEL"]).withMessage("Geçersiz rol"),
]);

export const accountUpdateValidation = validate([
  body("id")
    .notEmpty().withMessage("ID zorunludur")
    .isInt({ min: 1 }).withMessage("Geçerli bir ID giriniz"),
  body("name")
    .optional()
    .isLength({ max: 50 }).withMessage("Ad en fazla 50 karakter olabilir")
    .trim(),
  body("surname")
    .optional()
    .isLength({ max: 50 }).withMessage("Soyad en fazla 50 karakter olabilir")
    .trim(),
  body("email")
    .optional()
    .isEmail().withMessage("Geçerli bir e-posta adresi giriniz")
    .isLength({ max: 50 }).withMessage("E-posta en fazla 50 karakter olabilir")
    .normalizeEmail(),
  body("password")
    .optional()
    .isLength({ min: 8 }).withMessage("Şifre en az 8 karakter olmalıdır"),
]);
