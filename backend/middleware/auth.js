const { ClerkExpressWithAuth, clerkClient } = require('@clerk/clerk-sdk-node');
const User = require('../models/User');

// Clerk middleware - must be applied globally. Attaches auth to req from Authorization header or cookies.
let clerkAuthMiddlewareInstance = null;

function getClerkAuthMiddleware() {
  if (!clerkAuthMiddlewareInstance) {
    // Verify keys are loaded
    // Note: Publishable key is only needed in frontend, backend only needs secret key
    const secretKey = process.env.CLERK_SECRET_KEY?.trim();
    
    console.log('=== Clerk Configuration Check ===');
    console.log('Secret Key:', secretKey ? secretKey.substring(0, 10) + '...' : 'MISSING');
    
    if (!secretKey) {
      throw new Error(
        `Missing Clerk Secret Key. Check your .env file. Note: Publishable key is only needed in frontend.`
      );
    }
    
    try {
      // ClerkExpressWithAuth only needs secret key for backend
      // Publishable key is only used in frontend
      clerkAuthMiddlewareInstance = ClerkExpressWithAuth({
        secretKey: secretKey
      });
      console.log('✅ Clerk middleware initialized successfully!');
    } catch (error) {
      console.error('❌ Error initializing Clerk middleware:', error.message);
      throw error;
    }
  }
  return clerkAuthMiddlewareInstance;
}

module.exports.getClerkAuthMiddleware = getClerkAuthMiddleware;

// For API routes: require authenticated user and attach our DB user to req.
const requireAuthAndUser = async (req, res, next) => {
  try {
    // Check if Clerk is properly initialized
    if (!process.env.CLERK_SECRET_KEY?.trim()) {
      return res.status(500).json({ 
        success: false, 
        error: 'Authentication service not configured. Please set CLERK_SECRET_KEY environment variable.' 
      });
    }
    
    const clerkUserId = req.auth?.userId;

    if (!clerkUserId) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    let user = await User.findOne({ clerkUserId });

    if (!user) {
      let email = 'unknown@email.com';
      try {
        if (req.auth?.sessionClaims?.email) {
          email = req.auth.sessionClaims.email;
        } else if (req.auth?.userId) {
          const clerkUser = await clerkClient.users.getUser(clerkUserId);
          const primary = clerkUser.emailAddresses?.find(e => e.id === clerkUser.primaryEmailAddressId) || clerkUser.emailAddresses?.[0];
          if (primary?.emailAddress) email = primary.emailAddress;
        }
      } catch (_) {}
      
      user = new User({
        clerkUserId,
        email,
        plantGrowthScore: 0,
      });
      await user.save();
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ success: false, error: 'Authentication failed' });
  }
};

module.exports = { getClerkAuthMiddleware, requireAuthAndUser };