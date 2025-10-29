import { Request, Response, NextFunction } from "express";
import * as openidClient from "openid-client";
import { storage } from "./storage";
import { type User } from "@shared/schema";

// OAuth configuration (will use environment variables)
const MICROSOFT_CLIENT_ID = process.env.MICROSOFT_CLIENT_ID || "pending_configuration";
const MICROSOFT_CLIENT_SECRET = process.env.MICROSOFT_CLIENT_SECRET || "pending_configuration";
const MICROSOFT_TENANT_ID = process.env.MICROSOFT_TENANT_ID || "common";

// Use stable Replit app domain for production
const PUBLIC_ORIGIN = process.env.PUBLIC_ORIGIN || 
  (process.env.NODE_ENV === "production" ? "https://brooks-intel-gdamasceno.replit.app" : "http://localhost:5000");
const REDIRECT_URI = `${PUBLIC_ORIGIN}/api/auth/microsoft/callback`;

// Session type augmentation
declare module "express-session" {
  interface SessionData {
    user?: User;
    state?: string;
    nonce?: string;
    returnTo?: string;
  }
}

// Initialize OpenID client configuration
let microsoftConfig: any = null;
let authorizationUrl: string = "";
let tokenEndpoint: string = "";
let userInfoEndpoint: string = "";

export async function initializeMicrosoftAuth() {
  try {
    if (!MICROSOFT_CLIENT_ID || MICROSOFT_CLIENT_ID === "pending_configuration") {
      console.log("Microsoft OAuth not configured - credentials pending");
      return null;
    }

    // Use the discovery function from openid-client
    const config = await openidClient.discovery(
      new URL(`https://login.microsoftonline.com/${MICROSOFT_TENANT_ID}/v2.0/.well-known/openid-configuration`),
      MICROSOFT_CLIENT_ID,
      MICROSOFT_CLIENT_SECRET
    );

    microsoftConfig = config;
    
    // Store the endpoints we'll need
    const metadata = await fetch(`https://login.microsoftonline.com/${MICROSOFT_TENANT_ID}/v2.0/.well-known/openid-configuration`).then(r => r.json());
    authorizationUrl = metadata.authorization_endpoint;
    tokenEndpoint = metadata.token_endpoint;
    userInfoEndpoint = metadata.userinfo_endpoint;

    console.log("Microsoft OAuth initialized successfully");
    return config;
  } catch (error) {
    console.error("Failed to initialize Microsoft OAuth:", error);
    return null;
  }
}

// Authentication middleware
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.user) {
    return res.status(401).json({ error: "Authentication required" });
  }
  req.user = req.session.user;
  next();
}

// Role-based authorization middleware
export function requireRole(allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.session.user) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    // For now, check the role field directly - in production, check user_roles table
    const userRole = req.session.user.role || "Implementation Specialist";
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    
    next();
  };
}

// Microsoft OAuth login handler
export async function handleMicrosoftLogin(req: Request, res: Response) {
  try {
    if (!microsoftConfig || !authorizationUrl) {
      // If OAuth not configured, redirect to login page with message
      return res.redirect("/login?error=oauth_not_configured");
    }

    // Generate state and nonce for security
    const state = openidClient.randomState();
    const nonce = openidClient.randomNonce();

    // Store in session
    req.session.state = state;
    req.session.nonce = nonce;
    req.session.returnTo = req.query.returnTo as string || "/";

    // Generate authorization URL
    const url = openidClient.buildAuthorizationUrl(microsoftConfig, {
      scope: "openid profile email",
      state,
      nonce,
      redirect_uri: REDIRECT_URI,
    });

    // Redirect to Microsoft login
    res.redirect(url.href);
  } catch (error) {
    console.error("Microsoft login error:", error);
    res.redirect("/login?error=oauth_error");
  }
}

