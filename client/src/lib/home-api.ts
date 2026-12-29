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

async function request<T>(endpoint: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const result = (await response.json()) as ApiResponse<T>;

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Unable to load home page data.");
  }

  return result.data;
}

export const homeApi = {
  getFeaturedDoctors: () =>
    request<FeaturedDoctor[]>("/api/v1/home/featured-doctors?limit=6"),

  getDepartments: () => request<HomeDepartment[]>("/api/v1/home/departments"),

  getMetrics: () => request<HomeMetrics>("/api/v1/home/metrics"),
};
