import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { gsap } from 'gsap';
import DashboardHeader from '../components/dashboard/DashboardHeader';
import sanitizeDisplay from '../utils/textSanitize'
import LessonTrackItem from '../components/dashboard/LessonTrackItem';
import MobileExclusiveModal from '../components/dashboard/MobileExclusiveModal';
import LockedModal from '../components/dashboard/LockedModal';
import DashboardReading from './DashboardReading';
import authorizedFetch from '../utils/apiClient';
import { useTracker } from '../components/ActivityTracker';

const courseCurriculum = [
    {
        _id: 'm1',
        title: 'Architectural Foundations',
        lessons: [
            { _id: 'l1', title: 'Spatial Geometry & Theory', type: 'video', progress: 100 },
            { _id: 'l2', title: 'Material Resistance Protocol', type: 'video', progress: 45 },
            { _id: 'l3', title: 'Structure Validation Quiz', type: 'quiz', progress: 0 },
        ]
    },
    {
        _id: 'm2',
        title: 'Advanced System Integration',
        lessons: [
            { _id: 'l4', title: 'Dynamic Loading States', type: 'video', progress: 0 },
            { _id: 'l5', title: 'Security Perimeter Setup', type: 'video', progress: 0 },
        ]
    }
];

import { useDispatch, useSelector } from 'react-redux';
import { fetchCourseDetail } from '../redux/slices/courseSlice';
import { fetchLessonsStatus, setLessonStatus } from '../redux/slices/dripSlice';
import socketService from '../services/socketService';

