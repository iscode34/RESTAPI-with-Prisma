const bookService = require("../services/bookService");

const listBooks = async (req, res, next) => {
  try {
    const result = await bookService.listBooks(req.validated.query);
    res.status(200).json({
      message: "Books retrieved successfully",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const getBookById = async (req, res, next) => {
  try {
    const book = await bookService.getBookById(req.validated.params.id);
    res.status(200).json({ message: "Book retrieved successfully", data: book });
  } catch (error) {
    next(error);
  }
};

const createBook = async (req, res, next) => {
  try {
    const book = await bookService.createBook(req.validated.body);
    res.status(201).json({ message: "Book created successfully", data: book });
  } catch (error) {
    next(error);
  }
};

const updateBook = async (req, res, next) => {
  try {
    const book = await bookService.updateBook(
      req.validated.params.id,
      req.validated.body,
    );
    res.status(200).json({ message: "Book updated successfully", data: book });
  } catch (error) {
    next(error);
  }
};

const deleteBook = async (req, res, next) => {
  try {
    const book = await bookService.deleteBook(req.validated.params.id);
    res.status(200).json({ message: "Book deleted successfully", data: book });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
};
