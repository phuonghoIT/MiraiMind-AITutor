'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  
  // UI State
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  // Form State
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const endpoint = isLogin ? '/api/auth/login/' : '/api/auth/register/';
      const payload = isLogin 
        ? { username, password }
        : { username, email, password, confirm_password: confirmPassword };

      const res = await fetch(`http://localhost:8000${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        if (isLogin && res.status === 401) {
          setErrorMsg('Invalid username or password.');
          return;
        }
        
        if (data.errors) {
          const firstErrorKey = Object.keys(data.errors)[0];
          const errorVal = data.errors[firstErrorKey];
          const errorStr = Array.isArray(errorVal) ? errorVal[0] : errorVal;
          
          if (firstErrorKey === 'detail' || firstErrorKey === 'non_field_errors') {
            setErrorMsg(errorStr);
          } else {
            // e.g. "username: This field is required."
            const formattedKey = firstErrorKey.charAt(0).toUpperCase() + firstErrorKey.slice(1);
            setErrorMsg(`${formattedKey}: ${errorStr}`);
          }
        } else {
          setErrorMsg(data.message || data.detail || 'Something went wrong. Please try again.');
        }
        return;
      }

      if (isLogin) {
        if (rememberMe) {
          localStorage.setItem('access_token', data.data.access_token);
          localStorage.setItem('refresh_token', data.data.refresh_token);
        } else {
          sessionStorage.setItem('access_token', data.data.access_token);
          sessionStorage.setItem('refresh_token', data.data.refresh_token);
        }
        router.push('/chat');
      } else {
        setIsLogin(true);
        setUsername('');
        setPassword('');
        setConfirmPassword('');
        setErrorMsg('');
        setSuccessMsg('Registration successful! You can now log in.');
      }

    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Include FontAwesome for icons */}
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />

      {/* Global Layout */}
      <div className="min-h-screen w-full flex flex-col lg:grid lg:grid-cols-2 font-['Inter']">
          
          {/* Left Column (Hero/Branding Section) */}
          <div 
              className="hidden lg:flex flex-col justify-between relative bg-black/60 bg-blend-overlay bg-cover bg-center" 
              style={{ backgroundImage: "url('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop')" }}
          >
              {/* Top Header */}
              <div className="p-8 lg:p-12 flex justify-between items-center z-10 w-full">
                  <div className="flex items-center space-x-2 text-white font-bold text-2xl">
                      <i className="fa-solid fa-video text-blue-400"></i>
                      <span>VidPro</span>
                  </div>
                  <a href="#" className="text-white/80 hover:text-white text-sm font-medium transition-colors">
                      Back to Website <i className="fa-solid fa-arrow-right ml-1 text-xs"></i>
                  </a>
              </div>

              {/* Bottom Content */}
              <div className="p-8 lg:p-12 z-10">
                  <h1 className="text-5xl font-bold text-white mb-6 leading-tight">
                      Edit Smarter.<br />
                      Export Faster.<br />
                      Create Anywhere.
                  </h1>
                  <p className="text-lg text-white/80 max-w-md mb-8">
                      Join thousands of creators who trust VidPro for their professional video editing needs. 
                      Experience a seamless workflow from timeline to final cut.
                  </p>
                  <div className="w-16 h-1 bg-blue-500 rounded-full"></div>
              </div>
          </div>

          {/* Right Column (Form Section) */}
          <div className="flex items-center justify-center p-6 sm:p-12 min-h-screen lg:min-h-0 bg-slate-50">
              <div className="w-full max-w-md bg-white rounded-2xl shadow-sm p-8 sm:p-10 border border-gray-100">
                  
                  {/* Mobile Logo */}
                  <div className="flex lg:hidden items-center space-x-2 text-black font-bold text-2xl mb-8">
                      <i className="fa-solid fa-video text-blue-500"></i>
                      <span>VidPro</span>
                  </div>

                  {/* Headers */}
                  <div className="mb-8">
                      <h2 className="text-3xl font-bold text-gray-900 mb-2">
                          {isLogin ? 'Welcome Back!' : 'Create an Account'}
                      </h2>
                      <p className="text-gray-500 text-sm">
                          {isLogin ? 'Login to start creating stunning videos with ease' : 'Sign up to get started with VidPro'}
                      </p>
                  </div>

                  {/* Error & Success Messages */}
                  {errorMsg && (
                      <div className="mb-6 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm text-center font-medium">
                          {errorMsg}
                      </div>
                  )}
                  {successMsg && (
                      <div className="mb-6 p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm text-center font-medium">
                          {successMsg}
                      </div>
                  )}

                  {/* Form */}
                  <form className="space-y-6" onSubmit={handleSubmit}>
                      {/* Username Input */}
                      <div>
                          <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">Username</label>
                          <input 
                              type="text" 
                              id="username" 
                              value={username}
                              onChange={(e) => setUsername(e.target.value)}
                              className="w-full px-4 py-3 rounded-lg border border-gray-300 text-gray-900 font-medium focus:ring-2 focus:ring-black focus:border-black outline-none transition-all placeholder-gray-400" 
                              placeholder="Enter your username" 
                              required 
                          />
                      </div>

                      {/* Email Input (Only for Sign Up) */}
                      {!isLogin && (
                          <div>
                              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                              <input 
                                  type="email" 
                                  id="email" 
                                  value={email}
                                  onChange={(e) => setEmail(e.target.value)}
                                  className="w-full px-4 py-3 rounded-lg border border-gray-300 text-gray-900 font-medium focus:ring-2 focus:ring-black focus:border-black outline-none transition-all placeholder-gray-400" 
                                  placeholder="name@example.com" 
                                  required 
                              />
                          </div>
                      )}

                      {/* Password Input */}
                      <div>
                          <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                          <div className="relative">
                              <input 
                                  type={showPassword ? "text" : "password"} 
                                  id="password" 
                                  value={password}
                                  onChange={(e) => setPassword(e.target.value)}
                                  className="w-full px-4 py-3 rounded-lg border border-gray-300 text-gray-900 font-medium focus:ring-2 focus:ring-black focus:border-black outline-none transition-all placeholder-gray-400" 
                                  placeholder="••••••••" 
                                  required 
                              />
                              <button 
                                type="button" 
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
                              >
                                  <i className={`fa-regular ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                              </button>
                          </div>
                      </div>

                      {/* Confirm Password Input (Only for Sign Up) */}
                      {!isLogin && (
                          <div>
                              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
                              <div className="relative">
                                  <input 
                                      type={showConfirmPassword ? "text" : "password"} 
                                      id="confirmPassword" 
                                      value={confirmPassword}
                                      onChange={(e) => setConfirmPassword(e.target.value)}
                                      className="w-full px-4 py-3 rounded-lg border border-gray-300 text-gray-900 font-medium focus:ring-2 focus:ring-black focus:border-black outline-none transition-all placeholder-gray-400" 
                                      placeholder="••••••••" 
                                      required 
                                  />
                                  <button 
                                    type="button" 
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
                                  >
                                      <i className={`fa-regular ${showConfirmPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                                  </button>
                              </div>
                          </div>
                      )}

                      {/* Form Actions (Only for Login) */}
                      {isLogin && (
                          <div className="flex items-center justify-between">
                              <div className="flex items-center">
                                  <input 
                                      id="remember-me" 
                                      name="remember-me" 
                                      type="checkbox" 
                                      checked={rememberMe}
                                      onChange={(e) => setRememberMe(e.target.checked)}
                                      className="h-4 w-4 text-black focus:ring-black border-gray-300 rounded cursor-pointer" 
                                  />
                                  <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 cursor-pointer">
                                      Remember Me
                                  </label>
                              </div>
                              <div className="text-sm">
                                  <a href="#" className="font-medium text-black hover:underline">Forgot Password?</a>
                              </div>
                          </div>
                      )}

                      {/* Primary Button */}
                      <button 
                          type="submit"
                          disabled={loading}
                          className="w-full bg-black text-white rounded-lg px-4 py-3 font-semibold hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 transition-all flex justify-center items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                      >
                          {loading ? (
                              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                          ) : (isLogin ? 'Login' : 'Sign Up')}
                      </button>
                  </form>

                  {/* Divider */}
                  <div className="mt-8 mb-6">
                      <div className="relative">
                          <div className="absolute inset-0 flex items-center">
                              <div className="w-full border-t border-gray-300"></div>
                          </div>
                          <div className="relative flex justify-center text-sm">
                              <span className="px-2 bg-white text-gray-500">Or continue with</span>
                          </div>
                      </div>
                  </div>

                  {/* Social Login */}
                  <button type="button" className="w-full flex justify-center items-center px-4 py-3 border border-gray-300 rounded-lg shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black transition-all">
                      <i className="fa-brands fa-google text-red-500 mr-2 text-lg"></i>
                      Continue with Google
                  </button>

                  {/* Footer */}
                  <p className="mt-8 text-center text-sm text-gray-600">
                      {isLogin ? "Don't have an account? " : "Already have an account? "}
                      <button 
                          type="button"
                          onClick={() => {
                              setIsLogin(!isLogin);
                              setErrorMsg('');
                              setSuccessMsg('');
                              setUsername('');
                              setEmail('');
                              setPassword('');
                              setConfirmPassword('');
                              setShowPassword(false);
                              setShowConfirmPassword(false);
                          }}
                          className="font-bold text-black hover:underline cursor-pointer"
                      >
                          {isLogin ? 'Sign up here' : 'Log in here'}
                      </button>
                  </p>
              </div>
          </div>
      </div>
    </>
  );
}
