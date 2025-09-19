import React, { useEffect, useRef, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AuthContext } from "./App";
import { FiBriefcase, FiUser, FiLogIn, FiLoader, FiAlertTriangle, FiArrowDown, FiShield, FiCpu, FiMessageSquare, FiCalendar, FiFileText, FiChevronDown, FiArrowRight, FiLock } from "react-icons/fi";

gsap.registerPlugin(ScrollTrigger);

// --- Google Icon SVG ---
const GoogleIcon = () => (
    <svg className="w-5 h-5 mr-3" viewBox="0 0 48 48">
        <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12s5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"></path>
        <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"></path>
        <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.222,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"></path>
        <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.574l6.19,5.238C42.022,35.244,44,30.036,44,24C44,22.659,43.862,21.35,43.611,20.083z"></path>
    </svg>
);

// --- Reusable UI Components ---
const Header = ({ onLoginClick }) => (
    <nav className="fixed top-0 left-0 right-0 bg-white bg-opacity-80 backdrop-blur-md shadow-md z-50 header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-20">
                <div className="flex-shrink-0"><span className="text-2xl font-bold text-gray-800">Clinical Copilot</span></div>
                <div className="hidden md:block"><button onClick={onLoginClick} className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors duration-300">Login / Sign Up</button></div>
            </div>
        </div>
    </nav>
);

