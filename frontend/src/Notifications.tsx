import React, { useState } from 'react';
import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';

export interface NotificationItem {
  id: string;
  message: string;
  date: string;
  status: string;
}

export interface NotificationsData {
  notifications: NotificationItem[];
}

export const GET_NOTIFICATIONS = gql`
  query GetNotifications {
    notifications {
      id
      message
      date
      status
    }
  }
`;

const TRIGGER_ACTION = gql`
  mutation TriggerAction($message: String!) {
    triggerAction(message: $message) {
      id
      message
      date
      status
    }
  }
`;

// Validation helper defined outside component to avoid recreation on every render.
export function validateNotificationMessage(message: string): string[] {
  const errors: string[] = [];

  if (!message || message.trim().length === 0) {
    errors.push('Message cannot be empty.');
  }

  if (message.length > 500) {
    errors.push('Message must be 500 characters or less.');
  }

  return errors;
}

export const Notifications: React.FC = () => {
  const { data, loading, error } = useQuery<NotificationsData>(GET_NOTIFICATIONS);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const [triggerAction, { loading: mutationLoading }] = useMutation(
    TRIGGER_ACTION,
    {
      // Refetch notifications after the action completes so the UI
      // reflects the latest on-chain state instead of stale Apollo cache data.
      refetchQueries: [{ query: GET_NOTIFICATIONS }],
      awaitRefetchQueries: true,
    }
  );

  if (loading) {
    return <div>Loading notifications...</div>;
  }

  if (error) {
    return <div>Error loading notifications: {error.message}</div>;
  }

  const handleAction = async () => {
    // Clear any previous errors
    setValidationErrors([]);

    const message = 'Action completed successfully';
    const errors = validateNotificationMessage(message);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    try {
      await triggerAction({
        variables: {
          message,
        },
      });
      // Clear validation errors on successful submission
      setValidationErrors([]);
    } catch (e) {
      // Set error message for runtime failures
      setValidationErrors([
        e instanceof Error ? e.message : 'Action failed. Please try again.',
      ]);
    }
  };

  return (
    <div className="notifications">
      <h2>Notifications</h2>

      {validationErrors.length > 0 && (
        <ul className="validation-errors">
          {validationErrors.map((err) => (
            <li key={err}>{err}</li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={handleAction}
        disabled={mutationLoading}
      >
        {mutationLoading ? 'Processing...' : 'Trigger Action'}
      </button>

      <ul className="notification-list">
        {data?.notifications?.map((notification: NotificationItem) => (
          <li key={notification.id} className="notification-item">
            <span>{notification.message}</span>
            <span>{notification.date}</span>
            <span>Status: {notification.status}</span>
          </li>
        ))}

        {(!data?.notifications || data.notifications.length === 0) && (
          <p>No notifications found.</p>
        )}
      </ul>
    </div>
  );
};
