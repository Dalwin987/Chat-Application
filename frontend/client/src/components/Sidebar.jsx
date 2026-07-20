import React, { useState } from 'react';
import { useConversations } from '../hooks/useConversation';
import { useUsers } from '../hooks/useUser';
import { FaUserCircle, FaPlus, FaSearch } from 'react-icons/fa';
import { format } from 'timeago.js';

const Sidebar = ({ currentUser, onSelectConversation, selectedId }) => {
  const { conversations, loading, createConversation } = useConversations();
  const { users, loading: userLoading, searchUsers } = useUsers();
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  const handleSearch = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    if (query.trim()) {
      searchUsers(query);
      setShowSearch(true);
    } else {
      setShowSearch(false);
    }
  };

  const handleUserClick = async (user) => {
    try {
      const conversation = await createConversation(user._id);
      onSelectConversation(conversation);
      setSearchQuery('');
      setShowSearch(false);
    } catch (err) {
      // error already handled
    }
  };

  const getOtherUser = (conv) => {
    if (conv.isGroup) return null;
    return conv.participants.find(p => p._id !== currentUser._id);
  };

  if (loading) return <div className="p-4 text-gray-500">Loading conversations...</div>;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex justify-between items-center">
        <h2 className="font-bold text-indigo-600">Chats</h2>
        <button onClick={() => setShowSearch(!showSearch)} className="text-gray-500 hover:text-indigo-600">
          <FaPlus />
        </button>
      </div>

      {/* Search bar */}
      {showSearch && (
        <div className="p-2 border-b border-gray-200">
          <div className="flex items-center bg-gray-100 rounded-lg px-3 py-2">
            <FaSearch className="text-gray-400 mr-2" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchQuery}
              onChange={handleSearch}
              className="bg-transparent outline-none flex-1"
              autoFocus
            />
          </div>
          {searchQuery.trim() && (
            <div className="mt-2 max-h-40 overflow-y-auto">
              {userLoading ? (
                <p className="text-sm text-gray-400">Searching...</p>
              ) : users.length === 0 ? (
                <p className="text-sm text-gray-400">No users found</p>
              ) : (
                users.map(user => (
                  <div
                    key={user._id}
                    onClick={() => handleUserClick(user)}
                    className="flex items-center gap-2 p-2 hover:bg-gray-100 rounded cursor-pointer"
                  >
                    {user.profilePic ? (
                      <img src={user.profilePic} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
                    ) : (
                      <FaUserCircle className="w-8 h-8 text-gray-400" />
                    )}
                    <span className="text-sm">{user.name}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Conversations list */}
      <div className="flex-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <div className="p-4 text-center text-gray-400">No conversations yet</div>
        ) : (
          conversations.map((conv) => {
            const other = getOtherUser(conv);
            const displayName = conv.isGroup ? conv.groupName : other?.name || 'Unknown';
            const displayPic = conv.isGroup ? null : other?.profilePic;
            const lastMsg = conv.lastMessage?.text || 'No messages yet';
            const time = conv.lastMessage?.createdAt ? format(conv.lastMessage.createdAt) : '';

            return (
              <div
                key={conv._id}
                onClick={() => onSelectConversation(conv)}
                className={`flex items-center gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer transition ${selectedId === conv._id ? 'bg-indigo-50' : ''}`}
              >
                {displayPic ? (
                  <img src={displayPic} alt={displayName} className="w-12 h-12 rounded-full object-cover" />
                ) : (
                  <FaUserCircle className="w-12 h-12 text-gray-400" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between">
                    <p className="font-medium text-gray-800 truncate">{displayName}</p>
                    <span className="text-xs text-gray-400">{time}</span>
                  </div>
                  <p className="text-sm text-gray-500 truncate">{lastMsg}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Sidebar;