const LoginModal = ({ onClose }) => {
    const { setAuth } = useContext(AuthContext);
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('doctor');
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);
    const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);

    const handleGoogleSignIn = () => setIsGoogleModalOpen(true);
    const handleAccountSelect = (user) => { setSelectedUser(user); setIsGoogleModalOpen(false); setIsRoleModalOpen(true); };
    const handleRoleSelect = (role) => {
        setAuth({ username: selectedUser.email, password: "password", role });
        setIsRoleModalOpen(false);
        onClose();
        navigate(role === "doctor" ? "/doctor" : "/patient");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);
        try {
            const headers = new Headers();
            headers.append("Authorization", "Basic " + btoa(username + ":" + password));
            const response = await fetch("http://127.0.0.1:8000/login", { headers });
            if (!response.ok) throw new Error("Invalid credentials or role mismatch.");
            const data = await response.json();
            if (data.role !== activeTab) throw new Error(`You are not registered as a ${activeTab}.`);
            setAuth({ username, password, role: data.role });
            onClose();
            navigate(data.role === "doctor" ? "/doctor" : "/patient");
        } catch (err) { setError(err.message); } finally { setIsLoading(false); }
    };
    
    const theme = activeTab === 'doctor' ? 'blue' : 'teal';

    return (
        <>
            {isGoogleModalOpen && <GoogleAccountSelectorModal onSelect={handleAccountSelect} onClose={() => setIsGoogleModalOpen(false)} />}
            {isRoleModalOpen && <RoleSelectionModal user={selectedUser} onSelectRole={handleRoleSelect} onClose={() => setIsRoleModalOpen(false)} />}
            <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50" onClick={onClose}>
                <div className="w-full max-w-xl mx-auto bg-white rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
                    <div className="flex">
                        <button onClick={() => setActiveTab('doctor')} className={`w-1/2 py-4 text-lg font-semibold transition-colors duration-300 ${activeTab === 'doctor' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}>Doctor Login</button>
                        <button onClick={() => setActiveTab('patient')} className={`w-1/2 py-4 text-lg font-semibold transition-colors duration-300 ${activeTab === 'patient' ? 'bg-teal-600 text-white' : 'bg-gray-200 text-gray-700'}`}>Patient Login</button>
                    </div>
                    <div className="p-8 md:p-12">
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div>
                                <label htmlFor="username-modal" className="block text-sm font-medium text-gray-700">Username</label>
                                <input id="username-modal" type="text" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="doctor1 or patient1" className={`mt-1 block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-${theme}-500`} />
                            </div>
                            <div>
                                <label htmlFor="password-modal" className="block text-sm font-medium text-gray-700">Password</label>
                                <input id="password-modal" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="password" className={`mt-1 block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-${theme}-500`} />
                            </div>
                            {error && <div className="flex items-center space-x-2 bg-red-50 text-red-700 p-3 rounded-lg text-sm"><FiAlertTriangle /><span>{error}</span></div>}
                            <div>
                                <button type="submit" disabled={isLoading} className={`w-full flex justify-center items-center py-3 px-4 rounded-lg shadow-sm text-base font-medium text-white bg-${theme}-600 hover:bg-${theme}-700 disabled:bg-gray-400`}>
                                    {isLoading ? <FiLoader className="animate-spin" /> : <><FiLogIn className="mr-2" /><span>Sign In as {activeTab === 'doctor' ? 'Doctor' : 'Patient'}</span></>}
                                </button>
                            </div>
                        </form>
                        <div className="my-6 flex items-center"><div className="flex-grow border-t border-gray-300"></div><span className="flex-shrink mx-4 text-gray-500">Or</span><div className="flex-grow border-t border-gray-300"></div></div>
                        <button onClick={handleGoogleSignIn} className="w-full flex justify-center items-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm text-base font-medium text-gray-700 bg-white hover:bg-gray-50"><GoogleIcon />Sign in with Google</button>
                    </div>
                </div>
            </div>
        </>
    );
};
const GoogleAccountSelectorModal = ({ onSelect, onClose }) => {
    const mockAccounts = [ { name: "Maria Garcia", email: "patient1", avatar: "MG" }, { name: "Dr. Evelyn Reed", email: "doctor1", avatar: "ER" } ];
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]" onClick={onClose}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-sm" onClick={e => e.stopPropagation()}>
                <div className="p-6 border-b"><h2 className="text-xl font-semibold text-gray-800">Choose an account</h2></div>
                <div className="p-4">
                    {mockAccounts.map(acc => (
                        <div key={acc.email} onClick={() => onSelect(acc)} className="flex items-center p-3 rounded-lg hover:bg-gray-100 cursor-pointer">
                            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center font-bold text-gray-600 mr-4">{acc.avatar}</div>
                            <div><p className="font-semibold text-gray-800">{acc.name}</p><p className="text-sm text-gray-500">{acc.email}</p></div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
const RoleSelectionModal = ({ user, onSelectRole, onClose }) => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]" onClick={onClose}>
        <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-sm text-center" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">Welcome, {user.name}!</h2>
            <p className="text-gray-600 mb-6">Please select your role to proceed.</p>
            <div className="space-y-4">
                <button onClick={() => onSelectRole('doctor')} className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors">Log in as a Doctor</button>
                <button onClick={() => onSelectRole('patient')} className="w-full bg-teal-600 text-white py-3 rounded-lg font-semibold hover:bg-teal-700 transition-colors">Log in as a Patient</button>
            </div>
        </div>
    </div>
);
const FeatureCard = ({ icon, title, children }) => (
    <div className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-300 feature-card">
        <div className="flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 mb-6">{React.cloneElement(icon, { className: "text-blue-600 text-3xl" })}</div>
        <h3 className="text-xl font-bold text-gray-800 mb-3">{title}</h3>
        <p className="text-gray-600 leading-relaxed">{children}</p>
    </div>
);
const HowItWorksStep = ({ icon, title, description, isLast = false }) => (
    <div className="flex items-start step">
        <div className="flex flex-col items-center mr-6"><div className="bg-teal-500 text-white rounded-full h-12 w-12 flex items-center justify-center">{icon}</div>{!isLast && <div className="w-px h-24 bg-gray-300 mt-2"></div>}</div>
        <div><h3 className="text-xl font-bold text-gray-800 mb-2">{title}</h3><p className="text-gray-600">{description}</p></div>
    </div>
);
const TestimonialCard = ({ quote, name, role, image }) => (
    <div className="bg-white p-8 rounded-2xl shadow-lg testimonial-card">
        <img src={image} alt={name} className="w-16 h-16 rounded-full mx-auto mb-6 border-4 border-gray-200"/>
        <p className="text-gray-600 italic mb-6 text-center">"{quote}"</p>
        <div className="text-center"><p className="font-bold text-gray-800">{name}</p><p className="text-sm text-teal-600 font-medium">{role}</p></div>
    </div>
);
const FAQItem = ({ question, answer }) => {
    const contentRef = useRef(null);
    const [isOpen, setIsOpen] = useState(false);
    const toggleAccordion = () => {
        setIsOpen(!isOpen);
        gsap.to(contentRef.current, { height: isOpen ? 0 : "auto", duration: 0.4, ease: "power3.inOut" });
    };
    return (
        <div className="border-b border-gray-200 py-6">
            <button onClick={toggleAccordion} className="w-full flex justify-between items-center text-left">
                <h4 className="text-lg font-semibold text-gray-800">{question}</h4>
                <FiChevronDown className={`transform transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            <div ref={contentRef} className="h-0 overflow-hidden"><p className="text-gray-600 mt-4 pr-4">{answer}</p></div>
        </div>
    );
};

