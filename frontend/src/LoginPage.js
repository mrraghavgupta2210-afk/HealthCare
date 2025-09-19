import React, { useState, useContext, useEffect, useRef } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { AuthContext } from "./App";
import { gsap } from "gsap";
import { FiBriefcase, FiUser, FiArrowLeft, FiLogIn, FiLoader, FiAlertTriangle } from "react-icons/fi";

export default function LoginPage() {
    const { setAuth } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();
    const main = useRef();

    // --- State Management ---
    const [role, setRole] = useState("patient");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    // Set the role based on the navigation state from LandingPage.js
    useEffect(() => {
        if (location.state?.role) {
            setRole(location.state.role);
        }
    }, [location.state]);

    // --- GSAP Animation ---
    useEffect(() => {
        const ctx = gsap.context(() => {
            gsap.from(".login-card", { duration: 0.8, y: -50, opacity: 0, ease: "power3.out" });
        }, main);
        return () => ctx.revert();
    }, []);


    // --- API & Event Handlers ---
    async function handleSubmit(e) {
        e.preventDefault();
        setError(null);
        setIsLoading(true);

        const headers = new Headers();
        headers.append("Authorization", "Basic " + btoa(username + ":" + password));

        try {
            const res = await fetch("http://127.0.0.1:8000/login", { headers });
            if (res.status === 401) throw new Error("Invalid username or password.");
            if (!res.ok) throw new Error("An unknown error occurred. Please try again.");
            
            const data = await res.json();
            
            if (data.role !== role) {
                throw new Error(`Login successful, but you are not registered as a ${role}. Please use the correct portal.`);
            }

            setAuth({ username: data.username, role: data.role });
            navigate(role === "doctor" ? "/doctor" : "/patient");

        } catch (e) {
            setError(e.message);
        } finally {
            setIsLoading(false);
        }
    }
    
    // --- Dynamic Theming based on Role ---
    const isDoctor = role === "doctor";
    const theme = {
        color: isDoctor ? "blue" : "teal",
        icon: isDoctor ? <FiBriefcase size={40} /> : <FiUser size={40} />,
        title: isDoctor ? "Doctor Portal" : "Patient Portal",
        buttonText: "Sign In",
    };

    return (
        <div ref={main} className="min-h-screen bg-gray-50 flex items-center justify-center px-4 font-sans">
            <div className="w-full max-w-md">
                <div className="bg-white rounded-2xl shadow-2xl p-8 md:p-12 login-card">
                    <div className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center bg-${theme.color}-100 text-${theme.color}-600 mb-6`}>
                        {theme.icon}
                    </div>

                    <h2 className="text-3xl font-bold text-center text-gray-800 mb-2">{theme.title}</h2>
                    <p className="text-center text-gray-500 mb-8">Sign in to access your dashboard.</p>
                    
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label htmlFor="username" className="block text-sm font-medium text-gray-700">Username</label>
                            <input
                                id="username"
                                type="text"
                                required
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className={`mt-1 block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-${theme.color}-500 focus:border-${theme.color}-500`}
                                placeholder="Enter your username"
                            />
                        </div>
                        <div>
                            <label htmlFor="password"  className="block text-sm font-medium text-gray-700">Password</label>
                            <input
                                id="password"
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className={`mt-1 block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-${theme.color}-500 focus:border-${theme.color}-500`}
                                placeholder="Enter your password"
                            />
                        </div>
                        
                        {error && (
                            <div className="flex items-center space-x-2 bg-red-50 text-red-700 p-3 rounded-lg text-sm">
                               <FiAlertTriangle />
                               <span>{error}</span>
                           </div>
                        )}

                        <div>
                            <button
                                type="submit"
                                disabled={isLoading}
                                className={`w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-base font-medium text-white bg-${theme.color}-600 hover:bg-${theme.color}-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-${theme.color}-500 transition-colors disabled:bg-gray-400`}
                            >
                                {isLoading ? (
                                    <>
                                        <FiLoader className="animate-spin mr-2" />
                                        <span>Signing in...</span>
                                    </>
                                ) : (
                                    <>
                                        <FiLogIn className="mr-2" />
                                        <span>{theme.buttonText}</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </form>

                    <div className="mt-8 text-center">
                        <Link to="/" className="text-sm font-medium text-gray-500 hover:text-gray-700 flex items-center justify-center">
                           <FiArrowLeft className="mr-1" /> Back to Home
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}