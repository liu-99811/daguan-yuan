const identityUrl = new URL('./_identity', import.meta.url);
let student = null;
let confirmed = false;
let revision = 0;
let pending = null;
let snapshotKey;

function stableKey(value) {
  if (Array.isArray(value)) return `[${value.map(stableKey).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stableKey(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

async function refreshIdentity() {
  const current = ++revision;
  student = null;
  confirmed = false;
  const request = fetch(identityUrl, { credentials: 'same-origin', cache: 'no-store' })
    .then(response => {
      if (!response.ok) throw new Error('identity_unavailable');
      return response.json();
    })
    .then(value => {
      if (current !== revision) return null;
      student = value && Object.hasOwn(value, 'student') ? value.student : value;
      student = student || null;
      confirmed = true;
      return student;
    })
    .catch(() => {
      if (current === revision) {
        student = null;
        confirmed = false;
      }
      return null;
    });
  pending = request;
  return request;
}

window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== location.origin) return;
  if (event.data?.type !== 'rdfz:lesson-identity-changed') return;
  const key = stableKey(event.data.student ?? null);
  if (key === snapshotKey) return;
  snapshotKey = key;
  void refreshIdentity();
});

void refreshIdentity();

export async function getLessonStudent() {
  await pending;
  return confirmed ? student : null;
}

export async function confirmLessonStudent() {
  return refreshIdentity();
}

export function requestLessonLogin() {
  window.frameElement?.dispatchEvent(new CustomEvent('rdfz:lesson-identity'));
}

export async function requireLessonStudent() {
  const current = await getLessonStudent();
  if (!current) requestLessonLogin();
  return current;
}
