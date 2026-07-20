import { useState } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

export const useProfile = () => {
  const [updating, setUpdating] = useState(false);

  const updateProfile = async (formData) => {
    setUpdating(true);
    try {
      const { data } = await api.put('/users/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      // Update stored user in localStorage
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      const updatedUser = { ...storedUser, ...data };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      toast.success('Profile updated successfully!');
      return data;
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Update failed');
      throw err;
    } finally {
      setUpdating(false);
    }
  };

  return { updateProfile, updating };
};