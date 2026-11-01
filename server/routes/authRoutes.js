import express from "express";
import passport from "passport";
import jwt from "jsonwebtoken";
import axios from "axios";
import User from "../models/User.js";

const router = express.Router();

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  }),
);

router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: `${process.env.CLIENT_URL}/login?error=google_auth_failed`,
  }),
  (req, res) => {
    try {
      if (!req.user) {
        return res.redirect(
          `${process.env.CLIENT_URL}/login?error=no_user_data`,
        );
      }

      // Admins must use password + access code, so social login can't bypass the code
      if (req.user.role === "admin") {
        return res.redirect(`${process.env.CLIENT_URL}/login?error=admin_password_required`);
      }

      const token = jwt.sign(
        { id: req.user._id.toString() },
        process.env.JWT_SECRET,
        { expiresIn: "7d" },
      );

      const userData = encodeURIComponent(
        JSON.stringify({
          _id: req.user._id,
          name: req.user.name,
          email: req.user.email,
          role: req.user.role,
        }),
      );

      res.redirect(
        `${process.env.CLIENT_URL}/auth-success?token=${token}&user=${userData}`,
      );
    } catch (error) {
      console.error("OAuth callback error:", error);
      res.redirect(`${process.env.CLIENT_URL}/login?error=auth_failed`);
    }
  },
);
router.get("/linkedin", (req, res) => {
  const state = Math.random().toString(36).substring(7);
  const scope = "openid profile email";
  const timestamp = Date.now(); // Add timestamp to bust cache
  
  const authUrl = `https://www.linkedin.com/oauth/v2/authorization?` +
    `response_type=code&` +
    `client_id=${process.env.LINKEDIN_CLIENT_ID}&` +
    `redirect_uri=${encodeURIComponent("https://hirehut.onrender.com/api/auth/linkedin/callback")}&` +
    `state=${state}&` +
    `scope=${encodeURIComponent(scope)}&` +
    `prompt=login&` +
    `max_age=0`;  
  
  res.redirect(authUrl);
});

router.get("/linkedin/callback", async (req, res) => {
  const { code, state } = req.query;
  
  console.log("LinkedIn callback received:", { code: code?.substring(0, 20), state });
  
  if (!code) {
    return res.redirect(`${process.env.CLIENT_URL}/login?error=linkedin_auth_failed`);
  }

  try {
    const tokenResponse = await axios.post(
      'https://www.linkedin.com/oauth/v2/accessToken',
      null,
      {
        params: {
          grant_type: 'authorization_code',
          code: code,
          client_id: process.env.LINKEDIN_CLIENT_ID,
          client_secret: process.env.LINKEDIN_CLIENT_SECRET,
          redirect_uri: 'https://hirehut.onrender.com/api/auth/linkedin/callback',
        },
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    const accessToken = tokenResponse.data.access_token;
    console.log("Access token obtained");
    const userInfoResponse = await axios.get('https://api.linkedin.com/v2/userinfo', {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    const userInfo = userInfoResponse.data;
    console.log("User info retrieved:", userInfo);

    const email = userInfo.email;
    if (!email) {
      console.error("No email found in LinkedIn profile");
      return res.redirect(`${process.env.CLIENT_URL}/login?error=no_email`);
    }
    let user = await User.findOne({
      $or: [{ linkedinId: userInfo.sub }, { email }],
    });

    if (!user) {
      const displayName = userInfo.name || userInfo.given_name || "LinkedIn User";
      
      user = await User.create({
        name: displayName,
        email,
        linkedinId: userInfo.sub,
        profilePicture: userInfo.picture || undefined,
      });
      console.log("New user created via LinkedIn:", user._id);
    } else if (!user.linkedinId) {
      user.linkedinId = userInfo.sub;
      if (userInfo.picture && !user.profilePicture) {
        user.profilePicture = userInfo.picture;
      }
      await user.save();
      console.log("LinkedIn ID linked to existing user:", user._id);
    } else {
      console.log("Existing LinkedIn user logged in:", user._id);
    }
    if (user.role === "admin") {
      return res.redirect(`${process.env.CLIENT_URL}/login?error=admin_password_required`);
    }

    const token = jwt.sign(
      { id: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    const userData = encodeURIComponent(
      JSON.stringify({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      })
    );

    res.redirect(
      `${process.env.CLIENT_URL}/auth-success?token=${token}&user=${userData}`
    );

  } catch (error) {
    console.error("LinkedIn OAuth Error:", error.response?.data || error.message);
    res.redirect(`${process.env.CLIENT_URL}/login?error=linkedin_auth_failed`);
  }
});

export default router;