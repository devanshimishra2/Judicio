import { useEffect, useRef } from 'react';
import { getSocket } from '../services/socket';

const EVENTS = {
  status_updated: 'onStatusUpdated',
  hearing_created: 'onHearingCreated',
  hearing_updated: 'onHearingUpdated',
  document_uploaded: 'onDocumentUploaded',
  new_message: 'onNewMessage'
};

// Joins the case's room and forwards live events to the latest handlers.
export function useCaseSocket(caseId, handlers) {
  const ref = useRef(handlers);
  ref.current = handlers;

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !caseId) return undefined;

    const join = () => socket.emit('join_case', caseId);
    join();
    socket.on('connect', join); // rooms are lost on reconnect, so re-join

    const listeners = Object.entries(EVENTS).map(([event, key]) => {
      const fn = (payload) => ref.current[key] && ref.current[key](payload);
      socket.on(event, fn);
      return [event, fn];
    });

    return () => {
      socket.emit('leave_case', caseId);
      socket.off('connect', join);
      listeners.forEach(([event, fn]) => socket.off(event, fn));
    };
  }, [caseId]);
}
