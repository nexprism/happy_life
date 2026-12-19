import React, { useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { updateUserProfile, deleteDocument, deleteEducation } from '../../redux/slices/profileSlice'
import ConfirmModal from './ConfirmModal'
import { useLanguage } from '../../context/LanguageContext'

const AcademicInfo = () => {
  const fileInputRef = useRef(null)
  const dispatch = useDispatch()
  const { t } = useLanguage()
  const { user, updateLoading } = useSelector((state) => state.profile)
  const education = user?.education || []
  const documentation = user?.documentation || []

  // Modal State
  const [modal, setModal] = useState({
    isOpen: false,
    type: null, // 'doc' or 'edu'
    id: null,
    title: '',
    message: ''
  })

  // Add / Edit Education Modal State
  const [eduModal, setEduModal] = useState({
    isOpen: false,
    mode: 'add', // 'add' | 'edit'
    editIndex: null,
    editId: null,
    institution: '',
    degree: '',
    fieldOfStudy: '',
    startDate: '',
    endDate: ''
  })

  const formatDateForInput = (val) => {
    if (!val) return ''
    const d = new Date(val)
    if (Number.isNaN(d.getTime())) return ''
    return d.toISOString().split('T')[0]
  }

  const openAddEduModal = () => {
    setEduModal({
      isOpen: true,
      mode: 'add',
      editIndex: null,
      editId: null,
      institution: '',
      degree: '',
      fieldOfStudy: '',
      startDate: '',
      endDate: ''
    })
  }

  const openEditEduModal = (edu, index) => {
    setEduModal({
      isOpen: true,
      mode: 'edit',
      editIndex: index,
      editId: edu._id || null,
      institution: edu.institution || '',
      degree: edu.degree || '',
      fieldOfStudy: edu.fieldOfStudy || '',
      startDate: formatDateForInput(edu.startDate),
      endDate: formatDateForInput(edu.endDate)
    })
  }

  const handleSaveEducation = async (e) => {
    e.preventDefault()
    if (!eduModal.institution.trim() || !eduModal.degree.trim()) return

    const entry = {
      institution: eduModal.institution.trim(),
      degree: eduModal.degree.trim(),
      fieldOfStudy: eduModal.fieldOfStudy.trim() || 'General',
      ...(eduModal.startDate ? { startDate: eduModal.startDate } : {}),
      ...(eduModal.endDate ? { endDate: eduModal.endDate } : {})
    }

    let updatedEducation
    if (eduModal.mode === 'edit') {
      updatedEducation = education.map((item, idx) => {
        const isMatch = eduModal.editId
          ? item._id === eduModal.editId
          : idx === eduModal.editIndex
        return isMatch ? { ...item, ...entry } : item
      })
    } else {
      updatedEducation = [...education, entry]
    }

    try {
      await dispatch(updateUserProfile({ education: updatedEducation })).unwrap()
      setEduModal((prev) => ({ ...prev, isOpen: false }))
    } catch (err) {
      alert(`Failed to save education: ${err}`)
    }
  }

  const handleUploadClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (file) {
      const formData = new FormData()
      formData.append('documentation', file)
      
      try {
        await dispatch(updateUserProfile(formData)).unwrap()
      } catch (err) {
        alert(`Upload failed: ${err}`)
      }
    }
  }

  const openDeleteModal = (type, id, name) => {
    setModal({
      isOpen: true,
      type,
      id,
      title: `Remove ${type === 'doc' ? 'Document' : 'Education'}?`,
      message: `Are you certain you wish to purge "${name}" from your permanent record? This action cannot be undone.`
    })
  }

  const handleConfirmDelete = async () => {
    const { type, id } = modal
    try {
      if (type === 'doc') {
        await dispatch(deleteDocument(id)).unwrap()
      } else {
        await dispatch(deleteEducation(id)).unwrap()
      }
      setModal({ ...modal, isOpen: false })
    } catch (err) {
      alert(`Deletion failed: ${err}`)
    }
  }

  return (
    <div className="space-y-12">
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        onChange={handleFileChange}
        accept=".pdf,.jpg,.jpeg,.png"
      />

      <ConfirmModal 
        isOpen={modal.isOpen}
        onClose={() => setModal({ ...modal, isOpen: false })}
        onConfirm={handleConfirmDelete}
        title={modal.title}
        message={modal.message}
        confirmText="Confirm Deletion"
        loading={updateLoading}
      />

      {eduModal.isOpen && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setEduModal((prev) => ({ ...prev, isOpen: false }))}
          />
          <div className="relative w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-2xl z-10 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-montserrat text-xl font-bold text-slate-900">
                {eduModal.mode === 'edit' ? 'Edit Education' : 'Add Education'}
              </h3>
              <button
                type="button"
                onClick={() => setEduModal((prev) => ({ ...prev, isOpen: false }))}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEducation} className="space-y-4">
              <div className="space-y-1.5">
                <label className="font-montserrat text-[10px] text-slate-700 uppercase tracking-[0.2em] font-bold">
                  Institution *
                </label>
                <input
                  type="text"
                  required
                  value={eduModal.institution}
                  onChange={(e) => setEduModal((prev) => ({ ...prev, institution: e.target.value }))}
                  placeholder="e.g., University of Delhi"
                  className="w-full bg-slate-50 border border-slate-200 p-3 font-montserrat text-xs text-slate-900 rounded-xl outline-none focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-montserrat text-[10px] text-slate-700 uppercase tracking-[0.2em] font-bold">
                    Degree *
                  </label>
                  <input
                    type="text"
                    required
                    value={eduModal.degree}
                    onChange={(e) => setEduModal((prev) => ({ ...prev, degree: e.target.value }))}
                    placeholder="e.g., Bachelor of Science"
                    className="w-full bg-slate-50 border border-slate-200 p-3 font-montserrat text-xs text-slate-900 rounded-xl outline-none focus:border-accent"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-montserrat text-[10px] text-slate-700 uppercase tracking-[0.2em] font-bold">
                    Field of Study
                  </label>
                  <input
                    type="text"
                    value={eduModal.fieldOfStudy}
                    onChange={(e) => setEduModal((prev) => ({ ...prev, fieldOfStudy: e.target.value }))}
                    placeholder="e.g., Computer Science"
                    className="w-full bg-slate-50 border border-slate-200 p-3 font-montserrat text-xs text-slate-900 rounded-xl outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-montserrat text-[10px] text-slate-700 uppercase tracking-[0.2em] font-bold">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={eduModal.startDate}
                    onChange={(e) => setEduModal((prev) => ({ ...prev, startDate: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 p-3 font-montserrat text-xs text-slate-900 rounded-xl outline-none focus:border-accent"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-montserrat text-[10px] text-slate-700 uppercase tracking-[0.2em] font-bold">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={eduModal.endDate}
                    onChange={(e) => setEduModal((prev) => ({ ...prev, endDate: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 p-3 font-montserrat text-xs text-slate-900 rounded-xl outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEduModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-5 py-2.5 border border-slate-200 text-slate-600 font-montserrat text-xs font-bold uppercase tracking-wider rounded-full hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateLoading}
                  className="px-6 py-2.5 bg-accent text-white font-montserrat text-xs font-bold uppercase tracking-wider rounded-full hover:brightness-110 disabled:opacity-50"
                >
                  {updateLoading ? 'Saving...' : eduModal.mode === 'edit' ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* -------------------- EDUCATION HISTORY -------------------- */}
      <div className="space-y-6">
         <div className="flex justify-between items-end border-b border-slate-100 pb-4">
            <h2 className="font-montserrat text-slate-900 lowercase flex items-center gap-2 text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.15] transition-colors">
               <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600"><path d="M12 2L2 7l10 5l10-5l-10-5z M2 17l10 5l10-5 M2 12l10 5l10-5" /></svg>
               {t('academic') || 'Education'} <span className="text-slate-400 font-normal">History</span>
            </h2>
            <button className="px-5 py-2 border border-slate-200 font-montserrat text-xs text-slate-700 font-bold uppercase tracking-[0.2em] hover:bg-slate-100 transition-all rounded-full">{t('viewAll') || 'VIEW ALL'}</button>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {education.length > 0 ? (
               education.map((edu, index) => (
                  <div key={edu._id || index} className="p-6 border border-slate-200/80 bg-slate-50 rounded-2xl flex flex-col items-start space-y-3 group relative overflow-hidden shadow-sm">
                     <div className="space-y-1 relative z-10 w-full">
                        <div className="flex justify-between items-start">
                           <p className="font-montserrat text-xs text-amber-800 font-black uppercase tracking-[0.3em]">{edu.degree || 'Degree'}</p>
                           <p className="font-montserrat text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                              {edu.startDate ? new Date(edu.startDate).getFullYear() : 'N/A'} — {edu.endDate ? new Date(edu.endDate).getFullYear() : 'Present'}
                           </p>
                        </div>
                        <h4 className="font-montserrat text-2xl text-slate-900 font-bold tracking-tight">{edu.institution || 'Institution Name'}</h4>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 mt-3 gap-2">
                           <p className="font-montserrat text-xs text-slate-600 font-medium uppercase tracking-widest">Field of Study: {edu.fieldOfStudy || 'General'}</p>
                           <div className="flex items-center gap-2 shrink-0">
                              <button
                                 type="button"
                                 onClick={() => openEditEduModal(edu, index)}
                                 className="p-2 bg-amber-100 border border-amber-300 text-amber-900 hover:bg-amber-400 hover:text-slate-950 transition-all rounded-lg"
                                 title="Edit Education"
                              >
                                 <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                              </button>
                              <button
                                 type="button"
                                 onClick={() => openDeleteModal('edu', edu._id, edu.institution)}
                                 className="p-2 bg-red-50 border border-red-200 text-red-600 hover:bg-red-600 hover:text-white transition-all rounded-lg"
                                 title="Delete Education"
                              >
                                 <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                              </button>
                           </div>
                        </div>
                     </div>
                  </div>
               ))
            ) : (
               <div className="p-8 border border-slate-200 bg-slate-50 rounded-2xl flex flex-col items-center justify-center text-center space-y-3 group">
                  <div className="w-12 h-12 rounded-full border border-dashed border-slate-300 flex items-center justify-center opacity-60 group-hover:opacity-100 transition-all text-slate-400">
                     <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-5-4.5-5-4.5s-3 2.9-5 4.5s-3 3.5-3 5.5a7 7 0 0 0 7 7z" /></svg>
                  </div>
                  <div className="space-y-1">
                     <p className="font-montserrat text-xl text-slate-500 capitalize">{t('noHistoryRecorded') || 'No History Recorded'}</p>
                     <p className="font-montserrat text-[10px] text-slate-400 uppercase tracking-widest font-bold">{t('addEducationDetails') || 'Add your education details'}</p>
                  </div>
               </div>
            )}
            
            <div
               onClick={openAddEduModal}
               role="button"
               tabIndex={0}
               onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openAddEduModal() }}
               className="p-8 border-2 border-dashed border-slate-200 hover:border-amber-400 bg-slate-50/50 hover:bg-amber-50/30 rounded-2xl flex flex-col items-center justify-center text-center space-y-3 cursor-pointer transition-all min-h-[140px]"
            >
               <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-amber-600"><path d="M12 5v14M5 12h14" /></svg>
               <p className="font-montserrat text-xs text-amber-800 font-black uppercase tracking-[0.3em]">{t('addEducation') || 'ADD EDUCATION'}</p>
            </div>
         </div>
      </div>

      {/* -------------------- DOCUMENT VAULT -------------------- */}
      <div className="pt-8 border-t border-slate-100">
         <div className="flex justify-between items-end border-b border-slate-100 pb-4">
            <h2 className="font-montserrat text-slate-900 lowercase flex items-center gap-2 text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.15] transition-colors">
               <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-600"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
               {t('myDocuments') || 'My Documents'}
            </h2>
            <button 
               type="button"
               onClick={handleUploadClick}
               disabled={updateLoading}
               className="px-8 py-3.5 bg-accent text-white font-montserrat text-xs font-black uppercase tracking-[0.3em] hover:scale-105 transition-all rounded-full shadow-accent-soft disabled:opacity-50"
            >
               {updateLoading ? 'Uploading...' : (t('uploadFile') || 'UPLOAD FILE')}
            </button>
         </div>

         {/* Document List */}
         <div className="mt-6 space-y-4">
            {documentation.length > 0 ? (
               <div className="grid grid-cols-1 gap-3">
                  {documentation.map((doc, index) => (
                     <div key={doc._id || index} className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex justify-between items-center group hover:border-amber-400 transition-all shadow-sm">
                        <div className="flex items-center gap-4">
                           <div className="w-10 h-10 bg-amber-100 border border-amber-300/60 rounded-lg flex items-center justify-center">
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-800">
                                 <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                 <polyline points="14 2 14 8 20 8" />
                              </svg>
                           </div>
                           <div>
                              <p className="font-montserrat text-xs text-slate-900 font-bold uppercase tracking-wider truncate max-w-[240px]">{doc.name || 'Untitled Document'}</p>
                              <p className="font-montserrat text-[10px] text-slate-500 uppercase tracking-widest mt-0.5 font-medium">Verified Asset</p>
                           </div>
                        </div>
                        <div className="flex gap-2">
                           {doc.Doc && (
                              <a 
                                 href={(() => {
                                    if (doc.Doc.startsWith('http')) return doc.Doc;
                                    const rawBase = import.meta.env.VITE_BASE_URL || import.meta.env.VITE_API_BASE || 'https://happy-life-sx03.onrender.com';
                                    const baseUrl = rawBase.replace(/\/api\/v1\/?$/, '');
                                    return `${baseUrl}/uploads/${doc.Doc}`;
                                 })()} 
                                 target="_blank" 
                                 rel="noreferrer"
                                 className="p-2.5 bg-amber-100 border border-amber-300 text-amber-900 hover:bg-amber-400 hover:text-slate-950 transition-all rounded-lg"
                                 title="View Document"
                              >
                                 <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                              </a>
                           )}
                           <button 
                              onClick={() => openDeleteModal('doc', doc._id, doc.name)}
                              className="p-2.5 bg-red-50 border border-red-200 text-red-600 hover:bg-red-600 hover:text-white transition-all rounded-lg"
                              title="Remove Asset"
                           >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                           </button>
                        </div>
                     </div>
                  ))}
               </div>
            ) : (
               <div 
                  onClick={handleUploadClick}
                  className={`p-12 border-2 border-dashed border-slate-200 bg-slate-50/50 hover:bg-amber-50/30 rounded-2xl flex flex-col items-center justify-center text-center space-y-4 group transition-all duration-300 cursor-pointer ${updateLoading ? 'opacity-50 pointer-events-none' : ''}`}
               >
                  <div className="w-14 h-14 bg-amber-100 border border-amber-300/60 rounded-full flex items-center justify-center text-amber-700 group-hover:scale-110 transition-transform">
                     <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12M12 3l-4 4M12 3l4 4M5 20h14"/></svg>
                  </div>
                  <p className="font-montserrat text-xs text-slate-600 font-medium uppercase tracking-wider max-w-xs mx-auto">Your document vault is empty. Upload certificates for carrier verification.</p>
               </div>
            )}
         </div>
      </div>

    </div>
  )
}

export default AcademicInfo
