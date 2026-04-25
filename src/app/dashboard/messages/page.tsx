'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useNotifications } from '@/providers/NotificationProvider';

interface Partner { id: string; name: string | null; email: string; }

interface Conversation {
  vaultId: string; vaultName: string;
  partner: Partner | null; isOwner: boolean;
  lastMessage: { content: string; createdAt: string; senderId: string | null } | null;
}

interface Message {
  id: string; vaultId: string; senderId: string | null;
  content: string; type: string; metadata: string | null; createdAt: string;
  sender: { id: string; name: string | null; email: string } | null;
}

interface WithdrawRequest {
  id: string; vaultId: string; amountInCents: number; isBreakingRules: boolean;
  status: string; createdAt: string; expiresAt: string;
  requester: { id: string; name: string | null; email: string };
}

function fmt(cents: number) {
  return (cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
}

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "À l'instant";
  if (mins < 60) return `il y a ${mins}min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `il y a ${hrs}h`;
  return new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function fmtSecs(s: number) {
  if (!isFinite(s) || isNaN(s) || s < 0) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function AudioPlayer({ src, isMe }: { src: string; isMe: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasError, setHasError] = useState(false);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio || hasError) return;
    if (playing) {
      audio.pause();
    } else {
      audio.play().catch(() => {
        setPlaying(false);
      });
    }
  };

  return (
    <div className={`flex items-center gap-2 px-3 py-2.5 rounded-2xl min-w-[180px] ${
      isMe
        ? 'bg-gradient-to-br from-purple-600 to-violet-600 text-white rounded-br-sm'
        : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-sm'
    }`}>
      <audio
        ref={audioRef}
        src={src}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setCurrentTime(0); }}
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)}
        onCanPlay={() => setHasError(false)}
        onError={() => setHasError(true)}
      />
      <button
        onClick={toggle}
        disabled={hasError}
        className={`w-8 h-8 flex-shrink-0 rounded-full flex items-center justify-center transition disabled:opacity-50 ${
          isMe ? 'bg-white/20 hover:bg-white/30' : 'bg-purple-100 dark:bg-purple-900/40 hover:bg-purple-200 dark:hover:bg-purple-900/60'
        }`}
      >
        {playing ? (
          <svg className={`w-4 h-4 ${isMe ? 'text-white' : 'text-purple-600 dark:text-purple-400'}`} fill="currentColor" viewBox="0 0 24 24">
            <rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
        ) : (
          <svg className={`w-4 h-4 ${isMe ? 'text-white' : 'text-purple-600 dark:text-purple-400'}`} fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>
      <div className="flex-1 min-w-0">
        <div className={`relative h-1 rounded-full overflow-hidden ${isMe ? 'bg-white/30' : 'bg-gray-300 dark:bg-gray-600'}`}>
          <div
            className={`absolute left-0 top-0 h-full rounded-full transition-all ${isMe ? 'bg-white' : 'bg-purple-500'}`}
            style={{ width: duration > 0 ? `${(currentTime / duration) * 100}%` : '0%' }}
          />
        </div>
        <p className={`text-[10px] mt-1 font-medium ${isMe ? 'text-white/70' : 'text-gray-400'}`}>
          {playing
            ? fmtSecs(currentTime)
            : (isFinite(duration) && duration > 0 ? fmtSecs(duration) : '0:00')}
        </p>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  const { notifications, markAsRead } = useNotifications();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeVaultId, setActiveVaultId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [pendingRequests, setPendingRequests] = useState<WithdrawRequest[]>([]);
  const [myUserId, setMyUserId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [msgLoading, setMsgLoading] = useState(false);
  const [newMsg, setNewMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ id: string; name: string | null; email: string; subscription: { plan: string; status: string } | null }[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [partnerTyping, setPartnerTyping] = useState<{ isTyping: boolean; isRecording: boolean } | null>(null);
  const [partnerLastReadAt, setPartnerLastReadAt] = useState<string | null>(null);
  const [optimisticMessages, setOptimisticMessages] = useState<Message[]>([]);
  const [tabVisible, setTabVisible] = useState(true);

  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [sendingAudio, setSendingAudio] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastTypingSentRef = useRef<number>(0);

  // Pauser le polling quand l'onglet est masqué
  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Auto-dismiss des notifications message/retrait quand la page est ouverte
  useEffect(() => {
    const unread = notifications.filter(
      n => !n.read && (n.type === 'message' || n.type === 'withdraw_request')
    );
    unread.forEach(n => markAsRead(n.id));
  }, [notifications, markAsRead]);

  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/messages');
      if (res.ok) {
        const data = await res.json();
        setConversations(data.conversations || []);
      }
    } catch {}
    finally { setLoading(false); }
  }, []);

  // Polling conversations toutes les 3s — pausé si onglet masqué
  useEffect(() => {
    if (!tabVisible) return;
    fetchConversations();
    const interval = setInterval(fetchConversations, 3000);
    return () => clearInterval(interval);
  }, [fetchConversations, tabVisible]);

  const fetchMessages = useCallback(async (vaultId: string, silent = false) => {
    if (!silent) setMsgLoading(true);
    try {
      const res = await fetch(`/api/messages/${vaultId}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        setPendingRequests(data.pendingRequests || []);
        setMyUserId(data.userId || '');
        setPartnerTyping(data.partnerTyping || null);
        setPartnerLastReadAt(data.partnerLastReadAt || null);
        // Vider les messages optimistes une fois le serveur confirmé
        setOptimisticMessages([]);
      }
    } catch {}
    finally { if (!silent) setMsgLoading(false); }
  }, []);

  // Polling messages toutes les 1s — pausé si onglet masqué
  useEffect(() => {
    if (!activeVaultId) return;
    setPartnerTyping(null);
    setPartnerLastReadAt(null);
    setOptimisticMessages([]);
    fetchMessages(activeVaultId);
    if (!tabVisible) return;
    const interval = setInterval(() => fetchMessages(activeVaultId, true), 1000);
    return () => clearInterval(interval);
  }, [activeVaultId, fetchMessages, tabVisible]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Sauvegarde de la dernière lecture
  useEffect(() => {
    if (activeVaultId) {
      localStorage.setItem('disciplo_messages_seen', Date.now().toString());
    }
  }, [activeVaultId, messages]);

  // Recherche utilisateurs Pro avec debounce
  useEffect(() => {
    if (searchQuery.length < 2) { setSearchResults([]); return; }
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await fetch(`/api/users/search?q=${encodeURIComponent(searchQuery)}&plan=pro`);
        if (res.ok) { const d = await res.json(); setSearchResults(d.users || []); }
      } catch {}
      finally { setSearchLoading(false); }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Cleanup recording on unmount
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  const sendTypingStatus = useCallback((isTyping: boolean, isRecording: boolean, vaultId: string) => {
    fetch(`/api/messages/${vaultId}/typing`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isTyping, isRecording }),
    }).catch(() => {});
  }, []);

  const handleTypingEvent = useCallback(() => {
    if (!activeVaultId) return;
    const now = Date.now();
    // Throttle: envoyer isTyping=true au plus une fois par seconde
    if (now - lastTypingSentRef.current > 1000) {
      lastTypingSentRef.current = now;
      sendTypingStatus(true, false, activeVaultId);
    }
    // Debounce: effacer après 3s sans frappe
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      lastTypingSentRef.current = 0;
      if (activeVaultId) sendTypingStatus(false, false, activeVaultId);
    }, 3000);
  }, [activeVaultId, sendTypingStatus]);

  const activeConv = conversations.find(c => c.vaultId === activeVaultId);

  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

      // Détecter le meilleur format supporté par ce navigateur
      const mimeType =
        MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' :
        MediaRecorder.isTypeSupported('audio/webm')             ? 'audio/webm' :
        MediaRecorder.isTypeSupported('audio/mp4')              ? 'audio/mp4' :
        MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')  ? 'audio/ogg;codecs=opus' :
        '';

      const mr = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        // Utiliser le mimeType réel du MediaRecorder (pas celui qu'on a spécifié)
        const actualMimeType = mr.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: actualMimeType });
        setAudioBlob(blob);
        stream.getTracks().forEach(t => t.stop());
      };

      mr.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      if (activeVaultId) sendTypingStatus(false, true, activeVaultId);
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds(s => {
          if (s >= 119) {
            handleStopRecording();
            return s;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setError('Acces au microphone refuse');
    }
  };

  const handleStopRecording = () => {
    if (recordingTimerRef.current) { clearInterval(recordingTimerRef.current); recordingTimerRef.current = null; }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (activeVaultId) sendTypingStatus(false, false, activeVaultId);
  };

  const handleCancelAudio = () => {
    handleStopRecording();
    setAudioBlob(null);
    setRecordingSeconds(0);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setAudioBlob(null);
  };

  const handleSendAudio = async () => {
    if (!audioBlob || !activeVaultId || sendingAudio) return;
    setSendingAudio(true);
    try {
      // Convertir le blob en base64 via Promise (plus robuste que le callback)
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          // result = "data:<mimeType>;base64,<data>"
          resolve(result.split(',')[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(audioBlob);
      });

      // Stocker le MIME type avec les données pour un playback fidèle
      const metadata = JSON.stringify({
        mimeType: audioBlob.type || 'audio/webm',
        data: base64,
      });

      const res = await fetch(`/api/messages/${activeVaultId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'audio', metadata }),
      });

      if (res.ok) {
        setAudioBlob(null);
        setRecordingSeconds(0);
        await fetchMessages(activeVaultId);
        await fetchConversations();
      } else {
        setError('Erreur envoi audio');
      }
    } catch {
      setError('Erreur envoi audio');
    } finally {
      setSendingAudio(false);
    }
  };

  const handleSend = async () => {
    if (!newMsg.trim() || !activeVaultId || sending) return;
    setSending(true);
    // Annuler le statut de frappe immédiatement
    if (typingTimeoutRef.current) { clearTimeout(typingTimeoutRef.current); typingTimeoutRef.current = null; }
    lastTypingSentRef.current = 0;
    sendTypingStatus(false, false, activeVaultId);
    const content = newMsg.trim();
    setNewMsg('');

    // UI optimiste : afficher le message immédiatement
    const tempId = `temp-${Date.now()}`;
    const tempMsg: Message = {
      id: tempId,
      vaultId: activeVaultId,
      senderId: myUserId,
      content,
      type: 'text',
      metadata: null,
      createdAt: new Date().toISOString(),
      sender: { id: myUserId, name: null, email: '' },
    };
    setOptimisticMessages(prev => [...prev, tempMsg]);

    try {
      const res = await fetch(`/api/messages/${activeVaultId}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      if (res.ok) {
        // Le prochain poll (1s) remplacera les optimistes par les vrais messages
        fetchConversations();
      } else {
        setOptimisticMessages(prev => prev.filter(m => m.id !== tempId));
        setNewMsg(content);
      }
    } catch {
      setOptimisticMessages(prev => prev.filter(m => m.id !== tempId));
      setNewMsg(content);
    }
    finally { setSending(false); }
  };

  const handleWithdrawRespond = async (req: WithdrawRequest, action: 'approve' | 'reject') => {
    setRespondingId(req.id);
    setError('');
    try {
      const res = await fetch(`/api/vaults/${req.vaultId}/withdraw/request/${req.id}/respond`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const d = await res.json();
      if (res.ok) {
        await fetchMessages(req.vaultId);
        await fetchConversations();
      } else { setError(d.error || 'Erreur'); }
    } catch { setError('Erreur réseau'); }
    finally { setRespondingId(null); }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-140px)] flex rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-sm">

      {/* Liste des conversations */}
      <div className={`w-full md:w-72 flex-shrink-0 border-r border-gray-200 dark:border-gray-700 flex flex-col ${activeVaultId ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 space-y-3">
          <div>
            <h1 className="text-lg font-black text-gray-900 dark:text-white">Messages</h1>
            <p className="text-xs text-gray-500 mt-0.5">Conversations avec vos partenaires</p>
          </div>
          {/* Recherche membres Pro */}
          <div className="relative">
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {searchLoading && (
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin block" />
              )}
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Rechercher un membre Pro…"
                className="w-full pl-8 pr-8 py-2 text-xs border border-gray-200 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white focus:outline-none focus:border-purple-400 bg-gray-50 dark:bg-gray-700"
              />
            </div>
            {searchQuery.length >= 2 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg z-20 overflow-hidden">
                {searchResults.length === 0 && !searchLoading && (
                  <p className="px-3 py-2.5 text-xs text-gray-400 text-center">Aucun membre Pro trouvé</p>
                )}
                {searchResults.map(user => (
                  <div key={user.id} className="flex items-center gap-2.5 px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-default border-b border-gray-100 dark:border-gray-700/50 last:border-0">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-black text-xs flex-shrink-0">
                      {(user.name || user.email)[0].toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-gray-900 dark:text-white truncate">{user.name || user.email}</p>
                      {user.name && <p className="text-[10px] text-gray-400 truncate">{user.email}</p>}
                    </div>
                    <span className="flex-shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400 uppercase tracking-wide">Pro</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {conversations.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-14 h-14 bg-purple-100 dark:bg-purple-900/30 rounded-2xl flex items-center justify-center mb-3">
              <svg className="w-7 h-7 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <p className="text-sm font-bold text-gray-700 dark:text-gray-300">Aucun coffre duo</p>
            <p className="text-xs text-gray-500 mt-1">Créez un coffre duo pour discuter avec un partenaire.</p>
            <a href="/dashboard/coffres" className="mt-3 px-4 py-2 bg-purple-600 text-white font-black text-xs rounded-xl hover:bg-purple-700 transition">
              Créer un coffre Duo
            </a>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            {conversations.map(conv => (
              <button
                key={conv.vaultId}
                onClick={() => setActiveVaultId(conv.vaultId)}
                className={`w-full flex items-center gap-3 px-4 py-3.5 text-left border-b border-gray-100 dark:border-gray-700/50 transition ${
                  activeVaultId === conv.vaultId
                    ? 'bg-purple-50 dark:bg-purple-900/20 border-l-[3px] border-l-purple-500'
                    : 'hover:bg-gray-50 dark:hover:bg-gray-700/40'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center text-white font-black text-sm flex-shrink-0">
                  {(conv.partner?.name || conv.partner?.email || '?')[0].toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-black text-sm text-gray-900 dark:text-white truncate">{conv.vaultName}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {conv.partner?.name || conv.partner?.email || 'Partenaire'}
                  </p>
                  {conv.lastMessage && (
                    <p className="text-[11px] text-gray-400 truncate mt-0.5">
                      {conv.lastMessage.content.slice(0, 40)}
                    </p>
                  )}
                </div>
                {conv.lastMessage && (
                  <span className="text-[10px] text-gray-400 flex-shrink-0">{timeAgo(conv.lastMessage.createdAt)}</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Zone de chat */}
      <div className={`flex-1 flex flex-col ${!activeVaultId ? 'hidden md:flex' : 'flex'}`}>
        {!activeVaultId ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/30 rounded-2xl flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <p className="text-lg font-black text-gray-700 dark:text-gray-300">Sélectionnez une conversation</p>
          </div>
        ) : (
          <>
            {/* Header conversation */}
            <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex items-center gap-3">
              <button onClick={() => setActiveVaultId(null)} className="md:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              </button>
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center text-white font-black text-sm flex-shrink-0">
                {(activeConv?.partner?.name || activeConv?.partner?.email || '?')[0].toUpperCase()}
              </div>
              <div>
                <p className="font-black text-sm text-gray-900 dark:text-white">{activeConv?.vaultName}</p>
                <p className="text-xs text-gray-500">{activeConv?.partner?.name || activeConv?.partner?.email}</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {msgLoading && (
                <div className="flex justify-center py-8">
                  <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                </div>
              )}

              {!msgLoading && messages.length === 0 && optimisticMessages.length === 0 && pendingRequests.length === 0 && (
                <div className="text-center py-12 text-gray-400 text-sm">
                  <p>Aucun message pour le moment.</p>
                  <p className="text-xs mt-1">Dites bonjour à votre partenaire !</p>
                </div>
              )}

              {(() => {
                const allMsgs = [...messages, ...optimisticMessages];
                // Dernier message envoyé par moi vu par le partenaire
                const lastSeenId = partnerLastReadAt
                  ? allMsgs.reduce<string | null>((acc, m) => {
                      if (m.senderId === myUserId && !m.id.startsWith('temp-') &&
                          new Date(m.createdAt) <= new Date(partnerLastReadAt)) return m.id;
                      return acc;
                    }, null)
                  : null;
                return allMsgs.map(msg => {
                const isMe = msg.senderId === myUserId;
                const isSystem = msg.type === 'system' || msg.senderId === null;
                const isPending = msg.id.startsWith('temp-');

                if (isSystem) {
                  return (
                    <div key={msg.id} className="flex justify-center">
                      <div className="bg-gray-100 dark:bg-gray-700 rounded-full px-4 py-1.5 text-xs text-gray-500 dark:text-gray-400 text-center max-w-xs">
                        {msg.content}
                      </div>
                    </div>
                  );
                }

                if (msg.type === 'withdraw_request') {
                  let meta: { withdrawRequestId?: string; amount?: number; isBreakingRules?: boolean } = {};
                  try { meta = JSON.parse(msg.metadata || '{}'); } catch {}
                  const pendingReq = pendingRequests.find(r => r.id === meta.withdrawRequestId);
                  const canRespond = pendingReq && pendingReq.requester.id !== myUserId;

                  return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className="max-w-xs w-full">
                        <div className={`rounded-2xl overflow-hidden border-2 ${meta.isBreakingRules ? 'border-orange-300 dark:border-orange-700' : 'border-purple-300 dark:border-purple-700'}`}>
                          <div className={`px-4 py-2 text-white text-xs font-black ${meta.isBreakingRules ? 'bg-gradient-to-r from-orange-500 to-red-500' : 'bg-gradient-to-r from-purple-600 to-violet-600'}`}>
                            Demande de retrait {meta.isBreakingRules ? '— anticipe' : ''}
                          </div>
                          <div className="bg-white dark:bg-gray-800 p-3">
                            <p className="text-lg font-black text-gray-900 dark:text-white">{meta.amount ? `${(meta.amount).toFixed(2)}€` : fmt(pendingReq?.amountInCents || 0)}</p>
                            <p className="text-xs text-gray-500 mt-0.5">{msg.content}</p>
                            {canRespond && pendingReq && (
                              <div className="flex gap-2 mt-3">
                                <button
                                  onClick={() => handleWithdrawRespond(pendingReq, 'approve')}
                                  disabled={!!respondingId}
                                  className="flex-1 py-2 bg-emerald-500 text-white font-black text-xs rounded-xl hover:bg-emerald-600 transition disabled:opacity-50"
                                >
                                  {respondingId === pendingReq.id ? '...' : 'Confirmer'}
                                </button>
                                <button
                                  onClick={() => handleWithdrawRespond(pendingReq, 'reject')}
                                  disabled={!!respondingId}
                                  className="flex-1 py-2 border-2 border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 font-bold text-xs rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition disabled:opacity-50"
                                >
                                  Refuser
                                </button>
                              </div>
                            )}
                            {!canRespond && pendingReq && (
                              <p className="text-xs text-orange-500 mt-2 font-semibold">En attente d'approbation…</p>
                            )}
                            {!pendingReq && (
                              <p className="text-xs text-gray-400 mt-2">Demande traitée</p>
                            )}
                          </div>
                        </div>
                        <p className="text-[10px] text-gray-400 mt-1 px-1">{timeAgo(msg.createdAt)}</p>
                      </div>
                    </div>
                  );
                }

                if (msg.type === 'audio') {
                  // Support nouveau format JSON { mimeType, data } ET ancien format base64 brut
                  let audioSrc: string | null = null;
                  if (msg.metadata) {
                    try {
                      const parsed = JSON.parse(msg.metadata);
                      if (parsed.mimeType && parsed.data) {
                        // Nouveau format — MIME type correct pour chaque navigateur
                        audioSrc = `data:${parsed.mimeType};base64,${parsed.data}`;
                      }
                    } catch {
                      // Ancien format — base64 brut sans MIME type (rétro-compatibilité)
                      audioSrc = `data:audio/webm;base64,${msg.metadata}`;
                    }
                  }
                  return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                      <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        {audioSrc ? (
                          <AudioPlayer src={audioSrc} isMe={isMe} />
                        ) : (
                          <div className="px-4 py-2.5 rounded-2xl bg-gray-100 dark:bg-gray-700 text-sm text-gray-400">
                            Message vocal
                          </div>
                        )}
                        <p className="text-[10px] text-gray-400 mt-1 px-1">{timeAgo(msg.createdAt)}</p>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                      <div className={`px-4 py-2.5 rounded-2xl text-sm font-medium leading-relaxed transition-opacity ${
                        isMe
                          ? 'bg-gradient-to-br from-purple-600 to-violet-600 text-white rounded-br-sm'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-sm'
                      } ${isPending ? 'opacity-60' : 'opacity-100'}`}>
                        {msg.content}
                      </div>
                      <div className={`flex items-center gap-1.5 mt-1 px-1 ${isMe ? 'flex-row-reverse' : ''}`}>
                        <p className="text-[10px] text-gray-400">{isPending ? 'Envoi…' : timeAgo(msg.createdAt)}</p>
                        {isMe && !isPending && (
                          isPending ? null : msg.id === lastSeenId ? (
                            <span className="text-[9px] font-semibold text-purple-400 flex items-center gap-0.5">
                              Vu
                              <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                              </svg>
                            </span>
                          ) : (
                            <svg className="w-3 h-3 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                            </svg>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              });
              })()}

              {error && (
                <div className="flex justify-center">
                  <p className="text-xs text-red-500 bg-red-50 dark:bg-red-950/30 px-3 py-2 rounded-lg">{error}</p>
                </div>
              )}

              {/* Indicateur de frappe / enregistrement du partenaire */}
              {partnerTyping?.isRecording && (
                <div className="flex items-center gap-2 px-2">
                  <div className="flex items-center gap-2 px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-2xl rounded-bl-sm">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {activeConv?.partner?.name || 'Votre partenaire'} enregistre un audio…
                    </span>
                  </div>
                </div>
              )}
              {partnerTyping?.isTyping && !partnerTyping?.isRecording && (
                <div className="flex items-center gap-2 px-2">
                  <div className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-2xl rounded-bl-sm">
                    <span className="flex gap-0.5 items-end h-4">
                      <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {activeConv?.partner?.name || 'Votre partenaire'} est en train d'écrire…
                    </span>
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Input message */}
            <div className="p-3 border-t border-gray-200 dark:border-gray-700">
              {/* Audio preview / recording state */}
              {(isRecording || audioBlob) && (
                <div className="flex items-center gap-2 mb-2 px-3 py-2 bg-purple-50 dark:bg-purple-900/20 rounded-xl border border-purple-200 dark:border-purple-700/50">
                  {isRecording ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
                      <span className="text-xs font-bold text-red-500 flex-shrink-0">REC</span>
                      <span className="text-xs text-gray-600 dark:text-gray-300 flex-1">{fmtSecs(recordingSeconds)}</span>
                      <button
                        onClick={handleStopRecording}
                        className="px-3 py-1 bg-red-500 text-white text-xs font-black rounded-lg hover:bg-red-600 transition"
                      >
                        Arrêter
                      </button>
                      <button
                        onClick={handleCancelAudio}
                        className="p-1 text-gray-400 hover:text-gray-600 transition"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </>
                  ) : audioBlob ? (
                    <>
                      <svg className="w-4 h-4 text-purple-500 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z" />
                        <path d="M19 10v2a7 7 0 01-14 0v-2H3v2a9 9 0 008 8.94V23h2v-2.06A9 9 0 0021 12v-2h-2z" />
                      </svg>
                      <span className="text-xs text-gray-600 dark:text-gray-300 flex-1">Message vocal ({fmtSecs(recordingSeconds)})</span>
                      <button
                        onClick={handleSendAudio}
                        disabled={sendingAudio}
                        className="px-3 py-1 bg-gradient-to-r from-purple-600 to-violet-600 text-white text-xs font-black rounded-lg hover:shadow-md disabled:opacity-50 transition"
                      >
                        {sendingAudio ? '...' : 'Envoyer'}
                      </button>
                      <button
                        onClick={handleCancelAudio}
                        className="p-1 text-gray-400 hover:text-gray-600 transition"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </>
                  ) : null}
                </div>
              )}

              <div className="flex gap-2">
                {/* Mic button */}
                {!audioBlob && !isRecording && (
                  <button
                    onClick={handleStartRecording}
                    title="Message vocal"
                    className="p-2.5 bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 rounded-xl hover:bg-purple-100 dark:hover:bg-purple-900/30 hover:text-purple-600 dark:hover:text-purple-400 transition"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                    </svg>
                  </button>
                )}
                <input
                  type="text"
                  value={newMsg}
                  onChange={e => { setNewMsg(e.target.value); handleTypingEvent(); }}
                  onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
                  placeholder={isRecording ? 'Enregistrement en cours…' : 'Écrivez un message…'}
                  disabled={isRecording || !!audioBlob}
                  maxLength={500}
                  className="flex-1 px-4 py-2.5 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-400 transition disabled:opacity-50"
                />
                <button
                  onClick={handleSend}
                  disabled={!newMsg.trim() || sending || isRecording || !!audioBlob}
                  className="p-2.5 bg-gradient-to-r from-purple-600 to-violet-600 text-white rounded-xl hover:shadow-lg disabled:opacity-40 transition"
                >
                  {sending ? (
                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin block" />
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
