const express = require("express");
const loanController = require("../controllers/loanController");
const validate = require("../middlewares/validate");
const { idParamSchema } = require("../validators/common");
const {
  createLoanSchema,
  updateLoanSchema,
  listLoansQuerySchema,
} = require("../validators/loanValidator");

const router = express.Router();

router.get(
  "/",
  validate(listLoansQuerySchema, "query"),
  loanController.listLoans,
);
router.get(
  "/:id",
  validate(idParamSchema, "params"),
  loanController.getLoanById,
);
router.post(
  "/",
  validate(createLoanSchema, "body"),
  loanController.createLoan,
);
router.put(
  "/:id",
  validate(idParamSchema, "params"),
  validate(updateLoanSchema, "body"),
  loanController.updateLoan,
);
router.delete(
  "/:id",
  validate(idParamSchema, "params"),
  loanController.deleteLoan,
);

module.exports = router;
