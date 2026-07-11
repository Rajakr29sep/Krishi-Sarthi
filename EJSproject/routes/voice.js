const express = require("express");
const router = express.Router();

const Conversation = require("../models/ConversationSchema");


router.get("/", (req, res) => {

    if (!req.isAuthenticated()) {
        return res.redirect("/user/login");
    }

    res.render("voiceAssistant");

});

router.get("/history", async (req, res) => {

    if (!req.isAuthenticated()) {
        return res.status(401).json({
            success:false
        });
    }

    const history = await Conversation.find({
        userId:req.user._id
    })
    .sort({createdAt:1})
    .limit(50);

    res.json(history);

});


router.delete("/clear", async (req, res) => {
      console.log("CLEAR ROUTE HIT");
    try {

        if (!req.isAuthenticated()) {
            return res.status(401).json({
                success: false
            });
        }

        await Conversation.deleteMany({
            userId: req.user._id
        });

        res.json({
            success: true
        });

    } catch (err) {

        console.log(err);

        res.status(500).json({
            success: false
        });
    }
});

module.exports = router;

