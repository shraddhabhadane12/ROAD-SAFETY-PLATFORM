/**
 * Validates required environment variables for the frontend application
 * Logs warnings for missing optional variables
 * Throws error for missing required variables
 */
export function validateEnvironmentVariables() {
  const requiredVars = [
    {
      name: 'VITE_API_URL',
      description: 'Backend API URL',
      required: true
    }
  ];

  const optionalVars = [
    {
      name: 'VITE_GOOGLE_MAPS_API_KEY',
      description: 'Google Maps API Key (required for Authority Dashboard)',
      required: false
    }
  ];

  const missingRequired = [];
  const missingOptional = [];

  // Check required variables
  requiredVars.forEach(({ name, description }) => {
    if (!import.meta.env[name]) {
      missingRequired.push({ name, description });
    }
  });

  // Check optional variables
  optionalVars.forEach(({ name, description }) => {
    if (!import.meta.env[name]) {
      missingOptional.push({ name, description });
    }
  });

  // Log warnings for missing optional variables
  if (missingOptional.length > 0) {
    console.warn('⚠️  Missing optional environment variables:');
    missingOptional.forEach(({ name, description }) => {
      console.warn(`  - ${name}: ${description}`);
    });
    console.warn('\nSome features may not work properly. See .env.example for details.');
  }

  // Throw error for missing required variables
  if (missingRequired.length > 0) {
    const errorMessage = [
      '❌ ERROR: Missing required environment variables:',
      ...missingRequired.map(({ name, description }) => `  - ${name}: ${description}`),
      '',
      'Please create a .env file based on .env.example and provide all required values.',
      'See .env.example for detailed instructions.'
    ].join('\n');

    console.error(errorMessage);
    throw new Error('Missing required environment variables. Check console for details.');
  }

  // Log success message
  console.log('✅ Environment variables validated successfully');
}
