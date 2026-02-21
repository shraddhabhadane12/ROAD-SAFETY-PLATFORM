import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { showSuccess, showError } from '../utils/toast';
import api from '../utils/api';

const MedicalProfileForm = ({ isUpdate = false, initialData = null }) => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Initialize form data
  const [formData, setFormData] = useState({
    bloodType: initialData?.bloodType || '',
    allergies: initialData?.allergies || [],
    medications: initialData?.medications || [],
    conditions: initialData?.conditions || [],
    emergencyContacts: initialData?.emergencyContacts || [
      { name: '', phone: '', relationship: '', countryCode: '+91' },
      { name: '', phone: '', relationship: '', countryCode: '+91' }
    ]
  });

  // Blood type options
  const bloodTypeOptions = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

  // Handle simple field changes
  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  // Handle dynamic array changes (allergies, medications, conditions)
  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        showError('Image size should be less than 5MB');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, profilePhoto: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleArrayChange = (field, index, value) => {
    const newArray = [...formData[field]];
    newArray[index] = value;
    setFormData(prev => ({
      ...prev,
      [field]: newArray
    }));
  };

  const addArrayItem = (field) => {
    setFormData(prev => ({
      ...prev,
      [field]: [...prev[field], '']
    }));
  };

  const removeArrayItem = (field, index) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index)
    }));
  };

  // Handle emergency contact changes
  const handleContactChange = (index, field, value) => {
    const newContacts = [...formData.emergencyContacts];
    newContacts[index] = {
      ...newContacts[index],
      [field]: value
    };
    setFormData(prev => ({
      ...prev,
      emergencyContacts: newContacts
    }));
    // Clear error for this contact field
    if (errors[`contact${index}_${field}`]) {
      setErrors(prev => ({
        ...prev,
        [`contact${index}_${field}`]: ''
      }));
    }
  };

  const addEmergencyContact = () => {
    if (formData.emergencyContacts.length < 5) {
      setFormData(prev => ({
        ...prev,
        emergencyContacts: [...prev.emergencyContacts, { name: '', phone: '', relationship: '', countryCode: '+91' }]
      }));
    }
  };

  const removeEmergencyContact = (index) => {
    if (formData.emergencyContacts.length > 1) {
      setFormData(prev => ({
        ...prev,
        emergencyContacts: prev.emergencyContacts.filter((_, i) => i !== index)
      }));
    }
  };

  // Client-side validation
  const validateForm = () => {
    const newErrors = {};

    // Blood type validation
    if (!formData.bloodType) {
      newErrors.bloodType = 'Blood type is required';
    } else if (!bloodTypeOptions.includes(formData.bloodType)) {
      newErrors.bloodType = 'Invalid blood type';
    }

    // Emergency contacts validation (at least 1 required)
    const validContacts = formData.emergencyContacts.filter(
      contact => contact.name.trim() && contact.phone.trim() && contact.relationship.trim()
    );

    if (validContacts.length === 0) {
      newErrors.emergencyContacts = 'At least one complete emergency contact is required';
    }

    // Validate each emergency contact
    const phoneRegex = /^[0-9]{10}$/;
    formData.emergencyContacts.forEach((contact, index) => {
      // Only validate if any field is filled
      const hasAnyField = contact.name.trim() || contact.phone.trim() || contact.relationship.trim();

      if (hasAnyField) {
        if (!contact.name.trim()) {
          newErrors[`contact${index}_name`] = 'Name is required';
        }
        if (!contact.phone.trim()) {
          newErrors[`contact${index}_phone`] = 'Phone is required';
        } else if (!phoneRegex.test(contact.phone)) {
          newErrors[`contact${index}_phone`] = 'Phone must be exactly 10 digits';
        }
        if (!contact.relationship.trim()) {
          newErrors[`contact${index}_relationship`] = 'Relationship is required';
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate form
    if (!validateForm()) {
      showError('Please fix the errors in the form');
      return;
    }

    setIsLoading(true);

    try {
      // Filter out empty items from arrays
      const cleanedData = {
        bloodType: formData.bloodType,
        allergies: formData.allergies.filter(item => item.trim()),
        medications: formData.medications.filter(item => item.trim()),
        conditions: formData.conditions.filter(item => item.trim()),
        emergencyContacts: formData.emergencyContacts.filter(
          contact => contact.name.trim() && contact.phone.trim() && contact.relationship.trim()
        ),
        profilePhoto: formData.profilePhoto
      };

      // Call API endpoint
      const endpoint = isUpdate ? '/api/profile/update' : '/api/profile/create';
      const method = isUpdate ? 'patch' : 'post';

      const response = await api[method](endpoint, cleanedData);

      // Display success toast
      showSuccess(isUpdate ? 'Profile updated successfully!' : 'Medical profile created successfully!');

      // Redirect to QR generation page (dashboard for now)
      navigate('/dashboard');
    } catch (error) {
      // Error toast is automatically displayed by API interceptor
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold text-center mb-6">
        {isUpdate ? 'Update Medical Profile' : 'Create Medical Profile'}
      </h1>
      <div className="glass-dark p-6 rounded-3xl relative animate-fade-in-up">
        {/* Loading overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-gray-900/80 flex items-center justify-center z-10 rounded-3xl backdrop-blur-sm">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-teal-500 mx-auto mb-4"></div>
              <p className="text-teal-200 font-semibold">Saving your profile...</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Profile Photo */}
          <div className="mb-6 flex flex-col items-center">
            <div className="w-24 h-24 rounded-full bg-gray-900 border-2 border-teal-500/50 flex items-center justify-center overflow-hidden mb-3 relative group">
              {formData.profilePhoto ? (
                <img src={formData.profilePhoto} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <svg className="w-10 h-10 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              )}
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="text-white text-xs font-bold">Change</span>
              </div>
            </div>
            <label className="cursor-pointer bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 text-sm px-4 py-2 rounded-xl border border-teal-500/30 transition-all">
              Upload Photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoChange}
                disabled={isLoading}
              />
            </label>
          </div>

          {/* Blood Type */}
          <div className="mb-6">
            <label htmlFor="bloodType" className="block text-sm font-medium text-gray-300 mb-2">
              Blood Type <span className="text-red-400">*</span>
            </label>
            <select
              id="bloodType"
              value={formData.bloodType}
              onChange={(e) => handleChange('bloodType', e.target.value)}
              disabled={isLoading}
              className={`w-full px-3 py-3 input-dark focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500/50 disabled:opacity-50 disabled:cursor-not-allowed ${errors.bloodType ? 'border-red-500/50 focus:border-red-500' : ''
                }`}
            >
              <option value="" className="bg-gray-900 text-gray-300">Select blood type</option>
              {bloodTypeOptions.map(type => (
                <option key={type} value={type} className="bg-gray-900 text-white">{type}</option>
              ))}
            </select>
            {errors.bloodType && (
              <p className="mt-1 text-sm text-red-400">{errors.bloodType}</p>
            )}
          </div>

          {/* Allergies */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Allergies
            </label>
            {formData.allergies.map((allergy, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={allergy}
                  onChange={(e) => handleArrayChange('allergies', index, e.target.value)}
                  disabled={isLoading}
                  className="flex-1 px-3 py-3 input-dark focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500/50 disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="e.g., Penicillin, Peanuts"
                />
                <button
                  type="button"
                  onClick={() => removeArrayItem('allergies', index)}
                  disabled={isLoading}
                  className="px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl hover:bg-red-500/20 shadow-lg shadow-red-500/5 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                  style={{ minHeight: '50px' }}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addArrayItem('allergies')}
              disabled={isLoading}
              className="mt-2 px-4 py-2 bg-white/5 border border-white/10 text-teal-300 rounded-xl hover:bg-white/10 hover:border-teal-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold flex items-center gap-2"
              style={{ minHeight: '44px' }}
            >
              <span>+</span> Add Allergy
            </button>
          </div>

          {/* Medications */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Current Medications
            </label>
            {formData.medications.map((medication, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={medication}
                  onChange={(e) => handleArrayChange('medications', index, e.target.value)}
                  disabled={isLoading}
                  className="flex-1 px-3 py-3 input-dark focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500/50 disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="e.g., Aspirin 100mg daily"
                />
                <button
                  type="button"
                  onClick={() => removeArrayItem('medications', index)}
                  disabled={isLoading}
                  className="px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl hover:bg-red-500/20 shadow-lg shadow-red-500/5 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                  style={{ minHeight: '50px' }}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addArrayItem('medications')}
              disabled={isLoading}
              className="mt-2 px-4 py-2 bg-white/5 border border-white/10 text-teal-300 rounded-xl hover:bg-white/10 hover:border-teal-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold flex items-center gap-2"
              style={{ minHeight: '44px' }}
            >
              <span>+</span> Add Medication
            </button>
          </div>

          {/* Medical Conditions */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Medical Conditions
            </label>
            {formData.conditions.map((condition, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={condition}
                  onChange={(e) => handleArrayChange('conditions', index, e.target.value)}
                  disabled={isLoading}
                  className="flex-1 px-3 py-3 input-dark focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500/50 disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="e.g., Diabetes, Hypertension"
                />
                <button
                  type="button"
                  onClick={() => removeArrayItem('conditions', index)}
                  disabled={isLoading}
                  className="px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl hover:bg-red-500/20 shadow-lg shadow-red-500/5 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                  style={{ minHeight: '50px' }}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addArrayItem('conditions')}
              disabled={isLoading}
              className="mt-2 px-4 py-2 bg-white/5 border border-white/10 text-teal-300 rounded-xl hover:bg-white/10 hover:border-teal-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold flex items-center gap-2"
              style={{ minHeight: '44px' }}
            >
              <span>+</span> Add Condition
            </button>
          </div>

          {/* Emergency Contacts */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-300 mb-4">
              Emergency Contacts <span className="text-red-400">*</span>
              <span className="text-xs text-gray-500 ml-2">(At least 1 required, maximum 5)</span>
            </label>
            {errors.emergencyContacts && (
              <p className="mb-2 text-sm text-red-400">{errors.emergencyContacts}</p>
            )}
            {formData.emergencyContacts.map((contact, index) => (
              <div key={index} className="p-4 mb-4 border border-white/10 rounded-2xl bg-white/[0.02]">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-medium text-teal-200">Contact {index + 1}</h3>
                  {formData.emergencyContacts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeEmergencyContact(index)}
                      disabled={isLoading}
                      className="text-sm text-red-400 hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Remove Contact
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  <div>
                    <input
                      type="text"
                      value={contact.name}
                      onChange={(e) => handleContactChange(index, 'name', e.target.value)}
                      disabled={isLoading}
                      className={`w-full px-3 py-3 input-dark focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500/50 disabled:opacity-50 disabled:cursor-not-allowed ${errors[`contact${index}_name`] ? 'border-red-500/50 focus:border-red-500' : ''
                        }`}
                      placeholder="Contact Name"
                    />
                    {errors[`contact${index}_name`] && (
                      <p className="mt-1 text-sm text-red-400">{errors[`contact${index}_name`]}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Phone Number</label>
                    <div className="flex gap-2">
                      <select
                        value={contact.countryCode || '+91'}
                        onChange={(e) => handleContactChange(index, 'countryCode', e.target.value)}
                        disabled={isLoading}
                        className="px-3 py-3 input-dark focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500/50 disabled:opacity-50 disabled:cursor-not-allowed"
                        style={{ width: '100px' }}
                      >
                        <option value="+91" className="bg-gray-900">🇮🇳 +91</option>
                        <option value="+1" className="bg-gray-900">🇺🇸 +1</option>
                        <option value="+44" className="bg-gray-900">🇬🇧 +44</option>
                        <option value="+61" className="bg-gray-900">🇦🇺 +61</option>
                        <option value="+971" className="bg-gray-900">🇦🇪 +971</option>
                        <option value="+65" className="bg-gray-900">🇸🇬 +65</option>
                      </select>
                      <input
                        type="tel"
                        value={contact.phone}
                        onChange={(e) => handleContactChange(index, 'phone', e.target.value.replace(/\D/g, ''))}
                        disabled={isLoading}
                        className={`flex-1 px-3 py-3 input-dark focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500/50 disabled:opacity-50 disabled:cursor-not-allowed ${errors[`contact${index}_phone`] ? 'border-red-500/50 focus:border-red-500' : ''
                          }`}
                        placeholder="10-digit number"
                        maxLength="10"
                      />
                    </div>
                    {errors[`contact${index}_phone`] && (
                      <p className="mt-1 text-sm text-red-400">{errors[`contact${index}_phone`]}</p>
                    )}
                    <p className="mt-1 text-xs text-gray-500">
                      Full number: {contact.countryCode || '+91'}{contact.phone || 'XXXXXXXXXX'}
                    </p>
                  </div>

                  <div>
                    <input
                      type="text"
                      value={contact.relationship}
                      onChange={(e) => handleContactChange(index, 'relationship', e.target.value)}
                      disabled={isLoading}
                      className={`w-full px-3 py-3 input-dark focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500/50 disabled:opacity-50 disabled:cursor-not-allowed ${errors[`contact${index}_relationship`] ? 'border-red-500/50 focus:border-red-500' : ''
                        }`}
                      placeholder="Relationship (e.g., Spouse, Parent)"
                    />
                    {errors[`contact${index}_relationship`] && (
                      <p className="mt-1 text-sm text-red-400">{errors[`contact${index}_relationship`]}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {formData.emergencyContacts.length < 5 && (
              <button
                type="button"
                onClick={addEmergencyContact}
                disabled={isLoading}
                className="mt-2 px-4 py-2 bg-white/5 border border-white/10 text-teal-300 rounded-xl hover:bg-white/10 hover:border-teal-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold flex items-center gap-2"
                style={{ minHeight: '44px' }}
              >
                <span>+</span> Add Emergency Contact
              </button>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full btn-primary text-white py-4 px-6 rounded-xl shadow-lg hover:shadow-teal-500/25 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-gray-900 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-bold text-lg"
            style={{ minHeight: '60px' }}
          >
            {isLoading ? 'Saving...' : (isUpdate ? 'Update Profile' : 'Create Profile')}
          </button>
        </form>
      </div>
    </div>
  );
};

export default MedicalProfileForm;
