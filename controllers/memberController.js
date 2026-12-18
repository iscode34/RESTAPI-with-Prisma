const memberService = require("../services/memberService");

const listMembers = async (req, res, next) => {
  try {
    const result = await memberService.listMembers(req.validated.query);
    res.status(200).json({
      message: "Members retrieved successfully",
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

const getMemberById = async (req, res, next) => {
  try {
    const member = await memberService.getMemberById(req.validated.params.id);
    res.status(200).json({ message: "Member retrieved successfully", data: member });
  } catch (error) {
    next(error);
  }
};

const createMember = async (req, res, next) => {
  try {
    const member = await memberService.createMember(req.validated.body);
    res.status(201).json({ message: "Member created successfully", data: member });
  } catch (error) {
    next(error);
  }
};

const updateMember = async (req, res, next) => {
  try {
    const member = await memberService.updateMember(
      req.validated.params.id,
      req.validated.body,
    );
    res.status(200).json({ message: "Member updated successfully", data: member });
  } catch (error) {
    next(error);
  }
};

const deleteMember = async (req, res, next) => {
  try {
    const member = await memberService.deleteMember(req.validated.params.id);
    res.status(200).json({ message: "Member deleted successfully", data: member });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listMembers,
  getMemberById,
  createMember,
  updateMember,
  deleteMember,
};
