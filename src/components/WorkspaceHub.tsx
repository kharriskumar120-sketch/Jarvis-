import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Mail,
  Calendar,
  FolderOpen,
  CheckSquare,
  Users,
  Video,
  MessageSquare,
  Plus,
  RefreshCw,
  Loader2,
  ExternalLink,
  AlertCircle,
  Send,
  Check,
} from 'lucide-react';
import {
  fetchRecentEmails,
  sendGmailMessage,
  fetchUpcomingEvents,
  createCalendarEvent,
  fetchDriveFiles,
  fetchGoogleDocText,
  fetchGoogleSheetPreview,
  fetchGoogleSlidesPreview,
  fetchGoogleFormPreview,
  fetchTasks,
  createGoogleTask,
  toggleGoogleTaskStatus,
  fetchContacts,
  createMeetSpace,
  fetchChatSpaces,
  sendChatMessage,
  type GmailMessageSummary,
  type CalendarEventItem,
  type DriveFileItem,
  type TaskListItem,
  type TaskItem,
  type ContactPerson,
  type MeetSpaceItem,
  type ChatSpaceItem,
} from '../services/workspaceApi';
import { FIREBASE_PROJECT_ID } from '../services/firebaseAuth';
import type { WorkspaceSummaryItem } from '../types';
import type { Translations, UiLanguage } from '../i18n';

type WorkspaceTab =
  | 'gmail'
  | 'calendar'
  | 'drive'
  | 'tasks'
  | 'contacts'
  | 'meet'
  | 'chat';

interface ConfirmAction {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}

interface Props {
  t: Translations['workspace'];
  uiLanguage: UiLanguage;
  user: User | null;
  accessToken: string | null;
  isLoggingIn: boolean;
  onSignIn: (includeChatScopes: boolean) => void;
  onSignOut: () => void;
  onAttachContext: (item: WorkspaceSummaryItem) => void;
  attachedItems: WorkspaceSummaryItem[];
}

