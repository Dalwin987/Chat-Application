import React, { useState } from 'react';
import { useProfile } from '../hooks/useProfile';
import { FaUserCircle } from 'react-icons/fa';

const ProfileEdit = ({ currentUser, onUpdate }) => {
  const [name, setName] = useState(currentUser?.name || '');
  const [profilePic, setProfilePic] = useState(null);
  const [preview, setPreview] = useState(currentUser?.profilePic || '');
  const { updateProfile, updating } = useProfile();

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfilePic(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('name', name);
    if (profilePic) formData.append('profilePic', profilePic);
    const updated = await updateProfile(formData);
    if (updated && onUpdate) onUpdate(updated);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-col items-center">
        {preview ? (
          <img src={preview} alt="Profile" className="w-24 h-24 rounded-full object-cover border-2 border-indigo-200" />
        ) : (
          <FaUserCircle className="w-24 h-24 text-gray-300" />
        )}
        <label className="mt-2 cursor-pointer text-sm text-indigo-600 hover:underline">
          Change Photo
          <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
        </label>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 block w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-indigo-500 focus:border-indigo-500"
          required
        />
      </div>

      <button
        type="submit"
        disabled={updating}
        className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
      >
        {updating ? 'Updating...' : 'Update Profile'}
      </button>
    </form>
  );
};

export default ProfileEdit;