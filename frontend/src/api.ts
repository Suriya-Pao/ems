export type Equipment = {
  id: number;
  tagNo: string;
  name: string;
  location: string;
  criticality: 'A' | 'B' | 'C';
  nextDueDate: string;
};

export type DeferralRequest = {
  id: number;
  originalDueDate: string;
  requestedDueDate: string;
  reason: string;
  requiredApproverRole: string;
  equipment: Equipment;
  requester: { fullName: string };
};

export async function api<T>(path: string, userId: number, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'X-User-Id': String(userId), ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers },
  });
  if (!response.ok) {
    const error: { message?: string | string[] } = await response.json().catch(() => ({}));
    throw new Error(Array.isArray(error.message) ? error.message.join(', ') : error.message || `เกิดข้อผิดพลาดจากระบบ (รหัส ${response.status})`);
  }
  return response.json() as Promise<T>;
}
