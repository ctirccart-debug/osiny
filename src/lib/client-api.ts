export async function postForm<T>(url: string, formData: FormData): Promise<{ ok: true; data: T } | { ok: false; message: string }> {
  try {
    const response = await fetch(url, { method: "POST", body: formData });
    const payload = (await response.json()) as { success?: boolean; data?: T; message?: string };
    if (!response.ok || payload.success === false) {
      return { ok: false, message: payload.message || "Request failed" };
    }
    return { ok: true, data: payload.data as T };
  } catch {
    return { ok: false, message: "Network error" };
  }
}
