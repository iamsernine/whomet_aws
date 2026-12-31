'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { APP_DISCLOSURE } from '@/lib/copy';
import { getBrowserBackend } from '@/lib/backend-browser';
import { deleteContact as removeContact, listChat, listContacts, listMemories, updateContact } from '@/lib/data';
import { ocrImage } from '@/lib/ocr';
import type { ContactRecord } from '@/lib/records';
import { parseJsonField } from '@/lib/sanitize';

type ChatItem = {
  id: string;
  role: string;
  content: string;
  artifacts?: unknown;
};

type ContactItem = ContactRecord;

export default function ChatApp({ email, onSignOut }: { email: string; onSignOut?: () => void }) {
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [ocrDraft, setOcrDraft] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function refresh() {
    const client = getBrowserBackend();
    const [chat, people] = await Promise.all([listChat(client, 50), listContacts(client, 50)]);
    setMessages(chat.map((item) => ({ id: item.id, role: item.role ?? 'assistant', content: item.content, artifacts: item.artifacts })));
    setContacts(people);
  }

  useEffect(() => {
    refresh().catch(() => setError('Could not load your private memory.'));
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSpeechSupported(Boolean(Ctor));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, ocrDraft]);

  async function send(payload: { message: string; sourceType?: string; ocrText?: string }) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Request failed.');
      }
      setDraft('');
      setOcrDraft(null);
      await refresh();
    } catch {
      setError('Network error. Try again.');
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const message = (ocrDraft ?? draft).trim();
    if (!message || busy) return;
    void send({
      message,
      sourceType: ocrDraft ? 'scan' : 'typed',
      ocrText: ocrDraft ?? undefined,
    });
  }

  function toggleMic() {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) {
      setSpeechSupported(false);
      setError('Voice input is not supported in this browser. You can still type.');
      return;
    }
    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }
    const recognition = new Ctor();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      setDraft(transcript);
    };
    recognition.onerror = () => {
      setRecording(false);
      setError('Voice capture failed. You can still type.');
    };
    recognition.onend = () => setRecording(false);
    recognitionRef.current = recognition;
    recognition.start();
    setRecording(true);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const text = await ocrImage(file);
      setOcrDraft(text);
      setDraft(text);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OCR failed. You can type the card details instead.');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function saveContact(contact: ContactItem) {
    await updateContact(getBrowserBackend(), contact.id, {
      name: contact.name,
      organization: contact.organization,
      jobTitle: contact.jobTitle,
      summary: contact.summary,
      linkedinUrl: contact.linkedinUrl,
      skills: contact.skills,
      tags: contact.tags,
      relationshipLabel: contact.relationshipLabel,
      status: contact.status,
      normalizedKey: contact.normalizedKey,
    });
    await refresh();
  }

  async function deleteContact(id: string) {
    const client = getBrowserBackend();
    const memories = await listMemories(client, 200);
    for (const memory of memories.filter((item) => item.contactId === id)) {
      await client.from('memories').delete().eq('id', memory.id);
    }
    await removeContact(client, id);
    await refresh();
  }

  async function deleteAccountData() {
    if (!window.confirm('Delete all of your Whomet contacts, notes, and chat history?')) return;
    const response = await fetch('/api/account', { method: 'DELETE' });
    if (!response.ok) {
      setError('Could not delete account data.');
      return;
    }
    await refresh();
  }

  const empty = messages.length === 0;

  const contactCards = useMemo(() => contacts, [contacts]);

  return (
    <div className="flex min-h-dvh bg-white text-black">
      <aside className={`fixed inset-y-0 left-0 z-20 w-80 border-r border-neutral-200 bg-white p-4 transition-transform md:static md:translate-x-0 ${drawerOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Contacts</h2>
          <button className="text-sm underline md:hidden" onClick={() => setDrawerOpen(false)}>
            Close
          </button>
        </div>
        <div className="flex flex-col gap-3 overflow-y-auto pb-24">
          {contactCards.length === 0 ? <p className="text-sm text-neutral-500">No contacts yet.</p> : null}
          {contactCards.map((contact) => (
            <article key={contact.id} className="rounded-xl border border-neutral-200 p-3">
              <input
                className="w-full border-b border-transparent text-sm font-medium outline-none focus:border-black"
                value={contact.name ?? ''}
                placeholder="Unnamed draft"
                onChange={(event) =>
                  setContacts((current) => current.map((item) => (item.id === contact.id ? { ...item, name: event.target.value } : item)))
                }
              />
              <input
                className="mt-1 w-full text-xs text-neutral-600 outline-none"
                value={contact.organization ?? ''}
                placeholder="Organization"
                onChange={(event) =>
                  setContacts((current) =>
                    current.map((item) => (item.id === contact.id ? { ...item, organization: event.target.value } : item)),
                  )
                }
              />
              <div className="mt-2 flex gap-2">
                <button className="text-xs underline" onClick={() => void saveContact(contact)}>
                  Save
                </button>
                <button className="text-xs underline" onClick={() => void deleteContact(contact.id)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      </aside>

      <div className="flex min-h-dvh flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
          <div className="flex items-center gap-3">
            <button className="md:hidden" onClick={() => setDrawerOpen(true)} aria-label="Open contacts">
              ☰
            </button>
            <img src="/logo.png" alt="" className="h-8 w-8" />
            <div>
              <p className="text-sm font-semibold tracking-tight">Whomet</p>
              <p className="text-xs text-neutral-500">{email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <button className="underline" onClick={() => void deleteAccountData()}>
              Delete my data
            </button>
            <button className="underline" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6">
          {empty ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <img src="/logo.png" alt="" className="mb-4 h-16 w-16" />
              <h1 className="text-2xl font-semibold tracking-tight">Who did you meet?</h1>
              <p className="mt-3 max-w-md text-sm leading-6 text-neutral-600">
                Tell me who you met, scan a card, or paste a LinkedIn URL. I keep one private conversation and remember who might help later.
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col gap-5">
              {messages.map((message) => {
                const artifacts = parseJsonField<{
                  contact?: ContactItem;
                  contacts?: ContactItem[];
                  recommendations?: Array<{
                    contactId: string;
                    name: string | null;
                    organization: string | null;
                    fit: string;
                    reason: string;
                    evidence: string[];
                    uncertainty: string;
                    draftMessage: string | null;
                  }>;
                } | null>(message.artifacts, null);
                return (
                  <article key={message.id} className={message.role === 'user' ? 'ml-auto max-w-[85%]' : 'mr-auto max-w-[90%]'}>
                    <div className={`rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === 'user' ? 'bg-black text-white' : 'bg-neutral-100 text-black'}`}>
                      {message.content}
                    </div>
                    {artifacts?.contact ? (
                      <div className="mt-2 rounded-xl border border-neutral-200 p-3 text-sm">
                        <p className="font-medium">{artifacts.contact.name || 'Draft memory'}</p>
                        <p className="text-neutral-600">{[artifacts.contact.jobTitle, artifacts.contact.organization].filter(Boolean).join(' · ')}</p>
                      </div>
                    ) : null}
                    {artifacts?.recommendations?.map((item) => (
                      <div key={item.contactId} className="mt-2 rounded-xl border border-neutral-200 p-3 text-sm">
                        <p className="font-medium">
                          {item.name || 'Unnamed'} · estimated fit: {item.fit}
                        </p>
                        <p className="mt-1 text-neutral-700">{item.reason}</p>
                        <p className="mt-1 text-xs text-neutral-500">{item.uncertainty}</p>
                        {item.evidence?.length ? <p className="mt-1 text-xs">Evidence: {item.evidence.join(' · ')}</p> : null}
                        {item.draftMessage ? <p className="mt-2 whitespace-pre-wrap rounded-lg bg-neutral-50 p-2 text-xs">{item.draftMessage}</p> : null}
                      </div>
                    ))}
                  </article>
                );
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </main>

        <footer className="border-t border-neutral-200 bg-white px-4 py-3">
          <form onSubmit={onSubmit} className="mx-auto flex w-full max-w-3xl flex-col gap-2">
            {recording ? <p className="text-xs">Listening… edit the transcript before sending.</p> : null}
            {ocrDraft ? <p className="text-xs">Card text extracted locally. Correct anything before sending.</p> : null}
            {error ? <p className="text-xs text-black">{error}</p> : null}
            <div className="flex items-end gap-2 rounded-3xl border border-neutral-300 px-3 py-2">
              <textarea
                className="max-h-40 min-h-12 flex-1 resize-none bg-transparent text-sm outline-none"
                placeholder="Note who you met, or ask who could help…"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={2}
              />
              <button type="button" className="rounded-full border border-neutral-300 px-3 py-2 text-xs" onClick={toggleMic} aria-pressed={recording}>
                {speechSupported ? (recording ? 'Stop' : 'Mic') : 'Mic off'}
              </button>
              <button type="button" className="rounded-full border border-neutral-300 px-3 py-2 text-xs" onClick={() => fileRef.current?.click()}>
                Card
              </button>
              <button type="submit" disabled={busy} className="rounded-full bg-black px-4 py-2 text-xs text-white disabled:opacity-50">
                Send
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(event) => void onFile(event.target.files?.[0])}
            />
            <p className="text-[11px] leading-4 text-neutral-500">{APP_DISCLOSURE}</p>
          </form>
        </footer>
      </div>
    </div>
  );
}
