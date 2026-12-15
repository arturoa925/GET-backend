const router = require("express").Router();
router.use("/users", require("./users"));
router.use("/posts", require("./posts"));
router.use("/auth", require("./auth"));
router.use("/jwtverify", require("./jwtverify"));
router.use("/comments", require("./comments"));
router.use("/unsubscribe", require("./unsubscribe"));
router.use("/dev/email-previews", require("./emailPreviews"));

module.exports = router;