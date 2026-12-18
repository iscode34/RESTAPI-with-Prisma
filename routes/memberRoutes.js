const express = require("express");
const memberController = require("../controllers/memberController");
const validate = require("../middlewares/validate");
const { idParamSchema } = require("../validators/common");
const {
  createMemberSchema,
  updateMemberSchema,
  listMembersQuerySchema,
} = require("../validators/memberValidator");

const router = express.Router();

router.get(
  "/",
  validate(listMembersQuerySchema, "query"),
  memberController.listMembers,
);
router.get(
  "/:id",
  validate(idParamSchema, "params"),
  memberController.getMemberById,
);
router.post(
  "/",
  validate(createMemberSchema, "body"),
  memberController.createMember,
);
router.put(
  "/:id",
  validate(idParamSchema, "params"),
  validate(updateMemberSchema, "body"),
  memberController.updateMember,
);
router.delete(
  "/:id",
  validate(idParamSchema, "params"),
  memberController.deleteMember,
);

module.exports = router;
