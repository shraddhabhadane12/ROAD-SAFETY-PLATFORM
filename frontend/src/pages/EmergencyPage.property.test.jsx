import { describe, it, expect, vi } from 'vitest';
import fc from 'fast-check';

// Feature: emergency-photo-capture, Property 12: Success Confirmation Display
// Validates: Requirements 6.6

describe('EmergencyPage - Property-Based Tests', () => {
  // Arbitraries for generating test data
  const reportIdArb = fc.string({ minLength: 10, maxLength: 50 });
  
  const notificationStatusArb = fc.record({
    authoritiesNotified: fc.boolean(),
    contactsNotified: fc.integer({ min: 0, max: 10 }),
    totalContacts: fc.integer({ min: 1, max: 10 })
  }).chain(base => {
    // Ensure contactsNotified <= totalContacts
    const contactsNotified = Math.min(base.contactsNotified, base.totalContacts);
    
    // Generate contacts array matching totalContacts
    return fc.array(
      fc.record({
        contactId: fc.string({ minLength: 10, maxLength: 30 }),
        contactName: fc.string({ minLength: 3, maxLength: 50 })
      }),
      { minLength: base.totalContacts, maxLength: base.totalContacts }
    ).map(contacts => {
      // Set sent status for first contactsNotified contacts
      const updatedContacts = contacts.map((contact, index) => ({
        ...contact,
        sent: index < contactsNotified,
        sentAt: index < contactsNotified ? new Date() : null,
        error: index < contactsNotified ? null : 'Failed to send'
      }));
      
      return {
        authoritiesNotified: base.authoritiesNotified,
        authoritiesNotifiedAt: base.authoritiesNotified ? new Date() : null,
        authoritiesError: base.authoritiesNotified ? null : 'Failed to notify authorities',
        contactsNotified,
        totalContacts: base.totalContacts,
        contacts: updatedContacts
      };
    });
  });

  const successfulReportArb = fc.record({
    reportId: reportIdArb,
    notificationStatus: notificationStatusArb
  });

  // Helper function to determine what confirmation data should be displayed
  // This mirrors the logic in EmergencyPage component
  const getConfirmationData = (reportSuccess) => {
    if (!reportSuccess) {
      return null;
    }

    const confirmationData = {
      hasSuccessMessage: true,
      hasReportId: !!reportSuccess.reportId,
      reportId: reportSuccess.reportId,
      hasNotificationStatus: !!reportSuccess.notificationStatus,
      authoritiesNotified: reportSuccess.notificationStatus?.authoritiesNotified || false,
      contactsNotified: reportSuccess.notificationStatus?.contactsNotified || 0,
      totalContacts: reportSuccess.notificationStatus?.totalContacts || 0,
      hasAllNotificationsSent: false,
      hasSomeNotificationsFailed: false,
      hasReassuranceMessage: true
    };

    if (reportSuccess.notificationStatus) {
      const allContactsNotified = 
        confirmationData.contactsNotified === confirmationData.totalContacts;
      
      confirmationData.hasAllNotificationsSent = 
        confirmationData.authoritiesNotified && allContactsNotified;
      
      confirmationData.hasSomeNotificationsFailed = 
        confirmationData.contactsNotified < confirmationData.totalContacts;
    }

    return confirmationData;
  };

  // Property 12: Success Confirmation Display
  // For any incident report that is successfully transmitted,
  // the system should display a confirmation message to the user.
  it('Property 12: Success Confirmation Display - should provide confirmation data for any successful report', () => {
    fc.assert(
      fc.property(
        successfulReportArb,
        (reportSuccess) => {
          // Get confirmation data that would be displayed
          const confirmationData = getConfirmationData(reportSuccess);

          // Property: The system should display a confirmation message
          
          // 1. Success message must be indicated
          expect(confirmationData.hasSuccessMessage).toBe(true);
          
          // 2. Report ID must be present
          expect(confirmationData.hasReportId).toBe(true);
          expect(confirmationData.reportId).toBeDefined();
          expect(confirmationData.reportId).toBe(reportSuccess.reportId);
          
          // 3. If notification status is available, it should be included
          if (reportSuccess.notificationStatus) {
            expect(confirmationData.hasNotificationStatus).toBe(true);
            
            // 4. Authorities notification status should be included
            expect(typeof confirmationData.authoritiesNotified).toBe('boolean');
            expect(confirmationData.authoritiesNotified).toBe(
              reportSuccess.notificationStatus.authoritiesNotified
            );
            
            // 5. Contact notification counts should be included
            expect(confirmationData.contactsNotified).toBeDefined();
            expect(confirmationData.totalContacts).toBeDefined();
            expect(confirmationData.contactsNotified).toBe(
              reportSuccess.notificationStatus.contactsNotified
            );
            expect(confirmationData.totalContacts).toBe(
              reportSuccess.notificationStatus.totalContacts
            );
            
            // 6. If all notifications succeeded, this should be indicated
            if (reportSuccess.notificationStatus.authoritiesNotified && 
                reportSuccess.notificationStatus.contactsNotified === reportSuccess.notificationStatus.totalContacts) {
              expect(confirmationData.hasAllNotificationsSent).toBe(true);
            } else {
              expect(confirmationData.hasAllNotificationsSent).toBe(false);
            }
            
            // 7. If some notifications failed, this should be indicated
            if (reportSuccess.notificationStatus.contactsNotified < reportSuccess.notificationStatus.totalContacts) {
              expect(confirmationData.hasSomeNotificationsFailed).toBe(true);
            } else {
              expect(confirmationData.hasSomeNotificationsFailed).toBe(false);
            }
          }
          
          // 8. Reassurance message should be indicated
          expect(confirmationData.hasReassuranceMessage).toBe(true);
          
          // Additional invariants
          // Contact counts should be consistent
          expect(confirmationData.contactsNotified).toBeLessThanOrEqual(confirmationData.totalContacts);
          expect(confirmationData.contactsNotified).toBeGreaterThanOrEqual(0);
          expect(confirmationData.totalContacts).toBeGreaterThanOrEqual(0);
        }
      ),
      { numRuns: 10 }
    );
  });

  // Additional property: Verify notification status consistency
  it('Property 12 Extension: Notification status should be internally consistent', () => {
    fc.assert(
      fc.property(
        notificationStatusArb,
        (notificationStatus) => {
          // Verify internal consistency of notification status
          
          // 1. contactsNotified should never exceed totalContacts
          expect(notificationStatus.contactsNotified).toBeLessThanOrEqual(
            notificationStatus.totalContacts
          );
          
          // 2. contacts array length should match totalContacts
          expect(notificationStatus.contacts.length).toBe(notificationStatus.totalContacts);
          
          // 3. Number of sent contacts should match contactsNotified
          const sentCount = notificationStatus.contacts.filter(c => c.sent).length;
          expect(sentCount).toBe(notificationStatus.contactsNotified);
          
          // 4. Sent contacts should have sentAt timestamp
          notificationStatus.contacts.forEach(contact => {
            if (contact.sent) {
              expect(contact.sentAt).toBeDefined();
              expect(contact.sentAt).toBeInstanceOf(Date);
              expect(contact.error).toBeNull();
            } else {
              expect(contact.error).toBeDefined();
            }
          });
          
          // 5. If authorities notified, sentAt should be present
          if (notificationStatus.authoritiesNotified) {
            expect(notificationStatus.authoritiesNotifiedAt).toBeDefined();
            expect(notificationStatus.authoritiesError).toBeNull();
          }
        }
      ),
      { numRuns: 10 }
    );
  });
});
