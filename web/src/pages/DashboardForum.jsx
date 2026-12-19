import React, { useEffect, useRef, useState } from 'react'
import EmojiPicker from 'emoji-picker-react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useDispatch, useSelector } from 'react-redux'
import { fetchThreads, likeThread, postReply, createThread } from '../redux/slices/forumSlice'
import DashboardHeader from '../components/dashboard/DashboardHeader'
import CreateTopicModal from '../components/dashboard/CreateTopicModal'
import ForumFilterModal from '../components/dashboard/ForumFilterModal'
import DashboardLoading from '../components/dashboard/DashboardLoading'
import { useLanguage } from '../context/LanguageContext'

gsap.registerPlugin(ScrollTrigger)

const DashboardForum = () => {
  const containerRef = useRef(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [fullImageUrl, setFullImageUrl] = useState(null)
  const [showSuccessMessage, setShowSuccessMessage] = useState(false)
  const dispatch = useDispatch()
  const { t } = useLanguage()
  const { threads, loading, total, currentPage, totalPages } = useSelector((state) => state.forum)
  const user = useSelector((state) => state.auth.user)
  const loaderRef = useRef(null)

  useEffect(() => {
    dispatch(fetchThreads({ page: 1, limit: 10 }))
  }, [dispatch])

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !loading && currentPage < totalPages) {
        dispatch(fetchThreads({ page: currentPage + 1, limit: 10 }))
      }
    }, { threshold: 0.1 })

    if (loaderRef.current) {
      observer.observe(loaderRef.current)
    }

    return () => {
      if (loaderRef.current) {
        observer.unobserve(loaderRef.current)
      }
    }
  }, [dispatch, loading, currentPage, totalPages])

  const timeAgo = (dateString) => {
    if (!dateString) return 'Just now';
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.round((now - date) / 1000);
    const minutes = Math.round(seconds / 60);
    const hours = Math.round(minutes / 60);
    const days = Math.round(hours / 24);

    if (seconds < 60) return `${seconds}s ago`;
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const mapReplies = (replies) => {
    if (!replies) return [];
    return replies.map(r => ({
      id: r._id || Math.random().toString(),
      author: r.repliedBy?.fullName || 'Anonymous',
      role: r.repliedBy?.role?.substring(0, 2)?.toUpperCase() || 'US',
      profilePicture: r.repliedBy?.profilePicture,
      time: timeAgo(r.createdAt),
      content: r.content || '',
      replies: mapReplies(r.nestedReplies || [])
    }))
  }

  const questions = (Array.isArray(threads) ? threads : []).map((thread) => ({
    id: thread._id,
    author: thread.createdBy?.fullName || 'Anonymous',
    authorRole: thread.createdBy?.role === 'admin' ? 'ADMIN' : 'OP',
    profilePicture: thread.createdBy?.profilePicture,
    time: timeAgo(thread.createdAt),
    category: thread.tags?.[0] || 'GENERAL',
    allTags: thread.tags || [],
    title: thread.title,
    content: thread.content,
    attachments: thread.attachments || [],
    likes: thread.likeCount || 0,
    likesArray: thread.likes || [],
    repliesCount: thread.replies?.length || 0,
    replies: mapReplies(thread.replies)
  }))

  const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  const thisWeekCount = (Array.isArray(threads) ? threads : []).filter(
    (thread) => thread.createdAt && new Date(thread.createdAt).getTime() >= oneWeekAgo
  ).length
  const totalRepliesCount = questions.reduce((sum, q) => sum + (q.repliesCount || 0), 0)
  const tags = Array.from(
    new Set(
      questions
        .flatMap((q) => q.allTags || [])
        .map((tag) => String(tag).trim())
        .filter(Boolean)
    )
  ).slice(0, 10)
  const stats = [
    { label: 'TOTAL TOPICS', value: total || questions.length || '0' },
    { label: 'TOTAL REPLIES', value: String(totalRepliesCount) },
    { label: 'THIS WEEK', value: String(thisWeekCount) }
  ]
  const discourseTags = tags

  useEffect(() => {
    window.scrollTo(0, 0)
    if (!loading && threads.length > 0) {
      const ctx = gsap.context(() => {
        // Sidebar Reveal
        gsap.fromTo('.sidebar-dash-reveal',
          { y: 15, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.5,
            ease: 'power2.out',
            stagger: 0.04,
            force3D: true,
            clearProps: 'transform'
          }
        )

        // Content Card Reveal
        gsap.fromTo('.forum-dash-reveal',
          { y: 25, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.7,
            ease: 'expo.out',
            stagger: 0.05,
            delay: 0.05,
            force3D: true,
            clearProps: 'transform'
          }
        )
      }, containerRef)

      return () => ctx.revert()
    }
  }, [loading, threads])

  const QuestionCard = ({ question }) => {
    const [isOpen, setIsOpen] = useState(false)
    const [likesCount, setLikesCount] = useState(typeof question.likes === 'string' ? parseInt(question.likes.replace('K', '')) * 1000 : (question.likes || 0))
    const [dislikesCount, setDislikesCount] = useState(0)
    const [sentiment, setSentiment] = useState(question.likesArray?.includes(user?._id) ? 'like' : null)
    const [repliesList, setRepliesList] = useState(question.replies)
    const [replyText, setReplyText] = useState('')
    const [showEmoji, setShowEmoji] = useState(false)
    const [attachment, setAttachment] = useState(null)
    const [repliesCount, setRepliesCount] = useState(parseInt(question.repliesCount) || 0)

    const fileInputRef = useRef(null)

    const contentRef = useRef(null)

    useEffect(() => {
      if (isOpen) {
        gsap.to(contentRef.current, { height: 'auto', opacity: 1, duration: 0.8, ease: 'power3.inOut' })
      } else {
        gsap.to(contentRef.current, { height: 0, opacity: 0, duration: 0.6, ease: 'power3.inOut' })
      }
    }, [isOpen])

    const handlePostReply = () => {
      if (!replyText.trim()) return;
      dispatch(postReply({
        threadId: question.id,
        content: replyText,
        attachment: attachment
      }))
        .then((res) => {
          if (res.meta.requestStatus === 'fulfilled') {
            setReplyText('')
            setAttachment(null)
            setShowEmoji(false)
            // Optionally update local replies list if the API returns the new reply
            if (res.payload.data) {
              const newReply = {
                id: res.payload.data._id,
                author: user?.fullName || 'Me',
                role: user?.role?.substring(0, 2)?.toUpperCase() || 'ME',
                profilePicture: user?.profilePicture,
                time: 'Just now',
                content: replyText,
                replies: []
              }
              setRepliesList(prev => [...prev, newReply])
              setRepliesCount(prev => prev + 1)
            }
          }
        })
    }

    const formatCount = (count) => {
      if (count >= 1000) return (count / 1000).toFixed(1) + 'K'
      return count
    }

    return (
      <div className="forum-dash-reveal bg-white border border-slate-200/80 hover:border-amber-400 p-6 md:p-8 mb-6 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 relative group">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-4">
            {question.profilePicture && question.profilePicture !== 'default-profile.png' ? (
              <img
                src={(() => {
                  const pic = question.profilePicture;
                  if (!pic) return '/news_placeholder.png';
                  if (pic.startsWith('http')) return pic;
                  const rawBase = import.meta.env.VITE_BASE_URL || import.meta.env.VITE_API_BASE || 'https://happy-life-sx03.onrender.com';
                  const baseUrl = rawBase.replace(/\/api\/v1\/?$/, '');
                  return `${baseUrl}/uploads/profiles/${pic}`;
                })()}
                alt={question.author}
                className="w-10 h-10 rounded-full object-cover border border-slate-200"
                onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
              />
            ) : null}
            {(!question.profilePicture || question.profilePicture === 'default-profile.png') && (
              <div className="w-10 h-10 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-900 font-montserrat font-black text-sm">
                {question.author?.charAt(0)?.toUpperCase()}
              </div>
            )}
            <div className="flex flex-col gap-0.5">
              <span className="font-montserrat text-xs font-bold text-amber-800 tracking-wider uppercase">{question.authorRole} / {question.author}</span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="space-y-3">
              <h2 className="font-montserrat text-slate-900 group-hover:text-amber-600 text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.15] transition-colors">
                {question.title}
              </h2>
              {/* Render All Tags */}
              {question.allTags && question.allTags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {question.allTags.map((tag, idx) => (
                    <span key={idx} className="px-3 py-0.5 bg-amber-100 border border-amber-300 text-amber-900 font-montserrat text-[10px] font-black uppercase tracking-wider rounded-full">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {question.content && (
              <p className="font-montserrat text-xs leading-relaxed text-slate-600 font-medium max-w-4xl line-clamp-3">
                {question.content}
              </p>
            )}

            {/* Image Attachments Protocol */}
            {question.attachments && question.attachments.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                {question.attachments.filter(att => {
                  const path = typeof att === 'string' ? att : (att.type || '');
                  return /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(path);
                }).map((att, idx) => {
                  const path = typeof att === 'string' ? att : (att.type || '');
                  const fullUrl = path.startsWith('http') ? path : `https://happy-life-sx03.onrender.com/${path.startsWith('uploads/') ? path : `uploads/forum/${path}`}`;

                  return (
                    <div key={idx} className="attachment-item relative aspect-video bg-slate-100 border border-slate-200 rounded-xl overflow-hidden group/img shadow-sm">
                      <img
                        src={fullUrl}
                        alt={`Attachment ${idx}`}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover/img:scale-105"
                        onError={(e) => {
                          e.target.closest('.attachment-item').style.display = 'none';
                        }}
                      />
                      <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                        <button
                          onClick={() => setFullImageUrl(fullUrl)}
                          className="p-3 bg-amber-400 text-slate-950 rounded-full shadow-md"
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100 text-slate-700">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    if (sentiment === 'like') return;
                    setSentiment('like');
                    setLikesCount(prev => prev + 1);
                    dispatch(likeThread(question.id));
                  }}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border transition-all ${sentiment === 'like' ? 'bg-amber-400 border-amber-400 text-slate-950 font-bold' : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-amber-400 hover:text-amber-700'}`}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill={sentiment === 'like' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" /></svg>
                  <span className="font-montserrat text-xs font-bold">{formatCount(likesCount)}</span>
                </button>
                <button onClick={() => setIsOpen(!isOpen)} className="flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-slate-200 bg-slate-50 text-slate-600 hover:border-amber-400 hover:text-amber-700 transition-all font-montserrat text-xs font-bold uppercase">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
                  <span>{repliesCount} REPLIES</span>
                </button>
              </div>
            </div>
            <button onClick={() => setIsOpen(!isOpen)} className={`w-9 h-9 flex items-center justify-center border border-slate-200 bg-slate-50 hover:bg-amber-100 rounded-full text-slate-700 transition-transform duration-500 ${isOpen ? 'rotate-180' : 'rotate-0'}`}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M19 14l-7 7-7-7" /></svg>
            </button>
          </div>
        </div>

        <div ref={contentRef} className="overflow-hidden" style={{ height: 0, opacity: 0 }}>
          <div className="mt-10 pt-10 border-t border-white/10 space-y-8">
            {repliesList.map((reply) => (
              <div key={reply.id} className="flex gap-4">
                {reply.profilePicture && reply.profilePicture !== 'default-profile.png' ? (
                  <img
                    src={(() => {
                      const pic = reply.profilePicture;
                      if (!pic) return '/news_placeholder.png';
                      if (pic.startsWith('http')) return pic;
                      const rawBase = import.meta.env.VITE_BASE_URL || import.meta.env.VITE_API_BASE || 'https://happy-life-sx03.onrender.com';
                      const baseUrl = rawBase.replace(/\/api\/v1\/?$/, '');
                      return `${baseUrl}/uploads/profiles/${pic}`;
                    })()}
                    alt={reply.author}
                    className="flex-shrink-0 w-8 h-8 rounded-full object-cover border border-white/10"
                    onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                  />
                ) : null}
                {(!reply.profilePicture || reply.profilePicture === 'default-profile.png') && (
                  <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center font-montserrat text-[8px] text-accent/60 shrink-0">
                    {reply.author.substring(0, 2)}
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <span className="font-montserrat text-[14px] font-bold text-normal tracking-widest uppercase">{reply.author}</span>
                    <span className="font-montserrat text-[8px] text-description/80 uppercase">{reply.time}</span>
                  </div>
                  <p className="font-montserrat text-[11px] text-description leading-relaxed">{reply.content}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Post Reply Form */}
          <div className="mt-10 pt-10 border-t border-white/5 space-y-6">
            <div className="relative">
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Contribute to this discourse..."
                className="w-full bg-white/[0.01] border border-white/5 p-6 rounded-sm font-montserrat text-sm text-normal placeholder:text-description/80 min-h-[120px] focus:border-accent/30 transition-all outline-none resize-none"
              />

              <div className="absolute bottom-4 right-4 flex items-center gap-4">
                <div className="flex items-center gap-3 mr-2">
                  {attachment && (
                    <div className="flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-sm">
                      <span className="font-montserrat text-[9px] text-accent truncate max-w-[100px]">{attachment.name}</span>
                      <button onClick={() => setAttachment(null)} className="text-description hover:text-white">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M18 6L6 18M6 6l12 12" /></svg>
                      </button>
                    </div>
                  )}

                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={(e) => setAttachment(e.target.files[0])}
                    className="hidden"
                  />

                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className={`text-description/80 hover:text-accent transition-colors ${attachment ? 'text-accent' : ''}`}
                    title="Add attachment"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" /></svg>
                  </button>
                </div>

                <div className="relative">
                  <button
                    onClick={() => setShowEmoji(!showEmoji)}
                    className={`text-description/80 hover:text-accent transition-colors ${showEmoji ? 'text-accent' : ''}`}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" /></svg>
                  </button>

                  {showEmoji && (
                    <div className="absolute bottom-full right-0 mb-4 z-50 shadow-2xl scale-75 origin-bottom-right">
                      <EmojiPicker
                        theme="light"
                        onEmojiClick={(emojiData) => {
                          setReplyText(prev => prev + emojiData.emoji)
                          setShowEmoji(false)
                        }}
                        lazyLoadEmojis={true}
                        searchDisabled={true}
                        skinTonesDisabled={true}
                        previewConfig={{ showPreview: false }}
                        height={400}
                        width={300}
                      />
                    </div>
                  )}
                </div>

                <button
                  onClick={handlePostReply}
                  disabled={!replyText.trim()}
                  className="bg-accent text-slate-950 font-black px-6 py-2 font-montserrat text-[10px] uppercase tracking-widest hover:brightness-105 disabled:opacity-50 disabled:grayscale transition-all rounded"
                >
                  {t('publishButton')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="min-h-screen bg-dark relative selection:bg-accent/30 overflow-x-clip text-normal">
      <DashboardHeader />

      <main className="pt-28 md:pt-36 pb-20 px-4 md:px-12 lg:px-20">
        <div className="max-w-7xl mx-auto">

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">

            {/* Discussion List Area */}
            <div className="lg:col-span-8 flex flex-col gap-2">
              {questions.length === 0 && !loading && (
                <div className="flex flex-col items-center justify-center py-20 text-center border border-border bg-card rounded-none forum-dash-reveal">
                  <div className="w-16 h-16 rounded-full border border-border flex items-center justify-center mb-6">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-description"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                  </div>
                  <h3 className="font-montserrat text-3xl text-normal mb-2">No Discussions Yet</h3>
                  <p className="font-montserrat text-[9px] text-description uppercase tracking-widest">Be the first to start a new topic.</p>
                </div>
              )}
              {questions.map((q) => <QuestionCard key={q.id} question={q} />)}

              {/* Scroll Sentinel */}
              <div ref={loaderRef} className="py-10 flex justify-center w-full">
                {loading && <DashboardLoading />}
              </div>
            </div>

            {/* Action Sidebar - Desktop Only (lg+) */}
            <div className="hidden lg:flex lg:col-span-4 h-full flex-col">
              <div className="sticky top-36 h-fit">
                {/* Create Topic CTA */}
                <div className="sidebar-dash-reveal opacity-0 mb-12">
                  <button
                    onClick={() => setIsModalOpen(true)}
                    className="w-full bg-accent text-white p-8 md:p-10 font-montserrat text-[11px] font-black uppercase tracking-[0.4em] hover:scale-[1.02] active:scale-95 transition-all shadow-accent-soft flex flex-col items-center justify-center text-center gap-4 group rounded-none border border-accent cursor-pointer"
                  >
                    <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-all duration-300">
                      <svg
                        width="26"
                        height="26"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#2171B5"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{ stroke: '#2171B5', color: '#2171B5' }}
                      >
                        <line x1="12" y1="5" x2="12" y2="19" style={{ stroke: '#2171B5' }} />
                        <line x1="5" y1="12" x2="19" y2="12" style={{ stroke: '#2171B5' }} />
                      </svg>
                    </div>
                    <span className="text-white font-black tracking-[0.35em] text-[12px]">{t('startNewTopic')}</span>
                    <span className="text-[9px] font-normal tracking-[0.15em] text-white/90 normal-case text-center">{t('contributeCollective')}</span>
                  </button>
                </div>

                {/* Popular Tags */}
                {tags.length > 0 && (
                  <div className="sidebar-dash-reveal opacity-0 flex flex-col mb-12 gap-8">
                    <h4 className="font-montserrat text-[14px] font-bold text-accent tracking-[0.3em] uppercase underline underline-offset-8 decoration-accent/30 mb-2">{t('popularTags')}</h4>
                    <div className="flex flex-wrap gap-3">
                      {tags.map((tag) => (
                        <button key={tag} className="px-5 py-3 border border-border bg-card font-montserrat text-[9px] text-description hover:text-accent hover:border-accent transition-all uppercase tracking-widest rounded-none">
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Forum Stats */}
                <div className="sidebar-dash-reveal opacity-0 flex flex-col mb-12 gap-2">
                  <h4 className="font-montserrat text-[14px] font-bold text-accent tracking-[0.3em] uppercase underline underline-offset-8 decoration-accent/30 mb-6">{t('forumStats')}</h4>
                  <div className="flex flex-col border-t border-border">
                    {stats.map((stat) => (
                      <div key={stat.label} className="flex items-center justify-between py-5 border-b border-border group hover:bg-dark transition-colors px-2">
                        <span className="font-montserrat text-[14px] text-description group-hover:text-normal transition-colors uppercase tracking-widest">{stat.label}</span>
                        <span className="font-montserrat text-lg font-bold text-normal">{stat.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Community Note */}
                <div className="sidebar-dash-reveal opacity-0 space-y-4">
                  <h4 className="font-montserrat text-[14px] font-bold text-accent tracking-[0.3em] uppercase underline underline-offset-8 decoration-accent/30">Community</h4>
                  <p className="font-montserrat text-xs text-description leading-relaxed">
                    Join the Happy Life community discussion. Share your thoughts, ask questions, and connect with fellow learners.
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </main>

      <CreateTopicModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={async (data) => {
          const result = await dispatch(createThread(data))
          if (createThread.fulfilled.match(result)) {
            setShowSuccessMessage(true)
            setTimeout(() => setShowSuccessMessage(false), 3000)
            return true
          }
          return false
        }}
      />

      <ForumFilterModal
        stats={stats}
        tags={tags}
        discourseTags={discourseTags}
        onStartTopic={() => setIsModalOpen(true)}
      />
      {/* Lightbox Modal */}
      {fullImageUrl && (
        <div className="fixed inset-0 z-[20000] bg-[#0d0d0d]/95 backdrop-blur-2xl flex items-center justify-center p-4 md:p-20">
          <button
            onClick={() => setFullImageUrl(null)}
            className="absolute top-10 left-10 flex items-center gap-4 group z-50"
          >
            <div className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center group-hover:bg-accent group-hover:border-accent transition-all">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="group-hover:text-dark transition-colors"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
            </div>
            <span className="font-montserrat text-[11px] font-bold text-normal tracking-[0.4em] uppercase group-hover:text-accent transition-colors">{t('backToForum')}</span>
          </button>

          <div className="relative w-full h-full flex items-center justify-center">
            <img
              src={fullImageUrl}
              alt="Full Preview"
              className="max-w-full max-h-full object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
      {/* Global Success Notification */}
      {showSuccessMessage && (
        <div className="fixed inset-0 z-[30000] flex items-center justify-center pointer-events-none">
          <div className="bg-accent text-dark px-12 py-8 rounded-sm shadow-[0_30px_100px_rgba(139, 92, 246,0.3)] flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-dark/10 flex items-center justify-center">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
            </div>
            <div className="text-center">
              <h3 className="font-montserrat text-2xl">Topic Published</h3>
              <p className="font-montserrat text-[9px] uppercase tracking-[0.3em] opacity-70">Discourse added to terminal</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DashboardForum;
