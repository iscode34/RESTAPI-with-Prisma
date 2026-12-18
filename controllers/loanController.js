const loanService = require("../services/loanService");

const listLoans = async (req, res, next) => {
  try {
    const result = await loanService.listLoans(req.validated.query);
    res.status(200).json({
      message: "Loans retrieved successfully",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const getLoanById = async (req, res, next) => {
  try {
    const loan = await loanService.getLoanById(req.validated.params.id);
    res.status(200).json({ message: "Loan retrieved successfully", data: loan });
  } catch (error) {
    next(error);
  }
};

const createLoan = async (req, res, next) => {
  try {
    const loan = await loanService.createLoan(req.validated.body);
    res.status(201).json({ message: "Book borrowed successfully", data: loan });
  } catch (error) {
    next(error);
  }
};

const updateLoan = async (req, res, next) => {
  try {
    const loan = await loanService.updateLoan(
      req.validated.params.id,
      req.validated.body,
    );
    res.status(200).json({ message: "Loan updated successfully", data: loan });
  } catch (error) {
    next(error);
  }
};

const deleteLoan = async (req, res, next) => {
  try {
    const loan = await loanService.deleteLoan(req.validated.params.id);
    res.status(200).json({ message: "Loan cancelled successfully", data: loan });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listLoans,
  getLoanById,
  createLoan,
  updateLoan,
  deleteLoan,
};
