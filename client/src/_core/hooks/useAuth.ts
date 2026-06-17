// Mock useAuth hook - returns a demo user without backend
export function useAuth() {
  return {
    user: {
      id: 1,
      name: "Demo User",
      email: "demo@amazon-inventory.com",
      role: "admin" as const,
    },
    isLoading: false,
    isAuthenticated: true,
  };
}
