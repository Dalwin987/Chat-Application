import React, { useState } from 'react';
import { useUsers } from '../hooks/useUser';
import { FaSearch, FaUserCircle } from 'react-icons/fa';

const UserList = ({ onSelectUser }) => {
  const { users, loading, searchUsers } = useUsers();
  const [query, setQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    searchUsers(query);
  };

  return (
    <div className="bg-white rounded-xl shadow p-4">
      <form onSubmit={handleSearch} className="flex gap-2 mb-4">
        <input
          type="text"
          placeholder="Search by name or email..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 rounded-lg border border-gray-300 px-4 py-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700">
          <FaSearch />
        </button>
      </form>

      {loading ? (
        <div className="text-center py-4 text-gray-500">Loading users...</div>
      ) : users.length === 0 ? (
        <div className="text-center py-4 text-gray-500">No users found</div>
      ) : (
        <ul className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
          {users.map((user) => (
            <li
              key={user._id}
              onClick={() => onSelectUser && onSelectUser(user)}
              className="flex items-center gap-3 py-3 hover:bg-gray-50 cursor-pointer px-2 rounded transition"
            >
              {user.profilePic ? (
                <img src={user.profilePic} alt={user.name} className="w-10 h-10 rounded-full object-cover" />
              ) : (
                <FaUserCircle className="w-10 h-10 text-gray-400" />
              )}
              <div>
                <p className="font-medium text-gray-800">{user.name}</p>
                <p className="text-sm text-gray-500">{user.email}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default UserList;