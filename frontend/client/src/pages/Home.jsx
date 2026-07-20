import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import ProfileEdit from '../components/ProfileEdit';
import { FaUserEdit, FaSignOutAlt } from 'react-icons/fa';
import toast from 'react-hot-toast';

const HomePage = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // ─── Load user & token from localStorage ──────────────────
  useEffect(() => {
    const user = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');

    if (!storedToken) {
      // No token – redirect to login
      toast.error('Please log in again');
      navigate('/login');
      setLoading(false);
      return;
    }

    if (user) {
      setCurrentUser(JSON.parse(user));
      setToken(storedToken);
    } else {
      // No user data – redirect
      toast.error('User data missing');
      navigate('/login');
    }
    setLoading(false);
  }, [navigate]);

  // ─── Logout ────────────────────────────────────────────────
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    toast.success('Logged out');
    navigate('/login');
  };

  // ─── Loading state ─────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  // ─── Render ────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-6xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col h-[90vh]">
        {/* Header */}
        <div className="flex justify-between items-center bg-white p-4 border-b border-gray-200 flex-shrink-0">
          <h1 className="text-2xl font-bold text-indigo-600">ChatApp</h1>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowProfileEdit(!showProfileEdit)}
              className="flex items-center gap-2 text-gray-600 hover:text-indigo-600"
            >
              <FaUserEdit />
              <span className="hidden sm:inline">Edit Profile</span>
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-red-500 hover:text-red-700"
            >
              <FaSignOutAlt />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Profile Edit Modal */}
        {showProfileEdit && currentUser && (
          <div className="bg-white p-6 border-b border-indigo-100 flex-shrink-0">
            <ProfileEdit
              currentUser={currentUser}
              onUpdate={(updated) => {
                setCurrentUser(updated);
                // Also update localStorage with new user data
                localStorage.setItem('user', JSON.stringify(updated));
                setShowProfileEdit(false);
              }}
            />
            <button
              onClick={() => setShowProfileEdit(false)}
              className="mt-2 text-sm text-gray-500 hover:underline"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Main content */}
        <div className="flex flex-1 overflow-hidden">
          <div className="w-full md:w-80 border-r border-gray-200 flex-shrink-0 overflow-y-auto">
            <Sidebar
              currentUser={currentUser}
              onSelectConversation={setSelectedConversation}
              selectedId={selectedConversation?._id}
            />
          </div>
          <div className="flex-1 flex flex-col overflow-hidden">
            {currentUser && token && selectedConversation?._id ? (
              <ChatWindow
                conversationId={selectedConversation._id}
                userId={currentUser._id || currentUser.id}
                token={token}
              />
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500">
                {!currentUser ? 'Loading user...' : 'Select a conversation to start chatting'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;