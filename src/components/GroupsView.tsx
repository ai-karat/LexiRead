import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Plus,
  Send,
  Share2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  GroupLevelFocus,
  GroupMessage,
  Story,
  StudyGroup,
  UserProfile,
} from '../types.ts';
import {
  createGroup,
  fetchGroupMessages,
  joinGroup,
  sendGroupMessage,
} from '../services/api.ts';

interface GroupsViewProps {
  user: UserProfile;
  groups: StudyGroup[];
  stories: Story[];
  messagesByGroup: Record<string, GroupMessage[]>;
  activeGroupId: string | null;
  onSelectGroup: (groupId: string | null) => void;
  onGroupsUpdated: (groups: StudyGroup[]) => void;
  onMessagesLoaded: (groupId: string, messages: GroupMessage[]) => void;
  onMessageAdded: (groupId: string, message: GroupMessage) => void;
  onUserUpdated: (user: UserProfile) => void;
  onOpenStory: (storyId: string) => void;
  onSubscribeGroupWs: (groupId: string) => void;
}

export const GroupsView: React.FC<GroupsViewProps> = ({
  user,
  groups,
  stories,
  messagesByGroup,
  activeGroupId,
  onSelectGroup,
  onGroupsUpdated,
  onMessagesLoaded,
  onMessageAdded,
  onUserUpdated,
  onOpenStory,
  onSubscribeGroupWs,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newFocus, setNewFocus] = useState<GroupLevelFocus>('A1-C2');
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [groupSubTab, setGroupSubTab] = useState<'chat' | 'members'>('chat');
  const [chatText, setChatText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [sharePickerOpen, setSharePickerOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const activeGroup = groups.find((g) => g.id === activeGroupId) || null;
  const activeMessages = activeGroup ? messagesByGroup[activeGroup.id] || [] : [];

  useEffect(() => {
    if (!activeGroup) return;
    if (!user.joinedGroupIds.includes(activeGroup.id)) return;
    onSubscribeGroupWs(activeGroup.id);
    fetchGroupMessages(activeGroup.id)
      .then((res) => {
        onMessagesLoaded(activeGroup.id, res.messages);
      })
      .catch(() => {});
  }, [activeGroup?.id, user.joinedGroupIds]);

  useEffect(() => {
    if (groupSubTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeMessages.length, groupSubTab]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setBusy(true);
    try {
      const res = await createGroup({
        name: newName,
        description: newDesc,
        levelFocus: newFocus,
      });
      onGroupsUpdated([res.group, ...groups]);
      onUserUpdated(res.user);
      setNewName('');
      setNewDesc('');
      setShowCreate(false);
      onSelectGroup(res.group.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Grup oluşturulamadı.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (payload: { groupId?: string; inviteCode?: string }) => {
    setActionError(null);
    setBusy(true);
    try {
      const res = await joinGroup(payload);
      const updated = groups.some((g) => g.id === res.group.id)
        ? groups.map((g) => (g.id === res.group.id ? res.group : g))
        : [res.group, ...groups];
      onGroupsUpdated(updated);
      onUserUpdated(res.user);
      setInviteCodeInput('');
      onSelectGroup(res.group.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gruba katılınamadı.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup || !chatText.trim()) return;
    setSendingMsg(true);
    try {
      const res = await sendGroupMessage(activeGroup.id, {
        text: chatText.trim(),
        type: 'text',
      });
      onMessageAdded(activeGroup.id, res.message);
      setChatText('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Mesaj gönderilemedi.');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleShareStory = async (storyId: string) => {
    if (!activeGroup) return;
    const story = stories.find((s) => s.id === storyId);
    if (!story) return;
    const completed = user.completedStories.find((c) => c.storyId === story.id);
    setSharePickerOpen(false);
    try {
      const text = completed
        ? `"${story.title}" (${story.level}) hikâyesinden ${completed.score}/100 puan aldım! Siz de deneyin.`
        : `"${story.title}" (${story.level}) hikâyesini birlikte okuyalım!`;
      const res = await sendGroupMessage(activeGroup.id, {
        text,
        type: 'story_share',
        sharedStory: {
          storyId: story.id,
          storyTitle: story.title,
          level: story.level,
          score: completed?.score,
        },
      });
      onMessageAdded(activeGroup.id, res.message);
    } catch {
      // ignore
    }
  };

  if (activeGroup) {
    const isMember = user.joinedGroupIds.includes(activeGroup.id);

    return (
      <div className="space-y-4 pb-8">
        {/* Top Group Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectGroup(null)}
            className="min-h-[44px] inline-flex items-center gap-2.5 text-sm font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            <span className="w-10 h-10 rounded-full btn-circle flex items-center justify-center">
              <ArrowLeft className="w-4 h-4" />
            </span>
            <span>Gruplara Dön</span>
          </button>

          <div className="surface-inset px-3.5 py-2 rounded-2xl flex items-center gap-2 text-xs text-slate-400">
            <span>Davet Kodu:</span>
            <span className="font-num font-bold text-teal-300 select-all">
              {activeGroup.inviteCode}
            </span>
          </div>
        </div>

        {/* Group Summary Header */}
        <div className="surface-panel rounded-[28px] p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="font-semibold text-teal-300">{activeGroup.levelFocus}</span>
                <span aria-hidden="true">·</span>
                <span className="font-num">{activeGroup.memberIds.length} üye</span>
              </div>
              <h1 className="text-xl font-bold text-white mt-0.5">{activeGroup.name}</h1>
              <p className="text-sm text-slate-300 mt-1 leading-relaxed">
                {activeGroup.description}
              </p>
            </div>

            {!isMember ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleJoin({ groupId: activeGroup.id })}
                className="min-h-[46px] px-5 py-2 rounded-[18px] btn-primary-soft text-sm font-bold shrink-0 cursor-pointer"
              >
                Gruba Katıl
              </button>
            ) : (
              <div className="flex items-center gap-1 p-1.5 surface-inset rounded-[18px] self-start">
                <button
                  type="button"
                  onClick={() => setGroupSubTab('chat')}
                  className={`min-h-[38px] px-4 text-xs font-semibold rounded-[14px] transition-all cursor-pointer ${
                    groupSubTab === 'chat'
                      ? 'surface-tile text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Sohbet
                </button>
                <button
                  type="button"
                  onClick={() => setGroupSubTab('members')}
                  className={`min-h-[38px] px-4 text-xs font-semibold rounded-[14px] transition-all cursor-pointer ${
                    groupSubTab === 'members'
                      ? 'surface-tile text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Üyeler & Puanlar
                </button>
              </div>
            )}
          </div>
        </div>

        {isMember && groupSubTab === 'chat' && (
          <div className="surface-panel rounded-[28px] flex flex-col h-[60vh] min-h-[380px] overflow-hidden">
            {/* Messages list */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {activeMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-sm text-slate-400 space-y-1.5">
                  <p className="font-medium text-slate-300">Henüz mesaj yok.</p>
                  <p className="text-xs">
                    İlk mesajı gönderin veya çözdüğünüz bir hikâyeyi paylaşın.
                  </p>
                </div>
              ) : (
                activeMessages.map((msg) => {
                  const isMine = msg.senderId === user.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-center gap-2 text-xs text-slate-400 mb-1.5 px-1">
                        <span className="font-semibold text-slate-300">
                          {isMine ? 'Siz' : msg.senderDisplayName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-num">
                          {new Date(msg.createdAt).toLocaleTimeString('tr-TR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <div
                        className={`max-w-[85%] sm:max-w-md rounded-[22px] px-4 py-3 text-sm space-y-2.5 ${
                          isMine
                            ? 'btn-primary-soft rounded-br-md font-medium'
                            : 'surface-tile text-slate-100 rounded-bl-md'
                        }`}
                      >
                        <p className="leading-relaxed">{msg.text}</p>

                        {msg.type === 'story_share' && msg.sharedStory && (
                          <button
                            type="button"
                            onClick={() => onOpenStory(msg.sharedStory!.storyId)}
                            className={`w-full text-left p-3 rounded-[16px] transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                              isMine
                                ? 'bg-[#06211e]/15 hover:bg-[#06211e]/25 border border-[#06211e]/15 text-[#06211e]'
                                : 'surface-inset hover:border-teal-400/40 text-slate-100'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-xs opacity-80">
                                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                                <span>{msg.sharedStory.level} Hikâye</span>
                                {typeof msg.sharedStory.score === 'number' && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-num font-bold">
                                      {msg.sharedStory.score}/100
                                    </span>
                                  </>
                                )}
                              </div>
                              <p className="font-semibold text-sm truncate mt-0.5">
                                {msg.sharedStory.storyTitle}
                              </p>
                            </div>
                            <span className="text-xs font-bold shrink-0 underline">
                              Aç
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Share picker popover */}
            {sharePickerOpen && (
              <div className="px-4 py-3 bg-[#1b1f27]/95 border-t border-white/[0.06] space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">
                    Hikâye veya Puan Paylaş
                  </span>
                  <button
                    type="button"
                    onClick={() => setSharePickerOpen(false)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    Kapat
                  </button>
                </div>
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                  {stories.slice(0, 8).map((s) => {
                    const done = user.completedStories.find((c) => c.storyId === s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleShareStory(s.id)}
                        className="shrink-0 px-3.5 py-2.5 rounded-[16px] surface-tile text-left text-xs space-y-0.5 cursor-pointer"
                      >
                        <p className="font-semibold text-white">{s.title}</p>
                        <p className="text-slate-400 font-num">
                          {s.level}{' '}
                          {done ? (
                            <span className="text-teal-300">· {done.score}/100</span>
                          ) : (
                            '· Öner'
                          )}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Chat input bar */}
            <form
              onSubmit={handleSendText}
              className="p-3 sm:p-3.5 border-t border-white/[0.06] bg-[#1e222b]/90 flex items-center gap-2.5"
            >
              <button
                type="button"
                onClick={() => setSharePickerOpen(!sharePickerOpen)}
                aria-label="Hikâye ve puan paylaş"
                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full btn-circle transition-colors cursor-pointer shrink-0 ${
                  sharePickerOpen ? 'text-teal-300 border-teal-400/40' : 'text-slate-300'
                }`}
              >
                <Share2 className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                maxLength={500}
                placeholder="Gruba mesaj yazın..."
                className="flex-1 min-h-[44px] px-4 rounded-[18px] surface-inset text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400/50"
              />
              <button
                type="submit"
                disabled={sendingMsg || !chatText.trim()}
                aria-label="Gönder"
                className="min-h-[44px] px-4 rounded-[18px] btn-primary-soft disabled:opacity-45 text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Gönder</span>
              </button>
            </form>
          </div>
        )}

        {isMember && groupSubTab === 'members' && (
          <div className="space-y-2.5">
            {(activeGroup.members || []).map((member, index) => (
              <div
                key={member.userId}
                className="surface-tile rounded-[22px] px-5 py-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-full font-num font-bold text-xs flex items-center justify-center shrink-0 ${
                      index === 0
                        ? 'metric-bar-lime text-lime-300'
                        : 'surface-inset text-slate-300'
                    }`}
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {member.displayName}{' '}
                      {member.userId === user.id && (
                        <span className="text-xs font-medium text-teal-300">(Siz)</span>
                      )}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>@{member.username}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-300">{member.level}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-num">{member.completedStoriesCount} hikâye</span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="flex items-center justify-end gap-1.5 text-sm font-bold font-num text-teal-300">
                    <Award className="w-4 h-4" />
                    <span>{member.totalPoints} p</span>
                  </div>
                  <p className="text-xs font-num text-slate-400">
                    Ort. {member.averageScore}/100
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const joinedGroups = groups.filter((g) => user.joinedGroupIds.includes(g.id));
  const discoverGroups = groups.filter((g) => !user.joinedGroupIds.includes(g.id));

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Çalışma Grupları
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Gruplara katılın, canlı sohbet edin ve hikâye puanlarınızı paylaşın.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreate(!showCreate);
            setActionError(null);
          }}
          className="min-h-[46px] px-5 py-2 rounded-[18px] btn-primary-soft text-sm font-bold inline-flex items-center justify-center gap-2 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Yeni Grup Oluştur</span>
        </button>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-[20px] metric-bar-rose text-xs text-rose-200">
          {actionError}
        </div>
      )}

      {/* Create Group Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateGroup}
          className="surface-panel rounded-[28px] p-5 sm:p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-white">Yeni Grup Oluştur</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Grup Adı
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={50}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Örn: Akşam B2 Okuma Grubu"
                className="w-full min-h-[44px] px-4 rounded-[16px] surface-inset text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400/50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Seviye Odağı
              </label>
              <select
                value={newFocus}
                onChange={(e) => setNewFocus(e.target.value as GroupLevelFocus)}
                className="w-full min-h-[44px] px-4 rounded-[16px] surface-inset text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-400/50"
              >
                <option className="bg-[#21252e] text-slate-100" value="A1-C2">
                  A1–C2 Tüm Seviyeler
                </option>
                <option className="bg-[#21252e] text-slate-100" value="A1-A2">
                  A1–A2 Başlangıç
                </option>
                <option className="bg-[#21252e] text-slate-100" value="B1-B2">
                  B1–B2 Orta
                </option>
                <option className="bg-[#21252e] text-slate-100" value="C1-C2">
                  C1–C2 İleri
                </option>
                <option className="bg-[#21252e] text-slate-100" value="A1">
                  A1 Temel
                </option>
                <option className="bg-[#21252e] text-slate-100" value="A2">
                  A2 Başlangıç-Orta
                </option>
                <option className="bg-[#21252e] text-slate-100" value="B1">
                  B1 Orta
                </option>
                <option className="bg-[#21252e] text-slate-100" value="B2">
                  B2 Orta-Üstü
                </option>
                <option className="bg-[#21252e] text-slate-100" value="C1">
                  C1 İleri
                </option>
                <option className="bg-[#21252e] text-slate-100" value="C2">
                  C2 Uzman
                </option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Açıklama
            </label>
            <input
              type="text"
              maxLength={160}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Grup hedefini kısaca yazın..."
              className="w-full min-h-[44px] px-4 rounded-[16px] surface-inset text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-400/50"
            />
          </div>
          <div className="flex items-center gap-2.5 justify-end pt-1">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="min-h-[44px] px-4 rounded-[16px] surface-tile text-sm text-slate-300 hover:text-white cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-5 rounded-[16px] btn-primary-soft text-sm font-bold cursor-pointer"
            >
              Oluştur
            </button>
          </div>
        </form>
      )}

      {/* Join by invite code */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (inviteCodeInput.trim()) handleJoin({ inviteCode: inviteCodeInput.trim() });
        }}
        className="surface-panel rounded-[24px] p-3.5 sm:p-4 flex flex-col sm:flex-row gap-2.5"
      >
        <input
          type="text"
          value={inviteCodeInput}
          onChange={(e) => setInviteCodeInput(e.target.value)}
          placeholder="Davet kodu ile katıl (örn: READ101, KELIME2)"
          className="flex-1 min-h-[44px] px-4 rounded-[16px] surface-inset text-sm text-slate-100 placeholder-slate-500 uppercase focus:outline-none focus:ring-2 focus:ring-teal-400/50"
        />
        <button
          type="submit"
          disabled={busy || !inviteCodeInput.trim()}
          className="min-h-[44px] px-5 rounded-[16px] surface-tile disabled:opacity-45 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <UserPlus className="w-4 h-4 text-teal-300" />
          <span>Kodla Katıl</span>
        </button>
      </form>

      {/* Joined groups */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-white">
          Üye Olduğum Gruplar ({joinedGroups.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {joinedGroups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => onSelectGroup(g.id)}
              className="text-left surface-tile rounded-[26px] p-5 space-y-3 cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold text-teal-300">{g.levelFocus}</span>
                <span className="font-num text-slate-400">Kod: {g.inviteCode}</span>
              </div>
              <div>
                <h3 className="text-base font-bold text-white">{g.name}</h3>
                <p className="text-sm text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                  {g.description}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-num">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  {g.memberIds.length} üye
                </span>
                <span className="font-semibold text-teal-300">Sohbete Gir →</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Other public groups */}
      {discoverGroups.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-white">
            Keşfet ve Katıl ({discoverGroups.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {discoverGroups.map((g) => (
              <div
                key={g.id}
                className="surface-panel rounded-[26px] p-5 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold text-teal-300">{g.levelFocus}</span>
                    <span className="font-num">{g.memberIds.length} üye</span>
                  </div>
                  <h3 className="text-base font-bold text-white">{g.name}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{g.description}</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleJoin({ groupId: g.id })}
                  className="w-full min-h-[44px] rounded-[18px] surface-tile text-teal-300 hover:text-teal-200 text-sm font-semibold cursor-pointer"
                >
                  Gruba Katıl
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
