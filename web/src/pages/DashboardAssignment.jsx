import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { fetchCourseDetail } from '../redux/slices/courseSlice';
import sanitizeDisplay from '../utils/textSanitize';
import DashboardHeader from '../components/dashboard/DashboardHeader';
import authorizedFetch from '../utils/apiClient';

const DashboardAssignment = () => {
    const { courseId, id } = useParams();
    const dispatch = useDispatch();
    const { currentCourse, detailLoading } = useSelector((state) => state.courses);

    const [activeTab, setActiveTab] = useState('instructions'); // 'instructions', 'submission', 'my_submissions'
    const [writtenResponse, setWrittenResponse] = useState('');
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submissions, setSubmissions] = useState([]);
    const [submissionsLoading, setSubmissionsLoading] = useState(false);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const fileInputRef = useRef(null);

    useEffect(() => {
        if (!currentCourse || String(currentCourse._id) !== String(courseId)) {
            dispatch(fetchCourseDetail(courseId));
        }
    }, [courseId, dispatch, currentCourse]);

    useEffect(() => {
        if (activeTab === 'my_submissions' && id) {
            fetchUserSubmissions();
        }
    }, [activeTab, id]);

    const fetchUserSubmissions = async () => {
        if (!assignment?._id) return;
        setSubmissionsLoading(true);
        try {
            const response = await authorizedFetch(`/assignment-submissions/my`);
            if (response.ok) {
                const data = await response.json();
                // Filter submissions for this specific assignment
                const filtered = (data.data || []).filter(sub => {
                    const subAssignmentId = typeof sub.assignmentId === 'object' ? sub.assignmentId?._id : sub.assignmentId;
                    return String(subAssignmentId) === String(assignment._id);
                });
                setSubmissions(filtered);
            }
        } catch (error) {
            console.error('Failed to fetch submissions:', error);
        } finally {
            setSubmissionsLoading(false);
        }
    };

    // Find the lesson/assignment in the loaded course
    let assignment = null;
    let lessonTitle = '';
    if (currentCourse) {
        for (const m of currentCourse.modules || []) {
            for (const l of m.lessons || []) {
                const lid = l._id || l.id;
                if (String(lid) === String(id) && l.assignment) {
                    assignment = l.assignment;
                    lessonTitle = l.title;
                    break;
                }
            }
            if (assignment) break;
        }
    }

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        setSelectedFiles(prev => [...prev, ...files]);
    };

    const removeFile = (index) => {
        setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async () => {
        if (!writtenResponse && selectedFiles.length === 0) {
            alert('Please provide a written response or attach a file.');
            return;
        }

        setIsSubmitting(true);
        try {
            const formData = new FormData();
            formData.append('submissionText', writtenResponse);
            selectedFiles.forEach((file) => {
                formData.append('attachments', file);
            });
            formData.append('courseId', courseId);
            formData.append('lessonId', id);
            formData.append('assignmentId', assignment._id);

            const response = await authorizedFetch(`/assignment-submissions/`, {
                method: 'POST',
                body: formData,
            });

            if (response.ok) {
                setWrittenResponse('');
                setSelectedFiles([]);
                setShowSuccessModal(true);
                fetchUserSubmissions();
            } else {
                const err = await response.json();
                alert(err.message || 'Submission failed. Please try again.');
            }
        } catch (error) {
            console.error('Submission error:', error);
            alert('An error occurred during submission.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (detailLoading) {
        return (
            <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-4">
                <div className="w-10 h-10 border-3 border-slate-200 border-t-[#2171B5] rounded-full animate-spin" />
                <p className="font-montserrat text-xs font-semibold text-slate-500">Loading assignment...</p>
            </div>
        );
    }

    if (!assignment) {
        return (
            <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5 shadow-sm">
                    <div className="w-14 h-14 bg-red-50 border border-red-200 rounded-full flex items-center justify-center mx-auto text-red-500">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                    </div>
                    <div className="space-y-2">
                        <h2 className="font-montserrat text-xl font-bold text-slate-900">Assignment Not Found</h2>
                        <p className="font-montserrat text-xs text-slate-500">We couldn't find assignment details for this lesson.</p>
                    </div>
                    <Link to={`/dashboard/course/${courseId}`} className="inline-block px-6 py-2.5 bg-[#2171B5] hover:bg-[#1b5c94] text-white font-montserrat font-bold text-xs uppercase tracking-wider rounded-xl transition-all">Back to Course</Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-[#2171B5]/20 relative">
            <DashboardHeader />
            
            <main className="pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
                <div className="space-y-6">
                    {/* Header */}
                    <div className="space-y-3">
                        <Link to={`/dashboard/course/${courseId}`} className="inline-flex items-center gap-1.5 font-montserrat text-xs font-semibold text-[#2171B5] hover:text-[#1b5c94] transition-colors">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m15 18-6-6 6-6"/></svg>
                            Back to Course
                        </Link>
                        <div className="flex flex-wrap items-center gap-3">
                            <span className="px-3 py-1 rounded-full bg-orange-50 border border-orange-200 font-montserrat text-[11px] font-bold text-orange-700 uppercase tracking-wider">
                                Assignment
                            </span>
                            {assignment.subject && (
                                <span className="px-3 py-1 rounded-full bg-[#f0f7fd] border border-[#2171B5]/20 font-montserrat text-[11px] font-semibold text-[#2171B5]">
                                    {assignment.subject}
                                </span>
                            )}
                        </div>
                        <h1 className="font-montserrat text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 tracking-tight leading-snug">
                            {sanitizeDisplay(assignment.title || lessonTitle)}
                        </h1>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                        {[
                            { id: 'instructions', label: 'Instructions' },
                            { id: 'submission', label: 'Submit Work' },
                            { id: 'my_submissions', label: 'My Submissions' }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`px-5 py-2.5 rounded-xl font-montserrat text-xs font-bold transition-all cursor-pointer ${
                                    activeTab === tab.id
                                        ? 'bg-[#2171B5] text-white shadow-sm'
                                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Left Column: Contextual Content */}
                        <div className="lg:col-span-8 space-y-6">
                            {activeTab === 'instructions' && (
                                <div className="space-y-6">
                                    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-4">
                                        <h3 className="font-montserrat text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                            <span className="w-2 h-2 rounded-full bg-[#2171B5]" />
                                            Assignment Instructions
                                        </h3>
                                        <div className="font-montserrat text-sm text-slate-700 leading-relaxed space-y-3 break-words">
                                            {(assignment.description || 'No instructions provided.').split('\n').map((para, i) => (
                                                <p key={i}>{para}</p>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Embedded Resources */}
                                    {(assignment.documentFile || assignment.attachmentFile) && (
                                        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-4">
                                            <h3 className="font-montserrat text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                                <span className="w-2 h-2 rounded-full bg-[#2171B5]" />
                                                Resources & Materials
                                            </h3>
                                            <div className="space-y-3">
                                                {assignment.documentFile && (
                                                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-4 hover:border-[#2171B5]/40 transition-all">
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            <div className="w-10 h-10 rounded-lg bg-[#f0f7fd] border border-[#2171B5]/20 flex items-center justify-center text-[#2171B5] shrink-0">
                                                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="font-montserrat text-xs sm:text-sm font-bold text-slate-900 truncate">Assignment Document</p>
                                                                <p className="font-montserrat text-[11px] text-slate-500">PDF attachment</p>
                                                            </div>
                                                        </div>
                                                        <a 
                                                            href={(() => {
                                                                const file = assignment.documentFile;
                                                                if (!file) return '#';
                                                                if (file.startsWith('http')) return file;
                                                                const rawBase = import.meta.env.VITE_BASE_URL || import.meta.env.VITE_API_BASE || 'https://happy-life-sx03.onrender.com';
                                                                const baseUrl = rawBase.replace(/\/api\/v1\/?$/, '');
                                                                return `${baseUrl}${file.startsWith('/') ? '' : '/'}${file}`;
                                                            })()} 
                                                            target="_blank" 
                                                            rel="noopener noreferrer"
                                                            className="px-4 py-2 bg-[#2171B5] hover:bg-[#1b5c94] text-white font-montserrat text-xs font-bold rounded-lg shrink-0 transition-colors"
                                                        >
                                                            View PDF
                                                        </a>
                                                    </div>
                                                )}
                                                {assignment.attachmentFile && (
                                                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-4 hover:border-[#2171B5]/40 transition-all">
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            <div className="w-10 h-10 rounded-lg bg-[#f0f7fd] border border-[#2171B5]/20 flex items-center justify-center text-[#2171B5] shrink-0">
                                                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="font-montserrat text-xs sm:text-sm font-bold text-slate-900 truncate">Reference Document</p>
                                                                <p className="font-montserrat text-[11px] text-slate-500">Additional reference material</p>
                                                            </div>
                                                        </div>
                                                        <a 
                                                            href={(() => {
                                                                const file = assignment.attachmentFile;
                                                                if (!file) return '#';
                                                                if (file.startsWith('http')) return file;
                                                                const rawBase = import.meta.env.VITE_BASE_URL || import.meta.env.VITE_API_BASE || 'https://happy-life-sx03.onrender.com';
                                                                const baseUrl = rawBase.replace(/\/api\/v1\/?$/, '');
                                                                return `${baseUrl}${file.startsWith('/') ? '' : '/'}${file}`;
                                                            })()} 
                                                            target="_blank" 
                                                            rel="noopener noreferrer"
                                                            className="px-4 py-2 bg-[#2171B5] hover:bg-[#1b5c94] text-white font-montserrat text-xs font-bold rounded-lg shrink-0 transition-colors"
                                                        >
                                                            View
                                                        </a>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {activeTab === 'submission' && (
                                <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
                                    <h3 className="font-montserrat text-base font-bold text-slate-900">Submit Your Work</h3>

                                    <div className="space-y-5">
                                        <div className="space-y-2">
                                            <label className="font-montserrat text-xs font-bold text-slate-700">Written Response</label>
                                            <textarea 
                                                value={writtenResponse}
                                                onChange={(e) => setWrittenResponse(e.target.value)}
                                                placeholder="Write your answer or notes here..."
                                                className="w-full h-48 bg-slate-50 border border-slate-200 rounded-xl p-4 font-montserrat text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#2171B5] focus:bg-white transition-all outline-none resize-y"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <label className="font-montserrat text-xs font-bold text-slate-700">File Attachments</label>
                                            <div 
                                                onClick={() => fileInputRef.current?.click()}
                                                className="w-full py-10 px-4 border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-[#f0f7fd] hover:border-[#2171B5] transition-all cursor-pointer group text-center rounded-xl"
                                            >
                                                <input 
                                                    type="file" 
                                                    multiple 
                                                    ref={fileInputRef} 
                                                    onChange={handleFileChange}
                                                    className="hidden" 
                                                />
                                                <div className="space-y-3">
                                                    <div className="w-12 h-12 rounded-full bg-[#f0f7fd] border border-[#2171B5]/20 flex items-center justify-center mx-auto text-[#2171B5] group-hover:scale-105 transition-transform">
                                                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <p className="font-montserrat text-sm font-semibold text-slate-700">Click to upload files or drag and drop</p>
                                                        <p className="font-montserrat text-[11px] text-slate-500">PDF, DOC, DOCX, JPG, PNG, ZIP (Max 10MB each)</p>
                                                    </div>
                                                </div>
                                            </div>

                                            {selectedFiles.length > 0 && (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                                                    {selectedFiles.map((file, i) => (
                                                        <div key={i} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
                                                            <div className="flex items-center gap-2.5 overflow-hidden">
                                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[#2171B5] shrink-0"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                                                                <span className="font-montserrat text-xs font-medium text-slate-700 truncate">{file.name}</span>
                                                            </div>
                                                            <button type="button" onClick={(e) => { e.stopPropagation(); removeFile(i); }} className="text-slate-400 hover:text-red-600 p-1 cursor-pointer">
                                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex justify-end pt-2">
                                            <button 
                                                type="button"
                                                onClick={handleSubmit}
                                                disabled={isSubmitting}
                                                className="px-8 py-3 bg-[#2171B5] hover:bg-[#1b5c94] text-white font-montserrat font-bold text-xs sm:text-sm rounded-xl transition-all flex items-center gap-2.5 shadow-sm disabled:opacity-50 cursor-pointer"
                                            >
                                                {isSubmitting ? (
                                                    <>
                                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                        Submitting...
                                                    </>
                                                ) : (
                                                    <>
                                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><line x1="22" y1="2" x2="11" y2="13"/><polyline points="22 2 15 22 11 13 2 9 22 2"/></svg>
                                                        Submit Assignment
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'my_submissions' && (
                                <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
                                    <h3 className="font-montserrat text-base font-bold text-slate-900">My Submissions</h3>

                                    {submissionsLoading ? (
                                        <div className="py-12 text-center">
                                            <p className="font-montserrat text-xs font-semibold text-slate-500">Loading submissions...</p>
                                        </div>
                                    ) : submissions.length === 0 ? (
                                        <div className="py-12 text-center bg-slate-50 border border-slate-200 rounded-xl">
                                            <p className="font-montserrat text-sm font-medium text-slate-500">No submissions yet.</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {submissions.map((sub, i) => (
                                                <div key={i} className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                                                    <div className="flex flex-wrap justify-between items-center gap-3">
                                                        <div>
                                                            <p className="font-montserrat text-[11px] text-slate-500">Submitted On</p>
                                                            <p className="font-montserrat text-xs font-bold text-slate-900">
                                                                {new Date(sub.createdAt).toLocaleDateString()} at {new Date(sub.createdAt).toLocaleTimeString()}
                                                            </p>
                                                        </div>
                                                        <span className={`px-3 py-1 rounded-full font-montserrat text-[11px] font-bold uppercase tracking-wider border ${
                                                            sub.status === 'approved'
                                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                : sub.status === 'rejected'
                                                                    ? 'bg-red-50 text-red-700 border-red-200'
                                                                    : 'bg-blue-50 text-[#2171B5] border-blue-200'
                                                        }`}>
                                                            {sub.status || 'Pending Review'}
                                                        </span>
                                                    </div>

                                                    {sub.feedback && (
                                                        <div className="pt-3 border-t border-slate-200 space-y-1">
                                                            <p className="font-montserrat text-[11px] font-bold text-[#2171B5] uppercase tracking-wider">Instructor Feedback</p>
                                                            <p className="font-montserrat text-sm text-slate-700">{sub.feedback}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Right Column: Assignment Details */}
                        <div className="lg:col-span-4 lg:sticky lg:top-24 h-fit">
                            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                                <h3 className="font-montserrat text-sm font-bold text-slate-900 uppercase tracking-wider">Assignment Details</h3>
                                
                                <div className="divide-y divide-slate-100">
                                    <div className="flex justify-between items-center py-3">
                                        <span className="font-montserrat text-xs text-slate-500">Time Limit</span>
                                        <span className="font-montserrat text-xs font-bold text-slate-900">{assignment.duration ? `${assignment.duration} Minutes` : 'No limit'}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-3">
                                        <span className="font-montserrat text-xs text-slate-500">Passing / Max Score</span>
                                        <span className="font-montserrat text-xs font-bold text-slate-900">{assignment.score || 0} / {assignment.maxScore || 0} pts</span>
                                    </div>
                                    <div className="flex justify-between items-center py-3">
                                        <span className="font-montserrat text-xs text-slate-500">Language</span>
                                        <span className="font-montserrat text-xs font-bold text-slate-900">{assignment.language || 'English'}</span>
                                    </div>
                                </div>

                                <button 
                                    type="button"
                                    onClick={() => setActiveTab('submission')}
                                    className="w-full py-3 bg-[#2171B5] hover:bg-[#1b5c94] text-white font-montserrat font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-sm cursor-pointer"
                                >
                                    Start Submission
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* Success Modal */}
            {showSuccessModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                    <div className="max-w-md w-full bg-white border border-slate-200 p-8 rounded-2xl shadow-2xl space-y-6 text-center">
                        <div className="w-16 h-16 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center mx-auto text-emerald-600">
                            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                        </div>
                        
                        <div className="space-y-2">
                            <h2 className="font-montserrat text-2xl font-bold text-slate-900">Assignment Submitted!</h2>
                            <p className="font-montserrat text-xs text-slate-600 leading-relaxed">
                                Your assignment has been submitted successfully. You will receive feedback within 2–3 working days.
                            </p>
                        </div>

                        <div className="flex flex-col gap-2.5 pt-2">
                            <button 
                                type="button"
                                onClick={() => {
                                    setShowSuccessModal(false);
                                    setActiveTab('my_submissions');
                                }}
                                className="w-full py-3 bg-[#2171B5] hover:bg-[#1b5c94] text-white font-montserrat font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                            >
                                View My Submissions
                            </button>
                            <button 
                                type="button"
                                onClick={() => setShowSuccessModal(false)}
                                className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-montserrat font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DashboardAssignment;
