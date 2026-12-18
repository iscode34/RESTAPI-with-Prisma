const express = require("express");
const bookController = require("../controllers/bookController");
const validate = require("../middlewares/validate");
const { idParamSchema } = require("../validators/common");
const {
  createBookSchema,
  updateBookSchema,
  listBooksQuerySchema,
} = require("../validators/bookValidator");

const router = express.Router();

router.get(
  "/",
  validate(listBooksQuerySchema, "query"),
  bookController.listBooks,
);
router.get(
  "/:id",
  validate(idParamSchema, "params"),
  bookController.getBookById,
);
router.post(
  "/",
  validate(createBookSchema, "body"),
  bookController.createBook,
);
router.put(
  "/:id",
  validate(idParamSchema, "params"),
  validate(updateBookSchema, "body"),
  bookController.updateBook,
);
router.delete(
  "/:id",
  validate(idParamSchema, "params"),
  bookController.deleteBook,
);

module.exports = router;