const DashboardCoursePlayer = () => {
    const { id } = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { currentCourse, detailLoading, error } = useSelector((state) => state.courses);
    const { user } = useSelector((state) => state.auth);
    const dripStatuses = useSelector((state) => state.drip?.statuses || {});
    const dripLoading = useSelector((state) => state.drip?.loading);
    const dripError = useSelector((state) => state.drip?.error);
    const [activeAccordion, setActiveAccordion] = useState(null);
    const [openModules, setOpenModules] = useState({});
    const [isPlaylistOpen, setIsPlaylistOpen] = useState(true);
    const [sidebarTab, setSidebarTab] = useState('playlist');
    const [playlistSearch, setPlaylistSearch] = useState('');
    const [selectedLesson, setSelectedLesson] = useState(null);
    const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);
    const [lockedModalOpen, setLockedModalOpen] = useState(false);
    const [lockedModalMessage, setLockedModalMessage] = useState('');
    const [isObscured, setIsObscured] = useState(false);
    const [securityWarning, setSecurityWarning] = useState('');
    const containerRef = useRef(null);
    const syncProgressRef = useRef(null);
    const lastVideoSyncTimeRef = useRef(0);
    const { trackEvent } = useTracker();

    console.log('Current Course Data:', currentCourse);
    console.log('Selected Lesson:', selectedLesson);

    useEffect(() => {
        window.scrollTo(0, 0);
        if (id) {
            dispatch(fetchCourseDetail(id));
        }
    }, [id, dispatch]);

    const reportIncidentRef = useRef(null);
    // Updated on every render so the latest selectedLesson and currentCourse are always available
    reportIncidentRef.current = async (incidentType, extraDetails = {}) => {
        if (!currentCourse || !user) return;
        try {
            const videoId = selectedLesson?.videoLessons?.[0]?._id || selectedLesson?.videoLessons?.[0]?.id || selectedLesson?.videoLessonId || selectedLesson?.videoId || null;
            const body = JSON.stringify({
                incidentType: incidentType,
                courseId: currentCourse._id || id,
                videoId: videoId || null,
                lessonId: selectedLesson?._id || null,
                details: {
                    userAgent: navigator.userAgent,
                    timestamp: new Date().toISOString(),
                    videoType: selectedLesson?.videoLessons?.[0]?.sourcePlatform || "unknown",
                    sessionId: "sess_" + Math.random().toString(36).substr(2, 9),
                    ...extraDetails
                }
            });
            await authorizedFetch('/security/incidents', { method: 'POST', body });
        } catch (e) {
            console.warn("Failed to report security incident:", e);
        }
    };

    // Anti-Piracy / Security Logic
    useEffect(() => {
        const preventDevTools = (e) => {
            if (
                e.key === 'F12' ||
                (e.ctrlKey && e.shiftKey && ['I', 'i', 'J', 'j', 'C', 'c'].includes(e.key)) ||
                (e.ctrlKey && ['U', 'u'].includes(e.key)) ||
                (e.metaKey && e.altKey && ['I', 'i', 'J', 'j', 'C', 'c'].includes(e.key)) // Mac specific
            ) {
                e.preventDefault();
                setSecurityWarning('Unauthorized action detected. Continued violations will result in account suspension.');
                if (reportIncidentRef.current) reportIncidentRef.current('DEV_TOOLS_OPEN_ATTEMPT', { key: e.key });
                return false;
            }
        };

        const preventRightClick = (e) => {
            e.preventDefault();
            setSecurityWarning('Unauthorized action detected. Inspecting or copying content is strictly prohibited.');
            if (reportIncidentRef.current) reportIncidentRef.current('RIGHT_CLICK_ATTEMPT');
            return false;
        };
        
        const preventCopyPaste = (e) => {
            e.preventDefault();
            setSecurityWarning('Unauthorized action detected. Copying course content is strictly prohibited.');
            return false;
        };

        const handleVisibilityChange = () => {
            if (document.hidden) {
                setIsObscured(true);
                if (reportIncidentRef.current) reportIncidentRef.current('SCREEN_OBSCURED', { reason: 'visibility_hidden' });
            } else {
                setIsObscured(false);
            }
        };

        const handleBlur = () => {
            setTimeout(() => {
                if (document.activeElement?.tagName === 'IFRAME') {
                    // User clicked inside the video player iframe; do not obscure
                    return;
                }
                if (document.hidden) {
                    setIsObscured(true);
                    if (reportIncidentRef.current) reportIncidentRef.current('SCREEN_OBSCURED', { reason: 'window_blur' });
                }
            }, 100);
        };
        const handleFocus = () => setIsObscured(false);

        // Add event listeners
        window.addEventListener('keydown', preventDevTools);
        document.addEventListener('contextmenu', preventRightClick);
        document.addEventListener('copy', preventCopyPaste);
        document.addEventListener('cut', preventCopyPaste);
        document.addEventListener('paste', preventCopyPaste);
        document.addEventListener('dragstart', preventCopyPaste);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('blur', handleBlur);
        window.addEventListener('focus', handleFocus);

        return () => {
            // Cleanup
            window.removeEventListener('keydown', preventDevTools);
            document.removeEventListener('contextmenu', preventRightClick);
            document.removeEventListener('copy', preventCopyPaste);
            document.removeEventListener('cut', preventCopyPaste);
            document.removeEventListener('paste', preventCopyPaste);
            document.removeEventListener('dragstart', preventCopyPaste);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('blur', handleBlur);
            window.removeEventListener('focus', handleFocus);
        };
    }, []);

    useEffect(() => {
        if (currentCourse && !detailLoading) {
            const ctx = gsap.context(() => {
                gsap.fromTo('.player-reveal',
                    { y: 20, opacity: 0 },
                    { 
                        y: 0, 
                        opacity: 1, 
                        duration: 0.8, 
                        stagger: 0.1, 
                        ease: 'power3.out' 
                    }
                );
            }, containerRef);
            return () => ctx.revert();
        }
    }, [currentCourse, detailLoading]);

    // Automatically open first module accordion if none selected
    useEffect(() => {
        if (currentCourse && !selectedLesson && !detailLoading) {
            const firstModule = currentCourse.modules?.[0];
            if (firstModule) {
                const firstKey = firstModule._id || 0;
                setActiveAccordion(firstKey);
                setOpenModules((prev) => (Object.keys(prev).length === 0 ? { [firstKey]: true } : prev));
            }
        }
    }, [currentCourse, detailLoading]);

    // Ensure the module containing the active lesson stays expanded
    useEffect(() => {
        if (!currentCourse || !selectedLesson) return;
        const activeId = selectedLesson._id || selectedLesson.id;
        (currentCourse.modules || []).forEach((mod, idx) => {
            const key = mod._id || idx;
            const hasLesson = (mod.lessons || []).some((l) => (l._id || l.id) === activeId);
            if (hasLesson) {
                setOpenModules((prev) => ({ ...prev, [key]: true }));
                setActiveAccordion(key);
            }
        });
    }, [currentCourse, selectedLesson]);

    // Fetch unlock/progress statuses for lessons in currentCourse with bounded concurrency
    useEffect(() => {
        if (!currentCourse || !user) return;

        const lessons = [];
        (currentCourse.modules || []).forEach((m) => {
            (m.lessons || []).forEach((l) => {
                lessons.push({ ...(l || {}), courseId: currentCourse._id || id });
            });
        });

        if (lessons.length > 0) {
            dispatch(fetchLessonsStatus({ userId: user._id || user.id || user?.userId, lessons }));
        }
    }, [currentCourse, user, id, dispatch]);


    const refreshStatuses = () => {
        if (!currentCourse || !user) return;
        const lessons = [];
        (currentCourse.modules || []).forEach((m) => {
            (m.lessons || []).forEach((l) => lessons.push({ ...(l || {}), courseId: currentCourse._id || id }));
        });
        if (lessons.length > 0) dispatch(fetchLessonsStatus({ userId: user._id || user.id || user?.userId, lessons }));
    };

    const handleLessonPlay = async (lesson) => {
        // If lesson is a quiz, navigate to the quiz flow instead of video player
        const lid = lesson._id || lesson.id;
        const lessonStatus = dripStatuses[lid];
        if (lessonStatus && lessonStatus.unlocked === false) {
            setLockedModalMessage('This lesson is currently locked. Complete prerequisites to unlock it.');
            setLockedModalOpen(true);
            return;
        }
        // Check if OTP needs refresh (TTL is usually 300s / 5m)
        const video = lesson.videoLessons?.[0];
        const isVdoCipher = video?.sourcePlatform === 'videocypher';
        
        if (isVdoCipher && video.vdoCipherPlayback) {
            const fetchedAt = new Date(video.vdoCipherPlayback.fetchedAt).getTime();
            const now = new Date().getTime();
            const ageInSeconds = (now - fetchedAt) / 1000;
            
            // If OTP is older than 4 minutes (240s), refresh the whole course detail to get new tokens
            if (ageInSeconds > 240) {
                await dispatch(fetchCourseDetail(id));
                // After refresh, the lesson object in 'currentCourse' will have new tokens
                // We need to find the updated lesson object
                return; // The useEffect or a subsequent click will handle it, or we can find it now
            }
        }

        if (lesson.ismobileOnly && lesson.type !== 'quiz') {
            setIsMobileModalOpen(true);
        } else {
            // Log lesson play event
            trackEvent('play_lesson', {
                lessonId: lesson._id || lesson.id,
                title: lesson.title,
                type: lesson.type || 'video',
                courseId: currentCourse?._id || id,
            });

            // notify server about last played video (include tokens)
            try {
                const videoId = lesson.videoLessons?.[0]?._id || lesson.videoLessons?.[0]?.id || lesson.videoLessonId || lesson.videoId || null;
                if (videoId) {
                    const body = JSON.stringify({ courseId: currentCourse._id || id, videoLessonId: videoId });
                    const r = await authorizedFetch('/course-completion/update-last-video', { method: 'POST', body });
                    if (r.status === 401) {
                        console.warn('update-last-video returned 401');
                    }
                } else {
                    console.warn('update-last-video skipped: no video id available for lesson', lesson._id || lesson.id);
                }
            } catch (e) {
                console.warn('update-last-video error', e);
            }

            if (lesson?.type === 'assignment') {
            navigate(`/dashboard/assignment/${id}/${lesson._id || lesson.id}`);
            return;
        }

            if (lesson?.type === 'quiz') {
            navigate(`/dashboard/quiz/${id}/${lesson._id || lesson.id}`);
            return;
        }

        setSelectedLesson(lesson);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const isDirectVideoUrl = (url) => {
        if (!url || typeof url !== 'string') return false;
        const clean = url.toLowerCase().split('?')[0];
        if (clean.endsWith('.mp4') || clean.endsWith('.webm') || clean.endsWith('.ogg') || clean.endsWith('.mkv') || clean.endsWith('.mov')) {
            return true;
        }
        if (url.includes('/video/upload/') || url.includes('res.cloudinary.com')) {
            return true;
        }
        if (url.includes('blob:')) return true;
        return false;
    };

    const getVideoSrc = (lesson) => {
        if (!lesson) return '';
        
        // Handle case where videoLessons is an array
        if (Array.isArray(lesson.videoLessons) && lesson.videoLessons.length > 0) {
            const video = lesson.videoLessons[0];
            
            let decVideoId = video.videoId;
            let decSecureUrl = video.secureUrl;
            let decVideoUrl = video.videoUrl;
            if (video.isEncrypted) {
                const dec = (s) => s?.startsWith('ENC_') ? atob(s.replace('ENC_', '')).split('').reverse().join('') : s;
                decVideoId = dec(video.videoId);
                decSecureUrl = dec(video.secureUrl);
                decVideoUrl = dec(video.videoUrl);
            }

            if (video.sourcePlatform === 'videocypher' && video.vdoCipherPlayback) {
                return `https://player.vdocipher.com/v2/?otp=${video.vdoCipherPlayback.otp}&playbackInfo=${video.vdoCipherPlayback.playbackInfo}`;
            }
            if (video.sourcePlatform === 'youtube') {
                const ytId = decVideoId || decVideoUrl?.split('v=')[1]?.split('&')[0] || decSecureUrl?.split('v=')[1]?.split('&')[0] || decVideoUrl?.split('youtu.be/')[1]?.split('?')[0] || decVideoUrl;
                const origin = typeof window !== 'undefined' ? encodeURIComponent(window.location.origin) : '';
                return `https://www.youtube.com/embed/${ytId}?enablejsapi=1&origin=${origin}&modestbranding=1&rel=0&controls=1&showinfo=0&fs=1`;
            }
            if (video.sourcePlatform === 'vimeo') {
                const rawEmbed = video.vimeoEmbedCode || video.embedUrl || '';
                const embedMatch = typeof rawEmbed === 'string' ? rawEmbed.match(/<iframe[^>]+src=["']([^"']+)["']/i) : null;
                const embedUrl = embedMatch ? embedMatch[1].replace(/&amp;/g, '&') : rawEmbed;
                // Prefer embedUrl if it's already a valid player link, otherwise fallback to secureUrl/videoUrl
                const url = (embedUrl && embedUrl.includes('player.vimeo.com/video/'))
                    ? embedUrl
                    : (decSecureUrl || decVideoUrl || embedUrl || '');

                if (url.includes('player.vimeo.com/video/')) {
                    const separator = url.includes('?') ? '&' : '?';
                    const withApi = url.includes('api=1') ? url : `${url}${separator}api=1&title=0&byline=0&portrait=0&dnt=1`;
                    return withApi;
                }

                // If standard vimeo.com link, extract videoId and optional privacy hash
                const pathParts = url.replace(/^https?:\/\/(?:www\.)?vimeo\.com\//, '').split('?')[0].split('/');
                const id = decVideoId || pathParts[0];
                const hash = pathParts[1] || '';
                const hashParam = hash ? `&h=${hash}` : '';
                return `https://player.vimeo.com/video/${id}?api=1${hashParam}&title=0&byline=0&portrait=0&dnt=1`;
            }
            if (decVideoUrl) return decVideoUrl;
            if (decSecureUrl) return decSecureUrl;
        }
        
        // Handle direct fileUrl or legacy schema
        if (lesson.fileUrl) return lesson.fileUrl;
        if (lesson.video && lesson.video.url) {
            return lesson.video.url;
        }
        if (lesson.source) return lesson.source;
        
        return '';
    };

    const isFileLesson = (lesson) => {
        if (!lesson) return false;
        if (lesson.type === 'file') return true;
        const hasFiles = Array.isArray(lesson.files) && lesson.files.length > 0;
        const hasVideos = Array.isArray(lesson.videoLessons) && lesson.videoLessons.length > 0;
        return hasFiles && !hasVideos && !lesson.fileUrl && !lesson.video;
    };

    const getFileUrl = (filePath) => {
        if (!filePath || typeof filePath !== 'string') return '';
        const normalized = filePath.replace(/\\/g, '/');
        if (normalized.startsWith('http')) return normalized;
        const rawBase = import.meta.env.VITE_BASE_URL || 'https://happy-life-sx03.onrender.com';
        const base = rawBase.replace(/\/api(\/v1)?\/?$/, '').replace(/\/$/, '');
        return `${base}/${normalized.replace(/^\/+/, '')}`;
    };

    const videoSrc = isFileLesson(selectedLesson) ? '' : getVideoSrc(selectedLesson);

    // Automatic video progress sync effect (Handles YouTube, Vimeo, VdoCipher postMessages & active watching ticker)
    useEffect(() => {
        if (!selectedLesson || !user || isFileLesson(selectedLesson) || selectedLesson.type === 'text' || selectedLesson.type === 'assignment') return;
        const lid = selectedLesson._id || selectedLesson.id;
        if (!lid) return;

        const lessonDuration = (selectedLesson.duration ? Number(selectedLesson.duration) * 60 : 0) || 
                               selectedLesson.videoLessons?.[0]?.duration || 
                               300;

        let accumulatedTime = 0;
        const currentInitialProgress = dripStatuses[lid]?.progress || 0;
        if (currentInitialProgress > 0) {
            accumulatedTime = (currentInitialProgress / 100) * lessonDuration;
        }

        const syncProgress = async (pct, currentTime, duration, isComplete = false) => {
            const roundedPct = Math.min(100, Math.max(0, Math.round(pct * 10) / 10));
            const prevProgress = dripStatuses[lid]?.progress || 0;

            if (roundedPct < prevProgress && !isComplete) return;

            // 1. Instant Redux update for real-time progress bar UI in curriculum index
            dispatch(setLessonStatus({
                lessonId: lid,
                status: {
                    progress: Math.max(prevProgress, roundedPct),
                    unlocked: true,
                    completed: isComplete || roundedPct >= 80
                }
            }));

            // 2. Sync to Backend
            try {
                const targetCourseId = currentCourse?._id || id;
                const videoId = selectedLesson?.videoLessons?.[0]?._id || selectedLesson?.videoLessons?.[0]?.id || selectedLesson?.videoId || lid;

                await authorizedFetch(`/courses/${targetCourseId}/lessons/${lid}/progress`, {
                    method: 'PATCH',
                    body: JSON.stringify({
                        progressPercentage: roundedPct,
                        currentTime: Math.round(currentTime),
                        duration: Math.round(duration),
                        watchTime: Math.round(currentTime),
                        completed: isComplete || roundedPct >= 80
                    })
                });

                if (socketService?.socket?.connected) {
                    socketService.socket.emit('video-progress', {
                        videoId,
                        userId: user._id || user.id,
                        currentTime: Math.round(currentTime),
                        duration: Math.round(duration),
                        courseId: targetCourseId,
                        lessonId: lid
                    });
                }

                if ((isComplete || roundedPct >= 80) && !dripStatuses[lid]?.completed) {
                    await authorizedFetch(`/${targetCourseId}/${lid}/complete`, { method: 'POST' });
                    refreshStatuses();
                }
            } catch (err) {
                console.warn('[Progress] Sync error:', err);
            }
        };

        syncProgressRef.current = syncProgress;

        // Window message listener for YouTube / Vimeo / VdoCipher postMessage events
        const handlePostMessage = (event) => {
            try {
                let data = event.data;
                if (typeof data === 'string') {
                    try { data = JSON.parse(data); } catch (e) {}
                }
                if (!data) return;

                // YouTube IFrame API messages
                if (data.event === 'infoDelivery' && data.info) {
                    const { currentTime, duration, playerState } = data.info;
                    if (duration && currentTime !== undefined) {
                        const pct = (currentTime / duration) * 100;
                        syncProgress(pct, currentTime, duration, playerState === 0 || pct >= 95);
                    }
                }

                // Vimeo messages
                if (data.event === 'timeupdate' && data.data) {
                    const { percent, seconds, duration } = data.data;
                    const dur = duration || lessonDuration;
                    const pct = (percent != null ? percent * 100 : (seconds / dur) * 100);
                    syncProgress(pct, seconds, dur, pct >= 95);
                }
                if (data.event === 'ended') {
                    syncProgress(100, lessonDuration, lessonDuration, true);
                }

                // VdoCipher messages
                if (data.type === 'timeupdate' && data.currentTime !== undefined) {
                    const { currentTime, duration } = data;
                    const dur = duration || lessonDuration;
                    const pct = (currentTime / dur) * 100;
                    syncProgress(pct, currentTime, dur, pct >= 95);
                }
                if (data.type === 'ended' || data.event === 'ended') {
                    syncProgress(100, lessonDuration, lessonDuration, true);
                }
            } catch (e) {}
        };

        window.addEventListener('message', handlePostMessage);

        // Fallback ticker: smoothly increments progress as student watches the video
        const intervalId = setInterval(() => {
            if (document.hidden) return; // Only tick when user is actively on the tab
            accumulatedTime += 5;
            const computedPct = Math.min(100, (accumulatedTime / lessonDuration) * 100);
            syncProgress(computedPct, accumulatedTime, lessonDuration, computedPct >= 95);
        }, 5000);

        return () => {
            window.removeEventListener('message', handlePostMessage);
            clearInterval(intervalId);
        };
    }, [selectedLesson?._id || selectedLesson?.id, currentCourse?._id, user?._id]);

    if (detailLoading) {
        return (
            <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-4">
                <div className="w-10 h-10 border-3 border-slate-200 border-t-[#2171B5] rounded-full animate-spin" />
                <p className="font-montserrat text-xs font-semibold text-slate-500">Loading course...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
                <div className="bg-white border border-red-200 rounded-2xl p-8 text-center space-y-4 max-w-md shadow-sm">
                    <p className="font-montserrat text-xs text-red-600 uppercase tracking-wider font-bold">Error Loading Course</p>
                    <p className="font-montserrat text-base text-slate-700">{error}</p>
                    <button 
                        onClick={() => dispatch(fetchCourseDetail(id))}
                        className="px-6 py-2.5 bg-[#2171B5] text-white font-montserrat text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-[#1b5c94] transition-all cursor-pointer"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    if (!currentCourse) return null;

    const flattenedLessons = [];
    (currentCourse.modules || []).forEach((mod, mi) => {
        (mod.lessons || []).forEach((l, li) => {
            flattenedLessons.push({
                lesson: l,
                moduleTitle: mod.title,
                moduleNumber: mi + 1,
                moduleKey: mod._id || mi,
                lessonId: l._id || l.id || `${mi}-${li}`,
            });
        });
    });

    const totalLessonsCount = flattenedLessons.length;
    const completedLessonsCount = flattenedLessons.filter(({ lesson, lessonId }) => {
        const status = dripStatuses[lessonId] || {};
        const prog = status.progress ?? lesson.progress ?? 0;
        return status.completed || prog >= 80;
    }).length;
    const courseProgressPercent = totalLessonsCount > 0
        ? Math.round(
            flattenedLessons.reduce((sum, { lesson, lessonId }) => {
                const status = dripStatuses[lessonId] || {};
                const prog = status.completed ? 100 : (status.progress ?? lesson.progress ?? 0);
                return sum + Math.min(100, Math.max(0, Number(prog) || 0));
            }, 0) / totalLessonsCount
        )
        : 0;

    const activeLessonId = selectedLesson?._id || selectedLesson?.id;
    const activeIndex = activeLessonId
        ? flattenedLessons.findIndex((item) => (item.lesson._id || item.lesson.id) === activeLessonId)
        : -1;
    const activeMeta = activeIndex >= 0 ? flattenedLessons[activeIndex] : null;
    const prevLesson = activeIndex > 0 ? flattenedLessons[activeIndex - 1].lesson : null;
    const nextLesson = activeIndex >= 0 && activeIndex < flattenedLessons.length - 1 ? flattenedLessons[activeIndex + 1].lesson : null;
    const firstLesson = flattenedLessons[0]?.lesson || null;

    const getLessonTypeBadge = (lesson) => {
        if (isFileLesson(lesson)) return 'File';
        switch (lesson?.type) {
            case 'quiz': return 'Quiz';
            case 'assignment': return 'Assignment';
            case 'text': return 'Reading';
            default: return 'Video';
        }
    };

    const toggleModule = (key) => {
        setOpenModules((prev) => ({ ...prev, [key]: !prev[key] }));
        setActiveAccordion(key);
    };

    return (
        <div ref={containerRef} className="min-h-screen bg-slate-50 text-slate-900 selection:bg-[#2171B5]/20 relative overflow-x-clip">
            <DashboardHeader />
            
            <main className="pt-20 md:pt-24 pb-10 px-4 sm:px-6 lg:px-8 max-w-[1600px] mx-auto">
                {/* Compact Workspace Header */}
                <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4 player-reveal opacity-0">
                    <div className="space-y-1 min-w-0">
                        <Link
                            to="/dashboard/my-courses"
                            className="inline-flex items-center gap-1.5 font-montserrat text-xs font-semibold text-[#2171B5] hover:text-[#1b5c94] transition-colors"
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m15 18-6-6 6-6"/></svg>
                            Back to My Courses
                        </Link>
                        <h1 className="font-montserrat text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
                            {sanitizeDisplay(currentCourse.title)}
                        </h1>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 shrink-0">
                        <div className="min-w-[180px] sm:min-w-[220px] space-y-1.5">
                            <div className="flex items-center justify-between gap-4 font-montserrat text-xs">
                                <span className="font-medium text-slate-600">Course Progress</span>
                                <span className="font-bold text-[#2171B5]">{courseProgressPercent}%</span>
                            </div>
                            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-[#2171B5] rounded-full transition-all duration-500"
                                    style={{ width: `${courseProgressPercent}%` }}
                                />
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsPlaylistOpen((prev) => !prev)}
                            className="lg:hidden px-3.5 py-2 bg-[#2171B5] text-white rounded-xl font-montserrat text-xs font-bold flex items-center gap-2 cursor-pointer"
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
                            {isPlaylistOpen ? 'Hide Content' : 'Course Content'}
                        </button>
                    </div>
                </div>

                {/* Two-Column LMS Workspace (~75% Player / ~25% Playlist) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* LEFT COLUMN (~75%): Video / File Player Stage + Lesson Details */}
                    <div className="lg:col-span-8 xl:col-span-9 min-w-0 space-y-4">
                        {selectedLesson ? (
                            selectedLesson.type === 'text' ? (
                                <div className="w-full bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                                    <DashboardReading
                                        embedded={true}
                                        courseIdProp={currentCourse._id || id}
                                        lessonIdProp={selectedLesson._id || selectedLesson.id}
                                    />
                                </div>
                            ) : (
                            <div 
                                className="animate-in fade-in duration-500 w-full aspect-video bg-slate-950 border border-slate-200 rounded-2xl relative overflow-hidden flex items-center justify-center group shadow-lg"
                                onContextMenu={(e) => e.preventDefault()}
                            >
                                <div className="w-full h-full bg-black relative flex items-center justify-center overflow-hidden">
                                    {isFileLesson(selectedLesson) ? (() => {
                                        const fileItem = selectedLesson.files?.find((f) => f.active !== false) || selectedLesson.files?.[0];
                                        const fileUrl = getFileUrl(fileItem?.filePath);
                                        const fileType = (fileItem?.fileType || '').toUpperCase();
                                        const isPdf = fileType === 'PDF' || fileUrl.toLowerCase().split('?')[0].endsWith('.pdf');
                                        const isImage = fileType === 'IMAGE' || /\.(png|jpe?g|gif|webp|bmp)$/i.test(fileUrl.split('?')[0]);

                                        if (!fileUrl) {
                                            return (
                                                <div className="text-center space-y-3 z-10 relative p-6">
                                                    <p className="font-montserrat text-xs text-red-400 uppercase tracking-wider font-semibold">File Not Found</p>
                                                </div>
                                            );
                                        }

                                        return (
                                            <div className="w-full h-full relative flex flex-col items-center justify-center bg-[#0d0d0d]">
                                                {isPdf ? (
                                                    <iframe
                                                        src={fileUrl}
                                                        title={selectedLesson.title}
                                                        className="w-full h-full border-0 bg-white"
                                                    />
                                                ) : isImage ? (
                                                    <img
                                                        src={fileUrl}
                                                        alt={selectedLesson.title}
                                                        className="w-full h-full object-contain"
                                                    />
                                                ) : (
                                                    <div className="text-center space-y-4 p-8">
                                                        <p className="font-montserrat text-base font-bold text-white">{selectedLesson.title}</p>
                                                        <p className="font-montserrat text-xs text-slate-300 uppercase tracking-wider">{fileType || 'Document'} File</p>
                                                        <a
                                                            href={fileUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            download={fileItem?.downloadable !== false}
                                                            className="inline-block px-6 py-3 bg-accent text-white font-montserrat text-xs font-bold uppercase tracking-wider rounded-lg hover:brightness-110 transition-all"
                                                        >
                                                            Open / Download File
                                                        </a>
                                                    </div>
                                                )}
                                                {(isPdf || isImage) && fileItem?.downloadable !== false && (
                                                    <a
                                                        href={fileUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        download
                                                        className="absolute bottom-4 right-4 z-20 px-4 py-2 bg-accent text-white font-montserrat text-xs font-bold uppercase tracking-wider rounded-lg shadow-lg hover:brightness-110 transition-all"
                                                    >
                                                        Download
                                                    </a>
                                                )}
                                            </div>
                                        );
                                    })() : selectedLesson.type === 'video' || (selectedLesson.videoLessons?.length > 0) || selectedLesson.type === 'video-lesson' || selectedLesson.fileUrl ? (
                                        videoSrc ? (
                                            isDirectVideoUrl(videoSrc) ? (
                                                <video 
                                                    src={videoSrc}
                                                    controls
                                                    playsInline
                                                    className={`w-full h-full object-contain absolute inset-0 z-0 transition-all duration-300 ${isObscured ? 'opacity-0 pointer-events-none filter blur-xl' : 'opacity-100'}`}
                                                    onTimeUpdate={(e) => {
                                                        const cur = e.target.currentTime;
                                                        const dur = e.target.duration || ((selectedLesson.duration ? selectedLesson.duration * 60 : 0) || 300);
                                                        if (dur > 0) {
                                                            const pct = (cur / dur) * 100;
                                                            const lid = selectedLesson._id || selectedLesson.id;
                                                            dispatch(setLessonStatus({
                                                                lessonId: lid,
                                                                status: { progress: Math.round(pct), unlocked: true }
                                                            }));

                                                            const now = Date.now();
                                                            if (now - lastVideoSyncTimeRef.current > 4000) {
                                                                lastVideoSyncTimeRef.current = now;
                                                                if (syncProgressRef.current) {
                                                                    syncProgressRef.current(pct, cur, dur, pct >= 95);
                                                                }
                                                            }
                                                        }
                                                    }}
                                                    onEnded={async () => {
                                                        const lid = selectedLesson._id || selectedLesson.id;
                                                        const targetCourseId = currentCourse?._id || id;
                                                        dispatch(setLessonStatus({
                                                            lessonId: lid,
                                                            status: { progress: 100, unlocked: true, completed: true }
                                                        }));
                                                        try {
                                                            await authorizedFetch(`/${targetCourseId}/${lid}/complete`, { method: 'POST' });
                                                            refreshStatuses();
                                                        } catch (e) {}
                                                    }}
                                                />
                                            ) : (
                                                <iframe 
                                                    src={videoSrc} 
                                                    className={`w-full h-full border-0 absolute inset-0 z-0 transition-all duration-300 ${isObscured ? 'opacity-0 pointer-events-none filter blur-xl' : 'opacity-100'}`}
                                                    allowFullScreen
                                                    allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                                                    title={selectedLesson.title}
                                                    onError={() => {
                                                        if (reportIncidentRef.current) {
                                                            reportIncidentRef.current('VDOCIPHER_PLAYER_ERROR', { error: 'Failed to initialize VdoPlayer' });
                                                        }
                                                    }}
                                                />
                                            )
                                        ) : (
                                            <div className="text-center space-y-3 z-10 relative p-6">
                                                <div className="w-14 h-14 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full flex items-center justify-center mx-auto">
                                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                                                </div>
                                                <p className="font-montserrat text-xs text-red-400 uppercase tracking-wider font-semibold">Media Source Not Found</p>
                                            </div>
                                        )
                                    ) : (
                                        <div className="text-center space-y-3 z-10 relative p-6">
                                            <div className="w-14 h-14 bg-[#2171B5]/10 text-[#4b9ee5] border border-[#2171B5]/20 rounded-full flex items-center justify-center mx-auto">
                                                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zM12 6v6l4 2"/></svg>
                                            </div>
                                            <p className="font-montserrat text-xs text-slate-300 uppercase tracking-wider">Unsupported Lesson Format</p>
                                        </div>
                                    )}
                                    
                                    {/* Obscured Overlay for Screen Sharing Prevention */}
                                    {isObscured && (
                                        <div className="absolute inset-0 bg-black z-[100] flex flex-col items-center justify-center pointer-events-none">
                                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="text-white/20 mb-4">
                                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M8 11h8"/><path d="M12 15V7"/>
                                            </svg>
                                            <p className="font-montserrat text-xs text-white/60 uppercase tracking-widest">Content Protected</p>
                                        </div>
                                    )}

                                    {/* Security Watermark */}
                                    {user?.email && (
                                        <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-50">
                                            <div className="absolute animate-float-slow opacity-[0.03] md:opacity-[0.05] whitespace-nowrap">
                                                <p className="font-montserrat text-[10px] md:text-[14px] text-white tracking-[0.2em] font-black uppercase">
                                                    {user.email} • {user.email} • {user.email}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                            )
                        ) : (
                            /* Course Overview Stage when no lesson is selected yet */
                            <div className="w-full aspect-video bg-gradient-to-br from-slate-900 via-slate-800 to-[#164974] border border-slate-200 rounded-2xl relative overflow-hidden flex items-center justify-center p-6 sm:p-10 shadow-lg text-center">
                                <div className="max-w-lg space-y-5">
                                    <span className="inline-block px-3.5 py-1 rounded-full bg-white/10 border border-white/15 font-montserrat text-[11px] font-semibold text-[#8dc4f0] uppercase tracking-wider">
                                        Ready to Learn
                                    </span>
                                    <h2 className="font-montserrat text-2xl sm:text-3xl font-bold text-white leading-snug">
                                        {sanitizeDisplay(currentCourse.title)}
                                    </h2>
                                    <p className="font-montserrat text-xs sm:text-sm text-slate-300 leading-relaxed">
                                        Select any lesson from the course content sidebar to start watching, or begin with the first lesson.
                                    </p>
                                    {firstLesson && (
                                        <button
                                            type="button"
                                            onClick={() => handleLessonPlay(firstLesson)}
                                            className="inline-flex items-center gap-2.5 px-7 py-3 bg-[#2171B5] hover:bg-[#1b5c94] text-white font-montserrat text-xs sm:text-sm font-bold rounded-xl shadow-lg transition-all cursor-pointer"
                                        >
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M5 3l14 9-14 9V3z"/></svg>
                                            Start Learning
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Active Lesson Info & Prev/Next Bar */}
                        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="min-w-0 space-y-1">
                                {selectedLesson ? (
                                    <>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="px-2.5 py-0.5 rounded-md bg-[#f0f7fd] border border-[#2171B5]/20 font-montserrat text-[11px] font-bold text-[#2171B5]">
                                                {getLessonTypeBadge(selectedLesson)}
                                            </span>
                                            {activeMeta?.moduleTitle && (
                                                <span className="font-montserrat text-xs text-slate-500 truncate">
                                                    {sanitizeDisplay(activeMeta.moduleTitle)}
                                                </span>
                                            )}
                                        </div>
                                        <h2 className="font-montserrat text-base sm:text-lg font-bold text-slate-900 truncate">
                                            {selectedLesson.title}
                                        </h2>
                                    </>
                                ) : (
                                    <div>
                                        <h2 className="font-montserrat text-base font-bold text-slate-900">
                                            Course Overview
                                        </h2>
                                        <p className="font-montserrat text-xs text-slate-500">
                                            {currentCourse.modules?.length || 0} Modules • {totalLessonsCount} Lessons
                                        </p>
                                    </div>
                                )}
                            </div>

                            {selectedLesson && (
                                <div className="flex items-center gap-2.5 shrink-0">
                                    <button
                                        type="button"
                                        disabled={!prevLesson}
                                        onClick={() => prevLesson && handleLessonPlay(prevLesson)}
                                        className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-montserrat text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                    >
                                        ← Previous
                                    </button>
                                    <button
                                        type="button"
                                        disabled={!nextLesson}
                                        onClick={() => nextLesson && handleLessonPlay(nextLesson)}
                                        className="px-4 py-2 rounded-lg bg-[#2171B5] hover:bg-[#1b5c94] text-white font-montserrat text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                                    >
                                        Next →
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* DRM Troubleshooting Note */}
                        {selectedLesson?.videoLessons?.[0]?.sourcePlatform === 'videocypher' && (
                            <div className="bg-amber-50/70 border border-amber-200 rounded-xl px-4 py-3">
                                <p className="font-montserrat text-xs text-slate-700 leading-relaxed">
                                    <span className="font-bold text-slate-900">Playback Note:</span> If the video fails to load, please disable <span className="font-semibold text-[#2171B5]">Incognito Mode</span> and allow <span className="font-semibold text-[#2171B5]">Protected Content</span> in your browser settings.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN (~25%): Independently Scrollable Curriculum Playlist Sidebar */}
                    <aside className={`lg:col-span-4 xl:col-span-3 min-w-0 ${isPlaylistOpen ? 'block' : 'hidden lg:block'}`}>
                        <div className="lg:sticky lg:top-24 max-h-[580px] lg:max-h-none lg:h-[calc(100vh-7.5rem)] flex flex-col bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
                            {/* Top Ocean Blue Accent Line */}
                            <div className="h-1 bg-gradient-to-r from-[#2171B5] via-[#4b9ee5] to-[#2171B5] shrink-0" />

                            {/* Sidebar Header */}
                            <div className="p-4 border-b border-slate-200/80 space-y-3 bg-white shrink-0">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-montserrat text-[10px] font-bold uppercase tracking-wider text-[#2171B5]">
                                                Course Content
                                            </span>
                                            <span className="px-2 py-0.5 rounded-full bg-slate-100 font-montserrat text-[10px] font-semibold text-slate-600">
                                                {completedLessonsCount}/{totalLessonsCount}
                                            </span>
                                        </div>
                                        <p className="font-montserrat text-xs font-semibold text-slate-700 truncate">
                                            {selectedLesson ? (
                                                <>
                                                    <span className="text-[#2171B5] font-bold">Now:</span>{' '}
                                                    {selectedLesson.title}
                                                </>
                                            ) : (
                                                sanitizeDisplay(currentCourse.title)
                                            )}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={refreshStatuses}
                                        disabled={dripLoading}
                                        title="Refresh lesson statuses"
                                        className="w-8 h-8 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-slate-600 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                                    >
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={dripLoading ? 'animate-spin text-[#2171B5]' : ''}>
                                            <path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/>
                                        </svg>
                                    </button>
                                </div>

                                {/* Segmented Pill Toggle: Playlist | Modules */}
                                <div className="grid grid-cols-2 p-1 bg-slate-100/90 rounded-xl gap-1">
                                    <button
                                        type="button"
                                        onClick={() => setSidebarTab('playlist')}
                                        className={`py-2 px-2.5 rounded-lg font-montserrat text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                            sidebarTab === 'playlist'
                                                ? 'bg-white text-slate-900 shadow-xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        <span>Playlist</span>
                                        <span className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                                            sidebarTab === 'playlist' ? 'bg-[#f0f7fd] text-[#2171B5]' : 'bg-slate-200/70 text-slate-600'
                                        }`}>
                                            {totalLessonsCount}
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSidebarTab('modules')}
                                        className={`py-2 px-2.5 rounded-lg font-montserrat text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                            sidebarTab === 'modules'
                                                ? 'bg-white text-slate-900 shadow-xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        <span>Modules</span>
                                        <span className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                                            sidebarTab === 'modules' ? 'bg-[#f0f7fd] text-[#2171B5]' : 'bg-slate-200/70 text-slate-600'
                                        }`}>
                                            {currentCourse.modules?.length || 0}
                                        </span>
                                    </button>
                                </div>

                                {/* Search Lessons */}
                                <div className="relative">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                                        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                                    </svg>
                                    <input
                                        type="text"
                                        value={playlistSearch}
                                        onChange={(e) => setPlaylistSearch(e.target.value)}
                                        placeholder="Search lessons..."
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-2 font-montserrat text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#2171B5] outline-none transition-all"
                                    />
                                    {playlistSearch && (
                                        <button
                                            type="button"
                                            onClick={() => setPlaylistSearch('')}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs cursor-pointer"
                                            aria-label="Clear search"
                                        >
                                            ✕
                                        </button>
                                    )}
                                </div>
                            </div>

                            {/* Scrollable Playlist or Modules List */}
                            <div data-lenis-prevent className="overflow-y-auto flex-1 min-h-0 divide-y divide-slate-100">
                                {sidebarTab === 'playlist' ? (() => {
                                    const query = playlistSearch.trim().toLowerCase();
                                    const filteredLessons = query
                                        ? flattenedLessons.filter(({ lesson, moduleTitle }) =>
                                            (lesson.title || '').toLowerCase().includes(query) ||
                                            (moduleTitle || '').toLowerCase().includes(query)
                                        )
                                        : flattenedLessons;

                                    if (filteredLessons.length === 0) {
                                        return (
                                            <div className="p-8 text-center space-y-2">
                                                <p className="font-montserrat text-xs font-semibold text-slate-500">No lessons match "{playlistSearch}"</p>
                                            </div>
                                        );
                                    }

                                    return filteredLessons.map(({ lesson, moduleNumber, lessonId }, idx) => {
                                        const originalIndex = flattenedLessons.findIndex((item) => item.lessonId === lessonId);
                                        const displayNumber = originalIndex >= 0 ? originalIndex + 1 : idx + 1;
                                        const status = dripStatuses[lessonId] || {};
                                        const progress = Math.min(100, Math.max(0, Number(status.progress ?? lesson.progress ?? 0) || 0));
                                        const unlocked = typeof status.unlocked === 'boolean' ? status.unlocked : true;
                                        const isCompleted = !!status.completed || progress >= 80;
                                        const isActive = (selectedLesson?._id || selectedLesson?.id) === (lesson._id || lesson.id);
                                        const typeLabel = getLessonTypeBadge(lesson);
                                        const attachedFile = lesson.files?.find((f) => f.active !== false) || lesson.files?.[0];
                                        const attachedFileUrl = attachedFile?.filePath ? getFileUrl(attachedFile.filePath) : '';
                                        const attachedFileName = attachedFile?.filePath ? attachedFile.filePath.replace(/\\/g, '/').split('/').pop() : '';

                                        const typePillClass =
                                            typeLabel === 'File'
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : typeLabel === 'Quiz'
                                                    ? 'bg-purple-50 text-purple-700 border-purple-200'
                                                    : typeLabel === 'Assignment'
                                                        ? 'bg-orange-50 text-orange-700 border-orange-200'
                                                        : typeLabel === 'Reading'
                                                            ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
                                                            : 'bg-blue-50 text-[#2171B5] border-blue-200';

                                        return (
                                            <div
                                                key={lessonId}
                                                onClick={() => handleLessonPlay(lesson)}
                                                className={`px-4 py-3.5 transition-all border-l-[3px] cursor-pointer group ${
                                                    isActive
                                                        ? 'bg-[#f0f7fd] border-[#2171B5]'
                                                        : unlocked
                                                            ? 'bg-white hover:bg-slate-50/90 border-transparent'
                                                            : 'bg-slate-50/60 hover:bg-slate-100/70 border-transparent opacity-70'
                                                }`}
                                            >
                                                <div className="flex items-start gap-3">
                                                    <span className={`font-montserrat text-[11px] font-bold w-5 pt-1.5 shrink-0 text-right ${
                                                        isActive ? 'text-[#2171B5]' : 'text-slate-400'
                                                    }`}>
                                                        {displayNumber}
                                                    </span>

                                                    <div
                                                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-all ${
                                                            !unlocked
                                                                ? 'bg-slate-100 border-slate-200 text-slate-400'
                                                                : isCompleted
                                                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                                                                    : isActive
                                                                        ? 'bg-[#2171B5] border-[#2171B5] text-white shadow-xs'
                                                                        : 'bg-slate-50 border-slate-200 text-slate-600 group-hover:border-[#2171B5]/40 group-hover:text-[#2171B5]'
                                                        }`}
                                                    >
                                                        {!unlocked ? (
                                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                                                        ) : isCompleted ? (
                                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                                                        ) : typeLabel === 'File' ? (
                                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>
                                                        ) : typeLabel === 'Quiz' ? (
                                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                                                        ) : typeLabel === 'Assignment' ? (
                                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                                                        ) : typeLabel === 'Reading' ? (
                                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                                                        ) : (
                                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M5 3l14 9-14 9V3z"/></svg>
                                                        )}
                                                    </div>

                                                    <div className="flex-1 min-w-0 space-y-1.5">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <p className={`font-montserrat text-xs sm:text-[13px] leading-snug line-clamp-2 ${
                                                                isActive ? 'font-bold text-[#2171B5]' : 'font-semibold text-slate-800 group-hover:text-slate-900'
                                                            }`}>
                                                                {lesson.title}
                                                            </p>
                                                            {isActive && (
                                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#2171B5]/10 text-[#2171B5] font-montserrat text-[9px] font-bold uppercase tracking-wider shrink-0">
                                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#2171B5] animate-pulse" />
                                                                    Playing
                                                                </span>
                                                            )}
                                                        </div>

                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <span className={`font-montserrat text-[10px] font-semibold px-2 py-0.5 rounded-md border ${typePillClass}`}>
                                                                {typeLabel}
                                                            </span>
                                                            <span className="font-montserrat text-[10px] font-medium text-slate-500">
                                                                Module {moduleNumber}
                                                            </span>
                                                            {lesson.ismobileOnly && lesson.type !== 'quiz' && (
                                                                <span className="font-montserrat text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                                                                    App Only
                                                                </span>
                                                            )}
                                                            {isCompleted ? (
                                                                <span className="font-montserrat text-[10px] font-semibold text-emerald-600 ml-auto">
                                                                    Done
                                                                </span>
                                                            ) : progress > 0 ? (
                                                                <span className="font-montserrat text-[10px] font-semibold text-[#2171B5] ml-auto">
                                                                    {Math.round(progress)}%
                                                                </span>
                                                            ) : null}
                                                        </div>

                                                        {progress > 0 && !isCompleted && (
                                                            <div className="h-1 bg-slate-200/80 rounded-full overflow-hidden">
                                                                <div
                                                                    className="h-full rounded-full transition-all duration-500 bg-[#2171B5]"
                                                                    style={{ width: `${progress}%` }}
                                                                />
                                                            </div>
                                                        )}

                                                        {attachedFileUrl && (
                                                            <div
                                                                onClick={(e) => e.stopPropagation()}
                                                                className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-[#f0f7fd] border border-[#2171B5]/20 flex items-center justify-between gap-2"
                                                            >
                                                                <div className="flex items-center gap-1.5 min-w-0">
                                                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[#2171B5] shrink-0"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                                                                    <span className="font-montserrat text-[11px] font-medium text-slate-700 truncate">
                                                                        {attachedFileName || 'Attached File'}
                                                                    </span>
                                                                </div>
                                                                <a
                                                                    href={attachedFileUrl}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-[#2171B5] text-[#2171B5] font-montserrat text-[10px] font-bold shrink-0 transition-colors"
                                                                >
                                                                    Open {(attachedFile?.fileType || 'File').toUpperCase()}
                                                                </a>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    });
                                })() : (
                                    currentCourse.modules?.map((module, i) => {
                                        const modKey = module._id || i;
                                        const isOpen = !!openModules[modKey];
                                        const modTotal = module.lessons?.length || 0;
                                        const modCompleted = (module.lessons || []).filter((l, li) => {
                                            const lid = l._id || l.id || li;
                                            const st = dripStatuses[lid] || {};
                                            const pr = st.progress ?? l.progress ?? 0;
                                            return st.completed || pr >= 80;
                                        }).length;
                                        const modPct = modTotal > 0 ? Math.round((modCompleted / modTotal) * 100) : 0;
                                        const query = playlistSearch.trim().toLowerCase();
                                        const modLessons = query
                                            ? (module.lessons || []).filter((l) => (l.title || '').toLowerCase().includes(query))
                                            : (module.lessons || []);

                                        if (query && modLessons.length === 0 && !(module.title || '').toLowerCase().includes(query)) {
                                            return null;
                                        }

                                        return (
                                            <div key={modKey} className="bg-white">
                                                <button
                                                    type="button"
                                                    onClick={() => toggleModule(modKey)}
                                                    className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors cursor-pointer ${
                                                        isOpen ? 'bg-[#f0f7fd]/70' : 'bg-slate-50/70 hover:bg-slate-100/80'
                                                    }`}
                                                >
                                                    <div className="flex items-start gap-3 flex-1 min-w-0 text-left">
                                                        <span className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center font-montserrat text-[11px] font-bold shrink-0 ${
                                                            isOpen ? 'bg-[#2171B5] text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-600'
                                                        }`}>
                                                            {i + 1}
                                                        </span>
                                                        <div className="flex-1 min-w-0 text-left space-y-1">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="font-montserrat text-[10px] font-bold uppercase tracking-wider text-[#2171B5]">
                                                                    Module {i + 1}
                                                                </span>
                                                                <span className="font-montserrat text-[10px] font-semibold text-slate-500">
                                                                    {modCompleted}/{modTotal}
                                                                </span>
                                                            </div>
                                                            <p className="font-montserrat text-xs sm:text-[13px] font-bold text-slate-900 leading-snug line-clamp-2">
                                                                {String(sanitizeDisplay(module.title) || '').trim()}
                                                            </p>
                                                            <div className="h-1 bg-slate-200/80 rounded-full overflow-hidden">
                                                                <div
                                                                    className="h-full bg-[#2171B5] rounded-full transition-all duration-500"
                                                                    style={{ width: `${modPct}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <svg
                                                        width="16"
                                                        height="16"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                        className={`shrink-0 text-slate-400 transition-transform duration-300 ${isOpen ? 'rotate-180 text-[#2171B5]' : ''}`}
                                                    >
                                                        <path d="m18 15-6-6-6 6"/>
                                                    </svg>
                                                </button>

                                                {(isOpen || query) && (
                                                    <div className="border-t border-slate-200/80 bg-white pl-2 divide-y divide-slate-100">
                                                        {modLessons.map((lesson, li) => {
                                                            const lid = lesson._id || lesson.id || li;
                                                            const status = dripStatuses[lid] || {};
                                                            const progress = status.progress ?? lesson.progress ?? 0;
                                                            const unlocked = typeof status.unlocked === 'boolean' ? status.unlocked : true;
                                                            return (
                                                                <LessonTrackItem
                                                                    key={lesson._id || li}
                                                                    compact={true}
                                                                    title={lesson.title}
                                                                    type={isFileLesson(lesson) ? 'file' : lesson.type}
                                                                    progress={progress}
                                                                    completed={!!status.completed}
                                                                    unlocked={unlocked}
                                                                    isMobileOnly={!!lesson.ismobileOnly && lesson.type !== 'quiz'}
                                                                    isActive={selectedLesson?._id === lesson._id}
                                                                    onPlay={() => handleLessonPlay(lesson)}
                                                                />
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </aside>
                </div>
            </main>

            {/* Modals */}
            <MobileExclusiveModal 
                isOpen={isMobileModalOpen} 
                onClose={() => setIsMobileModalOpen(false)} 
            />
            <LockedModal isOpen={lockedModalOpen} onClose={() => setLockedModalOpen(false)} message={lockedModalMessage} />

            {/* SECURITY WARNING MODAL */}
            {securityWarning && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-md px-4">
                    <div className="bg-dark border border-red-500/30 p-8 md:p-12 max-w-lg w-full relative overflow-hidden shadow-[0_0_50px_rgba(239,68,68,0.2)] group">
                        {/* Decorative background */}
                        <div className="absolute top-0 left-0 w-32 h-32 bg-red-500/10 rounded-full blur-3xl -translate-y-1/2 -translate-x-1/2" />
                        
                        <div className="relative z-10 flex flex-col items-center text-center space-y-6">
                            <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center border border-red-500/30 relative">
                                <div className="absolute inset-0 rounded-full border border-red-500 animate-ping opacity-20" />
                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" className="text-red-500 stroke-red-500">
                                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    <line x1="12" y1="9" x2="12" y2="13" strokeWidth="2.5" strokeLinecap="round" />
                                    <line x1="12" y1="17" x2="12.01" y2="17" strokeWidth="2.5" strokeLinecap="round" />
                                </svg>
                            </div>

                            <div className="space-y-2">
                                <p className="font-montserrat text-[10px] text-red-500 uppercase tracking-[0.4em] font-black">Security Violation</p>
                                <h3 className="font-montserrat text-3xl md:text-4xl text-normal tracking-tight">Warning Issued.</h3>
                                <p className="font-montserrat text-[11px] text-normal/70 uppercase tracking-widest mt-4 leading-relaxed">
                                    {securityWarning}
                                </p>
                            </div>

                            <button 
                                onClick={() => setSecurityWarning('')}
                                className="mt-4 w-full bg-red-500/20 text-red-500 py-5 font-montserrat text-xs font-black uppercase tracking-[0.4em] hover:bg-red-500/30 transition-all duration-300 border border-red-500/30"
                            >
                                Acknowledge
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DashboardCoursePlayer;
