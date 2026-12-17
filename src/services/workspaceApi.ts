export interface GmailMessageSummary {
  id: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
}

export interface CalendarEventItem {
  id: string;
  summary: string;
  start: string;
  end: string;
  location?: string;
  hangoutLink?: string;
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface TaskListItem {
  id: string;
  title: string;
}

export interface TaskItem {
  id: string;
  title: string;
  status: string;
  due?: string;
  notes?: string;
}

export interface ContactPerson {
  resourceName: string;
  name: string;
  email?: string;
  phone?: string;
}

export interface MeetSpaceItem {
  name: string;
  meetingUri?: string;
  meetingCode?: string;
}

export interface ChatSpaceItem {
  name: string;
  displayName?: string;
  type?: string;
}

async function workspaceFetch<T>(
  url: string,
  accessToken: string,
  options?: { method?: string; body?: unknown }
): Promise<T> {
  const res = await fetch('/api/workspace/proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      url,
      method: options?.method ?? 'GET',
      body: options?.body,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    const errMsg =
      data?.error?.message ||
      data?.error ||
      `Google Workspace API request failed (${res.status})`;
    const err = new Error(errMsg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

// Gmail
export async function fetchRecentEmails(
  token: string,
  maxResults = 10
): Promise<GmailMessageSummary[]> {
  const list = await workspaceFetch<{ messages?: Array<{ id: string }> }>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}`,
    token
  );
  const ids = list.messages ?? [];
  const details = await Promise.all(
    ids.slice(0, 8).map(async (m) => {
      const msg = await workspaceFetch<{
        id: string;
        snippet?: string;
        payload?: { headers?: Array<{ name: string; value: string }> };
      }>(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(m.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        token
      );
      const headers = msg.payload?.headers ?? [];
      const getH = (name: string) =>
        headers.find((h) => h.name.toLowerCase() === name.toLowerCase())
          ?.value || '';
      return {
        id: msg.id,
        subject: getH('Subject') || '(No subject)',
        from: getH('From') || 'Unknown sender',
        date: getH('Date'),
        snippet: msg.snippet || '',
      };
    })
  );
  return details;
}

export async function sendGmailMessage(
  token: string,
  to: string,
  subject: string,
  bodyText: string
) {
  const rawLines = [
    `To: ${to}`,
    `Subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    bodyText,
  ];
  const raw = btoa(unescape(encodeURIComponent(rawLines.join('\r\n'))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return workspaceFetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    token,
    {
      method: 'POST',
      body: { raw },
    }
  );
}

// Calendar
export async function fetchUpcomingEvents(
  token: string
): Promise<CalendarEventItem[]> {
  const nowIso = new Date().toISOString();
  const data = await workspaceFetch<{
    items?: Array<{
      id: string;
      summary?: string;
      start?: { dateTime?: string; date?: string };
      end?: { dateTime?: string; date?: string };
      location?: string;
      hangoutLink?: string;
    }>;
  }>(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(nowIso)}&singleEvents=true&orderBy=startTime&maxResults=12`,
    token
  );
  return (data.items ?? []).map((ev) => ({
    id: ev.id,
    summary: ev.summary || '(Untitled event)',
    start: ev.start?.dateTime || ev.start?.date || '',
    end: ev.end?.dateTime || ev.end?.date || '',
    location: ev.location,
    hangoutLink: ev.hangoutLink,
  }));
}

export async function createCalendarEvent(
  token: string,
  event: { summary: string; startIso: string; endIso: string; location?: string }
) {
  return workspaceFetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    token,
    {
      method: 'POST',
      body: {
        summary: event.summary,
        location: event.location || undefined,
        start: { dateTime: new Date(event.startIso).toISOString() },
        end: { dateTime: new Date(event.endIso).toISOString() },
      },
    }
  );
}

// Drive + Docs + Sheets + Slides + Forms
export async function fetchDriveFiles(
  token: string,
  mimeFilter?: string
): Promise<DriveFileItem[]> {
  const q = mimeFilter ? `&q=${encodeURIComponent(`mimeType='${mimeFilter}' and trashed=false`)}` : `&q=${encodeURIComponent('trashed=false')}`;
  const data = await workspaceFetch<{ files?: DriveFileItem[] }>(
    `https://www.googleapis.com/drive/v3/files?pageSize=20&fields=files(id,name,mimeType,modifiedTime,webViewLink)&orderBy=modifiedTime desc${q}`,
    token
  );
  return data.files ?? [];
}

export async function fetchGoogleDocText(
  token: string,
  documentId: string
): Promise<{ title: string; content: string }> {
  const doc = await workspaceFetch<{
    title?: string;
    body?: {
      content?: Array<{
        paragraph?: {
          elements?: Array<{ textRun?: { content?: string } }>;
        };
      }>;
    };
  }>(
    `https://docs.googleapis.com/v1/documents/${encodeURIComponent(documentId.trim())}`,
    token
  );
  const paragraphs: string[] = [];
  for (const el of doc.body?.content ?? []) {
    const text = (el.paragraph?.elements ?? [])
      .map((e) => e.textRun?.content ?? '')
      .join('');
    if (text.trim()) paragraphs.push(text.trim());
  }
  return {
    title: doc.title || 'Untitled Document',
    content: paragraphs.join('\n\n'),
  };
}

export async function fetchGoogleSheetPreview(
  token: string,
  spreadsheetId: string
): Promise<{ title: string; sheetName: string; rows: string[][] }> {
  const safeId = encodeURIComponent(spreadsheetId.trim());
  const meta = await workspaceFetch<{
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  }>(`https://sheets.googleapis.com/v4/spreadsheets/${safeId}`, token);
  const firstSheetTitle = meta.sheets?.[0]?.properties?.title || 'Sheet1';
  const values = await workspaceFetch<{ values?: string[][] }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values/${encodeURIComponent(`${firstSheetTitle}!A1:H20`)}`,
    token
  );
  return {
    title: meta.properties?.title || 'Spreadsheet',
    sheetName: firstSheetTitle,
    rows: values.values ?? [],
  };
}

export async function fetchGoogleSlidesPreview(
  token: string,
  presentationId: string
): Promise<{ title: string; slides: Array<{ index: number; text: string }> }> {
  const safeId = encodeURIComponent(presentationId.trim());
  const pres = await workspaceFetch<{
    title?: string;
    slides?: Array<{
      pageElements?: Array<{
        shape?: {
          text?: {
            textElements?: Array<{ textRun?: { content?: string } }>;
          };
        };
      }>;
    }>;
  }>(`https://slides.googleapis.com/v1/presentations/${safeId}`, token);
  const slides = (pres.slides ?? []).map((slide, idx) => {
    const texts: string[] = [];
    for (const el of slide.pageElements ?? []) {
      const str = (el.shape?.text?.textElements ?? [])
        .map((te) => te.textRun?.content ?? '')
        .join('')
        .trim();
      if (str) texts.push(str);
    }
    return { index: idx + 1, text: texts.join(' — ') || '(No text)' };
  });
  return { title: pres.title || 'Presentation', slides };
}

export async function fetchGoogleFormPreview(
  token: string,
  formId: string
): Promise<{
  title: string;
  questions: string[];
  responseCount: number;
}> {
  const safeId = encodeURIComponent(formId.trim());
  const form = await workspaceFetch<{
    info?: { title?: string };
    items?: Array<{ title?: string }>;
  }>(`https://forms.googleapis.com/v1/forms/${safeId}`, token);
  let responseCount = 0;
  try {
    const resp = await workspaceFetch<{ responses?: unknown[] }>(
      `https://forms.googleapis.com/v1/forms/${safeId}/responses`,
      token
    );
    responseCount = resp.responses?.length ?? 0;
  } catch {
    responseCount = 0;
  }
  return {
    title: form.info?.title || 'Google Form',
    questions: (form.items ?? []).map((i) => i.title || 'Question'),
    responseCount,
  };
}

// Tasks
export async function fetchTasks(token: string): Promise<{
  lists: TaskListItem[];
  activeListId: string;
  tasks: TaskItem[];
}> {
  const listsRes = await workspaceFetch<{ items?: TaskListItem[] }>(
    'https://tasks.googleapis.com/tasks/v1/users/@me/lists',
    token
  );
  const lists = listsRes.items ?? [];
  const activeListId = lists[0]?.id || '@default';
  const tasksRes = await workspaceFetch<{ items?: TaskItem[] }>(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(activeListId)}/tasks?showCompleted=true`,
    token
  );
  return {
    lists,
    activeListId,
    tasks: tasksRes.items ?? [],
  };
}

export async function createGoogleTask(
  token: string,
  listId: string,
  title: string,
  notes?: string
) {
  return workspaceFetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(listId)}/tasks`,
    token,
    {
      method: 'POST',
      body: { title, notes: notes || undefined },
    }
  );
}

export async function toggleGoogleTaskStatus(
  token: string,
  listId: string,
  task: TaskItem
) {
  const nextStatus =
    task.status === 'completed' ? 'needsAction' : 'completed';
  return workspaceFetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(listId)}/tasks/${encodeURIComponent(task.id)}`,
    token,
    {
      method: 'PATCH',
      body: { id: task.id, status: nextStatus },
    }
  );
}

// Contacts (People API)
export async function fetchContacts(token: string): Promise<ContactPerson[]> {
  const data = await workspaceFetch<{
    connections?: Array<{
      resourceName: string;
      names?: Array<{ displayName?: string }>;
      emailAddresses?: Array<{ value?: string }>;
      phoneNumbers?: Array<{ value?: string }>;
    }>;
  }>(
    'https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers&pageSize=30',
    token
  );
  return (data.connections ?? []).map((c) => ({
    resourceName: c.resourceName,
    name: c.names?.[0]?.displayName || 'Unnamed Contact',
    email: c.emailAddresses?.[0]?.value,
    phone: c.phoneNumbers?.[0]?.value,
  }));
}

// Google Meet
export async function createMeetSpace(token: string): Promise<MeetSpaceItem> {
  return workspaceFetch<MeetSpaceItem>(
    'https://meet.googleapis.com/v2/spaces',
    token,
    {
      method: 'POST',
      body: {},
    }
  );
}

// Google Chat (Enterprise/Business Workspace)
export async function fetchChatSpaces(token: string): Promise<ChatSpaceItem[]> {
  const data = await workspaceFetch<{ spaces?: ChatSpaceItem[] }>(
    'https://chat.googleapis.com/v1/spaces',
    token
  );
  return data.spaces ?? [];
}

export async function sendChatMessage(
  token: string,
  spaceName: string,
  text: string
) {
  return workspaceFetch(
    `https://chat.googleapis.com/v1/${spaceName}/messages`,
    token,
    {
      method: 'POST',
      body: { text },
    }
  );
}
