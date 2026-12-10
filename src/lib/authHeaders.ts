import { auth } from '@/lib/firebase';

export async function buildDashboardAuthHeaders(
  user?: { uid?: string; role?: string } | null,
  fallback?: { uid: string; role: string }
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-medisync-uid': user?.uid || fallback?.uid || 'demo-patient-01',
    'x-medisync-role': user?.role || fallback?.role || 'PATIENT',
  };

  if (auth?.currentUser) {
    try {
      const idToken = await auth.currentUser.getIdToken();
      if (idToken) {
        headers.Authorization = `Bearer ${idToken}`;
      }
    } catch {
      // Preserve offline/demo fallback headers if token acquisition fails
    }
  }

  return headers;
}