export const WorkspaceHub: React.FC<Props> = ({
  t,
  user,
  accessToken,
  isLoggingIn,
  onSignIn,
  onSignOut,
  onAttachContext,
  attachedItems,
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('gmail');
  const [includeChatScopes, setIncludeChatScopes] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(
    null
  );
  const [isConfirming, setIsConfirming] = useState(false);

  // Data states
  const [emails, setEmails] = useState<GmailMessageSummary[]>([]);
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [docPreview, setDocPreview] = useState<{
    title: string;
    content: string;
  } | null>(null);
  const [sheetPreview, setSheetPreview] = useState<{
    title: string;
    sheetName: string;
    rows: string[][];
  } | null>(null);
  const [slidesPreview, setSlidesPreview] = useState<{
    title: string;
    slides: Array<{ index: number; text: string }>;
  } | null>(null);
  const [formPreview, setFormPreview] = useState<{
    title: string;
    questions: string[];
    responseCount: number;
  } | null>(null);
  const [formIdInput, setFormIdInput] = useState('');

  const [taskLists, setTaskLists] = useState<TaskListItem[]>([]);
  const [activeTaskListId, setActiveTaskListId] = useState('@default');
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [contacts, setContacts] = useState<ContactPerson[]>([]);
  const [meetSpaces, setMeetSpaces] = useState<MeetSpaceItem[]>([]);
  const [chatSpaces, setChatSpaces] = useState<ChatSpaceItem[]>([]);

  // Form states for write actions
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');

  const [eventSummary, setEventSummary] = useState('');
  const [eventStart, setEventStart] = useState('');
  const [eventEnd, setEventEnd] = useState('');
  const [eventLocation, setEventLocation] = useState('');

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [chatSpaceName, setChatSpaceName] = useState('');
  const [chatMessageText, setChatMessageText] = useState('');

  const runAction = async (fn: () => Promise<void>) => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Workspace request failed.'
      );
    } finally {
      setLoading(false);
    }
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    setIsConfirming(true);
    setError(null);
    try {
      await confirmAction.onConfirm();
      setConfirmAction(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to execute action.'
      );
      setConfirmAction(null);
    } finally {
      setIsConfirming(false);
    }
  };

  const loadTab = async (tab: WorkspaceTab) => {
    setActiveTab(tab);
    if (!accessToken) return;
    await runAction(async () => {
      if (tab === 'gmail') {
        setEmails(await fetchRecentEmails(accessToken));
      } else if (tab === 'calendar') {
        setEvents(await fetchUpcomingEvents(accessToken));
      } else if (tab === 'drive') {
        setFiles(await fetchDriveFiles(accessToken));
      } else if (tab === 'tasks') {
        const res = await fetchTasks(accessToken);
        setTaskLists(res.lists);
        setActiveTaskListId(res.activeListId);
        setTasks(res.tasks);
      } else if (tab === 'contacts') {
        setContacts(await fetchContacts(accessToken));
      } else if (tab === 'chat') {
        setChatSpaces(await fetchChatSpaces(accessToken));
      }
    });
  };

  if (!accessToken || !user) {
    return (
      <div className="h-full overflow-y-auto bg-[var(--bg-app)] text-[var(--text-primary)] p-6 sm:p-10 flex items-center justify-center">
        <div className="max-w-md w-full border border-[var(--border-subtle)] rounded-3xl p-6 sm:p-8 bg-[var(--bg-surface)] space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {t.connectTitle}
            </h2>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
              {t.connectDesc}
            </p>
          </div>

          <label className="flex items-start gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={includeChatScopes}
              onChange={(e) => setIncludeChatScopes(e.target.checked)}
              className="mt-0.5 rounded"
              style={{ accentColor: 'var(--accent)' }}
            />
            <span>{t.includeChat}</span>
          </label>

          <button
            type="button"
            disabled={isLoggingIn}
            onClick={() => onSignIn(includeChatScopes)}
            className="gsi-material-button"
          >
            <div className="gsi-material-button-state" />
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon">
                <svg
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  style={{ display: 'block' }}
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
              </div>
              <span className="gsi-material-button-contents">
                {isLoggingIn ? t.connecting : t.signInBtn}
              </span>
            </div>
          </button>

          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
            {t.tokenNote}
          </p>
        </div>
      </div>
    );
  }

  const tabs: Array<{
    id: WorkspaceTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'gmail', label: t.tabs.gmail, icon: Mail },
    { id: 'calendar', label: t.tabs.calendar, icon: Calendar },
    { id: 'drive', label: t.tabs.drive, icon: FolderOpen },
    { id: 'tasks', label: t.tabs.tasks, icon: CheckSquare },
    { id: 'contacts', label: t.tabs.contacts, icon: Users },
    { id: 'meet', label: t.tabs.meet, icon: Video },
    { id: 'chat', label: t.tabs.chat, icon: MessageSquare },
  ];

  const isAttached = (title: string) =>
    attachedItems.some((a) => a.title === title);

  return (
    <div className="h-full flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Header & Tabs */}
      <div className="border-b border-[var(--border-subtle)] px-4 sm:px-6 py-3 bg-[var(--bg-sidebar)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] rounded-full overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => void loadTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => void loadTab(activeTab)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] rounded-full hover:bg-[var(--bg-surface-2)] text-[var(--text-primary)] font-medium whitespace-nowrap cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>{t.refresh}</span>
          </button>
          <span className="hidden sm:inline text-[var(--text-secondary)] truncate max-w-[180px]">
            {user.email}
          </span>
          <button
            type="button"
            onClick={onSignOut}
            className="text-[var(--accent)] hover:underline font-medium whitespace-nowrap cursor-pointer"
          >
            {t.signOut}
          </button>
        </div>
      </div>

      {error && (
        <div className="px-6 py-2.5 bg-rose-500/15 border-b border-rose-500/30 text-rose-300 text-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="underline font-medium shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {notice && (
        <div className="px-6 py-2.5 bg-emerald-500/15 border-b border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="underline font-medium cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-5xl mx-auto">
          {/* GMAIL */}
          {activeTab === 'gmail' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {t.recentEmails}
                  </h3>
                  {emails.length === 0 && (
                    <button
                      type="button"
                      onClick={() => void loadTab('gmail')}
                      className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      {t.loadEmails}
                    </button>
                  )}
                </div>
                <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                  {emails.length === 0 ? (
                    <div className="p-6 text-xs text-[var(--text-secondary)]">
                      {t.loadEmails}
                    </div>
                  ) : (
                    emails.map((em) => (
                      <div key={em.id} className="p-4 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-sm font-semibold text-[var(--text-primary)]">
                            {em.subject}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onAttachContext({
                                source: 'Gmail',
                                title: em.subject,
                                detail: `From: ${em.from} (${em.date}) — ${em.snippet}`,
                              })
                            }
                            className="text-xs font-medium text-[var(--accent)] hover:underline shrink-0 cursor-pointer"
                          >
                            {isAttached(em.subject) ? t.attached : t.sendToChat}
                          </button>
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {em.from} · {em.date}
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {em.snippet}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3 h-fit">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.sendEmail}
                </h3>
                <input
                  type="email"
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  placeholder="Recipient email"
                  className="w-full px-3 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)]"
                />
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Subject"
                  className="w-full px-3 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)]"
                />
                <textarea
                  rows={4}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  placeholder="Message body (Tamil or English)"
                  className="w-full px-3 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)] resize-none"
                />
                <button
                  type="button"
                  disabled={!emailTo.trim() || !emailSubject.trim()}
                  onClick={() =>
                    setConfirmAction({
                      title: 'Send Email via Gmail?',
                      description: `Send email "${emailSubject.trim()}" to ${emailTo.trim()}?`,
                      confirmLabel: 'Send Email',
                      onConfirm: async () => {
                        await sendGmailMessage(
                          accessToken,
                          emailTo.trim(),
                          emailSubject.trim(),
                          emailBody
                        );
                        setNotice(`Email sent to ${emailTo.trim()}.`);
                        setEmailTo('');
                        setEmailSubject('');
                        setEmailBody('');
                      },
                    })
                  }
                  className="w-full py-2 px-3 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-40 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Review &amp; Send</span>
                </button>
              </div>
            </div>
          )}

          {/* CALENDAR */}
          {activeTab === 'calendar' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {t.upcomingEvents}
                  </h3>
                  {events.length === 0 && (
                    <button
                      type="button"
                      onClick={() => void loadTab('calendar')}
                      className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      {t.loadEvents}
                    </button>
                  )}
                </div>
                <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                  {events.length === 0 ? (
                    <div className="p-6 text-xs text-[var(--text-secondary)]">
                      {t.loadEvents}
                    </div>
                  ) : (
                    events.map((ev) => (
                      <div key={ev.id} className="p-4 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-sm font-semibold text-[var(--text-primary)]">
                            {ev.summary}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onAttachContext({
                                source: 'Calendar',
                                title: ev.summary,
                                detail: `Start: ${ev.start}, End: ${ev.end}${ev.location ? `, Location: ${ev.location}` : ''}`,
                              })
                            }
                            className="text-xs font-medium text-[var(--accent)] hover:underline shrink-0 cursor-pointer"
                          >
                            {isAttached(ev.summary) ? t.attached : t.sendToChat}
                          </button>
                        </div>
                        <div className="text-xs font-mono-tabular text-[var(--text-secondary)]">
                          {ev.start}
                        </div>
                        {ev.location && (
                          <div className="text-xs text-[var(--text-secondary)]">
                            {ev.location}
                          </div>
                        )}
                        {ev.hangoutLink && (
                          <a
                            href={ev.hangoutLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-[var(--accent)] underline inline-flex items-center gap-1"
                          >
                            <span>Meet</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3 h-fit">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.createEvent}
                </h3>
                <input
                  type="text"
                  value={eventSummary}
                  onChange={(e) => setEventSummary(e.target.value)}
                  placeholder="Event title"
                  className="w-full px-3 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)]"
                />
                <div>
                  <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                    Start
                  </label>
                  <input
                    type="datetime-local"
                    value={eventStart}
                    onChange={(e) => setEventStart(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--text-secondary)] mb-1">
                    End
                  </label>
                  <input
                    type="datetime-local"
                    value={eventEnd}
                    onChange={(e) => setEventEnd(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)]"
                  />
                </div>
                <input
                  type="text"
                  value={eventLocation}
                  onChange={(e) => setEventLocation(e.target.value)}
                  placeholder="Location (optional)"
                  className="w-full px-3 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  disabled={!eventSummary.trim() || !eventStart || !eventEnd}
                  onClick={() =>
                    setConfirmAction({
                      title: 'Create Calendar Event?',
                      description: `Add "${eventSummary.trim()}" starting ${eventStart} to your primary Google Calendar?`,
                      confirmLabel: 'Create Event',
                      onConfirm: async () => {
                        await createCalendarEvent(accessToken, {
                          summary: eventSummary.trim(),
                          startIso: eventStart,
                          endIso: eventEnd,
                          location: eventLocation.trim(),
                        });
                        setNotice(`Event "${eventSummary.trim()}" created.`);
                        setEventSummary('');
                        setEventStart('');
                        setEventEnd('');
                        setEventLocation('');
                        setEvents(await fetchUpcomingEvents(accessToken));
                      },
                    })
                  }
                  className="w-full py-2 px-3 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-40 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Event</span>
                </button>
              </div>
            </div>
          )}

          {/* DRIVE, DOCS, SHEETS, SLIDES, FORMS */}
          {activeTab === 'drive' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.driveTitle}
                </h3>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={formIdInput}
                    onChange={(e) => setFormIdInput(e.target.value)}
                    placeholder="Paste Google Form ID..."
                    className="px-3 py-1.5 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)]"
                  />
                  <button
                    type="button"
                    disabled={!formIdInput.trim()}
                    onClick={() =>
                      void runAction(async () => {
                        setFormPreview(
                          await fetchGoogleFormPreview(
                            accessToken,
                            formIdInput.trim()
                          )
                        );
                      })
                    }
                    className="px-3.5 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-fg)] rounded-full disabled:opacity-40 cursor-pointer"
                  >
                    Inspect Form
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                  {files.length === 0 ? (
                    <div className="p-6 text-xs text-[var(--text-secondary)]">
                      Click Refresh to list your Google Drive files, Docs,
                      Sheets, Slides, and Forms.
                    </div>
                  ) : (
                    files.map((f) => {
                      const isDoc = f.mimeType.includes('document');
                      const isSheet = f.mimeType.includes('spreadsheet');
                      const isSlide = f.mimeType.includes('presentation');
                      const isForm = f.mimeType.includes('form');
                      return (
                        <div
                          key={f.id}
                          className="p-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                              {f.name}
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)] truncate">
                              {f.mimeType.replace(
                                'application/vnd.google-apps.',
                                ''
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 text-xs">
                            {isDoc && (
                              <button
                                type="button"
                                onClick={() =>
                                  void runAction(async () => {
                                    setSheetPreview(null);
                                    setSlidesPreview(null);
                                    setFormPreview(null);
                                    setDocPreview(
                                      await fetchGoogleDocText(
                                        accessToken,
                                        f.id
                                      )
                                    );
                                  })
                                }
                                className="text-[var(--accent)] hover:underline font-medium cursor-pointer"
                              >
                                Read Doc
                              </button>
                            )}
                            {isSheet && (
                              <button
                                type="button"
                                onClick={() =>
                                  void runAction(async () => {
                                    setDocPreview(null);
                                    setSlidesPreview(null);
                                    setFormPreview(null);
                                    setSheetPreview(
                                      await fetchGoogleSheetPreview(
                                        accessToken,
                                        f.id
                                      )
                                    );
                                  })
                                }
                                className="text-[var(--accent)] hover:underline font-medium cursor-pointer"
                              >
                                View Sheet
                              </button>
                            )}
                            {isSlide && (
                              <button
                                type="button"
                                onClick={() =>
                                  void runAction(async () => {
                                    setDocPreview(null);
                                    setSheetPreview(null);
                                    setFormPreview(null);
                                    setSlidesPreview(
                                      await fetchGoogleSlidesPreview(
                                        accessToken,
                                        f.id
                                      )
                                    );
                                  })
                                }
                                className="text-[var(--accent)] hover:underline font-medium cursor-pointer"
                              >
                                View Slides
                              </button>
                            )}
                            {isForm && (
                              <button
                                type="button"
                                onClick={() =>
                                  void runAction(async () => {
                                    setDocPreview(null);
                                    setSheetPreview(null);
                                    setSlidesPreview(null);
                                    setFormPreview(
                                      await fetchGoogleFormPreview(
                                        accessToken,
                                        f.id
                                      )
                                    );
                                  })
                                }
                                className="text-[var(--accent)] hover:underline font-medium cursor-pointer"
                              >
                                View Form
                              </button>
                            )}
                            {f.webViewLink && (
                              <a
                                href={f.webViewLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Preview Pane */}
                <div className="border border-[var(--border-subtle)] rounded-2xl p-4 bg-[var(--bg-surface)] min-h-[260px]">
                  {docPreview ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                          {docPreview.title}
                        </h4>
                        <button
                          type="button"
                          onClick={() =>
                            onAttachContext({
                              source: 'Google Docs',
                              title: docPreview.title,
                              detail: docPreview.content.slice(0, 2000),
                            })
                          }
                          className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                        >
                          Send to Chat
                        </button>
                      </div>
                      <pre className="whitespace-pre-wrap text-xs text-[var(--text-secondary)] font-sans leading-relaxed max-h-[320px] overflow-y-auto">
                        {docPreview.content || '(Empty document)'}
                      </pre>
                    </div>
                  ) : sheetPreview ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                          {sheetPreview.title} · {sheetPreview.sheetName}
                        </h4>
                        <button
                          type="button"
                          onClick={() =>
                            onAttachContext({
                              source: 'Google Sheets',
                              title: sheetPreview.title,
                              detail: sheetPreview.rows
                                .map((r) => r.join(' | '))
                                .join('\n'),
                            })
                          }
                          className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                        >
                          Send to Chat
                        </button>
                      </div>
                      <div className="overflow-x-auto border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)]">
                        <table className="w-full text-xs text-left">
                          <tbody>
                            {sheetPreview.rows.map((row, i) => (
                              <tr
                                key={i}
                                className="border-b border-[var(--border-subtle)] last:border-0"
                              >
                                {row.map((cell, j) => (
                                  <td
                                    key={j}
                                    className="px-2.5 py-1.5 text-[var(--text-primary)] whitespace-nowrap"
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : slidesPreview ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                          {slidesPreview.title}
                        </h4>
                        <button
                          type="button"
                          onClick={() =>
                            onAttachContext({
                              source: 'Google Slides',
                              title: slidesPreview.title,
                              detail: slidesPreview.slides
                                .map((s) => `Slide ${s.index}: ${s.text}`)
                                .join('\n'),
                            })
                          }
                          className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                        >
                          Send to Chat
                        </button>
                      </div>
                      <div className="space-y-2 max-h-[320px] overflow-y-auto">
                        {slidesPreview.slides.map((s) => (
                          <div
                            key={s.index}
                            className="p-2.5 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs"
                          >
                            <span className="font-semibold text-[var(--text-secondary)]">
                              Slide {s.index}:{' '}
                            </span>
                            <span className="text-[var(--text-secondary)]">{s.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : formPreview ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                          {formPreview.title}
                        </h4>
                        <span className="text-xs font-mono-tabular text-[var(--text-secondary)]">
                          {formPreview.responseCount} responses
                        </span>
                      </div>
                      <ul className="list-disc pl-5 text-xs text-[var(--text-secondary)] space-y-1">
                        {formPreview.questions.map((q, idx) => (
                          <li key={idx}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="text-xs text-[var(--text-secondary)] py-12 text-center">
                      Select a Google Doc, Sheet, Slide deck, or Form to preview
                      its live contents and attach it to Jarvis.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TASKS */}
          {activeTab === 'tasks' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {t.tasksTitle}{' '}
                    {taskLists[0] ? `· ${taskLists[0].title}` : ''}
                  </h3>
                  {tasks.length === 0 && (
                    <button
                      type="button"
                      onClick={() => void loadTab('tasks')}
                      className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      {t.loadTasks}
                    </button>
                  )}
                </div>

                <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                  {tasks.length === 0 ? (
                    <div className="p-6 text-xs text-[var(--text-secondary)]">
                      {t.loadTasks}
                    </div>
                  ) : (
                    tasks.map((task) => (
                      <div
                        key={task.id}
                        className="p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({
                                title:
                                  task.status === 'completed'
                                    ? 'Reopen Task?'
                                    : 'Mark Task Complete?',
                                description: `Update status for task "${task.title}"?`,
                                confirmLabel: 'Confirm',
                                onConfirm: async () => {
                                  await toggleGoogleTaskStatus(
                                    accessToken,
                                    activeTaskListId,
                                    task
                                  );
                                  const res = await fetchTasks(accessToken);
                                  setTasks(res.tasks);
                                },
                              })
                            }
                            className={`w-5 h-5 rounded border flex items-center justify-center cursor-pointer ${
                              task.status === 'completed'
                                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-app)]'
                            }`}
                          >
                            {task.status === 'completed' && (
                              <Check className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <span
                            className={`text-sm ${
                              task.status === 'completed'
                                ? 'line-through text-[var(--text-secondary)]/60'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onAttachContext({
                              source: 'Tasks',
                              title: task.title,
                              detail: `Status: ${task.status}${task.notes ? ` — ${task.notes}` : ''}`,
                            })
                          }
                          className="text-xs font-medium text-[var(--accent)] hover:underline shrink-0 cursor-pointer"
                        >
                          {t.sendToChat}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3 h-fit">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.addTask}
                </h3>
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Task title (Tamil or English)"
                  className="w-full px-3 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  disabled={!newTaskTitle.trim()}
                  onClick={() =>
                    setConfirmAction({
                      title: 'Create Google Task?',
                      description: `Add "${newTaskTitle.trim()}" to your Google Tasks list?`,
                      confirmLabel: t.addTask,
                      onConfirm: async () => {
                        await createGoogleTask(
                          accessToken,
                          activeTaskListId,
                          newTaskTitle.trim()
                        );
                        setNotice(`Task "${newTaskTitle.trim()}" added.`);
                        setNewTaskTitle('');
                        const res = await fetchTasks(accessToken);
                        setTasks(res.tasks);
                      },
                    })
                  }
                  className="w-full py-2 px-3 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-40 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.addTask}</span>
                </button>
              </div>
            </div>
          )}

          {/* CONTACTS */}
          {activeTab === 'contacts' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.contactsTitle}
                </h3>
                {contacts.length === 0 && (
                  <button
                    type="button"
                    onClick={() => void loadTab('contacts')}
                    className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    {t.loadContacts}
                  </button>
                )}
              </div>
              <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                {contacts.length === 0 ? (
                  <div className="p-6 text-xs text-[var(--text-secondary)]">
                    Click Load Contacts or Refresh to view your Google Contacts.
                  </div>
                ) : (
                  contacts.map((c) => (
                    <div
                      key={c.resourceName}
                      className="p-3.5 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[var(--text-primary)]">
                          {c.name}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {[c.email, c.phone].filter(Boolean).join(' · ') ||
                            'No email or phone'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onAttachContext({
                            source: 'Contacts',
                            title: c.name,
                            detail: [c.email, c.phone].filter(Boolean).join(', '),
                          })
                        }
                        className="text-xs font-medium text-[var(--accent)] hover:underline shrink-0 cursor-pointer"
                      >
                        Send to Chat
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* MEET */}
          {activeTab === 'meet' && (
            <div className="max-w-xl space-y-4">
              <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.meetTitle}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {t.meetTitle}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmAction({
                      title: 'Create Google Meet Space?',
                      description:
                        'Create a new Google Meet conference space under your Google account?',
                      confirmLabel: t.createMeet,
                      onConfirm: async () => {
                        const space = await createMeetSpace(accessToken);
                        setMeetSpaces((prev) => [space, ...prev]);
                        setNotice('Google Meet space created.');
                      },
                    })
                  }
                  className="px-4 py-2 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  <span>{t.createMeet}</span>
                </button>
              </div>

              {meetSpaces.length > 0 && (
                <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                  {meetSpaces.map((m, idx) => (
                    <div
                      key={`${m.name}-${idx}`}
                      className="p-4 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[var(--text-primary)]">
                          {m.meetingCode || 'Meet Space'}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {m.meetingUri}
                        </div>
                      </div>
                      {m.meetingUri && (
                        <a
                          href={m.meetingUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-[var(--accent)] underline inline-flex items-center gap-1"
                        >
                          <span>Join</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CHAT & KEEP */}
          {activeTab === 'chat' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {t.chatTitle}
                  </h3>
                  <button
                    type="button"
                    onClick={() => void loadTab('chat')}
                    className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Load Spaces
                  </button>
                </div>

                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Google Chat API requires a Business or Enterprise Google
                  Workspace account and an app configured in{' '}
                  <a
                    href={`https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=${FIREBASE_PROJECT_ID}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--accent)] underline"
                  >
                    Google Cloud Console
                  </a>
                  .
                </p>

                {chatSpaces.length > 0 && (
                  <div className="border border-[var(--border-subtle)] rounded-xl divide-y divide-[var(--border-subtle)]">
                    {chatSpaces.map((sp) => (
                      <button
                        key={sp.name}
                        type="button"
                        onClick={() => setChatSpaceName(sp.name)}
                        className={`w-full text-left p-3 text-xs cursor-pointer ${
                          chatSpaceName === sp.name
                            ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                            : 'hover:bg-[var(--bg-surface-2)] text-[var(--text-primary)]'
                        }`}
                      >
                        {sp.displayName || sp.name}
                      </button>
                    ))}
                  </div>
                )}

                <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                  <input
                    type="text"
                    value={chatSpaceName}
                    onChange={(e) => setChatSpaceName(e.target.value)}
                    placeholder="Space resource (e.g., spaces/AAAA...)"
                    className="w-full px-3 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)]"
                  />
                  <textarea
                    rows={2}
                    value={chatMessageText}
                    onChange={(e) => setChatMessageText(e.target.value)}
                    placeholder="Message to send to Google Chat space..."
                    className="w-full px-3 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-app)] text-[var(--text-primary)] resize-none"
                  />
                  <button
                    type="button"
                    disabled={!chatSpaceName.trim() || !chatMessageText.trim()}
                    onClick={() =>
                      setConfirmAction({
                        title: 'Send Google Chat Message?',
                        description: `Post "${chatMessageText.trim()}" to ${chatSpaceName.trim()}?`,
                        confirmLabel: 'Send Message',
                        onConfirm: async () => {
                          await sendChatMessage(
                            accessToken,
                            chatSpaceName.trim(),
                            chatMessageText.trim()
                          );
                          setNotice('Message sent to Google Chat.');
                          setChatMessageText('');
                        },
                      })
                    }
                    className="px-4 py-2 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 disabled:opacity-40 text-xs font-medium cursor-pointer"
                  >
                    Send Chat Message
                  </button>
                </div>
              </div>

              <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3 h-fit">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.keepTitle}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  The Google Keep API (keep.googleapis.com) is restricted to
                  Google Workspace Enterprise administrators using service
                  accounts with domain-wide delegation. Consumer @gmail.com
                  accounts cannot authorize Keep scopes via browser sign-in.
                </p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  You can use Google Tasks, Google Docs, or the Smart Match
                  knowledge library for personal notes and bilingual checklists.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mandatory Confirmation Modal for all Mutating Workspace Actions */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              {confirmAction.title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {confirmAction.description}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isConfirming}
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-full border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)] cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                disabled={isConfirming}
                onClick={() => void executeConfirmedAction()}
                className="px-4 py-2 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isConfirming && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{confirmAction.confirmLabel}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
