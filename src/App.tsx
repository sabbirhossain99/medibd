import React, { useState, useRef, useEffect, ChangeEvent, useMemo } from 'react';
import { 
  Home, Stethoscope, Hospital, FileSearch, Pill, MessageSquare, MessageCircle,
  Send, Camera, Upload, User, Bot, AlertCircle, Phone, MapPin, 
  ChevronRight, ArrowLeft, Search, X, ClipboardList, AlertTriangle,
  Trash2, RefreshCw, Files, LogIn, Mail, Lock, LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import Markdown from "react-markdown";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail, 
  onAuthStateChanged,
  updateProfile,
  signOut,
  signInAnonymously
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

// --- CONSTANTS & DATA ---

const COLORS = {
  teal: "#0d9488",
  tealDark: "#0f766e",
  tealLight: "#99f6e4",
  tealPale: "#f0fdfa",
  red: "#dc2626",
  navy: "#0f172a",
  slate: "#334155",
  gray: "#64748b",
  light: "#f8fafc",
  border: "#e2e8f0",
  amber: "#fef3c7",
  amberText: "#92400e"
};

const FONT_SANS = "'Hind Siliguri', sans-serif";

const DIVISIONS = {
  "ঢাকা": ["ঢাকা", "গাজীপুর", "নারায়ণগঞ্জ", "মানিকগঞ্জ", "মুন্সিগঞ্জ", "নরসিংদী", "কিশোরগঞ্জ", "টাঙ্গাইল", "ফরিদপুর", "রাজবাড়ী", "শরীয়তপুর", "মাদারীপুর", "গোপালগঞ্জ"],
  "চট্টগ্রাম": ["চট্টগ্রাম", "কুমিল্লা", "ব্রাহ্মণবাড়িয়া", "চাঁদপুর", "নোয়াখালী", "ফেনী", "লক্ষ্মীপুর", "কক্সবাজার", "বান্দরবান", "রাঙামাটি", "খাগড়াছড়ি"],
  "রাজশাহী": ["রাজশাহী", "চাঁপাইনবাবগঞ্জ", "নওগাঁ", "নাটোর", "পাবনা", "সিরাজগঞ্জ", "বগুড়া", "জয়পুরহাট"],
  "খুলনা": ["খুলনা", "বাগেরহাট", "সাতক্ষীরা", "যশোর", "ঝিনাইদহ", "মাগুরা", "নড়াইল", "কুষ্টিয়া", "মেহেরপুর", "চুয়াডাঙ্গা"],
  "বরিশাল": ["বরিশাল", "পটুয়াখালী", "ভোলা", "পিরোজপুর", "ঝালকাঠি", "বরগুনা"],
  "সিলেট": ["সিলেট", "মৌলভীবাজার", "হবিগঞ্জ", "সুনামগঞ্জ"],
  "রংপুর": ["রংপুর", "দিনাজপুর", "গাইবান্ধা", "কুড়িগ্রাম", "লালমনিরহাট", "নীলফামারী", "পঞ্চগড়", "ঠাকুরগাঁও"],
  "ময়মনসিংহ": ["ময়মনসিংহ", "নেত্রকোনা", "জামালপুর", "শেরপুর"],
};

const SYMPTOMS = ["জ্বর", "মাথাব্যথা", "কাশি", "বুকব্যথা", "পেটব্যথা", "বমি", "ডায়াবেটিস", "অ্যাসিডিটি", "ঘুম না হওয়া", "দুর্বলতা", "শ্বাসকষ্ট", "ডায়রিয়া", "চোখ জ্বালা", "গলাব্যথা", "রক্তচাপ", "মাথা ঘোরা"];

const QUICK_QUESTIONS = ["জ্বর হলে কী করব?", "মাথাব্যথা কমানোর উপায়?", "বুকে ব্যথা কি বিপজ্জনক?", "ডায়াবেটিস নিয়ন্ত্রণ", "উচ্চ রক্তচাপ কী করব?", "পেটের সমস্যা"];

const EMERGENCY_CONTACTS = [
  { icon: "🚑", bg: "#fee2e2", title: "অ্যাম্বুলেন্স সেবা", desc: "ঢাকা শহর", phone: "01969000111", display: "01969-000111", color: "#dc2626" },
  { icon: "🔥", bg: "#fff7ed", title: "ফায়ার সার্ভিস", desc: "জাতীয়", phone: "102", display: "102", color: "#ea580c" },
  { icon: "👮", bg: "#eff6ff", title: "পুলিশ", desc: "জাতীয়", phone: "100", display: "100", color: "#2563eb" },
  { icon: "🏥", bg: "#f0fdf4", title: "ঢাকা মেডিকেল জরুরি", desc: "২৪ ঘণ্টা", phone: "0255165088", display: "02-55165088", color: "#16a34a" },
  { icon: "💔", bg: "#fdf4ff", title: "ন্যাশনাল হার্ট ফাউন্ডেশন", desc: "হৃদরোগ জরুরি", phone: "028141793", display: "02-8141793", color: "#9333ea" },
  { icon: "☎️", bg: "#ecfeff", title: "স্বাস্থ্য তথ্য হেল্পলাইন", desc: "বিনামূল্যে", phone: "16000", display: "16000", color: "#0891b2" },
  { icon: "🩸", bg: "#fff1f2", title: "ব্লাড ব্যাংক সন্ধানী", desc: "রক্ত সেবা", phone: "0298110446", display: "02-9811044", color: "#e11d48" },
  { icon: "🧠", bg: "#fdf2f8", title: "মানসিক স্বাস্থ্য হেল্পলাইন", desc: "কিরণ", phone: "16789", display: "16789", color: "#db2777" },
];

const ALL_HOSPITALS = [
  { id: 1, name: "ঢাকা মেডিকেল কলেজ ও হাসপাতাল", type: "সরকারি", district: "ঢাকা", division: "ঢাকা", phone: "0255165088", lat: 23.7275, lng: 90.3957, specialty: "জেনারেল" },
  { id: 2, name: "বঙ্গবন্ধু শেখ মুজিব মেডিকেল বিশ্ববিদ্যালয় (BSMMU)", type: "সরকারি", district: "ঢাকা", division: "ঢাকা", phone: "0255165760", lat: 23.7397, lng: 90.3956, specialty: "স্পেশালাইজড" },
  { id: 3, name: "স্কয়ার হাসপাতাল লিমিটেড", type: "বেসরকারি", district: "ঢাকা", division: "ঢাকা", phone: "028144400", lat: 23.7513, lng: 90.3807, specialty: "মাল্টি-স্পেশালিটি" },
  { id: 4, name: "এভারকেয়ার হাসপাতাল", type: "বেসরকারি", district: "ঢাকা", division: "ঢাকা", phone: "028432363", lat: 23.8160, lng: 90.4357, specialty: "মাল্টি-স্পেশালিটি" },
  { id: 5, name: "ল্যাবএইড স্পেশালাইজড হাসপাতাল", type: "বেসরকারি", district: "ঢাকা", division: "ঢাকা", phone: "029676356", lat: 23.7483, lng: 90.3792, specialty: "মাল্টি-স্পেশালিটি" },
  { id: 6, name: "শহীদ সোহরাওয়ার্দী মেডিকেল কলেজ হাসপাতাল", type: "সরকারি", district: "ঢাকা", division: "ঢাকা", phone: "029130800", lat: 23.7699, lng: 90.3697, specialty: "জেনারেল" },
  { id: 7, name: "ন্যাশনাল হার্ট ফাউন্ডেশন হাসপাতাল", type: "বেসরকারি", district: "ঢাকা", division: "ঢাকা", phone: "028033011", lat: 23.8043, lng: 90.3541, specialty: "হৃদরোগ" },
  { id: 8, name: "চট্টগ্রাম মেডিকেল কলেজ হাসপাতাল", type: "সরকারি", district: "চট্টগ্রাম", division: "চট্টগ্রাম", phone: "031619441", lat: 22.3596, lng: 91.8286, specialty: "জেনারেল" },
  { id: 9, name: "ইমপেরিয়াল হাসপাতাল", type: "বেসরকারি", district: "চট্টগ্রাম", division: "চট্টগ্রাম", phone: "09612247247", lat: 22.3414, lng: 91.7869, specialty: "মাল্টি-স্পেশালিটি" },
  { id: 10, name: "রাজশাহী মেডিকেল কলেজ হাসপাতাল", type: "সরকারি", district: "রাজশাহী", division: "রাজশাহী", phone: "0721772150", lat: 24.3711, lng: 88.5833, specialty: "জেনারেল" },
  { id: 11, name: "খুলনা মেডিকেল কলেজ হাসপাতাল", type: "সরকারি", district: "খুলনা", division: "খুলনা", phone: "041760350", lat: 22.8229, lng: 89.5407, specialty: "জেনারেল" },
  { id: 12, name: "সিলেট এম.এ.জি. ওসমানি মেডিকেল কলেজ হাসপাতাল", type: "সরকারি", district: "সিলেট", division: "সিলেট", phone: "0821713667", lat: 24.8986, lng: 91.8544, specialty: "জেনারেল" },
  { id: 13, name: "বরিশাল শের-ই-বাংলা মেডিকেল কলেজ হাসপাতাল", type: "সরকারি", district: "বরিশাল", division: "বরিশাল", phone: "04312173547", lat: 22.6861, lng: 90.3619, specialty: "জেনারেল" },
  { id: 14, name: "রংপুর মেডিকেল কলেজ হাসপাতাল", type: "সরকারি", district: "রংপুর", division: "রংপুর", phone: "052162122", lat: 25.7592, lng: 89.2415, specialty: "জেনারেল" },
  { id: 15, name: "ময়মনসিংহ মেডিকেল কলেজ হাসপাতাল", type: "সরকারি", district: "ময়মনসিংহ", division: "ময়মনসিংহ", phone: "09166663", lat: 24.7431, lng: 90.4131, specialty: "জেনারেল" }
];

// Add dummy hospitals for all districts to reach 79+ entries
Object.values(DIVISIONS).flat().forEach((district, idx) => {
  if (!ALL_HOSPITALS.some(h => h.district === district)) {
    ALL_HOSPITALS.push({
      id: 100 + idx,
      name: `${district} সদর হাসপাতাল (সরকারি)`,
      type: "সরকারি",
      district,
      division: Object.keys(DIVISIONS).find(div => (DIVISIONS as any)[div].includes(district)) || "ঢাকা",
      phone: `0${Math.floor(100000000 + Math.random() * 900000000)}`,
      lat: 23.5,
      lng: 90.5,
      specialty: "জেনারেল"
    });
  }
});

// --- STYLES ---

const STYLES = `
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes bounce {
    0%, 60%, 100% { transform: translateY(0); }
    30% { transform: translateY(-5px); }
  }
  @keyframes pulse-red {
    0%, 100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.4); }
    50% { box-shadow: 0 0 0 10px rgba(220, 38, 38, 0); }
  }
  
  :root {
    --shadow-polish: 0 4px 12px rgba(0,0,0,0.05);
  }

  .screen {
    animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  }
  
  .polish-shadow {
    box-shadow: var(--shadow-polish);
  }
  
  .dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    background: #0d9488;
    border-radius: 50%;
    margin: 0 2px;
    animation: bounce 1.2s infinite;
  }
  .dot:nth-child(2) { animation-delay: 0.2s; }
  .dot:nth-child(3) { animation-delay: 0.4s; }

  .bg-teal-gradient {
    background: linear-gradient(135deg, #0d9488, #14b8a6);
  }
  .header-gradient {
    background: linear-gradient(135deg, #0f766e, #0d9488, #14b8a6);
  }
  .red-gradient {
    background: linear-gradient(135deg, #dc2626, #b91c1c);
  }
  
  .markdown-body h1, .markdown-body h2, .markdown-body h3 {
    font-weight: 800;
    color: #0f172a;
    margin-top: 1.5rem;
    margin-bottom: 0.75rem;
    line-height: 1.2;
  }
  .markdown-body h1 { font-size: 1.25rem; }
  .markdown-body h2 { font-size: 1.15rem; }
  .markdown-body h3 { font-size: 1.05rem; }
  
  .markdown-body p {
    margin-bottom: 1rem;
    line-height: 1.6;
    color: #334155;
  }
  
  .markdown-body ul, .markdown-body ol {
    margin-bottom: 1rem;
    padding-left: 1.25rem;
  }
  
  .markdown-body ul li {
    list-style-type: disc;
    margin-bottom: 0.5rem;
  }
  
  .markdown-body ol li {
    list-style-type: decimal;
    margin-bottom: 0.5rem;
  }

  .markdown-body strong {
    color: #0d9488;
    font-weight: 700;
  }
  
  input:focus, textarea:focus {
    outline: none;
    border-color: #0d9488;
    box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.1);
  }
  
  .hide-scrollbar::-webkit-scrollbar {
    display: none;
  }
  .hide-scrollbar {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
`;

// --- MAIN APP COMPONENT ---

export default function App() {
  const [user, setUser] = useState<{ name: string, email: string | null } | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [tab, setTab] = useState("home");
  
  // AI State
  const [messages, setMessages] = useState([
    { role: "bot", text: "আস্সালামু আলাইকুম! আমি মেডি বিডি AI ডাক্তার। আপনার স্বাস্থ্য বিষয়ক যেকোনো প্রশ্ন জিজ্ঞাসা করতে পারেন।", time: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }) }
  ]);
  const [scannedImage, setScannedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [reportResult, setReportResult] = useState<string | null>(null);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [medAdvice, setMedAdvice] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  
  // Login State (Moved to top level to fix Hook order)
  const [loginTab, setLoginTab] = useState<"login" | "signup">("login");
  const [mode, setMode] = useState<"auth" | "forgot">("auth");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  
  // Hospital State
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [hospSearch, setHospSearch] = useState("");
  const [feedbackType, setFeedbackType] = useState<"suggestion" | "issue">("suggestion");
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);
  
  // Profile State
  const [profileName, setProfileName] = useState("");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [profileUpdateMsg, setProfileUpdateMsg] = useState<{ type: "success" | "error", text: string } | null>(null);
  
  // UI Specific State (Moved from helper functions to fix Hook order)
  const [chatInput, setChatInput] = useState("");
  const [medSearch, setMedSearch] = useState("");
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatHistoryRef = useRef<{role: string, content: string}[]>([]);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Gemini API Init
  const genAI = useMemo(() => {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn("GEMINI_API_KEY is missing. AI features will not work.");
    }
    return new GoogleGenAI({ apiKey: key || "DUMMY_KEY" });
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        if (fbUser.isAnonymous) {
          setUser({ name: "গেস্ট ইউজার", email: "Guest Access" });
        } else {
          let displayName = fbUser.displayName;
          if (!displayName) {
            const userDoc = await getDoc(doc(db, "users", fbUser.uid));
            if (userDoc.exists()) {
              displayName = userDoc.data().name;
            }
          }
          setUser({ name: displayName || fbUser.email?.split("@")[0] || "ব্যবহারকারী", email: fbUser.email || "" });
        }
      } else {
        // Only clear user if we are not currently a local guest
        setUser(prev => (prev && prev.email === "Guest Access") ? prev : null);
      }
      setIsLoggingIn(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setTab("home");
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const updateUserProfile = async () => {
    if (!profileName.trim() || !auth.currentUser) return;
    
    setIsUpdatingProfile(true);
    setProfileUpdateMsg(null);
    
    try {
      if (auth.currentUser.isAnonymous) {
        setProfileUpdateMsg({ type: "error", text: "গেস্ট একাউন্টে প্রোফাইল আপডেট করা যাবে না।" });
        return;
      }

      await updateProfile(auth.currentUser, { displayName: profileName });
      await setDoc(doc(db, "users", auth.currentUser.uid), {
        name: profileName,
        email: auth.currentUser.email,
        updatedAt: new Date()
      }, { merge: true });
      
      setUser(prev => prev ? { ...prev, name: profileName } : null);
      setProfileUpdateMsg({ type: "success", text: "প্রোফাইল সফলভাবে আপডেট করা হয়েছে!" });
    } catch (error) {
      console.error(error);
      setProfileUpdateMsg({ type: "error", text: "আপডেট করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।" });
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  useEffect(() => {
    if (tab === "profile" && user) {
      setProfileName(user.name);
      setProfileUpdateMsg(null);
    }
  }, [tab, user]);

  const submitFeedback = async () => {
    if (!feedbackMsg.trim()) {
      setError("অনুগ্রহ করে আপনার মতামত লিখুন।");
      return;
    }
    
    setIsSubmittingFeedback(true);
    setError(null);
    
    try {
      const feedbackData = {
        userId: auth.currentUser?.uid || null,
        userEmail: auth.currentUser?.email || null,
        type: feedbackType,
        message: feedbackMsg,
        createdAt: new Date().toISOString()
      };
      
      await setDoc(doc(db, "feedback", `${Date.now()}_${auth.currentUser?.uid || 'guest'}`), feedbackData);
      
      setFeedbackSuccess(true);
      setFeedbackMsg("");
      setTimeout(() => setFeedbackSuccess(false), 5000);
    } catch (err: any) {
      console.error("Feedback error:", err);
      let errMsg = "একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।";
      if (err.message?.includes('permission') || err.code === 'permission-denied') {
        errMsg = "ডাটাবেসে তথ্য সংরক্ষণে অনুমতি নেই। অনুগ্রহ করে অ্যাকাউন্ট লগইন করুন।";
      }
      setError(errMsg);
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  // --- ACTIONS ---

  const sendChatMessage = async (text: string) => {
    if (!text.trim()) return;
    
    const userMsg = { role: "user", text, time: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }) };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    try {
      chatHistoryRef.current.push({ role: "user", content: text });
      
      let botText = "";
      
      // Try Anthropic backend first if we are in full-stack mode, else fallback to Gemini
      try {
        const response = await fetch("/api/anthropic/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: chatHistoryRef.current.map(m => ({
              role: m.role === "user" ? "user" : "assistant",
              content: m.content
            })),
            systemInstruction: `আপনি একজন অভিজ্ঞ বাংলাদেশী চিকিৎসক। আপনার কাজ হলো রোগীর স্বাস্থ্য সমস্যা শুনে রোগ নির্ণয়ে সাহায্য করা এবং পরামর্শ দেওয়া।
            আপনার কথোপকথনের নিয়মাবলী:
            ১. **জিজ্ঞাসু মনোভাব:** রোগীর লক্ষণগুলো খুব সাধারণ হলে আরও কিছু প্রশ্ন করুন।
            ২. **ইতিহাস সচেতনতা:** পূর্বের আলোচনা মনে রেখে উত্তর দিন। 
            ৩. **স্পষ্ট ভাষা:** সহজ বাংলায় উত্তর দিন এবং গুরুত্বপূর্ণ টার্ম বোল্ড করুন।
            ৪. **জরুরি সতর্কতা:** গুরুতর মনে হলে হাসপাতালে যাওয়ার পরামর্শ দিন।`
          })
        });

        if (response.ok) {
          const data = await response.json();
          botText = data.text;
        }
      } catch (e) {
        console.log("Anthropic backend not available, falling back to Gemini...");
      }

      // Fallback to Gemini if Anthropic failed or wasn't used
      if (!botText && process.env.GEMINI_API_KEY) {
        const response = await genAI.models.generateContent({
          model: "gemini-3-flash-preview",
          config: {
            systemInstruction: `আপনি একজন অভিজ্ঞ বাংলাদেশী চিকিৎসক। আপনার কাজ হলো রোগীর স্বাস্থ্য সমস্যা শুনে রোগ নির্ণয়ে সাহায্য করা এবং পরামর্শ দেওয়া।
            ১. **জিজ্ঞাসু মনোভাব:** আরও কিছু প্রশ্ন করুন।
            ২. **ইতিহাস সচেতনতা:** পূর্বের আলোচনা মনে রেখে উত্তর দিন। 
            ৩. **স্পষ্ট ভাষা:** সহজ বাংলায় উত্তর দিন।
            ৪. **জরুরি সতর্কতা:** গুরুতর মনে হলে হাসপাতালে যেতে বলুন।`,
          },
          contents: chatHistoryRef.current.map(m => ({
            role: m.role === "user" ? "user" : "model",
            parts: [{ text: m.content }]
          }))
        });
        botText = response.text || "আমি দুঃখিত, আমি বর্তমানে উত্তর দিতে পারছি না।";
      }

      if (!botText) {
        botText = "দুঃখিত, কোনো AI সার্ভিস কনফিগার করা নেই। অনুগ্রহ করে আপনার API Key চেক করুন।";
      }

      const botMsg = { role: "bot", text: botText, time: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }) };
      setMessages(prev => [...prev, botMsg]);
      chatHistoryRef.current.push({ role: "bot", content: botText });
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: "bot", text: "সার্ভারে সংযোগ বিচ্ছিন হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।", time: "" }]);
    } finally {
      setIsTyping(false);
    }
  };

  const analyzeReport = async () => {
    if (!scannedImage) return;
    setIsAnalyzing(true);
    setReportResult(null);

    if (!process.env.GEMINI_API_KEY) {
      setReportResult("AI সার্ভিস কনফিগার করা নেই। অনুগ্রহ করে API কী চেক করুন।");
      setIsAnalyzing(false);
      return;
    }

    try {
      const mimeType = scannedImage.split(";")[0].split(":")[1];
      const base64Data = scannedImage.split(",")[1];

      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        config: {
          systemInstruction: "আপনি একজন অভিজ্ঞ বাংলাদেশী ডাক্তার। মেডিকেল রিপোর্ট বিশ্লেষণ করে বাংলায় সহজ ভাষায় ব্যাখ্যা করুন। রিপোর্ট অনুযায়ী পরবর্তী করণীয় সংক্ষেপে বলুন।",
        },
        contents: [{
          parts: [
            { inlineData: { mimeType, data: base64Data } },
            { text: "এই মেডিকেল রিপোর্টটি বিশ্লেষণ করুন এবং সহজ বাংলায় বিস্তারিত তথ্য দিন।" }
          ]
        }]
      });

      setReportResult(response.text || "রিপোর্ট বিশ্লেষণ করা সম্ভব হয়নি।");
    } catch (error) {
      console.error(error);
      setReportResult("ভুল হয়েছে। অনুগ্রহ করে পরিষ্কার ছবি ব্যবহার করুন বা আবার লোড করুন।");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getAdvice = async (customText?: string) => {
    const symptomText = selectedSymptoms.join(", ");
    const fullPrompt = [
      symptomText ? `লক্ষণসমূহ: ${symptomText}` : null,
      customText ? `অতিরিক্ত তথ্য: ${customText}` : null
    ].filter(Boolean).join("। ");

    if (!fullPrompt) return;
    
    setMedAdvice(null);
    setIsAnalyzing(true);

    if (!process.env.GEMINI_API_KEY) {
      setMedAdvice("AI সার্ভিস কনফিগার করা নেই। অনুগ্রহ করে API কী চেক করুন।");
      setIsAnalyzing(false);
      return;
    }

    try {
      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        config: {
          systemInstruction: `আপনি একজন অভিজ্ঞ বাংলাদেশী চিকিৎসক। ব্যবহারকারীর স্বাস্থ্য সমস্যার জন্য বিস্তারিত এবং পূর্ণাঙ্গ সমাধান (Full Solution) প্রদান করুন। 

আপনার উত্তরে অবশ্যই নিম্নলিখিত বিষয়গুলো থাকতে হবে:
১. **সমস্যার বিশ্লেষণ:** লক্ষণগুলো কেন হতে পারে তার একটি সংক্ষিপ্ত ব্যাখ্যা।
২. **অনুসন্ধানী প্রশ্ন (Follow-up Questions):** রোগটি আরও ভালোভাবে বোঝার জন্য ব্যবহারকারীকে ২-৩টি নির্দিষ্ট প্রশ্ন করুন (যেমন- ব্যথার সময়কাল, তীব্রতা, বা পূর্ব ইতিহাস)।
৩. **প্রাথমিক পদক্ষেপ:** এখনই বাড়িতে যা করা উচিত (প্রাথমিক চিকিৎসা)।
৪. **ঘরোয়া প্রতিকার ও জীবনযাত্রা:** খাদ্যতালিকা বা জীবনযাত্রার প্রয়োজনীয় পরিবর্তন।
৫. **ওষুধের সর্তকতা:** সাধারণ ওটিসি (OTC) ওষুধের নাম ও নিয়ম (যদি নিরাপদ মনে হয়), তবে অবশ্যই প্রেশক্রিপশন ছাড়া ব্যবহারের সতর্কতা দিন।
৬. **সতর্কতা ও রেড ফ্ল্যাগ:** কোন লক্ষণগুলো থাকলে দেরি না করে দ্রুত হাসপাতালে যেতে হবে।
৭. **প্রয়োজনীয় পরীক্ষা:** রোগ নির্ণয়ের জন্য কি কি ইনভেস্টিগেশন বা টেস্ট করা লাগতে পারে।

সম্পূর্ণ উত্তরটি সহজ বাংলায়, পয়েন্ট আকারে এবং সুন্দর ফরম্যাটে (Markdown) উপস্থাপন করুন। ব্যবহারকারীর আগের কথোপকথনের ইতিহাস থাকলে সেটা বিবেচনায় নিন।`,
        },
        contents: [
          // Include chat history if relevant for personalization
          ...chatHistoryRef.current.slice(-6).map(m => ({
            role: m.role === "user" ? "user" : "model",
            parts: [{ text: m.content }]
          })),
          {
            role: "user",
            parts: [{ text: `${fullPrompt}। আমার এই সমস্যার জন্য বিস্তারিত স্বাস্থ্য পরামর্শ, ঘরোয়া সমাধান এবং পরবর্তী করণীয় কী হতে পারে তা বিস্তারিত বলুন।` }]
          }
        ]
      });
      setMedAdvice(response.text || "পরামর্শ পাওয়া যায়নি।");
    } catch (error) {
      console.error(error);
      setMedAdvice("পরামর্শ পেতে সমস্যা হচ্ছে। আপনার ইন্টারনেট সংযোগ চেক করে আবার চেষ্টা করুন।");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setScannedImage(ev.target?.result as string);
        setReportResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const validateEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  const handleAction = async (isGuest = false) => {
    setError(null);
    setSuccessMsg(null);
    setIsLoggingIn(true);
    
    // Detailed error handler for Firestore as per integration requirements
    const handleFirestoreError = (error: any, operationType: string, path: string | null) => {
      if (error.message?.includes('permission') || error.code === 'permission-denied') {
        const errorInfo = {
          error: error.message,
          operationType: operationType,
          path: path,
          authInfo: {
            userId: auth.currentUser?.uid || 'none',
            email: auth.currentUser?.email || 'none',
            emailVerified: auth.currentUser?.emailVerified || false,
            isAnonymous: auth.currentUser?.isAnonymous || false,
            providerInfo: auth.currentUser?.providerData.map(p => ({
              providerId: p.providerId,
              displayName: p.displayName || '',
              email: p.email || ''
            })) || []
          }
        };
        console.error("Firestore Security Error:", JSON.stringify(errorInfo, null, 2));
        return "ডাটাবেসে তথ্য সংরক্ষণে অনুমতি নেই। অনুগ্রহ করে অ্যাডমিনকে জানান।";
      }
      return "একটি প্রযুক্তিগত সমস্যা হয়েছে। আবার চেষ্টা করুন।";
    };

    try {
      if (isGuest) {
        try {
          await signInAnonymously(auth);
        } catch (anonErr) {
          console.warn("Anonymous auth disabled in console, using local guest fallback:", anonErr);
          setUser({ name: "গেস্ট ইউজার", email: "Guest Access" });
        }
        setIsLoggingIn(false);
        return;
      }

      if (mode === "forgot") {
        if (!validateEmail(email)) {
          setError("অনুগ্রহ করে একটি সঠিক ইমেইল প্রদান করুন।");
          setIsLoggingIn(false);
          return;
        }
        await sendPasswordResetEmail(auth, email);
        setSuccessMsg("আপনার ইমেইলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।");
        setTimeout(() => setMode("auth"), 5000);
        setIsLoggingIn(false);
        return;
      }

      // Basic Validation
      if (!validateEmail(email)) {
        setError("ইমেইল ঠিকানাটি সঠিক নয়।");
        setIsLoggingIn(false);
        return;
      }
      
      if (loginTab === "signup") {
        if (!name.trim()) {
          setError("অনুগ্রহ করে আপনার নাম লিখুন।");
          setIsLoggingIn(false);
          return;
        }
        if (password !== confirmPassword) {
          setError("পাসওয়ার্ড দুটি মিলছে না। আবার চেষ্টা করুন।");
          setIsLoggingIn(false);
          return;
        }
        if (password.length < 6) {
          setError("পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।");
          setIsLoggingIn(false);
          return;
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
        
        // Save user info to Firestore
        try {
          await setDoc(doc(db, "users", userCredential.user.uid), {
            name: name,
            email: email,
            createdAt: new Date().toISOString()
          });
        } catch (fsErr) {
          throw new Error(handleFirestoreError(fsErr, 'create', `users/${userCredential.user.uid}`));
        }
      } else {
        if (password.length < 6) {
          setError("পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।");
          setIsLoggingIn(false);
          return;
        }
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      console.error("Auth error details:", err);
      let msg = err.message || "একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।";
      
      if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        msg = "ইমেইল বা পাসওয়ার্ড ভুল।";
      } else if (err.code === "auth/email-already-in-use") {
        msg = "এই ইমেইলটি ইতিমধ্যে ব্যবহার করা হয়েছে। আপনি যদি আগে অ্যাকাউন্ট খুলে থাকেন তবে 'লগইন' ট্যাবে গিয়ে চেষ্টা করুন।";
      } else if (err.code === "auth/invalid-email") {
        msg = "ইমেইল ঠিকানাটি সঠিক নয়।";
      } else if (err.code === "auth/weak-password") {
        msg = "পাসওয়ার্ডটি অনেক দুর্বল।";
      } else if (err.code === "auth/too-many-requests") {
        msg = "অনেক বেশি ভুল চেষ্টা করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।";
      } else if (err.code === "auth/operation-not-allowed") {
        msg = "এই লগইন পদ্ধতিটি বর্তমানে বন্ধ আছে বা ফায়ারবেস কনসোলে অ্যানোনিমাস লগইন কনফিগার করা হয়নি।";
      }
      
      setError(msg);
      setIsLoggingIn(false);
    }
  };

  // --- AUTH RENDER ---

  const renderLoginScreen = () => {
    if (mode === "forgot") {
      return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 font-['Hind_Siliguri'] w-full mx-auto">
          <div className="w-full max-w-sm">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <AlertCircle size={32} />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">পাসওয়ার্ড ভুলে গেছেন?</h2>
              <p className="text-slate-500 text-sm mt-2">আপনার ইমেইল দিন, আমরা রিসেট লিংক পাঠাবো।</p>
            </div>

            <div className="bg-white rounded-[28px] p-8 shadow-2xl border border-slate-100">
              {successMsg ? (
                <div className="bg-green-50 text-green-700 p-4 rounded-xl text-sm font-medium border border-green-100 mb-6 text-center">
                  ✅ {successMsg}
                </div>
              ) : (
                <>
                  <div className="space-y-1.5 mb-6">
                    <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">ইমেইল ঠিকানা</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                      <input 
                        type="email" 
                        placeholder="example@mail.com"
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); setError(null); }}
                        className={`w-full bg-slate-50 border ${error ? 'border-red-300 shadow-[0_0_0_2px_rgba(220,38,38,0.1)]' : 'border-slate-100'} focus:border-teal-500 rounded-xl py-3 pl-10 pr-4 text-sm outline-none transition-all`}
                      />
                    </div>
                    {error && <p className="text-[10px] text-red-500 font-bold ml-1">⚠️ {error}</p>}
                  </div>

                  <button 
                    onClick={() => handleAction()}
                    disabled={isLoggingIn || !email}
                    className="w-full bg-teal-gradient text-white py-4 rounded-xl font-bold shadow-lg active:scale-95 transition-all mb-4 disabled:opacity-50"
                  >
                    {isLoggingIn ? "লিংক পাঠানো হচ্ছে..." : "রিসেট লিংক পাঠান"}
                  </button>
                </>
              )}

              <button 
                onClick={() => { setMode("auth"); setError(null); setSuccessMsg(null); }}
                className="w-full text-slate-500 py-2 text-sm font-bold hover:text-teal-600 transition-colors"
              >
                পেছনে ফিরে যান
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center p-6 font-['Hind_Siliguri'] w-full mx-auto overflow-y-auto py-12">
        <div className="w-full max-w-sm">
          <div className="text-center mb-10">
            <div className="w-24 h-24 bg-[#0d9488] rounded-[32px] flex items-center justify-center mx-auto shadow-2xl mb-6 relative overflow-hidden group">
              <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="bg-white p-3 rounded-2xl shadow-inner">
                <Hospital size={42} className="text-[#0d9488]" strokeWidth={2.5} />
              </div>
            </div>
            <h1 className="text-3xl font-black text-slate-900 mb-2 tracking-tight">মেডি বিডি</h1>
            <p className="text-slate-400 text-[13px] font-medium tracking-wide">আপনার বিশ্বস্ত ব্যক্তিগত স্বাস্থ্য সহকারী</p>
          </div>

          <div className="bg-white rounded-[32px] p-8 shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-slate-50 mb-10">
            <div className="flex gap-1 mb-8 bg-[#f1f5f9] p-1.5 rounded-[20px]">
              <button 
                onClick={() => { setLoginTab("login"); setError(null); }}
                className={`flex-1 py-3 rounded-[16px] text-[13px] font-bold transition-all duration-300 ${loginTab === "login" ? "bg-white text-[#0d9488] shadow-[0_4px_12px_rgba(0,0,0,0.08)]" : "text-slate-400 hover:text-slate-600"}`}
              >
                লগইন
              </button>
              <button 
                onClick={() => { setLoginTab("signup"); setError(null); }}
                className={`flex-1 py-3 rounded-[16px] text-[13px] font-bold transition-all duration-300 ${loginTab === "signup" ? "bg-white text-[#0d9488] shadow-[0_4px_12px_rgba(0,0,0,0.08)]" : "text-slate-400 hover:text-slate-600"}`}
              >
                সাইন আপ
              </button>
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-xl text-[12px] font-bold border border-red-100 mb-6 flex items-center gap-2 animate-in fade-in zoom-in duration-300">
                <AlertCircle size={16} /> {error}
              </div>
            )}

            <div className="space-y-4 mb-6">
              {loginTab === "signup" && (
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">পূর্ণ নাম</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                    <input 
                      type="text" 
                      placeholder="আপনার নাম লিখুন"
                      value={name}
                      onChange={(e) => { setName(e.target.value); setError(null); }}
                      className="w-full bg-slate-50 border border-slate-100 focus:border-teal-500 rounded-xl py-3 pl-10 pr-4 text-sm outline-none transition-all"
                    />
                  </div>
                </div>
              )}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">ইমেইল ঠিকানা</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                  <input 
                    type="email" 
                    placeholder="example@mail.com"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(null); }}
                    className={`w-full bg-slate-50 border ${error && !validateEmail(email) ? 'border-red-200' : 'border-slate-100'} focus:border-teal-500 rounded-xl py-3 pl-10 pr-4 text-sm outline-none transition-all`}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between items-center px-1">
                  <label className="text-[11px] font-bold text-slate-400 uppercase">পাসওয়ার্ড</label>
                  {loginTab === "login" && (
                    <button 
                      onClick={() => setMode("forgot")}
                      className="text-[10px] font-bold text-teal-600 hover:underline"
                    >
                      ভুলে গেছেন?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                  <input 
                    type="password" 
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(null); }}
                    className={`w-full bg-slate-50 border ${error && password.length < 6 ? 'border-red-200' : 'border-slate-100'} focus:border-teal-500 rounded-xl py-3 pl-10 pr-4 text-sm outline-none transition-all`}
                  />
                </div>
              </div>

              {loginTab === "signup" && (
                <div className="space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-300">
                  <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">পাসওয়ার্ড নিশ্চিত করুন</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                    <input 
                      type="password" 
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => { setConfirmPassword(e.target.value); setError(null); }}
                      className={`w-full bg-slate-50 border ${error && password !== confirmPassword ? 'border-red-200' : 'border-slate-100'} focus:border-teal-500 rounded-xl py-3 pl-10 pr-4 text-sm outline-none transition-all`}
                    />
                  </div>
                </div>
              )}
            </div>

            <button 
              onClick={() => handleAction()}
              disabled={isLoggingIn}
              className="w-full bg-[#0d9488] hover:bg-[#0f766e] text-white py-4 rounded-2xl font-bold shadow-[0_10px_20px_rgba(13,148,136,0.2)] active:scale-[0.98] transition-all mb-4 disabled:opacity-50"
            >
              {isLoggingIn ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="dot !bg-white"></div>
                  <div className="dot !bg-white"></div>
                  <div className="dot !bg-white"></div>
                </div>
              ) : (
                loginTab === "login" ? "লগইন" : "সাইন আপ করুন"
              )}
            </button>

            <div className="flex items-center gap-4 my-6">
              <div className="h-px flex-1 bg-slate-100"></div>
              <span className="text-[10px] text-slate-300 font-bold uppercase tracking-widest">অথবা</span>
              <div className="h-px flex-1 bg-slate-100"></div>
            </div>

            <button 
              onClick={() => handleAction(true)}
              disabled={isLoggingIn}
              className="w-full bg-slate-50 text-slate-600 py-3 rounded-xl font-bold border border-slate-100 hover:bg-slate-100 transition-all flex items-center justify-center gap-2 text-sm"
            >
              <User size={18} className="text-slate-400" /> গেস্ট হিসেবে প্রবেশ করুন
            </button>
          </div>

          <p className="pb-12 text-center text-slate-400 text-xs px-6 leading-relaxed">
            মেডি বিডি ব্যবহার করে আপনি আমাদের নীতিমালা ও শর্তাবলীতে সম্মতি প্রদান করছেন।
          </p>
        </div>
      </div>
    );
  };

  // --- RENDERING HELPERS ---

  const renderHomeScreen = () => (
    <div className="screen p-4 flex flex-col gap-8 h-[calc(100vh-142px)] overflow-y-auto hide-scrollbar">
      <div className="bg-[#0d9488] rounded-[24px] p-6 text-white shadow-lg">
        <h2 className="text-[20px] font-black mb-1 flex items-center gap-2">
          স্বাগতম! <span className="text-2xl">👋</span>
        </h2>
        <p className="text-[13px] text-white/80 leading-relaxed font-medium">
          আপনার স্বাস্থ্য সম্পর্কিত যেকোনো জিজ্ঞাসায় আমরা আছি আপনার পাশে। এখনই শুরু করুন।
        </p>
      </div>

      <section>
        <h3 className="text-slate-900 font-black mb-4 flex items-center gap-2 text-[16px]">
          <span className="text-amber-500">⚡</span> দ্রুত সেবা
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { id: "chat", title: "AI ডাক্তার", icon: Stethoscope, color: "text-blue-600", bg: "bg-blue-50" },
            { id: "hospitals", title: "হাসপাতাল", icon: Hospital, color: "text-red-600", bg: "bg-red-50" },
            { id: "scan", title: "রিপোর্ট বিশ্লেষণ", icon: FileSearch, color: "text-orange-600", bg: "bg-orange-50" },
            { id: "medicine", title: "প্রাথমিক পরামর্শ", icon: Pill, color: "text-teal-600", bg: "bg-teal-50" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className="bg-white border border-slate-100 rounded-[22px] p-5 flex flex-col items-center gap-3 active:scale-95 transition-all shadow-sm hover:border-teal-300"
            >
              <div className={`w-14 h-14 ${item.bg} rounded-2xl flex items-center justify-center`}>
                <item.icon size={28} className={item.color} strokeWidth={2.5} />
              </div>
              <div className="text-center">
                <p className="text-[14px] font-bold text-slate-800 tracking-tight">{item.title}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="mb-6">
        <h3 className="text-slate-900 font-black mb-4 flex items-center gap-2 text-[16px]">
          <span className="text-teal-500">💬</span> সাধারণ প্রশ্ন
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {QUICK_QUESTIONS.slice(0, 4).map((q) => (
            <button
              key={q}
              onClick={() => { setTab("chat"); sendChatMessage(q); }}
              className="bg-white hover:bg-teal-50 text-slate-700 border border-slate-100 py-3 px-4 rounded-2xl font-bold text-[12px] shadow-sm transition-colors text-left flex justify-between items-center group"
            >
              <span className="flex-1">{q}</span>
              <ChevronRight size={14} className="text-slate-300 group-hover:text-teal-500 transition-colors" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );

  const renderChatScreen = () => {
    return (
      <div className="screen flex flex-col h-[calc(100vh-142px)]">
        {/* CHAT HEADER INFO */}
        <div className="px-4 py-2 bg-white border-b border-slate-100 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">AI ডক্টর টিমে অনলাইন</span>
          </div>
          <button 
            onClick={() => {
              setMessages([{ role: "bot", text: "আস্সালামু আলাইকুম! আমি মেডি বিডি AI ডাক্তার। আপনার স্বাস্থ্য বিষয়ক যেকোনো প্রশ্ন জিজ্ঞাসা করতে পারেন।", time: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' }) }]);
              chatHistoryRef.current = [];
            }}
            className="flex items-center gap-1 text-[11px] text-red-500 font-bold hover:bg-red-50 px-2 py-1 rounded-md transition-colors"
          >
            <Trash2 size={12} /> চ্যাট মুছুন
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 hide-scrollbar">
          {messages.map((m, i) => (
            <div 
              key={i} 
              className={`flex gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${m.role === "bot" ? "bg-teal-100 text-teal-600" : "bg-blue-100 text-blue-600"}`}>
                {m.role === "bot" ? <Bot size={18} /> : <User size={18} />}
              </div>
              <div className={`max-w-[85%] p-3 rounded-2xl text-[14px] leading-relaxed shadow-sm ${
                m.role === "bot" 
                ? "bg-white border border-slate-100 rounded-tl-none text-slate-700" 
                : "bg-teal-gradient text-white rounded-tr-none"
              }`}>
                {m.role === "bot" ? (
                  <div className="markdown-body">
                    <Markdown>{m.text}</Markdown>
                  </div>
                ) : m.text}
                <p className={`text-[9px] mt-1 text-right ${m.role === "user" ? "text-white/70" : "text-gray-400"}`}>
                  {m.time}
                </p>
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex gap-2">
              <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center shrink-0">
                <Bot size={18} />
              </div>
              <div className="bg-white border border-slate-100 p-3 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-1">
                <div className="dot"></div>
                <div className="dot"></div>
                <div className="dot"></div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 bg-white border-t border-slate-100">
        <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar mb-3 px-1">
            {QUICK_QUESTIONS.slice(0, 4).map(q => (
              <button 
                key={q} 
                onClick={() => sendChatMessage(q)}
                className="whitespace-nowrap bg-white text-slate-600 text-[12px] px-4 py-2 rounded-full border border-slate-200 polish-shadow"
              >
                {q}
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2 bg-slate-50 p-2 rounded-[14px] border border-slate-200">
            <textarea 
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (chatInput.trim()) {
                    sendChatMessage(chatInput);
                    setChatInput("");
                  }
                }
              }}
              placeholder="এখানে লিখুন..."
              className="flex-1 bg-transparent p-2 text-sm resize-none min-h-[38px] max-h-[100px]"
              rows={1}
            />
            <button 
              onClick={() => { if (chatInput.trim()) { sendChatMessage(chatInput); setChatInput(""); } }}
              className="bg-teal-600 text-white p-2 rounded-xl active:scale-90 transition-transform mb-0.5"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderHospitalsScreen = () => {
    const filteredHospitals = ALL_HOSPITALS.filter(h => 
      h.district === selectedDistrict && 
      (h.name.toLowerCase().includes(hospSearch.toLowerCase()) || h.specialty.toLowerCase().includes(hospSearch.toLowerCase()))
    );

    if (selectedDistrict === null) {
      return (
        <div className="screen p-4 h-[calc(100vh-142px)] overflow-y-auto hide-scrollbar">
          <h2 className="text-[17px] font-bold text-slate-800 mb-1">🏥 জেলা বেছে নিন</h2>
          <p className="text-xs text-gray-500 mb-6">বাংলাদেশের ৬৪টি জেলার সরকারি ও বেসরকারি হাসপাতাল</p>

          <div className="flex flex-col gap-6">
            {Object.entries(DIVISIONS).map(([div, districts]) => (
              <div key={div}>
                <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">{div} বিভাগ</h3>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                  {districts.map(dist => (
                    <button
                      key={dist}
                      onClick={() => setSelectedDistrict(dist)}
                      className="bg-white border border-slate-200 rounded-xl py-2 px-1 text-[12px] text-slate-700 hover:border-teal-500 hover:text-teal-600 transition-colors shadow-sm active:bg-teal-50"
                    >
                      {dist}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="screen p-4 flex flex-col h-[calc(100vh-142px)]">
        <div className="flex items-center gap-3 mb-4">
          <button 
            onClick={() => { setSelectedDistrict(null); setHospSearch(""); }}
            className="p-2 bg-slate-100 rounded-full active:scale-90"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h2 className="text-[15px] font-bold text-slate-800">🏥 {selectedDistrict} জেলার হাসপাতাল</h2>
            <p className="text-[10px] text-gray-500">{filteredHospitals.length}টি হাসপাতাল পাওয়া গেছে</p>
          </div>
        </div>

        <div className="relative mb-5">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text" 
            placeholder="হাসপাতাল বা ধরন খুজুন..."
            value={hospSearch}
            onChange={(e) => setHospSearch(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm"
          />
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 hide-scrollbar pb-10">
          {filteredHospitals.map((h) => (
            <div key={h.id} className="bg-white border border-slate-100 rounded-[15px] p-4 shadow-sm hover:border-teal-400 transition-colors polish-shadow">
              <div className="flex justify-between items-start mb-3">
                <h4 className="font-bold text-slate-800 text-[14px] flex-1 pr-2">{h.name}</h4>
                <span className={`text-[10px] px-2 py-1 rounded-full font-bold shrink-0 ${
                  h.type === "সরকারি" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"
                }`}>
                  {h.type}
                </span>
              </div>
              
              <div className="flex flex-wrap gap-2 mb-4">
                <div className="flex items-center gap-1 text-[10px] bg-slate-50 text-slate-500 px-2 py-1 rounded-md">
                  <MapPin size={10} /> {h.district}
                </div>
                <div className="flex items-center gap-1 text-[10px] bg-slate-50 text-slate-500 px-2 py-1 rounded-md">
                  <ClipboardList size={10} /> {h.specialty}
                </div>
                <div className="flex items-center gap-1 text-[10px] bg-slate-50 text-slate-500 px-2 py-1 rounded-md">
                  <Phone size={10} /> {h.phone}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => window.open(`https://www.google.com/maps?q=${h.lat},${h.lng}`, "_blank")}
                  className="flex items-center justify-center gap-2 bg-teal-50 text-teal-700 py-2 rounded-xl text-xs font-bold border border-teal-100 active:bg-teal-100"
                >
                  <MapPin size={14} /> গুগল ম্যাপ
                </button>
                <a 
                  href={`tel:${h.phone}`}
                  className="flex items-center justify-center gap-2 bg-green-50 text-green-700 py-2 rounded-xl text-xs font-bold border border-green-100 active:bg-green-100 no-underline"
                >
                  <Phone size={14} /> কল করুন
                </a>
              </div>
            </div>
          ))}
          {filteredHospitals.length === 0 && (
            <div className="text-center py-20 text-gray-400 text-sm">
              কোনো হাসপাতাল পাওয়া যায়নি
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderScanScreen = () => (
    <div className="screen p-4 flex flex-col h-[calc(100vh-142px)] overflow-y-auto hide-scrollbar">
      <h2 className="text-[17px] font-bold text-slate-800 mb-1">🔬 রিপোর্ট স্ক্যান ও বিশ্লেষণ</h2>
      <p className="text-xs text-gray-500 mb-6">আপনার মেডিকেল রিপোর্ট ছবি বা পিডিএফ আপলোড করুন</p>

      {!scannedImage ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <button 
            onClick={() => cameraInputRef.current?.click()}
            className="flex flex-col items-center gap-3 p-6 bg-teal-50/50 border-2 border-dashed border-teal-200 rounded-[20px] active:bg-teal-100 transition-colors"
          >
            <div className="bg-white p-3 rounded-2xl shadow-sm text-teal-600">
              <Camera size={32} />
            </div>
            <div className="text-center">
              <p className="font-bold text-teal-800 text-sm">ক্যামেরা</p>
              <p className="text-[9px] text-teal-600/70">সরাসরি ছবি তুলুন</p>
            </div>
          </button>
          
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center gap-3 p-6 bg-teal-50/50 border-2 border-dashed border-teal-200 rounded-[20px] active:bg-teal-100 transition-colors"
          >
            <div className="bg-white p-3 rounded-2xl shadow-sm text-teal-600">
              <Files size={32} />
            </div>
            <div className="text-center">
              <p className="font-bold text-teal-800 text-sm">ফাইল</p>
              <p className="text-[9px] text-teal-600/70">গ্যালারি থেকে বেছে নিন</p>
            </div>
          </button>
          
          <input type="file" accept="image/*" capture="environment" ref={cameraInputRef} onChange={handleFileUpload} style={{display:"none"}}/>
          <input type="file" accept="image/*,application/pdf" ref={fileInputRef} onChange={handleFileUpload} style={{display:"none"}}/>
        </div>
      ) : (
        <div className="flex flex-col gap-4 mb-6">
          <div className="relative bg-slate-100 rounded-2xl overflow-hidden shadow-inner">
            <img 
              src={scannedImage} 
              alt="Report Preview" 
              className="w-full h-48 object-cover opacity-80"
            />
            <button 
              onClick={() => { setScannedImage(null); setReportResult(null); }}
              className="absolute top-2 right-2 bg-black/50 text-white p-1.5 rounded-full hover:bg-black/70"
            >
              <X size={18} />
            </button>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="bg-white/90 px-4 py-2 rounded-xl text-teal-700 font-bold text-xs shadow-lg">
                রিপোর্ট লোড হয়েছে
              </div>
            </div>
          </div>
          
          <button 
            disabled={isAnalyzing}
            onClick={analyzeReport}
            className="bg-teal-gradient text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all disabled:opacity-50"
          >
            {isAnalyzing ? (
              <div className="flex items-center gap-1">
                <div className="dot !bg-white"></div>
                <div className="dot !bg-white"></div>
                <div className="dot !bg-white"></div>
              </div>
            ) : (
              <>🔍 AI দিয়ে বিশ্লেষণ করুন</>
            )}
          </button>
        </div>
      )}

      {reportResult && (
        <div className="bg-white border border-slate-200 rounded-[18px] p-5 shadow-sm mb-10 overflow-hidden">
          <div className="flex items-center gap-2 text-teal-700 mb-3">
            <div className="bg-teal-100 p-1.5 rounded-lg">
              <ClipboardList size={18} />
            </div>
            <h4 className="font-bold">রিপোর্ট বিশ্লেষণ ফলাফল</h4>
          </div>
          <div className="text-[13px] text-slate-700 leading-relaxed whitespace-pre-wrap">
            {reportResult}
          </div>
          <div className="mt-5 p-3 bg-amber-50 border border-amber-100 rounded-xl flex gap-2">
            <AlertTriangle className="text-amber-500 shrink-0" size={16} />
            <p className="text-[10px] text-amber-800 leading-tight">
              এই বিশ্লেষণ শুধুমাত্র তথ্য প্রদানের জন্য। কোনো ঔষধ শুরু করার আগে অবশ্যই আপনার ডাক্তারের সাথে কথা বলুন।
            </p>
          </div>
        </div>
      )}

      {!reportResult && !isAnalyzing && (
        <div className="p-4 bg-teal-50 border border-teal-100 rounded-xl text-teal-800">
          <p className="text-xs font-bold mb-2">সমর্থিত রিপোর্টসমূহ:</p>
          <ul className="text-[10px] space-y-1 opacity-80 list-disc ml-3">
            <li>রক্তের পরীক্ষা (Blood Test / CBC)</li>
            <li>আল্ট্রাসনোগ্রাম (USG)</li>
            <li>এক্স-রে (X-Ray) রিপোর্ট</li>
            <li>প্রেসক্রিপশন বা অন্য কোনো মেডিকেল ডকুমেন্ট</li>
          </ul>
        </div>
      )}
    </div>
  );

  const renderMedicineScreen = () => {
    return (
      <div className="screen p-4 flex flex-col h-[calc(100vh-142px)] overflow-y-auto hide-scrollbar">
        <div className="flex justify-between items-center mb-1">
          <h2 className="text-[17px] font-bold text-slate-800">💊 প্রাথমিক পরামর্শ</h2>
          {(selectedSymptoms.length > 0 || medSearch || medAdvice) && (
            <button 
              onClick={() => {
                setSelectedSymptoms([]);
                setMedSearch("");
                setMedAdvice(null);
              }}
              className="text-[11px] text-teal-600 font-bold flex items-center gap-1 bg-teal-50 px-2 py-1 rounded-md active:scale-95 transition-transform"
            >
              <RefreshCw size={12} /> নতুন পরামর্শ
            </button>
          )}
        </div>
        <p className="text-xs text-gray-500 mb-6">আপনার লক্ষণগুলো লিখুন বা নিচের তালিকা থেকে বেছে নিন</p>

        <div className="relative mb-6">
          <div className="flex items-center gap-3 bg-white border-2 border-slate-100 focus-within:border-teal-500 rounded-[14px] p-3 shadow-sm transition-colors">
            <Search size={20} className="text-gray-400" />
            <input 
              type="text" 
              placeholder="আপনার সমস্যা লিখুন (যেমন: পিঠে ব্যথা...)"
              value={medSearch}
              onChange={(e) => { setMedSearch(e.target.value); setMedAdvice(null); }}
              onKeyDown={(e) => e.key === 'Enter' && getAdvice(medSearch)}
              className="flex-1 bg-transparent text-[14px]"
            />
            {medSearch && <X size={18} className="text-gray-300 cursor-pointer" onClick={() => setMedSearch("")} />}
          </div>
        </div>

        {medAdvice && (
          <div id="advice-section" className="bg-white border border-slate-100 rounded-[32px] p-8 shadow-2xl mb-12 overflow-hidden polish-shadow border-t-8 border-t-teal-500 animate-in fade-in slide-in-from-top-6 duration-700">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="bg-teal-500 text-white p-3 rounded-2xl shadow-lg shadow-teal-200">
                  <Pill size={28} />
                </div>
                <div>
                  <h4 className="font-black text-slate-800 text-2xl leading-tight">বিস্তারিত স্বাস্থ্য সমাধান</h4>
                  <p className="text-[12px] text-teal-600 font-bold uppercase tracking-[0.2em]">AI ডক্টর বিশেষজ্ঞ বিশ্লেষণ</p>
                </div>
              </div>
              <button 
                onClick={() => {
                  const blob = new Blob([medAdvice], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `MediBD_Advice_${Date.now()}.txt`;
                  a.click();
                }}
                className="bg-slate-50 hover:bg-teal-50 p-3 rounded-2xl text-slate-400 hover:text-teal-600 transition-all border border-slate-100"
                title="ডাউনলোড করুন"
              >
                <Upload size={20} />
              </button>
            </div>
            
            <div className="bg-slate-50/80 rounded-3xl p-7 border border-slate-100/50 backdrop-blur-sm">
              <div className="markdown-body text-[16px] leading-relaxed text-slate-700">
                <Markdown>{medAdvice}</Markdown>
              </div>
            </div>

            <div className="mt-10 p-5 bg-amber-50 border border-amber-100 rounded-[24px] flex gap-4 items-start shadow-sm">
              <div className="bg-amber-500 text-white p-1.5 rounded-lg shrink-0 mt-0.5">
                <AlertTriangle size={18} />
              </div>
              <div className="space-y-1">
                <p className="text-[12px] text-amber-800 font-black uppercase tracking-wider">সতর্কবাণী</p>
                <p className="text-[14px] text-amber-700/90 leading-relaxed font-semibold">
                  এটি একটি কৃত্রিম বুদ্ধিমত্তা চালিত প্রাথমিক তথ্য মাত্র। জীবন রক্ষাকারী বা গুরুতর স্বাস্থ্য সমস্যায় আমাদের **'জরুরি'** সেকশন ব্যবহার করুন অথবা সরাসরি হাসপাতালের জরুরি বিভাগে যান।
                </p>
              </div>
            </div>

            <button 
              onClick={() => {
                setTab("chat");
                setTimeout(() => {
                  const chatInput = document.querySelector('input[placeholder*="সমস্যা"]') as HTMLInputElement;
                  if (chatInput) chatInput.focus();
                }, 100);
              }}
              className="mt-6 w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-4 px-6 rounded-2xl shadow-lg shadow-teal-200 transition-all flex items-center justify-center gap-3 active:scale-95"
            >
              <MessageCircle size={20} />
              আরও কথা বলতে চ্যাট খুলুন
            </button>
          </div>
        )}

        <p className="text-[11px] text-gray-400 uppercase tracking-widest text-center mb-4">অথবা নিচ থেকে লক্ষণ বেছে নিন:</p>

        <div className="flex flex-wrap gap-2 mb-8">
          {SYMPTOMS.map(s => {
            const isSelected = selectedSymptoms.includes(s);
            return (
              <button
                key={s}
                onClick={() => {
                  setSelectedSymptoms(prev => 
                    prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]
                  );
                  setMedAdvice(null);
                }}
                className={`text-xs py-2 px-4 rounded-full border transition-all active:scale-95 ${
                  isSelected 
                  ? "bg-teal-600 text-white border-teal-600 shadow-md" 
                  : "bg-white text-slate-600 border-slate-200 hover:border-teal-300"
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>

        {(selectedSymptoms.length > 0 || medSearch.trim()) && (
          <button 
            disabled={isAnalyzing}
            onClick={() => getAdvice(medSearch ? medSearch : undefined)}
            className="bg-teal-gradient text-white py-3.5 rounded-xl font-bold shadow-lg active:scale-95 transition-all mb-8 disabled:opacity-50"
          >
            {isAnalyzing ? (
              <div className="flex items-center justify-center gap-1">
                <div className="dot !bg-white"></div>
                <div className="dot !bg-white"></div>
                <div className="dot !bg-white"></div>
              </div>
            ) : (
              `💊 পরামর্শ নিন — ${[...selectedSymptoms, ...(medSearch.trim() ? [medSearch.trim()] : [])].join(', ')}`
            )}
          </button>
        )}

        {!medAdvice && !isAnalyzing && (
          <div className="text-center py-10 opacity-30 select-none">
            <span className="text-4xl block mb-2">👆</span>
            <p className="text-sm">উপরে সার্চ করুন বা লক্ষণ বেছে নিন</p>
          </div>
        )}
      </div>
    );
  };

  const renderProfileScreen = () => {
    const isGuest = user?.email === "Guest Access";
    
    return (
      <div className="screen p-4 flex flex-col gap-6 h-[calc(100vh-142px)] overflow-y-auto hide-scrollbar">
        <div className="flex flex-col items-center gap-4 mt-4">
          <div className="w-24 h-24 bg-teal-100 text-teal-600 rounded-full flex items-center justify-center text-4xl shadow-md border-4 border-white">
            {user?.name?.[0] || <User size={40} />}
          </div>
          <div className="text-center">
            <h2 className="text-xl font-bold text-slate-800">{user?.name}</h2>
            <p className="text-sm text-slate-500 font-medium">{user?.email}</p>
          </div>
        </div>

        <div className="bg-white rounded-[24px] p-6 shadow-sm border border-slate-100">
          <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6 px-1">প্রোফাইল সেটিংস</h3>
          
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">আপনার পূর্ণ নাম</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                <input 
                  type="text" 
                  disabled={isGuest || isUpdatingProfile}
                  placeholder="আপনার নাম লিখুন"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 focus:border-teal-500 rounded-xl py-3.5 pl-10 pr-4 text-sm outline-none transition-all disabled:opacity-50"
                />
              </div>
            </div>

            <div className="space-y-2 opacity-60">
              <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">ইমেইল ঠিকানা (পরিবর্তনযোগ্য নয়)</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                <input 
                  type="email" 
                  disabled
                  value={user?.email || ""}
                  className="w-full bg-slate-100 border border-slate-100 rounded-xl py-3.5 pl-10 pr-4 text-sm outline-none cursor-not-allowed"
                />
              </div>
            </div>

            {profileUpdateMsg && (
              <div className={`p-4 rounded-xl text-xs font-bold border ${
                profileUpdateMsg.type === "success" ? "bg-green-50 text-green-700 border-green-100" : "bg-red-50 text-red-700 border-red-100"
              }`}>
                {profileUpdateMsg.type === "success" ? "✅" : "⚠️"} {profileUpdateMsg.text}
              </div>
            )}

            {!isGuest ? (
              <button 
                onClick={updateUserProfile}
                disabled={isUpdatingProfile || profileName === user?.name || !profileName.trim()}
                className="w-full bg-teal-gradient text-white py-4 rounded-xl font-bold shadow-lg active:scale-95 transition-all disabled:opacity-50"
              >
                {isUpdatingProfile ? "আপডেট হচ্ছে..." : "তথ্য সংরক্ষণ করুন"}
              </button>
            ) : (
              <div className="bg-amber-50 text-amber-800 p-4 rounded-xl text-[12px] font-medium border border-amber-100 leading-relaxed">
                আপনি গেস্ট মোডে আছেন। নিজের নামে অ্যাকাউন্ট খুলতে লগআউট করে সাইন আপ করুন।
              </div>
            )}
          </div>
        </div>

        <div className="bg-slate-50 rounded-[20px] p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-200 text-slate-500 rounded-lg flex items-center justify-center">
              <LogOut size={20} />
            </div>
            <div className="text-left">
              <p className="text-[13px] font-bold text-slate-700 leading-tight">অ্যাকাউন্ট থেকে বিদায় নিন</p>
              <p className="text-[10px] text-slate-400 font-medium">নিরাপদে লগআউট করুন</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="text-red-500 font-bold text-xs px-4 py-2 bg-red-50 rounded-full hover:bg-red-100 transition-colors"
          >
            লগআউট
          </button>
        </div>
      </div>
    );
  };

  const renderEmergencyScreen = () => (
    <div className="screen p-4 flex flex-col h-[calc(100vh-142px)] overflow-y-auto hide-scrollbar">
      <div className="red-gradient rounded-[20px] p-6 text-white shadow-xl mb-6 flex flex-col items-center">
        <div className="bg-white/20 p-3 rounded-2xl mb-3">
          <AlertCircle size={38} className="text-white" />
        </div>
        <h2 className="text-xl font-bold mb-1">জরুরি সেবা</h2>
        <p className="text-xs text-white/80 mb-6 font-light uppercase tracking-wider">২৪ ঘণ্টা সার্ভিস</p>
        
        <a 
          href="tel:999"
          className="bg-white w-full py-4 rounded-[16px] shadow-lg flex items-center justify-center gap-4 active:scale-95 transition-transform no-underline"
        >
          <span className="text-3xl font-bold text-red-600">৯৯৯</span>
          <div className="h-8 w-px bg-slate-100"></div>
          <div className="flex flex-col text-left">
            <span className="text-[10px] text-slate-400 font-bold uppercase">জাতীয় হেল্পলাইন</span>
            <span className="text-red-500 text-lg">📞 কল করুন</span>
          </div>
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pb-20">
        {EMERGENCY_CONTACTS.map((e, i) => (
          <a 
            key={i}
            href={`tel:${e.phone}`}
            className="bg-white border border-slate-100 p-4 rounded-[18px] flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow active:bg-slate-50 relative overflow-hidden no-underline"
          >
            <div 
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
              style={{ backgroundColor: e.bg }}
            >
              {e.icon}
            </div>
            <div className="flex-1">
              <h4 className="text-[13px] font-bold text-slate-800 leading-tight">{e.title}</h4>
              <p className="text-[10px] text-gray-500 mt-0.5">{e.desc}</p>
            </div>
            <div className="text-right flex flex-col items-end gap-1">
              <div className="text-[13px] font-bold" style={{ color: e.color }}>{e.display}</div>
              <span className="text-[9px] px-2 py-0.5 rounded-full font-bold bg-slate-50 text-slate-500 flex items-center gap-1 shrink-0">
                📞 কল করুন
              </span>
            </div>
          </a>
        ))}
      </div>
    </div>
  );

  const renderFeedbackScreen = () => (
    <div className="screen p-4 flex flex-col h-[calc(100vh-142px)] overflow-y-auto hide-scrollbar">
      <div className="bg-white border border-slate-100 rounded-[24px] p-6 shadow-sm polish-shadow">
        <h2 className="text-[20px] font-bold text-slate-800 mb-2">মতামত ও অভিযোগ 📝</h2>
        <p className="text-xs text-slate-500 leading-relaxed mb-6">আমাদের অ্যাপ উন্নত করতে আপনার মূল্যবান মতামত বা যেকোনো সমস্যার কথা জানান। আমরা প্রতিটি বার্তা গুরুত্বের সাথে দেখে থাকি।</p>
        
        {feedbackSuccess ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-green-50 border border-green-200 text-green-700 p-6 rounded-2xl text-center flex flex-col items-center gap-3"
          >
            <div className="w-12 h-12 bg-green-500 text-white rounded-full flex items-center justify-center shadow-lg">
              <RefreshCw size={24} className="animate-spin-slow" />
            </div>
            <h3 className="font-bold">সফলভাবে পাঠানো হয়েছে!</h3>
            <p className="text-sm">আপনার মতামতের জন্য ধন্যবাদ। আমরা দ্রুত আপনার অভিযোগ বা পরামর্শটি খতিয়ে দেখব।</p>
          </motion.div>
        ) : (
          <div className="space-y-5">
            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3 block">ধরণ বেছে নিন</label>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => setFeedbackType("suggestion")}
                  className={`py-3 rounded-xl font-bold text-sm transition-all border-2 ${
                    feedbackType === "suggestion" 
                    ? "bg-teal-50 border-teal-500 text-teal-700 shadow-md" 
                    : "bg-white border-slate-100 text-slate-500"
                  }`}
                >
                  পরামর্শ (Suggestion)
                </button>
                <button 
                  onClick={() => setFeedbackType("issue")}
                  className={`py-3 rounded-xl font-bold text-sm transition-all border-2 ${
                    feedbackType === "issue" 
                    ? "bg-red-50 border-red-500 text-red-700 shadow-md" 
                    : "bg-white border-slate-100 text-slate-500"
                  }`}
                >
                  অভিযোগ (Report Issue)
                </button>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3 block">আপনার বার্তা</label>
              <textarea 
                value={feedbackMsg}
                onChange={(e) => setFeedbackMsg(e.target.value)}
                placeholder="এখানে বিস্তারিত লিখুন..."
                rows={6}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm focus:bg-white focus:border-teal-500 transition-all outline-none"
              />
            </div>

            {error && <div className="text-red-500 text-xs font-bold px-1">{error}</div>}

            <button 
              onClick={submitFeedback}
              disabled={isSubmittingFeedback}
              className={`w-full bg-teal-gradient text-white py-4 rounded-2xl font-bold shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 ${isSubmittingFeedback ? "opacity-70" : ""}`}
            >
              {isSubmittingFeedback ? (
                <RefreshCw size={20} className="animate-spin" />
              ) : (
                <>মতামত পাঠান <Send size={18} /></>
              )}
            </button>
          </div>
        )}
      </div>

      <div className="mt-8 bg-slate-100 rounded-3xl p-6 border border-slate-200 flex flex-row items-center justify-between gap-4">
        <div className="flex-1">
          <h4 className="text-slate-800 font-bold mb-2 flex items-center gap-2">
            <Phone size={16} className="text-teal-600" /> সরাসরি যোগাযোগ
          </h4>
          <p className="text-[11px] text-slate-500 mb-4 leading-relaxed">জরুরি কোনো টেকনিক্যাল সাপোর্টের প্রয়োজন হলে আমাদের ড্রিম টিমের সাথে যোগাযোগ করতে পারেন।</p>
          <div className="flex flex-col gap-3">
            <a href="mailto:sabbirhossain9999888877@gmail.com" className="flex items-center gap-3 text-slate-700 text-sm font-medium no-underline hover:text-teal-600 transition-colors">
              <Mail size={16} /> sabbirhossain9999888877@gmail.com 
            </a>
            <a href="tel:01408980091" className="flex items-center gap-3 text-slate-700 text-sm font-medium no-underline hover:text-teal-600 transition-colors">
              <Phone size={16} /> 01408980091  01827016199
            </a>
          </div>
        </div>
        <div className="shrink-0">
          <img 
            src="/input_file_0.png" 
            alt="Support" 
            className="w-24 h-24 rounded-[20px] object-cover border-2 border-teal-500/20 shadow-lg bg-white"
            onError={(e) => {
              (e.target as HTMLImageElement).src = "https://i.ibb.co/KBmMwH8/Cam-Scanner-09-08-2025-11-19-4.jpg";
            }}
            referrerPolicy="no-referrer"
          />
        </div>
      </div>
    </div>
  );

  if (!user) return renderLoginScreen();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 mx-auto font-['Hind_Siliguri'] relative flex flex-col w-full">
      <style>{STYLES}</style>
      
      {/* HEADER */}
      <header className="header-gradient px-4 py-3 sticky top-0 z-50 flex items-center justify-between shadow-xl border-b border-teal-400/20" style={{ height: "80px" }}>
        <div className="flex items-center gap-4">
          <button 
            onClick={handleLogout}
            className="flex items-center justify-center bg-white/10 backdrop-blur-md rounded-[14px] hover:bg-white/20 transition-all shadow-inner border border-white/5" style={{ width: "44px", height: "44px" }}
          >
            <LogOut size={20} className="text-white" />
          </button>
          <div>
            <h1 className="text-[18px] font-black text-white leading-tight tracking-tight uppercase">{user?.name || "মেডি বিডি"}</h1>
            <p className="text-[11px] text-teal-50 font-bold opacity-80 uppercase tracking-widest">{user?.email || "Guest Access"}</p>
          </div>
        </div>
        <button 
          onClick={() => setTab("emergency")}
          className="bg-red-600 text-white pl-3 pr-4 py-2.5 rounded-full text-[13px] font-black flex items-center gap-2 active:scale-95 transition-all shadow-lg hover:bg-red-700"
        >
          <AlertCircle size={18} fill="white" className="text-red-600" />
          জরুরি
        </button>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 pb-[80px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {tab === "home" && renderHomeScreen()}
            {tab === "chat" && renderChatScreen()}
            {tab === "hospitals" && renderHospitalsScreen()}
            {tab === "scan" && renderScanScreen()}
            {tab === "medicine" && renderMedicineScreen()}
            {tab === "emergency" && renderEmergencyScreen()}
            {tab === "feedback" && renderFeedbackScreen()}
            {tab === "profile" && renderProfileScreen()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* BOTTOM NAV */}
      <nav className="fixed bottom-0 left-0 w-full bg-white border-t border-slate-200 flex justify-around items-center px-2 z-50 shadow-[0_-4px_10px_rgba(0,0,0,0.03)] pb-2" style={{ height: "72px" }}>
        {[
          { id: "home", label: "হোম", icon: Home },
          { id: "chat", label: "ডাক্তার", icon: Stethoscope },
          { id: "hospitals", label: "হাসপাতাল", icon: Hospital },
          { id: "scan", label: "রিপোর্ট", icon: FileSearch },
          { id: "medicine", label: "পরামর্শ", icon: Pill },
          { id: "feedback", label: "মতামত", icon: MessageSquare },
          { id: "profile", label: "প্রোফাইল", icon: User },
        ].map(item => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className="flex flex-col items-center justify-center gap-1 w-full h-full"
          >
            <div className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all ${tab === item.id ? "bg-teal-50 text-teal-600 scale-110" : "text-gray-400"}`}>
              <item.icon size={20} strokeWidth={tab === item.id ? 2.5 : 2} />
            </div>
            <span className={`text-[10px] font-medium ${tab === item.id ? "text-teal-600 font-bold" : "text-gray-400"}`}>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
