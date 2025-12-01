require("dotenv").config();
const express = require("express");
const session = require("express-session");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const path = require("path");

const app = express();

// view engine setup and static files
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

// Session 설정
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
  })
);

// Passport 초기화 and 세션 연결
app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser((user, done) => {
  // user.id 등 최소한의 정보만 저장 하도록 수정 가능
  done(null, user);
});

passport.deserializeUser((obj, done) => {
  done(null, obj);
});

// ⭐️ Google OAuth Strategy Setup (OIDC 포함)
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    (accessToken, refreshToken, params, profile, done) => {
      const user = {
        profile,
        idToken: params.id_token,
        accessToken,
      };

      console.log("로그인 성공 user:", user);

      return done(null, user);
    }
  )
);

// Views에서 user 객체 접근 가능하도록 설정
app.use((req, res, next) => {
  res.locals.user = req.user;
  next();
});

// Routes
app.get("/", (req, res) => {
  res.render("index");
});

app.get("/profile", (req, res) => {
  if (!req.user) {
    return res.redirect("/");
  }
  res.render("profile", { user: req.user });
});

app.get(
  "/auth/google",
  passport.authenticate("google", {
    scope: ["openid", "profile", "email"],
  })
);

// ⭐️ Google Callback Handling
app.get(
  "/auth/google/callback",
  passport.authenticate("google", {
    failureRedirect: "/",
    successRedirect: "/",
  })
);

// ⭐️ Logout
app.get("/logout", (req, res) => {
  req.logout(() => {
    req.session.destroy(() => {
      res.clearCookie("connect.sid");
      res.redirect("/");
    });
  });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
