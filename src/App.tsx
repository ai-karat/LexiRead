import { useEffect, useRef, useState } from 'react';
import { BookMarked, BookOpen, GraduationCap, User, Users } from 'lucide-react';
import {
  GroupMessage,
  Story,
  StudyGroup,
  UserProfile,
} from './types.ts';
import {
  createGroupWebSocket,
  fetchGroups,
  fetchStories,
  getCurrentUser,
  WsEvent,
} from './services/api.ts';
import { AuthView } from './components/AuthView.tsx';
import { ReadWorkspace } from './components/ReadWorkspace.tsx';
import { GrammarView } from './components/GrammarView.tsx';
import { VocabularyView } from './components/VocabularyView.tsx';
import { GroupsView } from './components/GroupsView.tsx';
import { ProfileView } from './components/ProfileView.tsx';

type TabKey = 'read' | 'grammar' | 'words' | 'groups' | 'profile';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('read');

  const [stories, setStories] = useState<Story[]>([]);
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(null);

  const [groups, setGroups] = useState<StudyGroup[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [messagesByGroup, setMessagesByGroup] = useState<Record<string, GroupMessage[]>>({});

  const wsRef = useRef<ReturnType<typeof createGroupWebSocket> | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const [meRes, storiesRes] = await Promise.all([
        getCurrentUser(),
        fetchStories().catch(() => ({ stories: [] })),
      ]);
      if (!active) return;
      setStories(storiesRes.stories);
      if (meRes?.user) {
        setUser(meRes.user);
      }
      setBooting(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      wsRef.current?.close();
      wsRef.current = null;
      return;
    }

    fetchGroups()
      .then((res) => setGroups(res.groups))
      .catch(() => {});

    const socket = createGroupWebSocket((event: WsEvent) => {
      if (event.type === 'chat:message') {
        setMessagesByGroup((prev) => {
          const existing = prev[event.groupId] || [];
          if (existing.some((m) => m.id === event.message.id)) {
            return prev;
          }
          return {
            ...prev,
            [event.groupId]: [...existing, event.message],
          };
        });
      } else if (event.type === 'group:leaderboard_update') {
        setGroups((prev) =>
          prev.some((g) => g.id === event.groupId)
            ? prev.map((g) => (g.id === event.groupId ? event.group : g))
            : [event.group, ...prev]
        );
      }
    });

    wsRef.current = socket;
    return () => {
      socket.close();
      wsRef.current = null;
    };
  }, [user?.id]);

  const handleOpenStoryFromAnywhere = (storyId: string) => {
    setSelectedStoryId(storyId);
    setActiveTab('read');
  };

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-teal-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <AuthView
        onSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          fetchStories()
            .then((res) => setStories(res.stories))
            .catch(() => {});
        }}
      />
    );
  }

  const navItems: { key: TabKey; label: string; icon: typeof BookOpen; accent: string }[] = [
    { key: 'read', label: 'Oku', icon: BookOpen, accent: 'text-lime-400' },
    { key: 'grammar', label: 'Gramer', icon: GraduationCap, accent: 'text-amber-400' },
    { key: 'words', label: 'Kelimeler', icon: BookMarked, accent: 'text-sky-400' },
    { key: 'groups', label: 'Gruplar', icon: Users, accent: 'text-pink-400' },
    { key: 'profile', label: 'Profil', icon: User, accent: 'text-teal-400' },
  ];

  return (
    <div className="min-h-screen text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-13 md:h-16 bg-[#1e222b]/85 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              setActiveTab('read');
              setSelectedStoryId(null);
            }}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            LexiRead
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-white border-teal-400 font-semibold'
                      : 'text-slate-400 border-transparent hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="text-xs font-num font-semibold text-teal-300 hover:text-teal-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user.level} · {user.totalPoints} Puan
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12">
        {activeTab === 'read' && (
          <ReadWorkspace
            stories={stories}
            user={user}
            groups={groups}
            selectedStoryId={selectedStoryId}
            onSelectStory={setSelectedStoryId}
            onStoryCreated={(newStory) => setStories((prev) => [newStory, ...prev])}
            onUserUpdated={setUser}
            onSharedToGroup={(groupId) => {
              setActiveGroupId(groupId);
              setActiveTab('groups');
            }}
          />
        )}

        {activeTab === 'grammar' && <GrammarView userLevel={user.level} />}

        {activeTab === 'words' && (
          <VocabularyView
            studiedWords={user.studiedWords}
            onGoToRead={() => setActiveTab('read')}
          />
        )}

        {activeTab === 'groups' && (
          <GroupsView
            user={user}
            groups={groups}
            stories={stories}
            messagesByGroup={messagesByGroup}
            activeGroupId={activeGroupId}
            onSelectGroup={setActiveGroupId}
            onGroupsUpdated={setGroups}
            onMessagesLoaded={(groupId, msgs) =>
              setMessagesByGroup((prev) => ({ ...prev, [groupId]: msgs }))
            }
            onMessageAdded={(groupId, msg) =>
              setMessagesByGroup((prev) => {
                const existing = prev[groupId] || [];
                if (existing.some((m) => m.id === msg.id)) return prev;
                return { ...prev, [groupId]: [...existing, msg] };
              })
            }
            onUserUpdated={setUser}
            onOpenStory={handleOpenStoryFromAnywhere}
            onSubscribeGroupWs={(groupId) => wsRef.current?.subscribeGroup(groupId)}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            user={user}
            onUserUpdated={setUser}
            onLoggedOut={() => {
              setUser(null);
              setSelectedStoryId(null);
              setActiveGroupId(null);
              setActiveTab('read');
            }}
            onOpenStory={handleOpenStoryFromAnywhere}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Thumb Navigation Bar */}
      <nav
        aria-label="Mobil gezinme"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#1e222b]/95 backdrop-blur-xl border-t border-white/[0.07] pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center px-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`min-h-[44px] h-12 mx-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                  isActive
                    ? 'surface-tile text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${isActive ? item.accent : ''}`}
                  strokeWidth={isActive ? 2.3 : 1.8}
                />
                <span className="text-[11px] font-medium tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
