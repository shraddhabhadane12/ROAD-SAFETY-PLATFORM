const { spawn } = require('child_process');
const path = require('path');

describe('Environment Variable Validation', () => {
  /**
   * Helper function to run server with modified environment variables
   * and capture the output
   */
  function runServerWithEnv(envVars, timeout = 3000) {
    return new Promise((resolve, reject) => {
      const serverPath = path.resolve(__dirname, '../server.js');
      
      // Create modified environment
      const env = { ...process.env, ...envVars };
      
      const child = spawn('node', [serverPath], {
        env,
        cwd: path.resolve(__dirname, '..'),
        stdio: 'pipe'
      });

      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('close', (code) => {
        resolve({ code, stdout, stderr, output: stdout + stderr });
      });

      child.on('error', (error) => {
        reject(error);
      });

      // Kill process after timeout to prevent hanging
      setTimeout(() => {
        if (!child.killed) {
          child.kill();
          resolve({ code: null, stdout, stderr, output: stdout + stderr, timeout: true });
        }
      }, timeout);
    });
  }

  test('should fail gracefully with clear error message when MONGODB_URI is missing', async () => {
    const result = await runServerWithEnv({ MONGODB_URI: '' });
    
    // Server should exit with non-zero code
    expect(result.code).toBe(1);
    
    // Verify error message contains expected information
    expect(result.output).toContain('Missing required environment variables');
    expect(result.output).toContain('MONGODB_URI');
    expect(result.output).toContain('MongoDB connection string');
    expect(result.output).toContain('.env.example');
  }, 10000);

  test('should fail gracefully with clear error message when JWT_SECRET is missing', async () => {
    const result = await runServerWithEnv({ JWT_SECRET: '' });
    
    expect(result.code).toBe(1);
    expect(result.output).toContain('Missing required environment variables');
    expect(result.output).toContain('JWT_SECRET');
    expect(result.output).toContain('JWT secret key');
  }, 10000);

  test('should fail gracefully with clear error message when Twilio credentials are missing', async () => {
    const result = await runServerWithEnv({ 
      TWILIO_ACCOUNT_SID: '',
      TWILIO_AUTH_TOKEN: '',
      TWILIO_PHONE_NUMBER: ''
    });
    
    expect(result.code).toBe(1);
    expect(result.output).toContain('Missing required environment variables');
    expect(result.output).toContain('TWILIO_ACCOUNT_SID');
    expect(result.output).toContain('TWILIO_AUTH_TOKEN');
    expect(result.output).toContain('TWILIO_PHONE_NUMBER');
  }, 10000);

  test('should fail gracefully when multiple environment variables are missing', async () => {
    const result = await runServerWithEnv({ 
      MONGODB_URI: '',
      JWT_SECRET: ''
    });
    
    expect(result.code).toBe(1);
    
    // Should list all missing variables
    expect(result.output).toContain('MONGODB_URI');
    expect(result.output).toContain('JWT_SECRET');
    expect(result.output).toContain('Missing required environment variables');
  }, 10000);

  test('should provide helpful guidance in error message', async () => {
    const result = await runServerWithEnv({ MONGODB_URI: '' });
    
    expect(result.code).toBe(1);
    
    // Verify helpful guidance is provided
    expect(result.output).toContain('.env file');
    expect(result.output).toContain('.env.example');
    expect(result.output).toContain('provide all required values');
  }, 10000);

  test('should start successfully when all required environment variables are present', async () => {
    // This test verifies the positive case - server starts with valid env vars
    const result = await runServerWithEnv({
      MONGODB_URI: process.env.MONGODB_URI,
      JWT_SECRET: process.env.JWT_SECRET,
      TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID,
      TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN,
      TWILIO_PHONE_NUMBER: process.env.TWILIO_PHONE_NUMBER,
      NODE_ENV: 'test'
    }, 2000);
    
    // Server should validate env vars successfully
    expect(result.output).toContain('Environment variables validated successfully');
  }, 10000);
});