// --- NEW COMPONENTS ---
const TechnologyCard = ({ icon, title, children }) => (
    <div className="bg-gray-800 p-8 rounded-2xl technology-card">
        <div className="flex items-center justify-center h-16 w-16 rounded-full bg-blue-500 mb-6">{icon}</div>
        <h3 className="text-xl font-bold text-white mb-3">{title}</h3>
        <p className="text-gray-400 leading-relaxed">{children}</p>
    </div>
);
const ProfessionalCard = ({ name, specialty, image }) => (
    <div className="text-center professional-card">
        <img src={image} alt={name} className="w-32 h-32 rounded-full mx-auto mb-4 border-4 border-teal-500"/>
        <h4 className="text-xl font-bold text-gray-800">{name}</h4>
        <p className="text-teal-600">{specialty}</p>
    </div>
);

export default function LandingPage() {
    const main = useRef();
    const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

    useEffect(() => {
        const ctx = gsap.context(() => {
            gsap.timeline().from(".header", { duration: 1, y: -100, opacity: 0, ease: "power3.out", delay: 0.5 }).from(".hero-title", { duration: 1, y: 30, opacity: 0, ease: "power3.out" }, "-=0.5").from(".hero-subtitle", { duration: 1, y: 30, opacity: 0, ease: "power3.out" }, "-=0.8").from(".scroll-indicator", { duration: 1, y: -20, opacity: 0, ease: "power3.out" }, "-=0.5");
            gsap.to(".scroll-indicator", { y: 10, repeat: -1, yoyo: true, ease: "sine.inOut", duration: 1.5 });
            gsap.from(".feature-card", { scrollTrigger: { trigger: ".features-grid", start: "top 80%" }, duration: 0.8, y: 50, opacity: 0, stagger: 0.2, ease: "power3.out" });
            gsap.from(".technology-card", { scrollTrigger: { trigger: ".technology-section", start: "top 80%" }, duration: 0.8, y: 50, opacity: 0, stagger: 0.2, ease: "power3.out" });
            gsap.from(".how-it-works .step", { scrollTrigger: { trigger: ".how-it-works", start: "top 70%" }, duration: 0.8, x: -50, opacity: 0, stagger: 0.3, ease: "power3.out" });
            gsap.from(".professional-card", { scrollTrigger: { trigger: ".professionals-section", start: "top 80%" }, duration: 0.8, scale: 0.8, opacity: 0, stagger: 0.2, ease: "back.out(1.7)" });
            gsap.from(".testimonial-card", { scrollTrigger: { trigger: ".testimonials-section", start: "top 70%" }, duration: 1, scale: 0.9, opacity: 0, stagger: 0.2, ease: "elastic.out(1, 0.75)" });
            gsap.from(".cta-section", { scrollTrigger: { trigger: ".cta-section", start: "top 80%" }, duration: 1, y: 50, opacity: 0, ease: "power3.out" });
        }, main);
        return () => ctx.revert();
    }, []);

    return (
        <div ref={main} className="min-h-screen bg-gray-50 font-sans text-gray-800">
            {isLoginModalOpen && <LoginModal onClose={() => setIsLoginModalOpen(false)} />}
            <Header onLoginClick={() => setIsLoginModalOpen(true)} />
            <header className="relative h-screen text-center flex flex-col justify-center items-center px-4 text-white overflow-hidden">
                <video autoPlay loop muted className="absolute top-0 left-0 w-full h-full object-cover z-0"><source src="https://videos.pexels.com/video-files/3209828/3209828-hd_1920_1080_25fps.mp4" type="video/mp4" /></video>
                <div className="absolute inset-0 bg-black bg-opacity-50 z-10"></div>
                <div className="max-w-4xl mx-auto relative z-20"><h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-6 hero-title">Smarter Healthcare Starts Here.</h1><p className="text-lg md:text-xl max-w-2xl mx-auto mb-12 hero-subtitle">Welcome to Clinical Copilot, a seamless platform for better health outcomes.</p></div>
                <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 scroll-indicator"><FiArrowDown size={32} className="text-white"/></div>
            </header>
            <section id="features" className="py-20 md:py-28 px-4 bg-white">
                <div className="max-w-6xl mx-auto">
                    <div className="text-center mb-16"><h2 className="text-3xl md:text-4xl font-bold text-gray-900">A Platform Built for Modern Medicine</h2><p className="text-lg text-gray-600 mt-4 max-w-2xl mx-auto">Discover the tools that empower both doctors and patients.</p></div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 features-grid">
                        <FeatureCard icon={<FiCpu />} title="AI-Powered Insights">Leverage advanced AI to analyze clinical data, providing doctors with potential diagnoses and treatment recommendations.</FeatureCard>
                        <FeatureCard icon={<FiShield />} title="Secure & Private">Your health data is protected with industry-leading encryption and privacy standards, ensuring complete confidentiality.</FeatureCard>
                        <FeatureCard icon={<FiMessageSquare />} title="Seamless Communication">A secure messaging portal for doctors and patients to communicate effectively regarding appointments and follow-ups.</FeatureCard>
                    </div>
                </div>
            </section>
            <section className="py-20 md:py-28 px-4 bg-gray-900 technology-section">
                <div className="max-w-6xl mx-auto text-center">
                    <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Powered by Cutting-Edge Technology</h2>
                    <p className="text-lg text-gray-400 max-w-2xl mx-auto mb-16">We use the latest advancements in AI and data security to provide a reliable and intelligent platform.</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                        <TechnologyCard icon={<FiCpu size={32} className="text-white"/>} title="Advanced Machine Learning">Our clinical copilot is built on sophisticated models trained on vast medical datasets to provide accurate and relevant insights.</TechnologyCard>
                        <TechnologyCard icon={<FiLock size={32} className="text-white"/>} title="End-to-End Encryption">All data, from patient records to doctor-patient communications, is encrypted at rest and in transit, ensuring HIPAA-level security.</TechnologyCard>
                    </div>
                </div>
            </section>
            <section className="py-20 md:py-28 px-4 bg-white how-it-works">
                <div className="max-w-3xl mx-auto">
                    <div className="text-center mb-16"><h2 className="text-3xl md:text-4xl font-bold text-gray-900">Effortless for Everyone</h2><p className="text-lg text-gray-600 mt-4">A simple, streamlined process from start to finish.</p></div>
                    <div className="flex flex-col items-center">
                        <HowItWorksStep icon={<FiUser />} title="Create Your Account">Patients and Doctors can sign up in minutes and get immediate access to our secure platform.</HowItWorksStep>
                        <HowItWorksStep icon={<FiCalendar />} title="Book or Manage Appointments">Patients easily find doctors and book appointments. Doctors manage their schedules with our intuitive calendar.</HowItWorksStep>
                        <HowItWorksStep icon={<FiFileText />} title="Access Health Records">Update and view your medical history, prescriptions, and lab results all in one secure location.</HowItWorksStep>
                        <HowItWorksStep icon={<FiCpu />} title="Leverage AI Assistance" isLast={true}>Consult our AI for clinical recommendations (doctors) or general health queries (patients).</HowItWorksStep>
                    </div>
                </div>
            </section>
            <section className="py-20 md:py-28 px-4 bg-gray-50 professionals-section">
                <div className="max-w-6xl mx-auto text-center">
                    <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-16">Meet Our Featured Professionals</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                        <ProfessionalCard name="Dr. Evelyn Reed" specialty="General Practitioner" image="https://placehold.co/128x128/E2E8F0/4A5568?text=ER"/>
                        <ProfessionalCard name="Dr. Marcus Chen" specialty="Cardiologist" image="https://placehold.co/128x128/E2E8F0/4A5568?text=MC"/>
                        <ProfessionalCard name="Dr. Sofia Patel" specialty="Pediatrician" image="https://placehold.co/128x128/E2E8F0/4A5568?text=SP"/>
                    </div>
                </div>
            </section>
            <section className="py-20 md:py-28 px-4 bg-white testimonials-section">
                <div className="max-w-6xl mx-auto">
                    <div className="text-center mb-16"><h2 className="text-3xl md:text-4xl font-bold text-gray-900">Trusted by Professionals and Patients</h2></div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                        <TestimonialCard quote="This platform has revolutionized how I manage my patient appointments. The AI copilot is a game-changer for quick differential diagnoses." name="Dr. Evelyn Reed" role="General Practitioner" image="https://placehold.co/100x100/E2E8F0/4A5568?text=ER" />
                        <TestimonialCard quote="Finally, all my medical records and appointments are in one easy-to-use place. Booking a follow-up has never been simpler." name="John Smith" role="Patient" image="https://placehold.co/100x100/E2E8F0/4A5568?text=JS" />
                        <TestimonialCard quote="The ability to quickly consult the AI on complex cases saves me valuable time and adds an extra layer of confidence to my decisions." name="Dr. Marcus Chen" role="Cardiologist" image="https://placehold.co/100x100/E2E8F0/4A5568?text=MC" />
                    </div>
                </div>
            </section>
            <section className="py-20 md:py-28 px-4 bg-gray-100">
                <div className="max-w-3xl mx-auto">
                    <div className="text-center mb-16"><h2 className="text-3xl md:text-4xl font-bold text-gray-900">Frequently Asked Questions</h2></div>
                    <FAQItem question="Is my health information secure?" answer="Absolutely. We use state-of-the-art, HIPAA-compliant encryption and security protocols to ensure your data is always protected and confidential." />
                    <FAQItem question="How does the AI assistant work?" answer="Our AI is trained on a vast and anonymized medical dataset. For doctors, it provides clinical suggestions based on patient data. For patients, it answers general health questions but does not provide medical advice." />
                    <FAQItem question="Can I upload documents like lab results?" answer="Yes, the patient dashboard includes a feature to securely upload and store important medical documents, such as prescriptions and lab results, for easy access." />
                </div>
            </section>
             <section className="py-20 md:py-28 bg-blue-600 text-white cta-section">
                <div className="max-w-3xl mx-auto text-center">
                    <h2 className="text-3xl md:text-4xl font-bold mb-6">Ready to Experience Smarter Healthcare?</h2>
                    <p className="text-lg text-blue-200 mb-8">Join the Clinical Copilot community today and take the first step towards a more intelligent and streamlined healthcare journey.</p>
                    <button onClick={() => { const section = document.getElementById('login-portal'); if (section) section.scrollIntoView({ behavior: 'smooth' }); }} className="bg-white text-blue-600 px-8 py-4 rounded-lg font-bold text-lg hover:bg-gray-200 transition-colors">Get Started Now</button>
                </div>
            </section>
            <footer className="bg-gray-800 text-white">
                <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                        <div><h3 className="font-bold mb-4">Platform</h3><ul className="space-y-2 text-gray-400"><li>For Doctors</li><li>For Patients</li><li>Features</li></ul></div>
                        <div><h3 className="font-bold mb-4">Resources</h3><ul className="space-y-2 text-gray-400"><li>Blog</li><li>FAQ</li><li>Security</li></ul></div>
                        <div><h3 className="font-bold mb-4">Company</h3><ul className="space-y-2 text-gray-400"><li>About Us</li><li>Contact</li><li>Careers</li></ul></div>
                        <div><h3 className="font-bold mb-4">Legal</h3><ul className="space-y-2 text-gray-400"><li>Privacy Policy</li><li>Terms of Service</li></ul></div>
                    </div>
                    <div className="mt-12 border-t border-gray-700 pt-8 text-center"><p>&copy; {new Date().getFullYear()} Clinical Copilot. All rights reserved.</p></div>
                </div>
            </footer>
        </div>
    );
}