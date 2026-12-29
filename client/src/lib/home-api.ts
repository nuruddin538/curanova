const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export interface HomeDepartment {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string | null;
  image: string | null;
}

export interface FeaturedDoctor {
  id: string;
  name: string;
  email?: string;
  avatarUrl: string | null;
  bio: string;
  professionalTitle: string;
  qualifications: {
    degree: string;
    institution: string;
    passingYear?: number;
  }[];
  experienceYears: number;
  consultationFees: {
    online: number;
    inPerson: number;
  };
  consultationModes: ("online" | "in-person")[];
  languages: string[];
  averageRating: number;
  totalReviews: number;
  isAcceptingPatients: boolean;
  departments: {
    _id: string;
    name: string;
    slug: string;
    icon?: string;
    image?: string;
  }[];
}

export interface HomeMetrics {
  verifiedDoctors: number;
  totalReviews: number;
  averageRating: number;
  appointmentsRecorded: number;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

const HOME_CACHE_TTL_MS = 20_000;
const homeCache = new Map<string, { expiresAt: number; data: unknown }>();
const homeRequests = new Map<string, Promise<unknown>>();

async function request<T>(endpoint: string): Promise<T> {
  const cached = homeCache.get(endpoint);
  if (cached && cached.expiresAt > Date.now()) return cached.data as T;

  const pending = homeRequests.get(endpoint);
  if (pending) return pending as Promise<T>;

  const requestPromise = (async () => {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    const result = (await response
      .json()
      .catch(() => null)) as ApiResponse<T> | null;

    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "Unable to load home page data.");
    }

    homeCache.set(endpoint, {
      data: result.data,
      expiresAt: Date.now() + HOME_CACHE_TTL_MS,
    });
    return result.data;
  })();

  homeRequests.set(endpoint, requestPromise);
  try {
    return await requestPromise;
  } finally {
    homeRequests.delete(endpoint);
  }
}

export const homeApi = {
  getFeaturedDoctors: () =>
    request<FeaturedDoctor[]>("/api/v1/home/featured-doctors?limit=6"),

  getDepartments: () => request<HomeDepartment[]>("/api/v1/home/departments"),

  getMetrics: () => request<HomeMetrics>("/api/v1/home/metrics"),
};
