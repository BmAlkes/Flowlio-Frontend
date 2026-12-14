import { reportUiError, resetTelemetryScope } from "@/lib/telemetry";
import ax, { AxiosError, CanceledError } from "axios";
import { clearPrivateLocalData } from "@/utils/sessionPersistence.util";

export const environment = process.env.NODE_ENV as "production" | "development";
export type ErrorWithMessage = AxiosError<WithMessage>;
export interface WithMessage {
  message: string;
  code?: string;
  success?: false;
  issues?: { path: string; message: string }[];
}

export interface ApiResponse<T = {}> {
  data: null | undefined | T;
  message: string;
}

const sanitizeDomain = (domain: string) => {
  // if (domain.at(-1) === "/")
  //   throw new Error(
  //     "Invalid domain format \n valid domains:\nhttps://www.example.com\nhttp://localhost:3000"
  //   );
  // return domain.at(-1) === "/" ? domain.slice(0, -1) + "/api" : domain + "/api";

  // Remove trailing slash if present
  const cleanDomain = domain.endsWith("/") ? domain.slice(0, -1) : domain;

  // Add /api to the domain
  return cleanDomain + "/api";
};
// deployment issue solving
export const backendDomain =
  import.meta.env.VITE_BACKEND_DOMAIN || "http://localhost:3000";
// Export as backendURL for Better Auth (needs base URL without /api)
export const backendURL = backendDomain;
export const url = sanitizeDomain(backendDomain);

export const axios = ax.create({
  baseURL: url,
  withCredentials: true,
});

// Track if user is logging out to prevent new requests
let isLoggingOut = false;
let requestScope = "";
let requestIdentity = "";
const requestScopes = new WeakMap<object, string>();

export const setRequestScope = (scope: string, identity = scope) => {
  if (requestScope !== scope) resetTelemetryScope();
  requestScope = scope;
  requestIdentity = identity;
};
const currentRequestScope = (config: { url?: string; method?: string }) =>
  config.url === "/user/profile" && config.method === "get"
    ? requestIdentity
    : requestScope;

export const setLoggingOut = (value: boolean) => {
  isLoggingOut = value;
};

export const SESSION_ACCESS_REVOKED = "flowlio:session-access-revoked";
const sessionDenials = new Set([
  "SESSION_INVALID",
  "MEMBERSHIP_INACTIVE",
  "PORTAL_ACCESS_DISABLED",
  "USER_DEACTIVATED",
  "SUBADMIN_DEACTIVATED",
  "ORGANIZATION_DEACTIVATED",
  "TRIAL_EXPIRED",
  "SUBSCRIPTION_EXPIRED",
]);

// Add request interceptor to block requests during logout
axios.interceptors.request.use(
  (config) => {
    requestScopes.set(config, currentRequestScope(config));
    if (isLoggingOut) {
      return Promise.reject(new Error("User is logging out"));
    }
    // Authenticated responses use Cache-Control: private, no-store on the server.
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Add response interceptor to handle authentication errors
axios.interceptors.response.use(
  (response) => {
    if (
      requestScopes.get(response.config) !==
      currentRequestScope(response.config)
    ) {
      throw new CanceledError("Session or organization changed");
    }
    return response;
  },
  (error) => {
    if (
      error.config &&
      requestScopes.has(error.config) &&
      requestScopes.get(error.config) !== currentRequestScope(error.config)
    ) {
      return Promise.reject(
        new CanceledError("Session or organization changed"),
      );
    }
    // Skip interceptor for logout requests to prevent page reload
    if (
      error.config?.url?.includes("/auth/sign-out") ||
      error.config?.url?.includes("/auth/signout")
    ) {
      return Promise.reject(error);
    }

    // Don't process errors if user is logging out
    if (isLoggingOut) {
      return Promise.reject(error);
    }

    if (
      error.config?.url !== "/user/profile" &&
      sessionDenials.has(error.response?.data?.code)
    ) {
      window.dispatchEvent(new Event(SESSION_ACCESS_REVOKED));
    }

    // Handle specific sub admin deactivation error
    if (
      error.response?.status === 403 &&
      error.response?.data?.code === "SUBADMIN_DEACTIVATED"
    ) {
      // Force logout if sub admin is deactivated
      clearPrivateLocalData();

      // Redirect to login with specific message
      window.location.href = "/auth/signin?message=deactivated";
    }

    // Handle unauthorized access (401) without aggressively clearing auth state.
    // Some endpoints can return transient 401/403 responses that should not force logout.
    if (
      error.response?.status === 401 &&
      !error.config?.url?.includes("/auth/sign-out") &&
      !error.config?.url?.includes("/auth/signout")
    ) {
      // Intentionally no automatic local session clearing here.
      // Let auth/session checks drive logout behavior explicitly.
    }

    if (!ax.isCancel(error) && (!error.response || error.response.status >= 500)) void reportUiError("NETWORK_ERROR");
    return Promise.reject(error);
  },
);
