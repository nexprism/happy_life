import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  BookOpen,
  FileText,
  DollarSign,
  Users,
  Clock,
  Tag,
  Image,
  Video,
  Plus,
  X,
  Award,
  Download,
  MessageCircle,
  Lock,
  Calendar,
  Upload,
  Menu,
  Save,
  Loader2,
  AlertCircle,
  Type,
  CheckCircle,
  ArrowRight,
  Sparkles,
  Target,
  BookOpenCheck,
  PlayCircle,
  FileEdit,
  Layers,
  Layout,
  ShieldCheck,
} from "lucide-react";
import { createCourse } from "../../store/slices/course";
import CategorySubcategoryDropdowns from "../../components/CategorySubcategoryDropdowns";
import PopupAlert from "../../components/popUpAlert";
import { useNavigate } from "react-router-dom";
import Editor from "../../components/Editor";
import QuillEditor from "../../components/QuillEditor";
import LandingPageSections from "./LandingPageSections";
import GuaranteeSectionForm from "./GuaranteeSectionForm";
// Validation schema
type FormErrors = {
  title?: string;
  description?: string;
  categoryId?: string;
  subCategoryId?: string;
  duration?: string;
  price?: string;
  seoMetaDescription?: string;
  seoContent?: string;
  tags?: string;
  thumbnailFile?: string;
  demoVideoUrl?: string;
  demoVideoFile?: string;
  salePrice?: any;
  coursePosition?: string;
};

const validateForm = (
  formData: any,
  description: string,
  seoContent: string,
  selectedTags: string[],
  files: { thumbnailFile: File | null; coverImageFile: File | null; verticalCarouselImageFile: File | null; featuredImageBannerFile: File | null; demoVideoFile?: File | null },
  demoVideoUrl: string,
  demoVideoType: "file" | "url"
): FormErrors => {
  const errors: FormErrors = {};

  if (!formData.title || !formData.title.trim()) {
    errors.title = "Course title is required";
  } else if (formData.title.length > 100) {
    errors.title = "Title must be less than 100 characters";
  }

  // Validate price if provided (allows free courses with price = 0 or empty)
  if (formData.price && String(formData.price).trim() !== "") {
    if (isNaN(Number(formData.price)) || Number(formData.price) < 0) {
      errors.price = "Price must be a non-negative number";
    } else if (Number(formData.price) > 1000000) {
      errors.price = "Price cannot exceed 1,000,000";
    }
  }

  // Validate salePrice only if it's provided
  if (formData.salePrice && String(formData.salePrice).trim() !== "") {
    if (isNaN(Number(formData.salePrice)) || Number(formData.salePrice) < 0) {
      errors.salePrice = "Sale price must be a non-negative number";
    } else if (Number(formData.salePrice) > 1000000) {
      errors.salePrice = "Sale price cannot exceed 1,000,000";
    }
  }

  if (formData.seoMetaDescription && formData.seoMetaDescription.length > 160) {
    errors.seoMetaDescription =
      "Meta description must be less than 160 characters";
  }

  if (seoContent && seoContent.length > 10000) {
    errors.seoContent = "SEO content must be less than 10,000 characters";
  }

  if (selectedTags.length === 0) {
    errors.tags = "At least one tag is required";
  } else if (selectedTags.length > 10) {
    errors.tags = "Maximum 10 tags allowed";
  }

  if (!files.thumbnailFile) {
    errors.thumbnailFile = "Thumbnail image is required";
  }

  if (demoVideoType === "url" && demoVideoUrl && demoVideoUrl.trim() !== "") {
    const isYoutube = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([\w-]{11})/i.test(demoVideoUrl);
    const isUrl = /^https?:\/\/.+/i.test(demoVideoUrl) || /^\/.+/i.test(demoVideoUrl);
    if (!isYoutube && !isUrl) {
      errors.demoVideoUrl = "Please enter a valid YouTube or video URL";
    }
  }

  return errors;
};

