// Mock Twilio before requiring the SMS service
const mockCreate = jest.fn();
jest.mock('twilio', () => {
  return jest.fn(() => ({
    messages: {
      create: mockCreate
    }
  }));
});

// Set environment variables before requiring the module
process.env.TWILIO_ACCOUNT_SID = 'ACtest_account_sid_for_testing';
process.env.TWILIO_AUTH_TOKEN = 'test-auth-token';
process.env.TWILIO_PHONE_NUMBER = '+1234567890';

const { sendSMS, sendBulkSMS } = require('../services/sms');

describe('SMS Service', () => {
  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();
  });

  describe('sendSMS', () => {
    it('should send SMS successfully on first attempt', async () => {
      const mockResponse = { sid: 'SM123456789' };
      mockCreate.mockResolvedValue(mockResponse);

      const result = await sendSMS('+1234567890', 'Test message');

      expect(result).toEqual(mockResponse);
      expect(mockCreate).toHaveBeenCalledTimes(1);
      expect(mockCreate).toHaveBeenCalledWith({
        body: 'Test message',
        from: process.env.TWILIO_PHONE_NUMBER,
        to: '+1234567890'
      });
    });

    it('should retry on failure and succeed on second attempt', async () => {
      const mockResponse = { sid: 'SM123456789' };
      mockCreate
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce(mockResponse);

      const result = await sendSMS('+1234567890', 'Test message');

      expect(result).toEqual(mockResponse);
      expect(mockCreate).toHaveBeenCalledTimes(2);
    });

    it('should throw error after 3 failed attempts', async () => {
      mockCreate.mockRejectedValue(new Error('Network error'));

      await expect(sendSMS('+1234567890', 'Test message'))
        .rejects.toThrow('Failed to send SMS after 3 attempts');

      expect(mockCreate).toHaveBeenCalledTimes(3);
    });

    it('should throw error for invalid phone number', async () => {
      await expect(sendSMS('', 'Test message'))
        .rejects.toThrow('Invalid recipient phone number');

      expect(mockCreate).not.toHaveBeenCalled();
    });

    it('should throw error for invalid message', async () => {
      await expect(sendSMS('+1234567890', ''))
        .rejects.toThrow('Invalid message content');

      expect(mockCreate).not.toHaveBeenCalled();
    });
  });

  describe('sendBulkSMS', () => {
    it('should send SMS to multiple recipients', async () => {
      const mockResponse = { sid: 'SM123456789' };
      mockCreate.mockResolvedValue(mockResponse);

      const recipients = [
        { phone: '+1234567890', name: 'John Doe' },
        { phone: '+0987654321', name: 'Jane Smith' }
      ];

      const result = await sendBulkSMS(recipients, 'Emergency alert');

      expect(result.sent).toBe(2);
      expect(result.failed).toBe(0);
      expect(result.details).toHaveLength(2);
      expect(mockCreate).toHaveBeenCalledTimes(2);
    });

    it('should handle partial failures', async () => {
      mockCreate
        .mockResolvedValueOnce({ sid: 'SM123456789' })
        .mockRejectedValue(new Error('Invalid phone number'))
        .mockRejectedValue(new Error('Invalid phone number'))
        .mockRejectedValue(new Error('Invalid phone number'));

      const recipients = [
        { phone: '+1234567890', name: 'John Doe' },
        { phone: 'invalid', name: 'Jane Smith' }
      ];

      const result = await sendBulkSMS(recipients, 'Emergency alert');

      expect(result.sent).toBe(1);
      expect(result.failed).toBe(1);
      expect(result.details).toHaveLength(2);
      expect(result.details[0].status).toBe('sent');
      expect(result.details[1].status).toBe('failed');
    });

    it('should continue sending even if one recipient fails', async () => {
      const mockResponse = { sid: 'SM123456789' };
      mockCreate
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce(mockResponse);

      const recipients = [
        { phone: '+1111111111', name: 'Fail User' },
        { phone: '+2222222222', name: 'Success User' }
      ];

      const result = await sendBulkSMS(recipients, 'Emergency alert');

      expect(result.sent).toBe(1);
      expect(result.failed).toBe(1);
    });
  });
});

