import React, { useState } from 'react';
import {
  MessageSquare,
  Share2,
  ThumbsUp,
  MessageCircle,
  Send,
  PlusCircle,
  FileText,
  Sparkles,
  BookOpen,
  Paperclip,
} from 'lucide-react';
import { ForumPost, ChatMessage, Quiz, UserProfile } from '../types';

interface CommunityViewProps {
  profile: UserProfile;
  posts: ForumPost[];
  chatMessages: ChatMessage[];
  quizzes: Quiz[];
  onStartQuiz: (quiz: Quiz) => void;
  onAddPost: (post: ForumPost) => void;
  onSendMessage: (msg: ChatMessage) => void;
}

export const CommunityView: React.FC<CommunityViewProps> = ({
  profile,
  posts,
  chatMessages,
  quizzes,
  onStartQuiz,
  onAddPost,
  onSendMessage,
}) => {
  const [activeTab, setActiveTab] = useState<'forum' | 'chat'>('forum');
  const [activeChannel, setActiveChannel] = useState<string>('jee-neet');

  // Forum post form modal state
  const [showNewPostModal, setShowNewPostModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [selectedQuizToShare, setSelectedQuizToShare] = useState<Quiz | null>(null);

  // Chat message input state
  const [chatInput, setChatInput] = useState('');

  const handleVotePost = (postId: string) => {
    // Upvote handler logic
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    const post: ForumPost = {
      id: `post-${Date.now()}`,
      authorName: profile.name,
      authorAvatar: profile.avatar,
      authorBadge: profile.levelTitle,
      title: newTitle,
      content: newContent,
      examCategory: selectedQuizToShare?.examCategory || 'General Knowledge',
      tags: ['Study Notes', 'Exam Prep'],
      votes: 1,
      userVoted: 'up',
      commentsCount: 0,
      createdAt: new Date().toISOString(),
      sharedQuiz: selectedQuizToShare || undefined,
    };

    onAddPost(post);
    setShowNewPostModal(false);
    setNewTitle('');
    setNewContent('');
    setSelectedQuizToShare(null);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const msg: ChatMessage = {
      id: `msg-${Date.now()}`,
      channelId: activeChannel,
      senderName: profile.name,
      senderAvatar: profile.avatar,
      senderLevel: profile.level,
      text: chatInput,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    onSendMessage(msg);
    setChatInput('');
  };

  const channelMessages = chatMessages.filter((m) => m.channelId === activeChannel);

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-bold text-indigo-300">
          <MessageSquare className="h-4 w-4 text-indigo-400" />
          <span>Peer Collaboration & Resource Sharing</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white">Community & Study Forums</h1>
        <p className="text-slate-300 text-sm max-w-xl">
          Share study guides, discuss difficult board exam questions, and collaborate in live peer chat channels with shared AI practice tests.
        </p>
      </div>

      {/* Main Tab Switcher */}
      <div className="flex justify-between items-center rounded-2xl border border-slate-800 bg-slate-900/80 p-2">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('forum')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'forum'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Forum Discussions & Resources
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'chat'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Live Peer Chat Rooms
          </button>
        </div>

        {activeTab === 'forum' && (
          <button
            onClick={() => setShowNewPostModal(true)}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:brightness-110 transition"
          >
            <PlusCircle className="h-4 w-4" />
            <span>New Study Post</span>
          </button>
        )}
      </div>

      {/* Forum View */}
      {activeTab === 'forum' && (
        <div className="space-y-4">
          {posts.map((post) => (
            <div
              key={post.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4 hover:border-slate-700 transition shadow-lg"
            >
              {/* Author header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={post.authorAvatar}
                    alt={post.authorName}
                    className="h-10 w-10 rounded-xl object-cover border border-indigo-500/30"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-100 text-sm">{post.authorName}</span>
                      <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold text-indigo-300">
                        {post.authorBadge}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">
                      Posted in {post.examCategory} • {new Date(post.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300 font-semibold">
                  {post.examCategory}
                </span>
              </div>

              {/* Title & Body */}
              <div className="space-y-2">
                <h3 className="text-base font-bold text-white">{post.title}</h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{post.content}</p>
              </div>

              {/* Shared Quiz Attachment Card */}
              {post.sharedQuiz && (
                <div className="flex items-center justify-between rounded-2xl border border-indigo-500/30 bg-indigo-950/40 p-4 text-xs">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/30 text-indigo-400 border border-indigo-500/30">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-bold text-indigo-200">{post.sharedQuiz.quizTitle}</p>
                      <p className="text-slate-400">
                        {post.sharedQuiz.questions.length} Questions • {post.sharedQuiz.difficulty} Difficulty
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => onStartQuiz(post.sharedQuiz!)}
                    className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 font-bold text-white shadow hover:bg-indigo-500 transition"
                  >
                    <span>Take Quiz</span>
                  </button>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex items-center gap-4 pt-3 border-t border-slate-800 text-xs font-bold text-slate-400">
                <button
                  onClick={() => handleVotePost(post.id)}
                  className="flex items-center gap-1.5 hover:text-indigo-400 transition"
                >
                  <ThumbsUp className="h-4 w-4" />
                  <span>{post.votes} Upvotes</span>
                </button>
                <div className="flex items-center gap-1.5">
                  <MessageCircle className="h-4 w-4" />
                  <span>{post.commentsCount} Comments</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Chat Room View */}
      {activeTab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 rounded-3xl border border-slate-800 bg-slate-900/90 overflow-hidden shadow-2xl min-h-[500px]">
          {/* Channel Sidebar */}
          <div className="border-r border-slate-800 bg-slate-950 p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Subject Channels</h3>
            <div className="space-y-1">
              {[
                { id: 'jee-neet', label: '# jee-neet-stem' },
                { id: 'cs-coding', label: '# cs-algorithms' },
                { id: 'usmle-med', label: '# usmle-cardiology' },
                { id: 'sat-act', label: '# sat-act-prep' },
                { id: 'law-bar', label: '# law-bar-exam' },
              ].map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => setActiveChannel(ch.id)}
                  className={`w-full rounded-xl px-3 py-2 text-xs font-bold text-left transition ${
                    activeChannel === ch.id
                      ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                  }`}
                >
                  {ch.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Messages & Input */}
          <div className="lg:col-span-3 flex flex-col justify-between p-4 space-y-4">
            {/* Messages Stream */}
            <div className="space-y-4 max-h-[420px] overflow-y-auto pr-2">
              {channelMessages.map((msg) => (
                <div key={msg.id} className="flex items-start gap-3">
                  <img src={msg.senderAvatar} alt={msg.senderName} className="h-8 w-8 rounded-xl object-cover border border-slate-700" />
                  <div className="space-y-1 max-w-xl">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-200">{msg.senderName}</span>
                      <span className="text-[10px] text-slate-500">{msg.timestamp}</span>
                    </div>
                    <div className="rounded-2xl bg-slate-950 p-3 text-xs text-slate-300 border border-slate-800">
                      {msg.text}
                    </div>

                    {msg.sharedQuiz && (
                      <div className="flex items-center justify-between rounded-xl border border-indigo-500/30 bg-indigo-950/40 p-3 text-xs mt-2">
                        <div>
                          <p className="font-bold text-indigo-300">{msg.sharedQuiz.quizTitle}</p>
                          <p className="text-[10px] text-slate-400">{msg.sharedQuiz.questions.length} Questions</p>
                        </div>
                        <button
                          onClick={() => onStartQuiz(msg.sharedQuiz!)}
                          className="rounded-lg bg-indigo-600 px-3 py-1 font-bold text-white hover:bg-indigo-500 transition text-[11px]"
                        >
                          Take Test
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendChat} className="flex gap-2 pt-2 border-t border-slate-800">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Share study thoughts or ask questions in this channel..."
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 transition shadow"
              >
                <span>Send</span>
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* New Post Modal */}
      {showNewPostModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
          <form
            onSubmit={handleCreatePost}
            className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900 p-6 space-y-5 shadow-2xl"
          >
            <h3 className="font-bold text-white text-lg">Create Community Study Post</h3>

            <div className="space-y-4">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Title (e.g. USMLE Cardiology High Yield Notes)"
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              />

              <textarea
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Write your study tips, key formulas, or questions for peer review..."
                rows={4}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-4 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              />

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Attach Quiz Set (Optional)</label>
                <select
                  onChange={(e) => {
                    const found = quizzes.find((q) => q.id === e.target.value);
                    setSelectedQuizToShare(found || null);
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">None</option>
                  {quizzes.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.quizTitle}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowNewPostModal(false)}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 transition shadow"
              >
                Publish Post
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
