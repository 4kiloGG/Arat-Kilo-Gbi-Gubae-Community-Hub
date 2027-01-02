const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (response.status === 204) return undefined;

  const contentType = response.headers.get('content-type') || '';
  const body = contentType.includes('json')
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    throw new Error(body?.detail || body?.title || `Request failed (${response.status})`);
  }

  return body;
}

const listItems = (response) => response?.items ?? [];

export function submitContactForm(formData) {
  const subjectTypes = {
    general: 'contact',
    feedback: 'feedback',
    feature: 'feature_request',
    bug: 'bug_report',
    suggestion: 'suggestion',
    other: 'other',
  };
  const message = [formData.message, formData.improvements, formData.features]
    .filter(Boolean)
    .join('\n\n');

  return apiFetch('/service-requests', {
    method: 'POST',
    body: JSON.stringify({
      type: 'contact',
      subject: subjectTypes[formData.subject] || 'general',
      requesterName: formData.name,
      email: formData.email,
      message,
      improvements: formData.improvements || null,
      suggestedFeatures: formData.features || null,
      experience: formData.experience || null,
      honeypot: formData.honeypot || '',
    }),
  });
}

export async function getSpiritualResources() {
  return listItems(await apiFetch('/resources?category=spiritual'));
}

export function createSession(phone, password) {
  return apiFetch('/auth/sessions', {
    method: 'POST',
    body: JSON.stringify({ phone, password }),
  });
}

export function revokeCurrentSession(token) {
  return apiFetch('/auth/sessions/current', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getAcademicResources() {
  return listItems(await apiFetch('/resources?category=academic'));
}

export async function getReadingPlans() {
  return listItems(await apiFetch('/reading-plans'));
}

export async function getReadingPlanItems(planId) {
  return listItems(await apiFetch(`/reading-plans/${encodeURIComponent(planId)}/items`));
}

export function getVolunteerOpportunitiesPage(page = 1, pageSize = 20, urgentOnly = true) {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    urgentOnly: String(urgentOnly),
  });
  return apiFetch(`/volunteer-opportunities?${query.toString()}`);
}

export function healthCheck() {
  return apiFetch('/health');
}
