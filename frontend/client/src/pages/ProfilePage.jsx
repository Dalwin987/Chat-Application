import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FaUserCircle, FaSignOutAlt } from 'react-icons/fa';

const ProfilePage = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Fetch user profile on mount
  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem('token');
      
      // If no token, redirect to login
      if (!token) {
        toast.error('Please login first');
        navigate('/login');
        return;
      }

      try {
        const response = await axios.get('http://localhost:5000/api/auth/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setUser(response.data);
        setLoading(false);
      } catch (error) {
        console.error('Profile fetch error:', error);
        
        // If unauthorized (token expired/invalid), clear and redirect
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          toast.error('Session expired. Please login again.');
          navigate('/login');
        } else {
          toast.error(error.response?.data?.msg || 'Failed to load profile');
          setLoading(false);
        }
      }
    };

    fetchProfile();
  }, [navigate]);

  // Logout handler
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    toast.success('Logged out successfully');
    navigate('/login');
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  // If user is null (should not happen if token exists and fetch worked)
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-red-500">Could not load user data. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl shadow-indigo-200/50 p-8 transition-all duration-300 hover:shadow-indigo-300/60">
        {/* Profile Picture */}
        <div className="flex justify-center mb-6">
          {user.profilePic ? (
            <img
              src={user.profilePic}
              alt={user.name}
              className="w-32 h-32 rounded-full object-cover border-4 border-indigo-200 shadow-lg"
            />
          ) : (
            <FaUserCircle className="w-32 h-32 text-indigo-300" />
          )}
        </div>

        {/* User Info */}
        <div className="text-center space-y-3">
          <h1 className="text-2xl font-bold text-gray-800">{user.name}</h1>
          <p className="text-gray-600 bg-gray-50 px-4 py-2 rounded-lg inline-block">
            {user.email}
          </p>
          <div className="pt-2">
            <span className="inline-block bg-indigo-100 text-indigo-800 text-xs px-3 py-1 rounded-full">
              Active
            </span>
          </div>
        </div>

        {/* Divider */}
        <hr className="my-6 border-gray-200" />

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 bg-red-50 text-red-600 hover:bg-red-100 px-4 py-3 rounded-lg transition duration-200 font-medium"
          >
            <FaSignOutAlt />
            Logout
          </button>
          
          <button
            onClick={() => navigate('/')}
            className="w-full flex items-center justify-center gap-2 bg-gray-100 text-gray-700 hover:bg-gray-200 px-4 py-3 rounded-lg transition duration-200 font-medium"
          >
            ← Back to Home
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;