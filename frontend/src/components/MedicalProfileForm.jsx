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
      { name: '', phone: '', relationship: '' },
      { name: '', phone: '', relationship: '' }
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
        emergencyContacts: [...prev.emergencyContacts, { name: '', phone: '', relationship: '' }]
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
        )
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
      <div className="bg-white p-6 rounded-lg shadow-md relative">
        {/* Loading overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center z-10 rounded-lg">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-red-600 mx-auto mb-4"></div>
              <p className="text-gray-600 font-semibold">Saving your profile...</p>
            </div>
          </div>
        )}
        
        <form onSubmit={handleSubmit}>
          {/* Blood Type */}
          <div className="mb-6">
            <label htmlFor="bloodType" className="block text-sm font-medium text-gray-700 mb-2">
              Blood Type <span className="text-red-600">*</span>
            </label>
            <select
              id="bloodType"
              value={formData.bloodType}
              onChange={(e) => handleChange('bloodType', e.target.value)}
              disabled={isLoading}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 disabled:bg-gray-100 disabled:cursor-not-allowed ${
                errors.bloodType ? 'border-red-500' : 'border-gray-300'
              }`}
            >
              <option value="">Select blood type</option>
              {bloodTypeOptions.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            {errors.bloodType && (
              <p className="mt-1 text-sm text-red-600">{errors.bloodType}</p>
            )}
          </div>

          {/* Allergies */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Allergies
            </label>
            {formData.allergies.map((allergy, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={allergy}
                  onChange={(e) => handleArrayChange('allergies', index, e.target.value)}
                  disabled={isLoading}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  placeholder="e.g., Penicillin, Peanuts"
                />
                <button
                  type="button"
                  onClick={() => removeArrayItem('allergies', index)}
                  disabled={isLoading}
                  className="px-4 py-2 bg-red-100 text-red-600 rounded-md hover:bg-red-200 shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                  style={{ minHeight: '44px' }}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addArrayItem('allergies')}
              disabled={isLoading}
              className="mt-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
              style={{ minHeight: '44px' }}
            >
              + Add Allergy
            </button>
          </div>

          {/* Medications */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Current Medications
            </label>
            {formData.medications.map((medication, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={medication}
                  onChange={(e) => handleArrayChange('medications', index, e.target.value)}
                  disabled={isLoading}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  placeholder="e.g., Aspirin 100mg daily"
                />
                <button
                  type="button"
                  onClick={() => removeArrayItem('medications', index)}
                  disabled={isLoading}
                  className="px-4 py-2 bg-red-100 text-red-600 rounded-md hover:bg-red-200 shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                  style={{ minHeight: '44px' }}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addArrayItem('medications')}
              disabled={isLoading}
              className="mt-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
              style={{ minHeight: '44px' }}
            >
              + Add Medication
            </button>
          </div>

          {/* Medical Conditions */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Medical Conditions
            </label>
            {formData.conditions.map((condition, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={condition}
                  onChange={(e) => handleArrayChange('conditions', index, e.target.value)}
                  disabled={isLoading}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  placeholder="e.g., Diabetes, Hypertension"
                />
                <button
                  type="button"
                  onClick={() => removeArrayItem('conditions', index)}
                  disabled={isLoading}
                  className="px-4 py-2 bg-red-100 text-red-600 rounded-md hover:bg-red-200 shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                  style={{ minHeight: '44px' }}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addArrayItem('conditions')}
              disabled={isLoading}
              className="mt-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
              style={{ minHeight: '44px' }}
            >
              + Add Condition
            </button>
          </div>

          {/* Emergency Contacts */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Emergency Contacts <span className="text-red-600">*</span>
              <span className="text-xs text-gray-500 ml-2">(At least 1 required, maximum 5)</span>
            </label>
            {errors.emergencyContacts && (
              <p className="mb-2 text-sm text-red-600">{errors.emergencyContacts}</p>
            )}
            {formData.emergencyContacts.map((contact, index) => (
              <div key={index} className="p-4 mb-4 border border-gray-200 rounded-md bg-gray-50">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-medium text-gray-700">Contact {index + 1}</h3>
                  {formData.emergencyContacts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeEmergencyContact(index)}
                      disabled={isLoading}
                      className="text-sm text-red-600 hover:text-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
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
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 disabled:bg-gray-100 disabled:cursor-not-allowed ${
                        errors[`contact${index}_name`] ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Contact Name"
                    />
                    {errors[`contact${index}_name`] && (
                      <p className="mt-1 text-sm text-red-600">{errors[`contact${index}_name`]}</p>
                    )}
                  </div>
                  
                  <div>
                    <input
                      type="tel"
                      value={contact.phone}
                      onChange={(e) => handleContactChange(index, 'phone', e.target.value)}
                      disabled={isLoading}
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 disabled:bg-gray-100 disabled:cursor-not-allowed ${
                        errors[`contact${index}_phone`] ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="10-digit phone number"
                      maxLength="10"
                    />
                    {errors[`contact${index}_phone`] && (
                      <p className="mt-1 text-sm text-red-600">{errors[`contact${index}_phone`]}</p>
                    )}
                  </div>
                  
                  <div>
                    <input
                      type="text"
                      value={contact.relationship}
                      onChange={(e) => handleContactChange(index, 'relationship', e.target.value)}
                      disabled={isLoading}
                      className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 disabled:bg-gray-100 disabled:cursor-not-allowed ${
                        errors[`contact${index}_relationship`] ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="Relationship (e.g., Spouse, Parent)"
                    />
                    {errors[`contact${index}_relationship`] && (
                      <p className="mt-1 text-sm text-red-600">{errors[`contact${index}_relationship`]}</p>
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
                className="mt-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                style={{ minHeight: '44px' }}
              >
                + Add Emergency Contact
              </button>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-red-600 text-white py-3 px-4 rounded-lg shadow-md hover:bg-red-700 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-semibold"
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
