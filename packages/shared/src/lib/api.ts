const API_BASE_URL = (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_API_URL) ? process.env.NEXT_PUBLIC_API_URL : "http://localhost:5000/api";

interface ApiOptions extends RequestInit {
  token?: string;
}

interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

async function request<T = unknown>(
  endpoint: string,
  options: ApiOptions = {}
): Promise<ApiResponse<T>> {
  const { token, headers: customHeaders, ...rest } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((customHeaders as Record<string, string>) || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // Remove Content-Type for FormData (browser sets it with boundary automatically)
  if (rest.body instanceof FormData) {
    delete headers["Content-Type"];
  }

  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers,
      ...rest,
    });

    const data = await res.json();

    if (!res.ok) {
      throw new ApiError(data.message || "Something went wrong", res.status, data);
    }

    return data;
  } catch (error) {
    // Non-blocking replacement for the alert() that used to freeze the tab on
    // every failed request. An ApiError is an expected HTTP response, not a
    // transport failure, so only network-level failures get logged.
    if (!(error instanceof ApiError)) {
      console.error(`[api] request failed: ${API_BASE_URL}${endpoint}`, error);
    }
    throw error;
  }
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export const api = {
  get: <T = unknown>(endpoint: string, options?: ApiOptions) =>
    request<T>(endpoint, { method: "GET", ...options }),

  post: <T = unknown>(endpoint: string, body?: unknown, options?: ApiOptions) =>
    request<T>(endpoint, {
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
      ...options,
    }),

  put: <T = unknown>(endpoint: string, body?: unknown, options?: ApiOptions) =>
    request<T>(endpoint, {
      method: "PUT",
      body: body instanceof FormData ? body : JSON.stringify(body),
      ...options,
    }),

  delete: <T = unknown>(endpoint: string, options?: ApiOptions) =>
    request<T>(endpoint, { method: "DELETE", ...options }),
};