// Success Popup Component
const SuccessPopup = ({ isVisible, onClose, onAddContent, courseId }: { isVisible: boolean; onClose: () => void; onAddContent?: () => void; courseId?: string }) => {
  const navigate = useNavigate();

  if (!isVisible) return null;

  const handleAddContent = () => {
    if (courseId) {
      navigate(`/courses/edit/${courseId}`);
    } else if (onAddContent) {
      onAddContent();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[99999] p-4">
      <div className="bg-white dark:bg-gray-800 rounded-3xl max-h-[90vh] max-w-lg w-full mx-4 overflow-hidden shadow-2xl border border-gray-100 dark:border-gray-700 flex flex-col transform transition-all duration-300 scale-100">
        <div className="bg-gradient-to-r from-[#2171B5] to-[#1a5a91] p-7 text-center relative overflow-hidden shrink-0">
          <div className="absolute inset-0 bg-white/10 transform rotate-12 scale-150 pointer-events-none"></div>
          <div className="relative z-10">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-3.5 ring-4 ring-white/15">
              <CheckCircle className="w-9 h-9 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-1.5">
              Course Created Successfully! 🎉
            </h2>
            <p className="text-blue-100 text-sm sm:text-base">
              Your course has been created and is ready for content
            </p>
          </div>
          <Sparkles className="absolute top-4 right-4 w-6 h-6 text-white/30" />
          <Sparkles className="absolute bottom-4 left-4 w-4 h-4 text-white/30" />
        </div>
        <div className="p-6 sm:p-7 overflow-y-auto flex-1">
          <div className="text-center mb-5">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">
              What's Next?
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Add modules and lessons to make your course complete
            </p>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-4 p-3.5 bg-[#2171B5]/5 dark:bg-[#2171B5]/20 border border-[#2171B5]/15 rounded-xl">
              <div className="flex-shrink-0 w-10 h-10 bg-[#2171B5]/15 dark:bg-[#2171B5]/30 rounded-full flex items-center justify-center">
                <Layers className="w-5 h-5 text-[#2171B5] dark:text-blue-300" />
              </div>
              <div>
                <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                  Create Modules
                </h4>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                  Organize your course into logical sections
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-3.5 bg-purple-50 dark:bg-purple-900/30 border border-purple-100 dark:border-purple-800/40 rounded-xl">
              <div className="flex-shrink-0 w-10 h-10 bg-purple-100 dark:bg-purple-800 rounded-full flex items-center justify-center">
                <FileEdit className="w-5 h-5 text-purple-600 dark:text-purple-300" />
              </div>
              <div>
                <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                  Add Lessons
                </h4>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                  Create engaging lessons with videos and content
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-3.5 bg-green-50 dark:bg-green-900/30 border border-green-100 dark:border-green-800/40 rounded-xl">
              <div className="flex-shrink-0 w-10 h-10 bg-green-100 dark:bg-green-800 rounded-full flex items-center justify-center">
                <PlayCircle className="w-5 h-5 text-green-600 dark:text-green-300" />
              </div>
              <div>
                <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                  Upload Videos
                </h4>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                  Add video content to your lessons
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="flex gap-3 px-6 sm:px-7 py-4 border-t border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 shrink-0">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 px-4 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200 font-medium text-sm"
          >
            Close
          </button>
          <button
            onClick={handleAddContent}
            className="flex-1 py-2.5 px-4 bg-[#2171B5] hover:bg-[#1a5a91] text-white rounded-xl transition-all duration-200 font-medium text-sm flex items-center justify-center gap-2 shadow-md shadow-[#2171B5]/20"
          >
            Add Content
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

// File Upload Component
const FileUpload = ({
  label,
  accept,
  onFileChange,
  currentFile,
  icon: Icon,
}: {
  label: string;
  accept: string;
  onFileChange: (file: File | null) => void;
  currentFile: File | null;
  icon: React.ComponentType<{ className?: string }>;
}) => {
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");

  const validateFile = (file: File | null) => {
    if (!file) return "";
    if (file.size > 5 * 1024 * 1024) {
      return "File size must be less than 5MB";
    }
    if (accept === "image/*" && !file.type.startsWith("image/")) {
      return "Please upload a valid image file";
    }
    return "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const fileError = validateFile(files[0]);
      if (fileError) {
        setError(fileError);
      } else {
        setError("");
        onFileChange(files[0]);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    const fileError = validateFile(file);
    if (fileError) {
      setError(fileError);
    } else {
      setError("");
      onFileChange(file);
    }
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-2">
        <Icon className="w-5 h-5 text-blue-600" />
        {label}
      </label>
      <div
        className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors duration-200 ${dragOver
          ? "border-blue-400 bg-blue-50 dark:bg-blue-900/30"
          : "border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800"
          } ${error ? "border-red-400" : ""}`}
        onDrop={handleDrop}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
      >
        <input
          type="file"
          accept={accept}
          onChange={handleChange}
          className="hidden"
          id={`file-${label}`}
        />
        <label htmlFor={`file-${label}`} className="cursor-pointer">
          <Upload className="w-10 h-10 mx-auto mb-3 text-gray-400 dark:text-gray-500" />
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Drop file here or{" "}
            <span className="text-blue-600 hover:underline">browse</span>
          </p>
        </label>
        {currentFile && (
          <div className="mt-3 p-2 bg-gray-100 dark:bg-gray-700 rounded-lg text-xs text-gray-700 dark:text-gray-300">
            {currentFile.name} ({(currentFile.size / 1024 / 1024).toFixed(2)} MB)
          </div>
        )}
        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      </div>
    </div>
  );
};

// Demo Video Input Component (Supports Local Video File Upload & YouTube/Video URL)
const DemoVideoInput = ({
  videoType,
  setVideoType,
  videoUrl,
  setVideoUrl,
  videoFile,
  setVideoFile,
  error,
}: {
  videoType: "file" | "url";
  setVideoType: (type: "file" | "url") => void;
  videoUrl: string;
  setVideoUrl: (url: string) => void;
  videoFile: File | null;
  setVideoFile: (file: File | null) => void;
  error?: string;
}) => {
  const [fileError, setFileError] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      if (!file.type.startsWith("video/")) {
        setFileError("Please upload a valid video file (.mp4, .webm, .mov, etc.)");
        return;
      }
      if (file.size > 200 * 1024 * 1024) {
        setFileError("Video size must be less than 200MB");
        return;
      }
      setFileError("");
      setVideoFile(file);
    }
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return null;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/i);
    return match ? `https://www.youtube.com/embed/${match[1]}` : null;
  };

  const embedUrl = getEmbedUrl(videoUrl);

  return (
    <div className="space-y-4 p-5 rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/40">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <label className="text-sm font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
          <Video className="w-5 h-5 text-blue-600" />
          Course Demo Video (Optional)
        </label>
        <div className="inline-flex rounded-lg bg-gray-200 dark:bg-gray-700 p-1">
          <button
            type="button"
            onClick={() => setVideoType("file")}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
              videoType === "file"
                ? "bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm"
                : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
            }`}
          >
            Upload Local Video
          </button>
          <button
            type="button"
            onClick={() => setVideoType("url")}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
              videoType === "url"
                ? "bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm"
                : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
            }`}
          >
            YouTube / Video URL
          </button>
        </div>
      </div>

      {videoType === "file" ? (
        <div className="space-y-3">
          <div className="border-2 border-dashed rounded-xl p-6 text-center border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800">
            <input
              type="file"
              accept="video/*"
              onChange={handleFileChange}
              className="hidden"
              id="demo-video-file-upload"
            />
            <label htmlFor="demo-video-file-upload" className="cursor-pointer">
              <Upload className="w-10 h-10 mx-auto mb-2 text-blue-500" />
              <p className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                Click to browse local video file
              </p>
              <p className="text-xs text-gray-500 mt-1">MP4, WebM, MOV, MKV (up to 200MB)</p>
            </label>
          </div>

          {(fileError || error) && (
            <p className="text-xs text-red-600">{fileError || error}</p>
          )}

          {videoFile && (
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/30 rounded-xl border border-blue-200 dark:border-blue-800">
                <div className="flex items-center gap-3">
                  <PlayCircle className="w-5 h-5 text-blue-600" />
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                    {videoFile.name} ({(videoFile.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setVideoFile(null)}
                  className="text-xs text-red-600 hover:text-red-700 font-medium p-1"
                >
                  Remove
                </button>
              </div>
              <video
                controls
                src={URL.createObjectURL(videoFile)}
                className="w-full max-h-64 rounded-xl bg-black shadow"
              />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <input
            type="text"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            className={`w-full border rounded-xl px-4 py-3 text-gray-900 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors duration-200 ${
              error ? "border-red-400" : "border-gray-200 dark:border-gray-600"
            }`}
            placeholder="e.g. https://www.youtube.com/watch?v=... or https://youtu.be/... or direct video URL"
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          {videoUrl && embedUrl && (
            <div className="mt-3">
              <iframe
                width="100%"
                height="220"
                src={embedUrl}
                title="Demo Video Preview"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="rounded-xl shadow"
              />
            </div>
          )}
          {videoUrl && !embedUrl && (
            <div className="mt-3">
              <video
                controls
                src={videoUrl}
                className="w-full max-h-64 rounded-xl bg-black shadow"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const AddCourse = () => {
  const dispatch = useDispatch();
  const { loading, error, data } = useSelector((state: any) => state.course);
  const navigate = useNavigate();

  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTag, setCustomTag] = useState("");
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [verticalCarouselImageFile, setVerticalCarouselImageFile] = useState<File | null>(null);
  const [featuredImageBannerFile, setFeaturedImageBannerFile] = useState<File | null>(null);
  const [demoVideoUrl, setDemoVideoUrl] = useState("");
  const [demoVideoFile, setDemoVideoFile] = useState<File | null>(null);
  const [demoVideoType, setDemoVideoType] = useState<"file" | "url">("file");
  const [description, setDescription] = useState("");
  const [seoContent, setSeoContent] = useState("");
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [popup, setPopup] = useState({
    isVisible: false,
    message: "",
    type: "",
  });
  const [successPopup, setSuccessPopup] = useState(false);
  const [activeTab, setActiveTab] = useState("basic");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [formData, setFormData] = useState<any>({
    title: "",
    subtitle: "",
    seoMetaDescription: "",
    categoryId: "",
    subCategoryId: "",
    level: "beginner",
    price: "",
    currency: "INR",
    salePrice: "",
    duration: "",
    instructorId: "",
    isPublished: false,
    enrollmentType: "open",
    maxStudents: "",
    enrolledStudentsCount: 0,
    certificateTemplate: false,
    isDownloadable: false,
    courseForum: false,
    isSubscription: false,
    isPrivate: false,
    enableWaitlist: false,
    coursePosition: "",
    showLifetimePlan: true,
    // Mentor fields
    mentorName: "",
    mentorTitle: "",
    mentorDescription: "",
    mentorImage: "",
    mentorImageFile: null as File | null,
    mentorAchievements: [] as string[],
    mentorSocialLinks: {
      linkedin: "",
      twitter: "",
      youtube: "",
      website: ""
    },
    // Learning outcomes and target audience
    learningOutcomes: [],
    targetAudience: [],
    // Certificate fields
    certificateImage: "",
    certificateImageFile: null,
    certificateTitle: "Certificate of Completion",
    certificateSubtitle: "Awarded for Excellence",
    certificateRecipientName: "Student Name",
    certificateIssuerName: "",
    certificateIssuerTitle: "",
    certificateOrganization: "Happy Life Academy",
    certificateDescription: "",
    // Enhanced Landing Page Sections
    landingPageSections: [
      { id: "1", type: "overview", order: 0, sortOrder: 0, data: { show: false, title: "", subtitle: "", description: null, images: [] } },
      { id: "2", type: "comparison", order: 1, sortOrder: 1, data: { show: false, title: "", leftTitle: "Traditional Program", rightTitle: "Our Program", content: null, leftPoints: [""], rightPoints: [""] } },
      { id: "3", type: "benefits", order: 2, sortOrder: 2, data: { show: false, title: "", content: null, points: [""] } },
      { id: "4", type: "framework", order: 3, sortOrder: 3, data: { show: false, title: "", subtitle: "", description: null, media: "" } },
      { id: "5", type: "solution", order: 4, sortOrder: 4, data: { show: false, title: "", content: null, points: [""] } },
    ],
    overviewSection: { show: false, title: "", subtitle: "", description: null, images: [] },
    comparisonSection: {
      show: false,
      title: "",
      leftTitle: "Traditional Program",
      rightTitle: "Our Program",
      content: null,
      leftPoints: [""],
      rightPoints: [""]
    },
    benefitsSection: { show: false, title: "", content: null, points: [""] },
    frameworkSection: { show: false, title: "", subtitle: "", description: null, media: "" },
    solutionSection: { show: false, title: "", content: null, points: [""] },
    guaranteeSection: undefined,
  });

  // Plans state
  const [plans, setPlans] = useState<
    { name: string; price: string; description: string; durationType: string; duration: string; salePrice: string; status: string }[]
  >([]);

  // Plan form state
  const [planForm, setPlanForm] = useState({
    name: "",
    price: "",
    description: "",
    durationType: "Month",
    duration: "",
    salePrice: "",
    status: "active",
  });

  // Plan form errors
  const [planFormError, setPlanFormError] = useState("");

  const predefinedTags = [
    "Programming",
    "Design",
    "Business",
    "Marketing",
    "Data Science",
    "Mobile Development",
    "AI/ML",
    "Web Development",
  ];

  const getUrlFromFile = (file: File | null) => {
    if (!file) return "";
    return URL.createObjectURL(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const target = e.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
    const { name, value } = target;
    const type = (target as HTMLInputElement).type;
    const checked = type === "checkbox" ? (target as HTMLInputElement).checked : undefined;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    setFormErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const addTag = (tag: string) => {
    if (selectedTags.length >= 5) {
      setPopup({
        isVisible: true,
        message: "Maximum 5 tags allowed",
        type: "error",
      });
      return;
    }
    if (!selectedTags.includes(tag)) {
      setSelectedTags([...selectedTags, tag]);
      setFormErrors((prev) => ({ ...prev, tags: "" }));
    }
  };

  const removeTag = (tagToRemove: string) => {
    setSelectedTags(selectedTags.filter((tag) => tag !== tagToRemove));
  };

  const addCustomTag = () => {
    if (selectedTags.length >= 5) {
      setPopup({
        isVisible: true,
        message: "Maximum 5 tags allowed",
        type: "error",
      });
      return;
    }
    if (
      customTag.trim() &&
      !selectedTags.includes(customTag.trim())
    ) {
      setSelectedTags([...selectedTags, customTag.trim()]);
      setCustomTag("");
      setFormErrors((prev) => ({ ...prev, tags: "" }));
    }
  };

  const handleCategoryChange = (categoryId: string) => {
    setFormData((prev) => ({
      ...prev,
      categoryId,
      subCategoryId: "",
    }));
    setFormErrors((prev) => ({ ...prev, categoryId: "", subCategoryId: "" }));
  };

  const handleSubcategoryChange = (subCategoryId: string) => {
    setFormData((prev) => ({
      ...prev,
      subCategoryId,
    }));
    setFormErrors((prev) => ({ ...prev, subCategoryId: "" }));
  };

  // Add plan to plans array
  const handleAddPlan = () => {
    if (!planForm.name.trim() || !planForm.price.trim() || !planForm.durationType || !planForm.duration.trim()) {
      setPlanFormError("Name, price, duration type, and duration are required");
      return;
    }
    setPlans([...plans, { ...planForm }]);
    setPlanForm({ name: "", price: "", description: "", durationType: "Month", duration: "", salePrice: "", status: "active" });
    setPlanFormError("");
  };

  // Remove plan
  const handleRemovePlan = (idx: number) => {
    setPlans(plans.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent, isDraft = false) => {
    e.preventDefault();

    const files = {
      thumbnailFile,
      coverImageFile,
      verticalCarouselImageFile,
      featuredImageBannerFile,
      demoVideoFile,
    };
    const errors = validateForm(
      formData,
      description,
      seoContent,
      selectedTags,
      files,
      demoVideoUrl,
      demoVideoType
    );

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      console.log("Validation errors:", errors);

      // Auto-switch to the first tab that has an error
      if (errors.title || errors.description) {
        setActiveTab("basic");
      } else if (errors.categoryId || errors.subCategoryId || errors.duration) {
        setActiveTab("details");
      } else if (errors.thumbnailFile || errors.demoVideoUrl || errors.demoVideoFile) {
        setActiveTab("media");
      } else if (errors.price || errors.salePrice) {
        setActiveTab("pricing");
      } else if (errors.tags) {
        setActiveTab("tags");
      } else if (errors.seoMetaDescription || errors.seoContent) {
        setActiveTab("seo");
      }

      const errorList = Object.values(errors).map((err) => `• ${err}`).join("\n");
      setPopup({
        isVisible: true,
        message: `Please complete the following required fields:\n\n${errorList}`,
        type: "error",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const submitFormData = new FormData();
    Object.keys(formData).forEach((key) => {
      const value = (formData as any)[key];
      if (key === 'salePrice' && (!value || value === '')) {
        return;
      } else if (key === "learningOutcomes" || key === "targetAudience" || key === "mentorAchievements") {
        // Handle arrays properly
        if (Array.isArray(value) && value.length > 0) {
          submitFormData.append(key, JSON.stringify(value.filter(item => item && item.trim() !== "")));
        }
      } else if (key === "mentorSocialLinks") {
        // Handle mentor social links object
        if (value && typeof value === "object") {
          submitFormData.append(key, JSON.stringify(value));
        }
      } else if (key === "mentorImageFile") {
        // Handle mentor image file upload
        if (value) {
          submitFormData.set("mentorImage", value);
        }
      } else if (key === "certificateImageFile") {
        // Handle certificate image file upload
        if (value) {
          submitFormData.set("certificateImage", value);
        }
      } else if (key === "landingPageSections") {
        submitFormData.append(key, JSON.stringify(value));
      } else if (Array.isArray(value)) {
        submitFormData.append(key, value.length > 0 ? String(value[0]) : "");
      } else if (["overviewSection", "comparisonSection", "benefitsSection", "frameworkSection", "solutionSection", "guaranteeSection"].includes(key)) {
        // Handle landing page sections
        if (value && typeof value === "object") {
          // Clean up comparisonSection: filter out empty strings from points arrays
          if (key === "comparisonSection") {
            const cleanedSection = {
              ...value,
              leftPoints: Array.isArray(value.leftPoints)
                ? value.leftPoints.filter((point: any) => point != null && String(point).trim() !== '')
                : [],
              rightPoints: Array.isArray(value.rightPoints)
                ? value.rightPoints.filter((point: any) => point != null && String(point).trim() !== '')
                : []
            };
            submitFormData.append(key, JSON.stringify(cleanedSection));
          } else if (key === "benefitsSection" || key === "solutionSection") {
            // Clean up benefitsSection and solutionSection: filter out empty strings from points array
            const cleanedSection = {
              ...value,
              points: Array.isArray(value.points)
                ? value.points.filter((point: any) => point != null && String(point).trim() !== '')
                : []
            };
            submitFormData.append(key, JSON.stringify(cleanedSection));
          } else {
            submitFormData.append(key, JSON.stringify(value));
          }
        }
      } else if (value !== null && value !== undefined) {
        submitFormData.append(key, String(value));
      }
    });
    submitFormData.append("description", description);
    submitFormData.append("seoContent", seoContent);
    submitFormData.append("tags", JSON.stringify(selectedTags));
    submitFormData.append("isPublished", (!isDraft).toString());
    if (demoVideoType === "file" && demoVideoFile) {
      submitFormData.append("demoVideo", demoVideoFile);
    } else if (demoVideoType === "url" && demoVideoUrl.trim()) {
      submitFormData.append("demoVideo", demoVideoUrl.trim());
    }

    if (thumbnailFile) submitFormData.append("thumbnail", thumbnailFile);
    if (coverImageFile) submitFormData.append("coverImage", coverImageFile);
    if (verticalCarouselImageFile) submitFormData.append("verticalCarouselImage", verticalCarouselImageFile);
    if (featuredImageBannerFile) submitFormData.append("featuredImageBanner", featuredImageBannerFile);
    if (formData.mentorImageFile) {
      submitFormData.set("mentorImage", formData.mentorImageFile);
    }
    if (formData.certificateImageFile) {
      submitFormData.set("certificateImage", formData.certificateImageFile);
    }

    // --- FLATTEN PLANS IN PAYLOAD WITHOUT QUOTES ---
    plans.forEach((plan, idx) => {
      Object.entries(plan).forEach(([key, value]) => {
        // Use bracket notation, not quotes
        submitFormData.append(`plans[${idx}][${key}]`, value);
      });
    });
    // --- END FLATTEN PLANS ---

    try {
      await dispatch(createCourse(submitFormData) as any).unwrap();

      if (!isDraft) {
        setSuccessPopup(true);
      } else {
        setPopup({
          isVisible: true,
          message: "Course saved as draft!",
          type: "success",
        });
      }

      setFormData({
        title: "",
        subtitle: "",
        seoMetaDescription: "",
        categoryId: "",
        subCategoryId: "",
        level: "beginner",
        price: "",
        currency: "INR",
        salePrice: "",
        duration: "",
        instructorId: "",
        isPublished: false,
        enrollmentType: "open",
        maxStudents: "",
        enrolledStudentsCount: 0,
        certificateTemplate: false,
        isDownloadable: false,
        courseForum: false,
        isSubscription: false,
        isPrivate: false,
        enableWaitlist: false,
        coursePosition: "",
        // Mentor fields
        mentorName: "",
        mentorTitle: "",
        mentorDescription: "",
        mentorImage: "",
        mentorImageFile: null,
        mentorAchievements: [],
        mentorSocialLinks: {
          linkedin: "",
          twitter: "",
          youtube: "",
          website: ""
        },
        // Learning outcomes and target audience
        learningOutcomes: [],
        targetAudience: [],
        // Certificate fields
        certificateImage: "",
        certificateImageFile: null,
        certificateTitle: "Certificate of Completion",
        certificateSubtitle: "Awarded for Excellence",
        certificateRecipientName: "Student Name",
        certificateIssuerName: "",
        certificateIssuerTitle: "",
        certificateOrganization: "Happy Life Academy",
        certificateDescription: "",
        // Enhanced Landing Page Sections
        overviewSection: { show: false, title: "", subtitle: "", description: null, images: [] },
        comparisonSection: {
          show: false,
          title: "",
          leftTitle: "Traditional Program",
          rightTitle: "Our Program",
          content: null,
          leftPoints: [],
          rightPoints: []
        },
        benefitsSection: { show: false, title: "", content: null, points: [""] },
        frameworkSection: { show: false, title: "", subtitle: "", description: null, media: "" },
        solutionSection: { show: false, title: "", content: null, points: [""] },
      });
      setDescription("");
      setSeoContent("");
      setSelectedTags([]);
      setThumbnailFile(null);
      setCoverImageFile(null);
      setVerticalCarouselImageFile(null);
      setFeaturedImageBannerFile(null);
      setDemoVideoUrl("");
    } catch (error: any) {
      // Extract the actual error message from the server response
      let errorMessage = "Failed to create course. Please try again.";

      // Show backend error for max tags
      if (
        error &&
        (error.message === "Maximum 5 tags allowed" ||
          error.err === "Maximum 5 tags allowed" ||
          (error.data && error.data.message === "Maximum 5 tags allowed"))
      ) {
        errorMessage = "Maximum 5 tags allowed";
      } else if (error) {
        if (typeof error === 'string') {
          errorMessage = error;
        } else if (error.message) {
          errorMessage = error.message;
        } else if (error.err) {
          errorMessage = error.err;
        } else if (error.data && error.data.message) {
          errorMessage = error.data.message;
        }
      }

      setPopup({
        isVisible: true,
        message: errorMessage,
        type: "error",
      });
    }
  };

  const handleAddContent = () => {
    setSuccessPopup(false);
    if (data && data?.data?.course?._id) {
      navigate(`/courses/edit/${data?.data?.course?._id}`);
    }
  };

  const tabs = [
    { key: "basic", title: "Basic Information", icon: Type, isRequired: true },
    { key: "details", title: "Course Details", icon: FileText, isRequired: true },
    { key: "media", title: "Media Files", icon: Image, isRequired: true },
    { key: "pricing", title: "Pricing", icon: DollarSign, isRequired: true },
    { key: "tags", title: "Tags", icon: Tag, isRequired: true },
    { key: "settings", title: "Advanced Settings", icon: Users, isRequired: false },
    { key: "seo", title: "SEO Settings", icon: Target, isRequired: false },
    { key: "mentor", title: "Mentor Information", icon: Users, isRequired: false },
    { key: "landingPage", title: "Landing Page Sections", icon: Layout, isRequired: false },
    { key: "guarantee", title: "Guarantee Protocol", icon: ShieldCheck, isRequired: false },
  ];

  // Check if a section is complete (for sidebar indicators)
  const isSectionComplete = (tabKey: string) => {
    switch (tabKey) {
      case "basic":
        return formData.title.trim() && description.trim();
      case "details":
        return formData.categoryId && formData.subCategoryId && formData.duration;
      case "media":
        return thumbnailFile !== null;
      case "tags":
        return selectedTags.length > 0;
      default:
        return true; // Non-required sections are always "complete"
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex">
      <SuccessPopup
        isVisible={successPopup}
        onClose={() => setSuccessPopup(false)}
        onAddContent={handleAddContent}
        courseId={data?.data?.course?._id}
      />
      <PopupAlert
        isVisible={popup.isVisible}
        message={popup.message}
        type={popup.type}
        onClose={() => setPopup({ isVisible: false, message: "", type: "" })}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 shadow-lg transform transition-transform duration-300 ease-in-out ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"
          } lg:translate-x-0 lg:static lg:w-64`}
      >
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Create Course
          </h2>
          <button
            className="lg:hidden mt-2 text-gray-600 dark:text-gray-300"
            onClick={() => setIsSidebarOpen(false)}
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        <nav className="p-4 space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setIsSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${activeTab === tab.key
                ? "bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 shadow-sm"
                : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
            >
              <div className="flex items-center gap-3">
                <tab.icon className="w-5 h-5" />
                <span>{tab.title}</span>
                {tab.isRequired && (
                  <span className="text-red-500 text-xs">*</span>
                )}
              </div>
              {isSectionComplete(tab.key) ? (
                <CheckCircle className="w-4 h-4 text-green-500" />
              ) : (
                tab.isRequired && (
                  <AlertCircle className="w-4 h-4 text-yellow-500" />
                )
              )}
            </button>
          ))}
        </nav>
      </aside>
      <div className="flex-1 p-4 lg:p-8">
        <button
          className="lg:hidden mb-4 p-2 bg-blue-600 text-white rounded-lg"
          onClick={() => setIsSidebarOpen(true)}
        >
          <Menu className="w-6 h-6" />
        </button>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6">
          <h1 className="text-3xl font-bold flex items-center gap-3 text-gray-900 dark:text-gray-100">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <BookOpen className="w-8 h-8 text-blue-600" />
            </div>
            Create New Course
          </h1>
          <p className="text-gray-600 dark:text-gray-300 mt-2">
            Build an engaging course by filling in the details below
          </p>
        </div>
        {error && (
          <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 rounded-lg p-4 mb-6 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <span className="text-red-700 dark:text-red-300 text-sm">
              {typeof error === "string"
                ? error
                : (error as any)?.message ||
                  (error as any)?.err?.message ||
                  JSON.stringify(error)}
            </span>
          </div>
        )}
        <form onSubmit={(e) => handleSubmit(e, false)}>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
            {activeTab === "basic" && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Basic Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                      Course Title *
                    </label>
                    <input
                      type="text"
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      className={`w-full border rounded-lg px-4 py-3 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent ${formErrors.title
                        ? "border-red-400"
                        : "border-gray-300 dark:border-gray-600"
                        }`}
                      placeholder="Enter course title"
                      required
                    />
                    {formErrors.title && (
                      <p className="mt-1 text-xs text-red-600">{formErrors.title}</p>
                    )}
                  </div>
                  <div className="mt-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                      Course Position
                    </label>
                    <input
                      type="number"
                      name="coursePosition"
                      value={formData.coursePosition}
                      onChange={handleInputChange}
                      min={0}
                      className={`w-full border rounded-lg px-4 py-3 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent ${formErrors.coursePosition
                        ? "border-red-400"
                        : "border-gray-300 dark:border-gray-600"
                        }`}
                      placeholder="Enter course position (numeric)"
                    />
                    {formErrors.coursePosition && (
                      <p className="mt-1 text-xs text-red-600">{formErrors.coursePosition}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                      Course Subtitle
                    </label>
                    <input
                      type="text"
                      name="subtitle"
                      value={formData.subtitle}
                      onChange={handleInputChange}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-3 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter course subtitle"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                    Course Description *
                  </label>
                  <QuillEditor
                    value={description}
                    onChange={setDescription}
                    placeholder="Describe your course in detail..."
                    height="300px"
                    toolbar="full"
                  />
                  {formErrors.description && (
                    <p className="mt-2 text-xs text-red-600">{formErrors.description}</p>
                  )}
                </div>
              </div>
            )}
            {activeTab === "details" && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Course Details
                </h3>
                <CategorySubcategoryDropdowns
                  selectedCategoryId={formData.categoryId}
                  selectedSubcategoryId={formData.subCategoryId}
                  onCategoryChange={handleCategoryChange}
                  onSubcategoryChange={handleSubcategoryChange}
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                      Level
                    </label>
                    <select
                      name="level"
                      value={formData.level}
                      onChange={handleInputChange}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-3 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option className="dark:text-black" value="beginner">
                        Beginner
                      </option>
                      <option className="dark:text-black" value="intermediate">
                        Intermediate
                      </option>
                      <option className="dark:text-black" value="advanced">
                        Advanced
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                      Duration (mins) *
                    </label>
                    <input
                      type="number"
                      name="duration"
                      value={formData.duration}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value === "" || /^\d+$/.test(value)) {
                          handleInputChange(e);
                        }
                      }}
                      step="1"
                      min="1"
                      className={`w-full border rounded-lg px-4 py-3 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent border-gray-300 dark:border-gray-600`}
                      placeholder="Course duration"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2 flex items-center gap-2">
                      <Users className="w-4 h-4 text-blue-600" />
                      Enrolled Students Count
                    </label>
                    <input
                      type="number"
                      name="enrolledStudentsCount"
                      value={formData.enrolledStudentsCount}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value === "" || /^\d+$/.test(value)) {
                          handleInputChange(e);
                        }
                      }}
                      step="1"
                      min="0"
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-3 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Number of enrolled students"
                    />
                  </div>
                </div>
              </div>
            )}
            {activeTab === "media" && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Media Files
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FileUpload
                    label="Course Thumbnail * (1280x720px)"
                    accept="image/*"
                    onFileChange={(file) => setThumbnailFile(file)}
                    currentFile={thumbnailFile}
                    icon={Image}
                  />
                  <FileUpload
                    label="Cover Image (1920x1080px)"
                    accept="image/*"
                    onFileChange={(file) => setCoverImageFile(file)}
                    currentFile={coverImageFile}
                    icon={Image}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FileUpload
                    label="Vertical Carousel Image (1080x1350px)"
                    accept="image/*"
                    onFileChange={(file) => setVerticalCarouselImageFile(file)}
                    currentFile={verticalCarouselImageFile}
                    icon={Image}
                  />
                  <FileUpload
                    label="Featured Image Banner (1920x1080px)"
                    accept="image/*"
                    onFileChange={(file) => setFeaturedImageBannerFile(file)}
                    currentFile={featuredImageBannerFile}
                    icon={Image}
                  />
                </div>
                {formErrors.thumbnailFile && (
                  <p className="mt-2 text-xs text-red-600">{formErrors.thumbnailFile}</p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {thumbnailFile && (
                    <div className="relative">
                      <button
                        onClick={() => setThumbnailFile(null)}
                        className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors duration-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                      <img
                        className="h-48 w-full object-cover rounded-lg"
                        src={getUrlFromFile(thumbnailFile)}
                        alt="Thumbnail Preview"
                      />
                    </div>
                  )}
                  {coverImageFile && (
                    <div className="relative">
                      <button
                        onClick={() => setCoverImageFile(null)}
                        className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors duration-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                      <img
                        className="h-48 w-full object-cover rounded-lg"
                        src={getUrlFromFile(coverImageFile)}
                        alt="Cover Image Preview"
                      />
                    </div>
                  )}
                  {verticalCarouselImageFile && (
                    <div className="relative">
                      <button
                        onClick={() => setVerticalCarouselImageFile(null)}
                        className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors duration-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                      <img
                        className="h-48 w-full object-cover rounded-lg"
                        src={getUrlFromFile(verticalCarouselImageFile)}
                        alt="Vertical Carousel Image Preview"
                      />
                    </div>
                  )}
                  {featuredImageBannerFile && (
                    <div className="relative">
                      <button
                        onClick={() => setFeaturedImageBannerFile(null)}
                        className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors duration-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                      <img
                        className="h-48 w-full object-cover rounded-lg"
                        src={getUrlFromFile(featuredImageBannerFile)}
                        alt="Featured Image Banner Preview"
                      />
                    </div>
                  )}
                </div>
                <DemoVideoInput
                  videoType={demoVideoType}
                  setVideoType={setDemoVideoType}
                  videoUrl={demoVideoUrl}
                  setVideoUrl={(url) => {
                    setDemoVideoUrl(url);
                    setFormErrors((prev) => ({ ...prev, demoVideoUrl: "" }));
                  }}
                  videoFile={demoVideoFile}
                  setVideoFile={(file) => {
                    setDemoVideoFile(file);
                    setFormErrors((prev) => ({ ...prev, demoVideoFile: "" }));
                  }}
                  error={formErrors.demoVideoUrl || formErrors.demoVideoFile}
                />
              </div>
            )}
            {activeTab === "pricing" && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Pricing
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                      <DollarSign className="w-4 h-4 inline mr-1" />
                      Price *
                    </label>
                    <input
                      type="number"
                      name="price"
                      value={formData.price}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (
                          value === "" ||
                          /^\d+(\.\d{0,2})?$/.test(value)
                        ) {
                          handleInputChange(e);
                        }
                      }}
                      step="0.01"
                      min="0"
                      className={`w-full border rounded-lg px-4 py-3 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent ${formErrors.price
                        ? "border-red-400"
                        : "border-gray-300 dark:border-gray-600"
                        }`}
                      placeholder="Course price"
                      required
                    />
                    {formErrors.price && (
                      <p className="mt-1 text-xs text-red-600">{formErrors.price}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                      <DollarSign className="w-4 h-4 inline mr-1" />
                      Sale Price
                    </label>
                    <input
                      type="number"
                      name="salePrice"
                      value={formData.salePrice}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (
                          value === "" ||
                          /^\d+(\.\d{0,2})?$/.test(value)
                        ) {
                          handleInputChange(e);
                        }
                      }}
                      step="0.01"
                      min="0"
                      className={`w-full border rounded-lg px-4 py-3 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent ${formErrors.salePrice
                        ? "border-red-400"
                        : "border-gray-300 dark:border-gray-600"
                        }`}
                      placeholder="Course sale price"
                    />
                    {formErrors.salePrice && (
                      <p className="mt-1 text-xs text-red-600">{formErrors.salePrice}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                      Currency
                    </label>
                    <select
                      name="currency"
                      value={formData.currency}
                      onChange={handleInputChange}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-3 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option className="dark:text-black" value="INR">
                        INR (₹)
                      </option>
                      <option className="dark:text-black" value="USD">
                        USD ($)
                      </option>
                      <option className="dark:text-black" value="EUR">
                        EUR (€)
                      </option>
                      <option className="dark:text-black" value="GBP">
                        GBP (£)
                      </option>
                    </select>
                  </div>

                  {/* Show / Hide Lifetime Plan Toggle */}
                  <div className="col-span-full p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg flex items-center justify-between">
                    <div>
                      <label className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                        Show Lifetime Full Access Plan on Frontend
                      </label>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        Enable to offer the permanent Lifetime Access plan. Disable if you only want to offer duration plans (e.g. 1 Year, 6 Months) and hide the Lifetime Access plan.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.showLifetimePlan !== false}
                        onChange={(e) => setFormData((prev: any) => ({ ...prev, showLifetimePlan: e.target.checked }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
                {/* --- Plans Section --- */}
                <div className="mt-8">
                  <h4 className="text-md font-semibold text-gray-800 dark:text-gray-200 mb-2">
                    Course Plans
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-7 gap-3 mb-2">
                    <input
                      type="text"
                      placeholder="Plan Name"
                      value={planForm.name}
                      onChange={e => setPlanForm({ ...planForm, name: e.target.value })}
                      className="border rounded px-2 py-2 text-sm"
                    />
                    <input
                      type="number"
                      placeholder="Price"
                      value={planForm.price}
                      onChange={e => setPlanForm({ ...planForm, price: e.target.value })}
                      className="border rounded px-2 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Description"
                      value={planForm.description}
                      onChange={e => setPlanForm({ ...planForm, description: e.target.value })}
                      className="border rounded px-2 py-2 text-sm"
                    />
                    <select
                      value={planForm.durationType}
                      onChange={e => setPlanForm({ ...planForm, durationType: e.target.value })}
                      className="border rounded px-2 py-2 text-sm"
                    >
                      <option value="Month">Month</option>
                      <option value="Year">Year</option>
                      <option value="Day">Day</option>
                    </select>
                    <input
                      type="number"
                      placeholder="Duration"
                      value={planForm.duration}
                      onChange={e => setPlanForm({ ...planForm, duration: e.target.value })}
                      className="border rounded px-2 py-2 text-sm"
                    />
                    <input
                      type="number"
                      placeholder="Sale Price"
                      value={planForm.salePrice}
                      onChange={e => setPlanForm({ ...planForm, salePrice: e.target.value })}
                      className="border rounded px-2 py-2 text-sm"
                    />
                    <select
                      value={planForm.status}
                      onChange={e => setPlanForm({ ...planForm, status: e.target.value })}
                      className="border rounded px-2 py-2 text-sm"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddPlan}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
                  >
                    Add Plan
                  </button>
                  {planFormError && (
                    <div className="text-xs text-red-600 mt-1">{planFormError}</div>
                  )}
                  {plans.length > 0 && (
                    <div className="mt-4">
                      <table className="w-full text-sm border">
                        <thead>
                          <tr className="bg-gray-100 dark:bg-gray-700">
                            <th className="p-2">Name</th>
                            <th className="p-2">Price</th>
                            <th className="p-2">Description</th>
                            <th className="p-2">Duration Type</th>
                            <th className="p-2">Duration</th>
                            <th className="p-2">Sale Price</th>
                            <th className="p-2">Status</th>
                            <th className="p-2"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {plans.map((plan, idx) => (
                            <tr key={idx}>
                              <td className="p-2">{plan.name}</td>
                              <td className="p-2">{plan.price}</td>
                              <td className="p-2">{plan.description}</td>
                              <td className="p-2">{plan.durationType}</td>
                              <td className="p-2">{plan.duration}</td>
                              <td className="p-2">{plan.salePrice}</td>
                              <td className="p-2">{plan.status}</td>
                              <td className="p-2">
                                <button
                                  type="button"
                                  onClick={() => handleRemovePlan(idx)}
                                  className="text-red-500 hover:underline"
                                >
                                  Remove
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
                {/* --- End Plans Section --- */}
              </div>
            )}
            {activeTab === "tags" && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Tags
                </h3>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2 flex items-center gap-2">
                    <Tag className="w-4 h-4" />
                    Select Tags *
                  </label>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {predefinedTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => addTag(tag)}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-colors duration-200 ${selectedTags.includes(tag)
                          ? "bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-600"
                          : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                          }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customTag}
                      onChange={(e) => setCustomTag(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && addCustomTag()}
                      placeholder="Add custom tag"
                      className="flex-1 border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={addCustomTag}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  {formErrors.tags && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.tags}</p>
                  )}
                </div>
                {selectedTags.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                      Selected Tags:
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedTags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 rounded-full text-sm"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() => removeTag(tag)}
                            className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            {activeTab === "settings" && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Advanced Settings
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="certificateTemplate"
                      checked={formData.certificateTemplate}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-200 flex items-center gap-2">
                      <Award className="w-4 h-4 text-blue-600" />
                      Certificate Template
                    </span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="isDownloadable"
                      checked={formData.isDownloadable}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-200 flex items-center gap-2">
                      <Download className="w-4 h-4 text-blue-600" />
                      Downloadable Content
                    </span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="courseForum"
                      checked={formData.courseForum}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-200 flex items-center gap-2">
                      <MessageCircle className="w-4 h-4 text-blue-600" />
                      Course Forum
                    </span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="isSubscription"
                      checked={formData.isSubscription}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-200 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-blue-600" />
                      Subscription Based
                    </span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="isPrivate"
                      checked={formData.isPrivate}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-200 flex items-center gap-2">
                      <Lock className="w-4 h-4 text-blue-600" />
                      Private Course
                    </span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="enableWaitlist"
                      checked={formData.enableWaitlist}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-200 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-blue-600" />
                      Enable Waitlist
                    </span>
                  </label>
                </div>
              </div>
            )}
            {activeTab === "seo" && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  SEO Settings
                </h3>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                    SEO Meta Description
                  </label>
                  <textarea
                    name="seoMetaDescription"
                    value={formData.seoMetaDescription}
                    onChange={handleInputChange}
                    rows={3}
                    className={`w-full border rounded-lg px-4 py-3 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent ${formErrors.seoMetaDescription
                      ? "border-red-400"
                      : "border-gray-300 dark:border-gray-600"
                      }`}
                    placeholder="Brief description for search engines (max 160 characters)"
                    maxLength={160}
                  />
                  <div className="flex justify-between items-center mt-1">
                    {formErrors.seoMetaDescription && (
                      <p className="text-xs text-red-600">{formErrors.seoMetaDescription}</p>
                    )}
                    <span className="text-xs text-gray-500 dark:text-gray-400 ml-auto">
                      {formData.seoMetaDescription.length}/160
                    </span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                    SEO Content
                  </label>
                  <QuillEditor
                    value={seoContent}
                    onChange={setSeoContent}
                    placeholder="Additional SEO content for better search visibility..."
                    height="200px"
                    toolbar="minimal"
                  />
                  {formErrors.seoContent && (
                    <p className="mt-2 text-xs text-red-600">{formErrors.seoContent}</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === "mentor" && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Mentor Information</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                      Mentor Name
                    </label>
                    <input
                      type="text"
                      name="mentorName"
                      value={formData.mentorName || ""}
                      onChange={handleInputChange}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-3 dark:text-gray-200 focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter mentor name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                      Mentor Title
                    </label>
                    <input
                      type="text"
                      name="mentorTitle"
                      value={formData.mentorTitle || ""}
                      onChange={handleInputChange}
                      className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-3 dark:text-gray-200 focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Digital Marketing Expert"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                    Mentor Description
                  </label>
                  <QuillEditor
                    value={formData.mentorDescription || ""}
                    onChange={(value: string) => setFormData({ ...formData, mentorDescription: value })}
                    placeholder="Enter mentor description"
                    height="200px"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                    Mentor Image
                  </label>
                  <FileUpload
                    label="Upload Mentor Image"
                    accept="image/*"
                    onFileChange={(file: File | null) => {
                      setFormData({ ...formData, mentorImageFile: file as File | null });
                    }}
                    currentFile={formData.mentorImageFile}
                    icon={Image}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                    Mentor Achievements
                  </label>
                  <div className="space-y-2">
                    {(formData.mentorAchievements || []).map((achievement, index) => (
                      <div key={index} className="flex gap-2">
                        <input
                          type="text"
                          value={achievement}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                            const updated = [...(formData.mentorAchievements || [] as string[])];
                            updated[index] = e.target.value;
                            setFormData({ ...formData, mentorAchievements: updated as string[] });
                          }}
                          className="flex-1 border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 dark:text-gray-200 focus:ring-2 focus:ring-blue-500"
                          placeholder="Enter achievement"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = (formData.mentorAchievements || []).filter((_, i) => i !== index);
                            setFormData({ ...formData, mentorAchievements: updated });
                          }}
                          className="px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const current = formData.mentorAchievements || [];
                        setFormData({
                          ...formData,
                          mentorAchievements: [...current, ""]
                        });
                      }}
                      className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Add Achievement
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                    Social Links
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">LinkedIn</label>
                      <input
                        type="url"
                        value={formData.mentorSocialLinks?.linkedin || ""}
                        onChange={(e) => setFormData({
                          ...formData,
                          mentorSocialLinks: {
                            ...(formData.mentorSocialLinks || {}),
                            linkedin: e.target.value
                          }
                        })}
                        className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 dark:text-gray-200 focus:ring-2 focus:ring-blue-500"
                        placeholder="https://linkedin.com/in/..."
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">YouTube</label>
                      <input
                        type="url"
                        value={formData.mentorSocialLinks?.youtube || ""}
                        onChange={(e) => setFormData({
                          ...formData,
                          mentorSocialLinks: {
                            ...(formData.mentorSocialLinks || {}),
                            youtube: e.target.value
                          }
                        })}
                        className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 dark:text-gray-200 focus:ring-2 focus:ring-blue-500"
                        placeholder="https://youtube.com/..."
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Twitter</label>
                      <input
                        type="url"
                        value={formData.mentorSocialLinks?.twitter || ""}
                        onChange={(e) => setFormData({
                          ...formData,
                          mentorSocialLinks: {
                            ...(formData.mentorSocialLinks || {}),
                            twitter: e.target.value
                          }
                        })}
                        className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 dark:text-gray-200 focus:ring-2 focus:ring-blue-500"
                        placeholder="https://twitter.com/..."
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Website</label>
                      <input
                        type="url"
                        value={formData.mentorSocialLinks?.website || ""}
                        onChange={(e) => setFormData({
                          ...formData,
                          mentorSocialLinks: {
                            ...(formData.mentorSocialLinks || {}),
                            website: e.target.value
                          }
                        })}
                        className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 dark:text-gray-200 focus:ring-2 focus:ring-blue-500"
                        placeholder="https://example.com"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "landingPage" && (
              <LandingPageSections formData={formData} setFormData={setFormData} />
            )}

            {activeTab === "guarantee" && (
              <GuaranteeSectionForm formData={formData} setFormData={setFormData} />
            )}

          </div>
          <div className="mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
            <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded-lg">
              <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-blue-600" />
                Before You Create
              </h4>
              <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">
                Please ensure all required fields are completed in the following sections:
              </p>
              <ul className="list-disc list-inside text-sm text-gray-600 dark:text-gray-300 mt-2">
                <li>Basic Information (Title, Description)</li>
                <li>Course Details (Category, Subcategory, Duration)</li>
                <li>Media Files (Thumbnail)</li>
                <li>Pricing (Price)</li>
                <li>Tags (At least one tag)</li>
              </ul>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <BookOpenCheck className="w-4 h-4" />
                    Create Course
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddCourse;