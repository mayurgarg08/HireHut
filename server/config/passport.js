import dotenv from "dotenv";
dotenv.config();

import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
//import { Strategy as LinkedInStrategy } from "passport-linkedin-oauth2";
import User from "../models/User.js";

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: "/api/auth/google/callback",
      proxy: true,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        console.log("Google OAuth Profile:", profile.id);

        // Extract email from profile
        const email = profile.emails?.[0]?.value;

        if (!email) {
          return done(new Error("No email found in Google profile"), null);
        }

        // Find existing user by Google ID or email
        let user = await User.findOne({
          $or: [{ googleId: profile.id }, { email }],
        });

        if (!user) {
          // Create new user if none exists
          user = await User.create({
            name: profile.displayName || profile.emails[0].value.split("@")[0],
            email,
            googleId: profile.id,
            profilePicture: profile.photos?.[0]?.value || undefined,
          });
          console.log("New user created via Google OAuth:", user._id);
        } else if (!user.googleId) {
          // Link Google ID to existing email account
          user.googleId = profile.id;
          if (profile.photos?.[0]?.value && !user.profilePicture) {
            user.profilePicture = profile.photos[0].value;
          }
          await user.save();
          console.log("Google ID linked to existing user:", user._id);
        } else {
          console.log("Existing Google user logged in:", user._id);
        }

        return done(null, user);
      } catch (error) {
        console.error("Google OAuth Strategy Error:", error);
        return done(error, null);
      }
    },
  ),
);

// passport.use(
//   "linkedin",
//   new LinkedInStrategy(
//     {
//       clientID: process.env.LINKEDIN_CLIENT_ID,
//       clientSecret: process.env.LINKEDIN_CLIENT_SECRET,
//       callbackURL: "/api/auth/linkedin/callback",
//       scope: ["openid", "profile", "email"],
//       state: true,
//     },
//     async (accessToken, refreshToken, params, profile, done) => {
//       try {
//         console.log("LinkedIn OAuth - Access Token received");
        
//         const fetch = (await import('node-fetch')).default;
        
//         const userInfoResponse = await fetch('https://api.linkedin.com/v2/userinfo', {
//           headers: {
//             'Authorization': `Bearer ${accessToken}`,
//             'Content-Type': 'application/json'
//           }
//         });
        
//         if (!userInfoResponse.ok) {
//           throw new Error(`Failed to fetch user info: ${userInfoResponse.status}`);
//         }
        
//         const userInfo = await userInfoResponse.json();
//         console.log("LinkedIn user info:", userInfo);
        
//         const email = userInfo.email;
//         if (!email) {
//           console.error("No email found in LinkedIn profile");
//           return done(new Error("No email from LinkedIn - make sure email scope is granted"), null);
//         }

//         let user = await User.findOne({
//           $or: [{ linkedinId: userInfo.sub }, { email }],
//         });

//         if (!user) {
//           const displayName = userInfo.name || userInfo.given_name || "LinkedIn User";

//           user = await User.create({
//             name: displayName,
//             email,
//             linkedinId: userInfo.sub,
//             profilePicture: userInfo.picture || undefined,
//           });
//           console.log("New user created via LinkedIn OAuth:", user._id);
//         } else if (!user.linkedinId) {
//           user.linkedinId = userInfo.sub;
//           if (userInfo.picture && !user.profilePicture) {
//             user.profilePicture = userInfo.picture;
//           }
//           await user.save();
//           console.log("LinkedIn ID linked to existing user:", user._id);
//         } else {
//           console.log("Existing LinkedIn user logged in:", user._id);
//         }

//         return done(null, user);
//       } catch (err) {
//         console.error("LinkedIn OAuth Strategy Error:", err);
//         return done(err, null);
//       }
//     }
//   )
// );

passport.serializeUser((user, done) => {
  done(null, user._id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

export default passport;
