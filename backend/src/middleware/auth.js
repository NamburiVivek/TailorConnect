import { getAdminAuth, isFirebaseAdminReady } from '../config/firebaseAdmin.js';
import { ApiError } from '../utils/apiResponse.js';

/**
 * Extracts a Bearer token from the Authorization header.
 */
export function extractBearerToken(headerValue = '') {
  if (typeof headerValue !== 'string') return null;
  const [scheme, token] = headerValue.trim().split(/\s+/);
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) {
    return null;
  }
  return token;
}

/**
 * Resolves the authoritative role strictly from verified Firebase custom claims.
 * Never trusts client-supplied roles or email strings alone.
 */
export function resolveRoleFromClaims(decodedToken = {}) {
  if (decodedToken.role === 'admin' && decodedToken.admin === true) {
    return 'admin';
  }
  return 'customer';
}

/**
 * Creates Firebase ID token verification middleware.
 * Accepts an optional verifier for isolated testing without live Firebase Admin credentials.
 */
export function createVerifyFirebaseToken(customVerifier = null) {
  return async function verifyFirebaseToken(req, _res, next) {
    try {
      const token = extractBearerToken(req.headers.authorization);
      if (!token) {
        return next(new ApiError(401, 'Missing or malformed Authorization Bearer token.', 'AUTH_TOKEN_MISSING'));
      }

      let decoded;
      if (customVerifier) {
        decoded = await customVerifier(token);
      } else {
        if (!isFirebaseAdminReady()) {
          return next(
            new ApiError(
              503,
              'Authentication service is not configured on the server.',
              'FIREBASE_ADMIN_UNCONFIGURED'
            )
          );
        }
        // checkRevoked=true rejects revoked tokens immediately
        decoded = await getAdminAuth().verifyIdToken(token, true);
      }

      if (!decoded || !decoded.uid) {
        return next(new ApiError(401, 'Invalid authentication token payload.', 'INVALID_AUTH_TOKEN'));
      }

      req.auth = {
        uid: decoded.uid,
        email: decoded.email || null,
        emailVerified: Boolean(decoded.email_verified),
        role: resolveRoleFromClaims(decoded),
        claims: decoded,
      };

      return next();
    } catch (err) {
      return next(err);
    }
  };
}

export const verifyFirebaseToken = createVerifyFirebaseToken();

/**
 * Enforces role-based access control using verified req.auth.role.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.auth) {
      return next(new ApiError(401, 'Authentication required.', 'UNAUTHENTICATED'));
    }
    if (!allowedRoles.includes(req.auth.role)) {
      return next(
        new ApiError(403, 'You do not have permission to perform this action.', 'FORBIDDEN')
      );
    }
    return next();
  };
}

export const requireAdmin = requireRole('admin');
export const requireCustomer = requireRole('customer');