// Microsoft OAuth callback handler
export async function handleMicrosoftCallback(req: Request, res: Response) {
  try {
    if (!microsoftConfig || !tokenEndpoint) {
      return res.redirect("/login?error=oauth_not_configured");
    }

    // Get authorization code from query params
    const code = req.query.code as string;
    const state = req.query.state as string;
    
    // Verify state
    if (state !== req.session.state) {
      throw new Error("State mismatch");
    }

    // Exchange code for tokens
    const tokenResponse = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: REDIRECT_URI,
        client_id: MICROSOFT_CLIENT_ID,
        client_secret: MICROSOFT_CLIENT_SECRET,
      }),
    });

    const tokens = await tokenResponse.json();
    
    if (tokens.error) {
      throw new Error(tokens.error_description || tokens.error);
    }

    // Properly validate and decode the id_token
    // For now, decode it manually but in production use a proper JWT library
    const idTokenParts = tokens.id_token.split('.');
    const userinfo = JSON.parse(Buffer.from(idTokenParts[1], 'base64').toString());
    
    // Basic validation - check nonce matches
    if (userinfo.nonce !== req.session.nonce) {
      throw new Error("Nonce mismatch - possible token replay attack");
    }

    // Find or create user
    let user = await storage.getUserByEmail(userinfo.email as string);
    
    if (!user) {
      // Create new user with default role
      user = await storage.createUser({
        username: userinfo.email as string,
        email: userinfo.email as string,
        fullName: userinfo.name as string || userinfo.email as string,
        password: "microsoft_oauth", // Placeholder - won't be used for OAuth users
        role: "Implementation Specialist", // Default role for new users
        isMicrosoftAuth: true,
      });
    } else {
      // User already exists, could update other fields if needed
      // lastLoginAt is automatically managed by the database
    }

    // Store user in session
    req.session.user = user;

    // Clean up session
    delete req.session.state;
    delete req.session.nonce;

    // Save session explicitly before redirecting
    req.session.save((err) => {
      if (err) {
        console.error("Session save error:", err);
        return res.redirect("/login?error=session_error");
      }
      // Redirect to auth callback page which will handle client-side state
      // The callback page will fetch user data and redirect to the app
      res.redirect("/auth-callback");
    });
  } catch (error) {
    console.error("Microsoft callback error:", error);
    res.redirect("/login?error=oauth_callback_failed");
  }
}

// Get current user endpoint
export async function getCurrentUser(req: Request, res: Response) {
  if (!req.session.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  
  res.json(req.session.user);
}

// Logout handler
export async function handleLogout(req: Request, res: Response) {
  req.session.destroy((err) => {
    if (err) {
      console.error("Session destruction error:", err);
      return res.status(500).json({ error: "Logout failed" });
    }
    
    res.json({ message: "Logged out successfully" });
  });
}

// Demo login handler (for development/testing)
export async function handleDemoLogin(req: Request, res: Response) {
  try {
    const { username, password } = req.body;
    
    // For demo purposes, accept specific demo credentials
    if (username === "demo" && password === "demo") {
      // Create or get demo user
      let demoUser = await storage.getUserByUsername("demo@brooks.com");
      
      if (!demoUser) {
        demoUser = await storage.createUser({
          username: "demo@brooks.com",
          email: "demo@brooks.com",
          fullName: "Demo User",
          password: "demo",
          role: "Engagement Manager", // Give full access for demo
          isMicrosoftAuth: false,
        });
      }
      
      req.session.user = demoUser;
      return req.session.save((err) => {
        if (err) {
          console.error("Session save error:", err);
          return res.status(500).json({ error: "Session save failed" });
        }
        res.json(demoUser);
      });
    }
    
    // Check regular credentials
    const user = await storage.getUserByUsername(username);
    if (!user || user.password !== password) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    
    req.session.user = user;
    req.session.save((err) => {
      if (err) {
        console.error("Session save error:", err);
        return res.status(500).json({ error: "Session save failed" });
      }
      res.json(user);
    });
  } catch (error) {
    console.error("Demo login error:", error);
    res.status(500).json({ error: "Login failed" });
  }
}